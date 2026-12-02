// Builds public/data/radio.json: the reciters of mp3quran.net that read Hafs, each with the
// address of their surah recordings. Needs a connection. Run with: npm run radio
// Behind a proxy, download the two lists first and pass the files:
//   node scripts/build-radio.mjs reciters-ar.json reciters-eng.json
import { readFileSync, writeFileSync } from 'node:fs';

const get = async (lang) => {
  const res = await fetch(`https://www.mp3quran.net/api/v3/reciters?language=${lang}`);
  if (!res.ok) throw new Error(`mp3quran ${res.status}`);
  return (await res.json()).reciters;
};
const [fileAr, fileEn] = process.argv.slice(2);
const read = (f) => JSON.parse(readFileSync(f, 'utf8')).reciters;
const [ar, en] = fileAr ? [read(fileAr), read(fileEn)] : await Promise.all([get('ar'), get('eng')]);
const english = new Map(en.map((r) => [r.id, r.name]));

// 11 murattal, 12 mujawwad, 13 teaching, 14 special recitation: all in the Hafs reading
const STYLE = { 11: '', 12: 'mujawwad', 13: 'teacher', 14: '' };
const list = [];
for (const r of ar) {
  for (const m of r.moshaf) {
    if (!(m.moshaf_type in STYLE) || !m.server.startsWith('https://')) continue;
    const surahs = m.surah_list.split(',').map(Number).filter(Boolean);
    if (surahs.length === 0) continue;
    list.push({
      id: `mq${m.id}`,
      ar: r.name.trim(),
      en: (english.get(r.id) ?? r.name).trim(),
      ...(STYLE[m.moshaf_type] ? { style: STYLE[m.moshaf_type] } : {}),
      base: m.server,
      ...(surahs.length < 114 ? { surahs } : {}),
    });
  }
}
list.sort((a, b) => a.ar.localeCompare(b.ar, 'ar'));
writeFileSync(new URL('../public/data/radio.json', import.meta.url), JSON.stringify(list));
console.log('radio reciters:', list.length);
