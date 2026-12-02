import { Store, settings } from './store';
import { FALLBACK_RECITER, ayahUrl, findReciter, surahUrl, type Reciter } from './reciters';
import { hasBasmala, loadTiming } from './data';
import { isSaved, savedUrl } from './audioCache';

export type Status = 'idle' | 'loading' | 'playing' | 'paused' | 'gap';

export interface PlayerState {
  active: boolean;
  status: Status;
  surah: number;
  ayah: number; // 0 means the basmala that opens the surah
  from: number;
  to: number;
  memorize: boolean;
  ayahCount: number; // which repetition of the current ayah (1 based)
  rangeCount: number; // which round of the range (1 based)
  error: boolean;
  sleepAt: number; // time when playback should stop by itself, 0 when no timer is set
  voice: string; // reciter that is really heard, which differs when the chosen one lacks the surah
}

export const player = new Store<PlayerState>({
  active: false,
  status: 'idle',
  surah: 1,
  ayah: 1,
  from: 1,
  to: 7,
  memorize: false,
  ayahCount: 1,
  rangeCount: 1,
  error: false,
  sleepAt: 0,
  voice: '',
});

// Filled in by the app once the Quran data is loaded.
let ayahCounts: number[] = [];
let surahTitle: (s: number) => string = (s) => String(s);
export function configurePlayer(counts: number[], title: (s: number) => string) {
  ayahCounts = counts;
  surahTitle = title;
}

const audio = new Audio();
audio.preload = 'auto';
const preloader = new Audio();
preloader.preload = 'auto';

let gapTimer: ReturnType<typeof setTimeout> | undefined;
let pendingAdvance = false; // paused in the middle of a gap: resume should move on
let inGap = false; // the audio element is playing silence between two ayahs

// The pause after an ayah is played as real (silent) audio. A plain timer would be frozen by the
// phone when the screen is locked, and the repetition would stop until the app is opened again.
const silenceUrls = new Map<number, string>();
function silenceUrl(ms: number): string {
  const seconds = Math.max(1, Math.round(ms / 100)) / 10;
  let url = silenceUrls.get(seconds);
  if (!url) {
    const rate = 8000;
    const n = Math.round(seconds * rate);
    const buf = new ArrayBuffer(44 + n);
    const v = new DataView(buf);
    const text = (at: number, t: string) => [...t].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
    text(0, 'RIFF');
    v.setUint32(4, 36 + n, true);
    text(8, 'WAVEfmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); // PCM
    v.setUint16(22, 1, true); // mono
    v.setUint32(24, rate, true);
    v.setUint32(28, rate, true);
    v.setUint16(32, 1, true);
    v.setUint16(34, 8, true); // 8 bit, where 128 is silence
    text(36, 'data');
    v.setUint32(40, n, true);
    new Uint8Array(buf, 44).fill(128);
    url = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
    silenceUrls.set(seconds, url);
  }
  return url;
}

function endGap() {
  clearTimeout(gapTimer);
  inGap = false;
  if (timedGapUntil >= 0) {
    timedGapUntil = -1;
    audio.muted = false;
  }
}

// --- Recitations stored as one recording per surah ------------------------------
// The recording keeps playing and the player follows the ayah start times. A single ayah is
// played by seeking to its start and stopping at the start of the next one.

let timedSrc = ''; // surah recording loaded in the audio element, '' when it holds something else
let segStart = 0; // current ayah inside the recording, in seconds
let segEnd = -1; // -1 when the audio element is not playing a part of a surah recording
let timedGapUntil = -1; // the pause after an ayah is the same recording, muted, until this time

function playTimed(r: Reciter, surah: number, ayah: number, ms: number[], token: number) {
  player.set({ voice: r.id });
  const start = ms[ayah] / 1000;
  const end = ms[ayah + 1] / 1000;
  const src = surahUrl(r, surah);
  const begin = () => {
    if (token !== loadToken) return;
    segStart = start;
    segEnd = end;
    audio.muted = false;
    audio.playbackRate = settings.get().rate;
    // When the next ayah simply follows, let the recording run on without a seek.
    const near = Math.abs(audio.currentTime - start) < 0.6 && !audio.paused && !audio.ended;
    if (!near) audio.currentTime = start;
    if (near) player.set({ status: 'playing', error: false });
    else
      audio.play().catch((e: unknown) => {
        if ((e as { name?: string })?.name !== 'AbortError') player.set({ status: 'paused', error: true });
      });
  };
  if (timedSrc === src && audio.readyState > 0) {
    begin();
  } else {
    timedSrc = src;
    segEnd = -1;
    audio.src = src;
    audio.addEventListener('loadedmetadata', begin, { once: true });
    audio.load();
  }
}

/** The current ayah of a surah recording has been played to its end. */
function timedSegmentDone() {
  const st = player.get();
  const cfg = settings.get();
  const gap = st.memorize && st.ayah !== 0 ? cfg.gap : 0;
  const seconds = gap === -1 ? (segEnd - segStart) / (cfg.rate || 1) + 0.5 : gap;
  segEnd = -1;
  if (seconds > 0) {
    // Keep the recording running without sound: timers stop when the phone is locked, audio does not.
    player.set({ status: 'gap' });
    inGap = true;
    audio.muted = true;
    audio.playbackRate = 1;
    timedGapUntil = audio.currentTime + seconds;
    if (audio.paused || audio.ended) {
      // Nothing left to play silently (end of the recording): fall back to a timer.
      timedGapUntil = -1;
      gapTimer = setTimeout(() => inGap && advance(), seconds * 1000);
    }
  } else {
    advance();
  }
}

let segTimer: ReturnType<typeof setTimeout> | undefined;
function checkSegment() {
  clearTimeout(segTimer);
  if (timedGapUntil >= 0) {
    if (audio.currentTime >= timedGapUntil) advance();
    return;
  }
  if (segEnd < 0 || audio.paused) return;
  const left = segEnd - audio.currentTime;
  if (left <= 0.03) timedSegmentDone();
  // Progress events come about four times a second. Close to the end, a timer hits the exact spot.
  else if (left < 0.4) segTimer = setTimeout(checkSegment, (left * 1000) / (audio.playbackRate || 1));
}
audio.addEventListener('timeupdate', checkSegment);
audio.addEventListener('seeked', () => {
  if (segEnd >= 0 && !inGap && !audio.paused) player.set({ status: 'playing', error: false });
});

function startGap(ms: number) {
  player.set({ status: 'gap' });
  inGap = true;
  timedSrc = '';
  audio.src = silenceUrl(ms);
  audio.playbackRate = 1;
  // If the silent audio cannot start, a timer does the same job while the app is open.
  audio.play().catch((e: unknown) => {
    if ((e as { name?: string })?.name === 'AbortError' || !inGap) return;
    gapTimer = setTimeout(() => {
      if (inGap) advance();
    }, ms);
  });
}

function urlFor(surah: number, ayah: number, reciter?: string) {
  const r = reciter ?? settings.get().reciter;
  // The basmala is taken from the first ayah of Al-Fatihah by the same reciter.
  return ayah === 0 ? ayahUrl(r, 1, 1) : ayahUrl(r, surah, ayah);
}

let loadToken = 0;
let objectUrl: string | null = null;

function begin(src: string) {
  audio.src = src;
  audio.playbackRate = settings.get().rate;
  audio.play().catch((e: unknown) => {
    // AbortError happens when a new ayah is requested before this one started. That is fine.
    if ((e as { name?: string })?.name !== 'AbortError') {
      player.set({ status: 'paused', error: true });
    }
  });
}

function load(surah: number, ayah: number) {
  endGap();
  pendingAdvance = false;
  if (sleepDue()) {
    stop();
    return;
  }
  player.set({ surah, ayah, status: 'loading', error: false, active: true });
  const token = ++loadToken;
  let reciter = settings.get().reciter;
  const info = findReciter(reciter);
  updateMediaSession();
  keepAwake(true);
  if (info.timed) {
    const done = await_timing(info, surah, ayah, token);
    if (done) return;
    reciter = FALLBACK_RECITER;
  }
  playPerAyah(reciter, surah, ayah, token);
}

// Timing files that are already in memory, so the usual case needs no waiting.
const timings = new Map<string, Record<string, number[]> | null>();

/** Starts a surah recording. Returns false when this recitation cannot play the surah right now. */
function await_timing(info: Reciter, surah: number, ayah: number, token: number): boolean {
  const file = info.timed!.file;
  if (timings.has(file)) {
    const ms = timings.get(file)?.[surah];
    if (!ms) return false; // surah not recorded by this reciter
    playTimed(info, surah, ayah, ms, token);
    return true;
  }
  loadTiming(file).then(
    (t) => timings.set(file, t),
    () => timings.set(file, null),
  ).then(() => {
    if (token !== loadToken) return;
    const ms = timings.get(file)?.[surah];
    if (ms) playTimed(info, surah, ayah, ms, token);
    else playPerAyah(FALLBACK_RECITER, surah, ayah, token);
  });
  return true;
}

function playPerAyah(reciter: string, surah: number, ayah: number, token: number) {
  player.set({ voice: reciter });
  timedSrc = '';
  segEnd = -1;
  const [s, a] = ayah === 0 ? [1, 1] : [surah, ayah];
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl);
    objectUrl = null;
  }
  if (isSaved(reciter, s, a)) {
    // Saved on the device: play the local copy, fall back to the network if it cannot be read.
    savedUrl(reciter, s, a).then((local) => {
      if (token !== loadToken) {
        if (local) URL.revokeObjectURL(local);
        return;
      }
      objectUrl = local;
      begin(local ?? urlFor(surah, ayah, reciter));
    });
  } else {
    begin(urlFor(surah, ayah, reciter));
    const nxt = peekNext();
    if (nxt && !isSaved(reciter, nxt[0], nxt[1])) preloader.src = urlFor(nxt[0], nxt[1], reciter);
  }
}

// What plays after the current ayah finishes, ignoring ayah repeats.
function peekNext(): [number, number] | null {
  const st = player.get();
  if (st.ayah < st.to) return [st.surah, st.ayah + 1];
  return null;
}

export interface StartOptions {
  surah: number;
  from: number;
  to?: number;
  memorize?: boolean;
  basmala?: boolean;
}

export function start(o: StartOptions) {
  const to = o.to ?? ayahCounts[o.surah - 1];
  const withBasmala = (o.basmala ?? (!o.memorize && o.from === 1)) && hasBasmala(o.surah);
  player.set({ from: o.from, to, memorize: !!o.memorize, ayahCount: 1, rangeCount: 1 });
  load(o.surah, withBasmala ? 0 : o.from);
}

export function toggle() {
  const st = player.get();
  if (st.status === 'playing' || st.status === 'loading') {
    audio.pause();
    player.set({ status: 'paused' });
  } else if (st.status === 'gap') {
    endGap();
    audio.pause();
    pendingAdvance = true;
    player.set({ status: 'paused' });
  } else if (st.status === 'paused') {
    if (pendingAdvance) {
      advance();
    } else if (st.error || !audio.src) {
      load(st.surah, st.ayah);
    } else {
      audio.play().catch(() => player.set({ status: 'paused', error: true }));
    }
  }
}

export function stop() {
  endGap();
  pendingAdvance = false;
  loadToken++;
  audio.pause();
  audio.removeAttribute('src');
  timedSrc = '';
  segEnd = -1;
  player.set({ active: false, status: 'idle', error: false, memorize: false, sleepAt: 0 });
  keepAwake(false);
}

// --- Sleep timer and screen wake lock -----------------------------------------

const sleepDue = () => {
  const at = player.get().sleepAt;
  return at > 0 && Date.now() >= at;
};

/** Stops playback after the given number of minutes. 0 clears the timer. */
export function setSleep(minutes: number) {
  player.set({ sleepAt: minutes > 0 ? Date.now() + minutes * 60000 : 0 });
}

let wakeLock: { release(): Promise<void> } | null = null;
export async function keepAwake(on: boolean) {
  try {
    if (on && !wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      wakeLock = await (navigator as any).wakeLock.request('screen');
    } else if (!on && wakeLock) {
      const w = wakeLock;
      wakeLock = null;
      await w.release();
    }
  } catch {
    wakeLock = null;
  }
}
document.addEventListener('visibilitychange', () => {
  // The lock is dropped when the app goes to the background. Take it again on return.
  if (document.visibilityState === 'visible' && player.get().active) {
    wakeLock = null;
    keepAwake(true);
  }
});

export function skip(delta: 1 | -1) {
  const st = player.get();
  if (!st.active) return;
  // From the basmala, forward goes to the first ayah of the range.
  let a = st.ayah === 0 ? (delta === 1 ? st.from : 1) : st.ayah + delta;
  if (st.memorize) {
    if (a > st.to) a = st.from;
    if (a < st.from) a = st.to;
  } else {
    const n = ayahCounts[st.surah - 1];
    if (a < 1) a = 1;
    if (a > n) {
      if (st.surah < 114) {
        start({ surah: st.surah + 1, from: 1 });
      }
      return;
    }
    if (a < st.from) player.set({ from: a });
    if (a > st.to) player.set({ to: n });
  }
  player.set({ ayahCount: 1 });
  load(st.surah, a);
}

function advance() {
  endGap();
  pendingAdvance = false;
  const st = player.get();
  const cfg = settings.get();

  if (st.ayah === 0) {
    load(st.surah, st.from);
    return;
  }
  if (st.memorize && (cfg.ayahRepeat === 0 || st.ayahCount < cfg.ayahRepeat)) {
    player.set({ ayahCount: st.ayahCount + 1 });
    load(st.surah, st.ayah);
    return;
  }
  if (st.ayah < st.to) {
    player.set({ ayahCount: 1 });
    load(st.surah, st.ayah + 1);
    return;
  }
  // End of the range.
  if (st.memorize) {
    if (cfg.rangeRepeat === 0 || st.rangeCount < cfg.rangeRepeat) {
      player.set({ ayahCount: 1, rangeCount: st.rangeCount + 1 });
      load(st.surah, st.from);
    } else {
      stop();
    }
    return;
  }
  if (cfg.autoNext && st.surah < 114 && st.to === ayahCounts[st.surah - 1]) {
    start({ surah: st.surah + 1, from: 1 });
  } else {
    stop();
  }
}

audio.addEventListener('playing', () => {
  if (!inGap) player.set({ status: 'playing', error: false });
});
audio.addEventListener('waiting', () => {
  if (player.get().status === 'playing') player.set({ status: 'loading' });
});
audio.addEventListener('pause', () => {
  // Paused from outside the app (lock screen, headphones).
  const st = player.get();
  if (inGap) {
    if (!audio.ended && st.status === 'gap') {
      endGap();
      pendingAdvance = true;
      player.set({ status: 'paused' });
    }
    return;
  }
  if (!audio.ended && (st.status === 'playing' || st.status === 'loading') && audio.currentTime > 0) {
    player.set({ status: 'paused' });
  }
});
audio.addEventListener('play', () => {
  if (!inGap && player.get().status === 'paused') player.set({ status: 'loading' });
});
audio.addEventListener('error', () => {
  if (inGap) return; // the fallback timer in startGap takes over
  if (player.get().active && audio.getAttribute('src')) player.set({ status: 'paused', error: true });
});
audio.addEventListener('ended', () => {
  if (inGap) {
    advance();
    return;
  }
  if (segEnd >= 0) {
    // The surah recording ran out during its last ayah.
    timedSegmentDone();
    return;
  }
  const st = player.get();
  const cfg = settings.get();
  const gap = st.memorize && st.ayah !== 0 ? cfg.gap : 0;
  const ms = gap === -1 ? ((audio.duration || 3) * 1000) / (cfg.rate || 1) + 500 : gap * 1000;
  if (ms > 0) {
    startGap(ms);
  } else {
    advance();
  }
});

settings.subscribe(() => {
  if (!inGap) audio.playbackRate = settings.get().rate;
});

// When the reciter changes while something is playing, restart the current ayah with the new voice.
let lastReciter = settings.get().reciter;
settings.subscribe(() => {
  const r = settings.get().reciter;
  if (r === lastReciter) return;
  lastReciter = r;
  const st = player.get();
  if (!st.active) return;
  if (st.status === 'paused') {
    audio.removeAttribute('src');
    timedSrc = '';
    segEnd = -1;
  } else {
    load(st.surah, st.ayah);
  }
});

// The radio borrows the lock screen buttons while it is the one playing.
let override: { toggle(): void; next(): void; prev(): void } | null = null;
export function setMediaOverride(o: typeof override) {
  override = o;
}

function updateMediaSession() {
  if (!('mediaSession' in navigator)) return;
  const st = player.get();
  const cfg = settings.get();
  const r = findReciter(cfg.reciter);
  navigator.mediaSession.metadata = new MediaMetadata({
    title: `${surahTitle(st.surah)}${st.ayah ? ` · ${st.ayah}` : ''}`,
    artist: cfg.lang === 'ar' ? r.ar : r.en,
    album: cfg.lang === 'ar' ? 'القرآن الكريم' : 'The Holy Quran',
    artwork: [{ src: new URL('./icons/icon-512.png', document.baseURI).href, sizes: '512x512', type: 'image/png' }],
  });
}

if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  const safe = (action: MediaSessionAction, fn: () => void) => {
    try {
      ms.setActionHandler(action, fn);
    } catch {
      /* action not supported on this device */
    }
  };
  safe('play', () => (override ? override.toggle() : player.get().status === 'paused' && toggle()));
  safe('pause', () => (override ? override.toggle() : player.get().status !== 'paused' && toggle()));
  safe('nexttrack', () => (override ? override.next() : skip(1)));
  safe('previoustrack', () => (override ? override.prev() : skip(-1)));
}
