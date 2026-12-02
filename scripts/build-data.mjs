// Generates the static data files in public/data from the quran-json and quran-meta packages.
// Run with: npm run data
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { JuzList, PageList, SajdaList, findPage, findSurahAyahByAyahId, findAyahIdBySurah } from 'quran-meta/hafs';

const require = createRequire(import.meta.url);
const out = new URL('../public/data/', import.meta.url);
mkdirSync(out, { recursive: true });
const write = (name, data) => writeFileSync(new URL(name, out), JSON.stringify(data));

const ar = require('quran-json/dist/quran.json');
const en = require('quran-json/dist/quran_en.json');

if (ar.length !== 114) throw new Error('expected 114 surahs');
const total = ar.reduce((n, s) => n + s.verses.length, 0);
if (total !== 6236) throw new Error('expected 6236 ayahs, got ' + total);

// Juz start positions as [surah, ayah]
const juz = [];
for (let j = 1; j <= 30; j++) juz.push(findSurahAyahByAyahId(JuzList[j]));

// Mushaf page start positions (Madina mushaf, 604 pages) as [surah, ayah]
const pages = [];
for (let p = 1; p <= 604; p++) pages.push(findSurahAyahByAyahId(PageList[p]));

// Sajda ayahs as "surah:ayah"
const sajda = SajdaList.filter((x) => x > 0).map((id) => findSurahAyahByAyahId(id).join(':'));
if (sajda.length !== 15) throw new Error('expected 15 sajdas, got ' + sajda.length);

// The source text follows the King Fahd Complex font encoding, where three codes stand for the
// "open" tanween shapes. Standard Unicode fonts draw other marks (or an empty box) for those codes,
// so they are mapped to the proper Unicode open tanween marks. A stray thin space inside one word
// is removed so the word stays whole.
const standardMarks = (t) =>
  t.replace(/\u0657/g, '\u08F0').replace(/\u065E/g, '\u08F1').replace(/\u0656/g, '\u08F2').replace(/\u2009/g, '');

write('quran.json', {
  surahs: ar.map((s, i) => ({
    id: s.id,
    name: s.name,
    en: s.transliteration,
    meaning: en[i].translation,
    type: s.type,
    n: s.total_verses,
    page: findPage(s.id, 1),
  })),
  verses: ar.map((s) => s.verses.map((v) => standardMarks(v.text))),
  juz,
  pages,
  sajda,
});
void findAyahIdBySurah;

const langs = ['en', 'fr', 'es', 'tr', 'id', 'ur', 'bn', 'ru', 'sv', 'zh'];
for (const l of langs) {
  const t = require(`quran-json/dist/quran_${l}.json`);
  write(`tr-${l}.json`, t.map((s) => s.verses.map((v) => v.translation)));
}
const tl = require('quran-json/dist/quran_transliteration.json');
write('translit.json', tl.map((s) => s.verses.map((v) => v.transliteration)));
// Tafsir Al Muyassar (King Fahd Quran Complex), one entry per ayah
const taf = require('@muslimjs/ar.muyassar/Data/ar.muyassar.json').surahs.map((s) => s.ayahs.map((a) => a.text.trim()));
if (taf.length !== 114 || taf.some((s, i) => s.length !== ar[i].verses.length)) throw new Error('tafsir does not match the ayah counts');
write('tafsir.json', taf);
console.log('data written:', total, 'ayahs,', juz.length, 'juz,', sajda.length, 'sajdas');
