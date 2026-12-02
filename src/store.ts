import { useSyncExternalStore } from 'react';

// A very small observable store, with optional persistence in localStorage.
export class Store<T extends object> {
  private listeners = new Set<() => void>();
  private state: T;
  constructor(initial: T, private key?: string) {
    let saved: Partial<T> = {};
    if (key) {
      try {
        saved = JSON.parse(localStorage.getItem(key) || '{}');
      } catch {
        saved = {};
      }
    }
    this.state = { ...initial, ...saved };
  }
  get = () => this.state;
  set = (patch: Partial<T>) => {
    this.state = { ...this.state, ...patch };
    if (this.key) {
      try {
        localStorage.setItem(this.key, JSON.stringify(this.state));
      } catch {
        /* storage full or blocked: keep working in memory */
      }
    }
    this.listeners.forEach((l) => l());
  };
  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
}

export function useStore<T extends object>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get);
}

export type Theme = 'auto' | 'light' | 'sepia' | 'dark';
export type Lang = 'ar' | 'en';

export interface Settings {
  lang: Lang;
  theme: Theme;
  fontSize: number; // px for Quran text
  font: string; // Quran text font, see FONTS
  titleFont: string; // font for surah names and headings, see TITLE_FONTS
  view: 'list' | 'page';
  trLang: string; // '' means no translation
  translit: boolean;
  reciter: string;
  rate: number;
  ayahRepeat: number; // 0 means endless
  rangeRepeat: number; // 0 means endless
  gap: number; // seconds of silence after each ayah, -1 means as long as the ayah
  autoNext: boolean;
  favReciters: string[];
  hintSeen: boolean;
  radioStation: string;
  radioRandom: boolean;
}

const browserArabic = typeof navigator !== 'undefined' && /^ar/i.test(navigator.language || '');

export const settings = new Store<Settings>(
  {
    lang: browserArabic ? 'ar' : 'en',
    theme: 'auto',
    fontSize: 30,
    font: 'amiri',
    titleFont: 'ruqaa',
    view: 'list',
    trLang: browserArabic ? '' : 'en',
    translit: false,
    reciter: 'Alafasy_128kbps',
    rate: 1,
    ayahRepeat: 3,
    rangeRepeat: 1,
    gap: 0,
    autoNext: true,
    favReciters: [],
    hintSeen: false,
    radioStation: '',
    radioRandom: true,
  },
  'ebtihal.settings',
);

export interface Bookmark {
  s: number;
  a: number;
  t: number;
}

/** Result of the latest recitation checks for one ayah. Key is "surah:ayah". */
export interface AyahScore {
  last: number; // percent of words correct in the latest attempt
  best: number;
  n: number; // number of attempts
  t: number; // time of the latest attempt
}

export interface Library {
  bookmarks: Bookmark[];
  last: { s: number; a: number } | null;
  scores: Record<string, AyahScore>;
  streak: { day: string; n: number };
  /** Where reading stopped in each surah. */
  pos: Record<number, number>;
  opens: Record<string, number>; // how often each surah was opened
}

export const library = new Store<Library>({ bookmarks: [], last: null, scores: {}, opens: {}, streak: { day: '', n: 0 }, pos: {} }, 'ebtihal.library');

export function recordScores(surah: number, results: { ayah: number; percent: number }[]) {
  const scores = { ...library.get().scores };
  for (const r of results) {
    const key = `${surah}:${r.ayah}`;
    const old = scores[key];
    scores[key] = { last: r.percent, best: Math.max(old?.best ?? 0, r.percent), n: (old?.n ?? 0) + 1, t: Date.now() };
  }
  library.set({ scores });
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** Counts consecutive days with reading. A missed day starts again from one. */
export function nextStreak(old: { day: string; n: number } | undefined, now: Date) {
  const today = dayKey(now);
  if (old?.day === today) return old;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  return { day: today, n: old?.day === dayKey(yesterday) ? old.n + 1 : 1 };
}

/** The streak as it stands today: zero once a day has been missed. */
export function currentStreak(s: { day: string; n: number } | undefined, now = new Date()) {
  if (!s) return 0;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  return s.day === dayKey(now) || s.day === dayKey(yesterday) ? s.n : 0;
}

export function countOpen(surah: number) {
  const opens = { ...library.get().opens };
  opens[surah] = (opens[surah] ?? 0) + 1;
  library.set({ opens, streak: nextStreak(library.get().streak, new Date()) });
}

export function toggleFavReciter(id: string) {
  const fav = settings.get().favReciters;
  settings.set({ favReciters: fav.includes(id) ? fav.filter((x) => x !== id) : [...fav, id] });
}

export function toggleBookmark(s: number, a: number) {
  const { bookmarks } = library.get();
  const exists = bookmarks.some((b) => b.s === s && b.a === a);
  library.set({
    bookmarks: exists
      ? bookmarks.filter((b) => !(b.s === s && b.a === a))
      : [{ s, a, t: Date.now() }, ...bookmarks],
  });
}

export function setLastRead(s: number, a: number) {
  const last = library.get().last;
  if (last && last.s === s && last.a === a) return;
  library.set({ last: { s, a }, pos: { ...library.get().pos, [s]: a } });
}

export const FONTS: { id: string; family: string; ar: string; en: string }[] = [
  { id: 'amiri', family: "'Amiri Quran'", ar: 'أميري (نسخ مصحف بولاق)', en: 'Amiri Quran (classic Naskh)' },
  { id: 'scheherazade', family: "'Scheherazade New'", ar: 'شهرزاد (نسخ تقليدي)', en: 'Scheherazade (traditional Naskh)' },
  { id: 'lateef', family: "'Lateef'", ar: 'لطيف (نسخ ممدود)', en: 'Lateef (tall Naskh)' },
  { id: 'noto', family: "'Noto Naskh Arabic'", ar: 'نوتو نسخ (واضح للقراءة)', en: 'Noto Naskh (clear, modern)' },
];

export const TITLE_FONTS: { id: string; family: string; ar: string; en: string }[] = [
  { id: 'ruqaa', family: "'Aref Ruqaa'", ar: 'رقعة عثمانية', en: 'Ottoman Ruqaa' },
  { id: 'kufi', family: "'Reem Kufi'", ar: 'كوفي', en: 'Kufi' },
  { id: 'naskh', family: "'Amiri Quran'", ar: 'نسخ', en: 'Naskh' },
];
