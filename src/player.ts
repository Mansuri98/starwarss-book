import { Store, settings } from './store';
import { ayahUrl, findReciter } from './reciters';
import { hasBasmala } from './data';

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

function urlFor(surah: number, ayah: number) {
  const r = settings.get().reciter;
  // The basmala is taken from the first ayah of Al-Fatihah by the same reciter.
  return ayah === 0 ? ayahUrl(r, 1, 1) : ayahUrl(r, surah, ayah);
}

function load(surah: number, ayah: number) {
  clearTimeout(gapTimer);
  pendingAdvance = false;
  player.set({ surah, ayah, status: 'loading', error: false, active: true });
  audio.src = urlFor(surah, ayah);
  audio.playbackRate = settings.get().rate;
  audio.play().catch((e: unknown) => {
    // AbortError happens when a new ayah is requested before this one started. That is fine.
    if ((e as { name?: string })?.name !== 'AbortError') {
      player.set({ status: 'paused', error: true });
    }
  });
  updateMediaSession();
  const nxt = peekNext();
  if (nxt) preloader.src = urlFor(nxt[0], nxt[1]);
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
    clearTimeout(gapTimer);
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
  clearTimeout(gapTimer);
  pendingAdvance = false;
  audio.pause();
  audio.removeAttribute('src');
  player.set({ active: false, status: 'idle', error: false, memorize: false });
}

export function skip(delta: 1 | -1) {
  const st = player.get();
  if (!st.active) return;
  let a = Math.max(st.ayah, 1) + delta;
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

audio.addEventListener('playing', () => player.set({ status: 'playing', error: false }));
audio.addEventListener('waiting', () => {
  if (player.get().status === 'playing') player.set({ status: 'loading' });
});
audio.addEventListener('pause', () => {
  // Paused from outside the app (lock screen, headphones).
  const st = player.get();
  if (!audio.ended && (st.status === 'playing' || st.status === 'loading') && audio.currentTime > 0) {
    player.set({ status: 'paused' });
  }
});
audio.addEventListener('play', () => {
  if (player.get().status === 'paused') player.set({ status: 'loading' });
});
audio.addEventListener('error', () => {
  if (player.get().active && audio.getAttribute('src')) player.set({ status: 'paused', error: true });
});
audio.addEventListener('ended', () => {
  const st = player.get();
  const cfg = settings.get();
  const gap = st.memorize && st.ayah !== 0 ? cfg.gap : 0;
  const ms = gap === -1 ? ((audio.duration || 3) * 1000) / (cfg.rate || 1) + 500 : gap * 1000;
  if (ms > 0) {
    player.set({ status: 'gap' });
    gapTimer = setTimeout(advance, ms);
  } else {
    advance();
  }
});

settings.subscribe(() => {
  audio.playbackRate = settings.get().rate;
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
  } else {
    load(st.surah, st.ayah);
  }
});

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
  safe('play', () => player.get().status === 'paused' && toggle());
  safe('pause', () => player.get().status !== 'paused' && toggle());
  safe('nexttrack', () => skip(1));
  safe('previoustrack', () => skip(-1));
}
