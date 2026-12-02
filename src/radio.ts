// Quran radio: whole recordings, one after another, from a chosen reciter.
// Surah recordings come from mp3quran.net. A few reciters have their own track lists.
import { Store, settings } from './store';
import { player, setMediaOverride, stop as stopPlayer } from './player';

export interface Track {
  title: string; // shown when the track is not simply a surah
  src: string;
  surah?: number;
  /** An excerpt of the surah, not all of it. A number above 0 tells several excerpts apart. */
  part?: number;
}

export interface Station {
  id: string;
  ar: string;
  en: string;
  style?: 'mujawwad' | 'teacher';
  /** Folder with one recording per surah, named 001.mp3 to 114.mp3. */
  base?: string;
  /** Surahs that exist in the folder. All 114 when left out. */
  surahs?: number[];
  /** Used instead of base for reciters with their own list of recordings. */
  tracks?: Track[];
}

let stationsPromise: Promise<Station[]> | null = null;
export function loadStations(): Promise<Station[]> {
  if (!stationsPromise) {
    const get = (f: string) => fetch(`./data/${f}`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(f))));
    stationsPromise = Promise.all([get('radio.json'), get('radio-extra.json').catch(() => [])]).then(
      ([main, extra]: [Station[], Station[]]) => [...extra, ...main],
    );
    stationsPromise.catch(() => (stationsPromise = null));
  }
  return stationsPromise;
}

const pad = (n: number) => String(n).padStart(3, '0');

/** Everything a station can play, in order. */
export function tracksOf(s: Station): Track[] {
  if (s.tracks) return s.tracks;
  const list = s.surahs ?? Array.from({ length: 114 }, (_, i) => i + 1);
  return list.map((n) => ({ title: '', src: `${s.base}${pad(n)}.mp3`, surah: n }));
}

export interface RadioState {
  active: boolean;
  status: 'loading' | 'playing' | 'paused';
  station: Station | null;
  index: number; // position in tracksOf(station)
  error: boolean;
}

export const radio = new Store<RadioState>({ active: false, status: 'paused', station: null, index: 0, error: false });

const audio = new Audio();
audio.preload = 'auto';
let surahName: (n: number) => string = (n) => String(n);
export function configureRadio(name: (n: number) => string) {
  surahName = name;
}

export function trackTitle(t: Track): string {
  if (t.title || !t.surah) return t.title;
  const name = surahName(t.surah);
  if (t.part === undefined) return name;
  const from = settings.get().lang === 'ar' ? `ما تيسر من ${name}` : `From ${name}`;
  const ar = settings.get().lang === 'ar';
  return t.part ? `${from} (${ar ? '٠١٢٣٤٥٦٧٨٩'[t.part] : t.part})` : from;
}

function playIndex(station: Station, index: number) {
  const list = tracksOf(station);
  const i = ((index % list.length) + list.length) % list.length;
  stopPlayer();
  radio.set({ active: true, status: 'loading', station, index: i, error: false });
  audio.src = list[i].src;
  audio.play().catch((e: { name?: string }) => {
    if (e?.name !== 'AbortError') radio.set({ status: 'paused', error: true });
  });
  setMediaOverride({ toggle: toggleRadio, next: nextTrack, prev: () => playIndex(station, radio.get().index - 1) });
  if ('mediaSession' in navigator) {
    const isAr = settings.get().lang === 'ar';
    navigator.mediaSession.metadata = new MediaMetadata({
      title: trackTitle(list[i]),
      artist: isAr ? station.ar : station.en,
      album: isAr ? 'إذاعة القرآن' : 'Quran Radio',
      artwork: [{ src: new URL('./icons/icon-512.png', document.baseURI).href, sizes: '512x512', type: 'image/png' }],
    });
  }
}

/** Starts a station. Without a track it begins at a random one, or at the first when shuffle is off. */
export function playStation(station: Station, index?: number) {
  const n = tracksOf(station).length;
  settings.set({ radioStation: station.id });
  playIndex(station, index ?? (settings.get().radioRandom ? Math.floor(Math.random() * n) : 0));
}

export function nextTrack() {
  const st = radio.get();
  if (!st.station) return;
  const n = tracksOf(st.station).length;
  if (settings.get().radioRandom && n > 1) {
    let i = st.index;
    while (i === st.index) i = Math.floor(Math.random() * n);
    playIndex(st.station, i);
  } else playIndex(st.station, st.index + 1);
}

export function toggleRadio() {
  const st = radio.get();
  if (!st.active || !st.station) return;
  if (st.status === 'paused') {
    if (st.error) playIndex(st.station, st.index);
    else audio.play().catch(() => radio.set({ status: 'paused', error: true }));
  } else {
    audio.pause();
    radio.set({ status: 'paused' });
  }
}

export function stopRadio() {
  if (!radio.get().active) return;
  audio.pause();
  audio.removeAttribute('src');
  radio.set({ active: false, status: 'paused', error: false });
  setMediaOverride(null);
}

audio.addEventListener('playing', () => radio.set({ status: 'playing', error: false }));
audio.addEventListener('waiting', () => radio.get().status === 'playing' && radio.set({ status: 'loading' }));
audio.addEventListener('pause', () => {
  if (!audio.ended && radio.get().status !== 'paused') radio.set({ status: 'paused' });
});
audio.addEventListener('ended', nextTrack);
audio.addEventListener('error', () => {
  if (radio.get().active && audio.getAttribute('src')) radio.set({ status: 'paused', error: true });
});

// The reader's player and the radio never sound together.
player.subscribe(() => {
  if (player.get().active) stopRadio();
});
