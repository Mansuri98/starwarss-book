# Ebtihal · ابتهال

A free Quran app to read, listen and memorize. Named after my mother, Ebtihal.

## What it does

- **Read** the full Quran (114 surahs, 6236 ayahs, Uthmani script, Hafs) ayah by ayah or as a flowing page.
- **Listen** to 46 recitations (Alafasy, Al-Husary, Al-Minshawi, Abdul Basit, As-Sudais and many more), with the current ayah highlighted and followed on screen.
- **Memorize** with a repeat mode: choose a range of ayahs, how many times each ayah repeats, how many times the whole range repeats, a pause after each ayah to recite it yourself, and the speed.
- **Check my recitation**: recite an ayah or a passage and the app listens, then colors each word as correct, wrong, missed or unclear. The speech model runs on the device, so the voice recording never leaves the phone. It needs a one time model download of about 88 MB. It checks words, not tajweed rules, and only the Hafs reading.
- **Fonts**: four Quran fonts (Amiri Quran, Scheherazade, Lateef, Noto Naskh) and three heading styles (Ottoman Ruqaa, Kufi, Naskh). Text size is adjustable.
- **Translations** in 10 languages plus transliteration. App interface in Arabic and English.
- Search (surah names, Arabic text, translations, references like `2:255`, `page 50` or `juz 3`), mushaf page numbers, bookmarks, continue reading, juz index, light, paper and dark themes.
- **Tajweed guide**: common mistakes in Al-Fatihah, noon and mim rules, madd, qalqalah, heavy and light letters, stopping signs and the special Hafs words. Every example comes from the mushaf, can be heard in Al-Husary's teaching recitation and opens its ayah.
- **Quran Radio**: pick a reciter from about 235 (mp3quran.net) and listen without stopping, shuffled or starting from the surah you choose. It keeps playing with the screen locked and shows a small bar on the other screens. Extra reciters with their own list of recordings go in `public/data/radio-extra.json`; their audio files live in `public/media/`, which is not in git.
- **Tafsir Al Muyassar** for every ayah, one tap from the ayah menu.
- **Progress**: recitation check results are saved per ayah. Each surah shows how much of it is mastered, and the home screen lists the ayahs to review and the surahs opened most often.
- **Offline audio**: save a surah's recitation on the device and play it with no connection. Reading always works offline once opened.
- Sleep timer, favorite reciters, share an ayah, the screen stays awake while listening, and the theme follows the phone.

## Run it

```bash
npm install
npm run dev        # develop
npm run build      # production build in dist/
npm run deploy     # publish dist/ to GitHub Pages
```

## iPhone

Quick way: open the published site in Safari, tap Share, then "Add to Home Screen".

App Store way (needs a Mac with Xcode and an Apple Developer account):

```bash
npm run ios        # builds the web app and syncs it into the Xcode project
npx cap open ios   # opens ios/App in Xcode
```

In Xcode choose your team under Signing, then run on a device or archive for TestFlight.
The bundle id is `app.ebtihal.quran` (change it in `capacitor.config.json` and in Xcode if needed).

## Project layout

| Path | Purpose |
| --- | --- |
| `src/` | The app (React + TypeScript) |
| `src/player.ts` | Recitation and repeat engine |
| `src/reciters.ts` | Reciter list |
| `src/asr.ts`, `src/asr.worker.ts` | On device recitation checking |
| `public/data/` | Quran text, translations, transliteration (generated) |
| `scripts/build-data.mjs` | Regenerates `public/data` (`npm run data`) |
| `ios/` | Xcode project (Capacitor wrapper) |
| `icon-options/` | App icon drafts (the plum design in `your-designs/` is the one in use) |

## Credits

The app shows all of this on its own screen, Sources and licenses (`src/credits.ts`), linked from the home screen and the settings. Add an entry there with every new source.

- Quran text and translations: [quran-json](https://github.com/risan/quran-json) (CC BY-SA 4.0), Uthmani text from The Noble Quran Encyclopedia (quranenc.com), transliteration from Tanzil.net.
- Tafsir: Al Tafsir Al Muyassar, King Fahd Quran Complex, packaged by [muslim-js](https://github.com/muslim-js/muslimjs-ar.muyassar).
- Juz and sajda data: [quran-meta](https://github.com/quran-center/quran-meta) (MIT).
- Recitations: [everyayah.com](https://everyayah.com) and [mp3quran.net](https://mp3quran.net). The radio list is rebuilt with `npm run radio`.
- Recitation checking: [Tilawi FastConformer](https://huggingface.co/muhdur/tilawi-fastconformer-quran) model (CC BY 4.0, fine tuned from NVIDIA `stt_ar_fastconformer_hybrid_large_pcd_v1.0`) and [@tilawi/quran-asr](https://github.com/Tilawi/quran-asr) (MIT), run with ONNX Runtime Web.
- Fonts (SIL Open Font License): Amiri Quran, Scheherazade New, Lateef, Noto Naskh Arabic, Aref Ruqaa, Reem Kufi.
