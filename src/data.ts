export interface Surah {
  id: number;
  name: string;
  en: string;
  meaning: string;
  type: 'meccan' | 'medinan';
  n: number;
  page: number;
}

export interface Quran {
  surahs: Surah[];
  verses: string[][];
  juz: [number, number][];
  pages: [number, number][];
  sajda: string[];
}

const cache = new Map<string, Promise<unknown>>();

function load<T>(file: string): Promise<T> {
  let p = cache.get(file);
  if (!p) {
    p = fetch(`./data/${file}`).then((r) => {
      if (!r.ok) throw new Error(`Could not load ${file}`);
      return r.json();
    });
    p.catch(() => cache.delete(file));
    cache.set(file, p);
  }
  return p as Promise<T>;
}

export const loadQuran = () => load<Quran>('quran.json');
export const loadTranslation = (lang: string) => load<string[][]>(`tr-${lang}.json`);
export const loadTafsir = () => load<string[][]>('tafsir.json');
/** Ayah start times (ms) per surah for a recitation stored as whole surahs: [basmala, ayah 1, ..., end]. */
export const loadTiming = (file: string) => load<Record<string, number[]>>(file);
export const loadTranslit = () => load<string[][]>('translit.json');

export const TRANSLATIONS: { id: string; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'fr', label: 'Français' },
  { id: 'es', label: 'Español' },
  { id: 'tr', label: 'Türkçe' },
  { id: 'id', label: 'Bahasa Indonesia' },
  { id: 'ur', label: 'اردو' },
  { id: 'bn', label: 'বাংলা' },
  { id: 'ru', label: 'Русский' },
  { id: 'sv', label: 'Svenska' },
  { id: 'zh', label: '中文' },
];

export const BASMALA = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
export const hasBasmala = (surah: number) => surah !== 1 && surah !== 9;

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const arNum = (n: number) => String(n).replace(/\d/g, (d) => AR_DIGITS[+d]);

// --- Search ---------------------------------------------------------------

const MARKS = /[ؐ-ًؚ-ٟۖ-ۭـ\u08F0-\u08F2]/g;

function fold(s: string, dagger: string): string {
  return s
    .replace(/ٰ/g, dagger)
    .replace(MARKS, '')
    .replace(/[ٱأإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

export const normalizeArabic = (s: string) => fold(s, '').replace(/\s+/g, ' ').trim();

let index: { a: string; b: string }[][] | null = null;

export interface Hit {
  s: number;
  a: number;
}

// Uthmani spelling writes some long vowels as a small "dagger alef". Each ayah is indexed twice
// (dagger alef dropped, and dagger alef as a full alef) so everyday spellings still find a match.
export function searchArabic(q: Quran, query: string, limit = 60): Hit[] {
  const needle = normalizeArabic(query);
  if (needle.length < 2) return [];
  if (!index) index = q.verses.map((vs) => vs.map((v) => ({ a: fold(v, ''), b: fold(v, 'ا') })));
  const hits: Hit[] = [];
  for (let s = 0; s < index.length && hits.length < limit; s++) {
    for (let a = 0; a < index[s].length && hits.length < limit; a++) {
      const e = index[s][a];
      if (e.a.includes(needle) || e.b.includes(needle)) hits.push({ s: s + 1, a: a + 1 });
    }
  }
  return hits;
}

export function searchTranslation(tr: string[][], query: string, limit = 60): Hit[] {
  const needle = query.trim().toLowerCase();
  if (needle.length < 3) return [];
  const hits: Hit[] = [];
  for (let s = 0; s < tr.length && hits.length < limit; s++) {
    for (let a = 0; a < tr[s].length && hits.length < limit; a++) {
      if (tr[s][a].toLowerCase().includes(needle)) hits.push({ s: s + 1, a: a + 1 });
    }
  }
  return hits;
}

/** Which part (juz or page, 1 based) of a list of start positions holds the ayah. */
function partOf(starts: [number, number][], s: number, a: number): number {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    const [ms, ma] = starts[mid];
    if (s > ms || (s === ms && a >= ma)) lo = mid;
    else hi = mid - 1;
  }
  return lo + 1;
}
export const juzOf = (q: Quran, s: number, a: number) => partOf(q.juz, s, a);
export const pageOf = (q: Quran, s: number, a: number) => partOf(q.pages, s, a);

/** Western digits for Arabic-Indic and Persian ones, so typed numbers are understood. */
export const westernDigits = (s: string) =>
  s.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
