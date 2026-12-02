// Recitations saved on the device so a surah can be played without a connection.
import { Store } from './store';
import { ayahUrl } from './reciters';
import { hasBasmala } from './data';

const DB_NAME = 'ebtihal-audio';

let opened: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (!opened) {
    opened = new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('ayahs');
      req.onsuccess = () => {
        // If the browser closes the connection, open a fresh one next time.
        req.result.onclose = () => (opened = null);
        resolve(req.result);
      };
      req.onerror = () => reject(req.error);
    });
    opened.catch(() => (opened = null));
  }
  return opened;
}

function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return db().then(
    (d) =>
      new Promise<T>((resolve, reject) => {
        const req = fn(d.transaction('ayahs', mode).objectStore('ayahs'));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

const pad = (n: number) => String(n).padStart(3, '0');
const keyOf = (reciter: string, surah: number, ayah: number) => `${reciter}/${pad(surah)}${pad(ayah)}`;

// Keys that are stored, kept in memory so the player can decide without waiting.
const known = new Set<string>();
export const audioState = new Store<{ version: number; busy: string | null; progress: number }>({
  version: 0,
  busy: null,
  progress: 0,
});
const bump = () => audioState.set({ version: audioState.get().version + 1 });

if (typeof indexedDB !== 'undefined') {
  run<IDBValidKey[]>('readonly', (s) => s.getAllKeys())
    .then((keys) => {
      keys.forEach((k) => known.add(String(k)));
      bump();
    })
    .catch(() => undefined);
}

export const isSaved = (reciter: string, surah: number, ayah: number) => known.has(keyOf(reciter, surah, ayah));

export async function savedUrl(reciter: string, surah: number, ayah: number): Promise<string | null> {
  if (!isSaved(reciter, surah, ayah)) return null;
  try {
    const blob = await run<Blob | undefined>('readonly', (s) => s.get(keyOf(reciter, surah, ayah)));
    return blob ? URL.createObjectURL(blob) : null;
  } catch {
    return null;
  }
}

function ayahList(surah: number, count: number): [number, number][] {
  const list: [number, number][] = [];
  if (hasBasmala(surah)) list.push([1, 1]); // the basmala is played from Al-Fatihah 1
  for (let a = 1; a <= count; a++) list.push([surah, a]);
  return list;
}

export function isSurahSaved(reciter: string, surah: number, count: number): boolean {
  return ayahList(surah, count).every(([s, a]) => isSaved(reciter, s, a));
}

/** One retry, so a single dropped request does not fail a long surah. */
async function fetchAudio(url: string): Promise<Blob> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      return await res.blob();
    } catch (e) {
      if (attempt >= 1) throw e;
      await new Promise((r) => setTimeout(r, 800));
    }
  }
}

let cancelled = false;
export const cancelDownload = () => {
  cancelled = true;
};

/** Saves every ayah of a surah for one reciter. Resolves to false when cancelled or failed. */
export async function downloadSurah(reciter: string, surah: number, count: number): Promise<boolean> {
  if (audioState.get().busy) return false;
  const tag = `${reciter}/${surah}`;
  cancelled = false;
  audioState.set({ busy: tag, progress: 0 });
  navigator.storage?.persist?.().catch(() => undefined);
  const todo = ayahList(surah, count).filter(([s, a]) => !isSaved(reciter, s, a));
  let done = 0;
  let failed = false;
  const worker = async () => {
    for (;;) {
      const next = todo.shift();
      if (!next || cancelled || failed) return;
      const [s, a] = next;
      try {
        const blob = await fetchAudio(ayahUrl(reciter, s, a));
        await run('readwrite', (st) => st.put(blob, keyOf(reciter, s, a)));
        known.add(keyOf(reciter, s, a));
        done++;
        audioState.set({ progress: done / (done + todo.length + 1) });
      } catch {
        failed = true;
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  audioState.set({ busy: null, progress: 0 });
  bump();
  return !cancelled && !failed;
}

export async function removeSurah(reciter: string, surah: number, count: number): Promise<void> {
  // Al-Fatihah 1 doubles as the basmala of the other saved surahs: keep it while they need it.
  const prefix = `${reciter}/`;
  const keepFirst = surah === 1 && [...known].some((k) => k.startsWith(prefix) && !k.startsWith(`${prefix}001`));
  for (let a = keepFirst ? 2 : 1; a <= count; a++) {
    const k = keyOf(reciter, surah, a);
    await run('readwrite', (s) => s.delete(k)).catch(() => undefined);
    known.delete(k);
  }
  bump();
}
