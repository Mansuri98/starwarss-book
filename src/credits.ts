// Everything in the app that someone else made, with where it comes from and under which terms.
// Shown on the "Sources and licenses" screen. Keep it complete: add an entry with every new source.

export interface Credit {
  ar: string;
  en: string;
  /** Who made it and the terms, one line. */
  byAr: string;
  byEn: string;
  url?: string;
}
export interface CreditGroup {
  ar: string;
  en: string;
  items: Credit[];
}

const tr = (lang: string, langAr: string, by: string, byAr: string, url: string): Credit => ({
  ar: `الترجمة ${langAr}`,
  en: `${lang} translation`,
  byAr,
  byEn: by,
  url,
});

export const CREDITS: CreditGroup[] = [
  {
    ar: 'نص القرآن الكريم والتفسير',
    en: 'Quran text and tafsir',
    items: [
      {
        ar: 'النص العثماني برواية حفص عن عاصم',
        en: 'Uthmani text, Hafs from Asim',
        byAr: 'موسوعة القرآن الكريم (quranenc.com)، عن مجمع الملك فهد لطباعة المصحف الشريف. لم يُغيَّر النص.',
        byEn: 'The Noble Quran Encyclopedia (quranenc.com), from the King Fahd Complex for the Printing of the Holy Quran. The text is not changed.',
        url: 'https://quranenc.com',
      },
      {
        ar: 'التفسير الميسر',
        en: 'Al Tafsir Al Muyassar',
        byAr: 'نخبة من العلماء، مجمع الملك فهد لطباعة المصحف الشريف. الحزمة البرمجية muslim-js (رخصة MIT).',
        byEn: 'A group of scholars, King Fahd Complex for the Printing of the Holy Quran. Packaged by muslim-js (MIT).',
        url: 'https://github.com/muslim-js/muslimjs-ar.muyassar',
      },
      {
        ar: 'تجميع النص والترجمات',
        en: 'Text and translation collection',
        byAr: 'مشروع quran-json لريسان باجا برادانا، رخصة CC BY-SA 4.0.',
        byEn: 'quran-json by Risan Bagja Pradana, CC BY-SA 4.0.',
        url: 'https://github.com/risan/quran-json',
      },
      {
        ar: 'بيانات الأجزاء والصفحات والسجدات',
        en: 'Juz, page and sajda data',
        byAr: 'مشروع quran-meta، رخصة MIT.',
        byEn: 'quran-meta, MIT.',
        url: 'https://github.com/quran-center/quran-meta',
      },
    ],
  },
  {
    ar: 'الترجمات',
    en: 'Translations',
    items: [
      tr('English', 'الإنجليزية', 'Saheeh International (Umm Muhammad), via Tanzil.net.', 'صحيح إنترناشونال (أم محمد)، عن موقع تنزيل.', 'https://tanzil.net/trans/'),
      tr('French', 'الفرنسية', 'Muhammad Hamidullah, via Tanzil.net.', 'محمد حميد الله، عن موقع تنزيل.', 'https://tanzil.net/trans/'),
      tr('Spanish', 'الإسبانية', 'Muhammad Isa García, via Tanzil.net.', 'محمد عيسى غارسيا، عن موقع تنزيل.', 'https://tanzil.net/trans/'),
      tr('Turkish', 'التركية', 'Diyanet İşleri (Turkish Directorate of Religious Affairs), via Tanzil.net.', 'رئاسة الشؤون الدينية التركية، عن موقع تنزيل.', 'https://tanzil.net/trans/'),
      tr('Indonesian', 'الإندونيسية', 'Indonesian Ministry of Religious Affairs, via quranenc.com.', 'وزارة الشؤون الدينية الإندونيسية، عن موسوعة القرآن الكريم.', 'https://quranenc.com'),
      tr('Urdu', 'الأردية', "Abul A'la Maududi, via Tanzil.net.", 'أبو الأعلى المودودي، عن موقع تنزيل.', 'https://tanzil.net/trans/'),
      tr('Bengali', 'البنغالية', 'Muhiuddin Khan, via Tanzil.net.', 'محيي الدين خان، عن موقع تنزيل.', 'https://tanzil.net/trans/'),
      tr('Russian', 'الروسية', 'Elmir Kuliev, via Tanzil.net.', 'إلمير قولييف، عن موقع تنزيل.', 'https://tanzil.net/trans/'),
      tr('Swedish', 'السويدية', 'Knut Bernström, via Tanzil.net.', 'كنوت برنستروم، عن موقع تنزيل.', 'https://tanzil.net/trans/'),
      tr('Chinese', 'الصينية', 'Muhammad Makin, via quranenc.com.', 'محمد مكين، عن موسوعة القرآن الكريم.', 'https://quranenc.com'),
      {
        ar: 'النطق بالحروف اللاتينية',
        en: 'Transliteration',
        byAr: 'موقع تنزيل (Tanzil.net).',
        byEn: 'Tanzil.net.',
        url: 'https://tanzil.net/trans/en.transliteration',
      },
    ],
  },
  {
    ar: 'التلاوات',
    en: 'Recitations',
    items: [
      {
        ar: 'التلاوات آيةً آية',
        en: 'Ayah by ayah recitations',
        byAr: 'موقع everyayah.com. تُبث من الموقع مباشرة، والحقوق لأصحابها من القراء والجهات الناشرة.',
        byEn: 'everyayah.com. Streamed from the site. All rights stay with the reciters and their publishers.',
        url: 'https://everyayah.com',
      },
      {
        ar: 'إذاعة القرآن وتلاوات اللحيدان والبلوشي',
        en: 'Quran Radio, Al-Luhaidan and Al-Balushi',
        byAr: 'المكتبة الصوتية للقرآن الكريم mp3quran.net. تُبث من الموقع مباشرة، والحقوق لأصحابها.',
        byEn: 'The Quran audio library mp3quran.net. Streamed from the site. All rights stay with their owners.',
        url: 'https://mp3quran.net',
      },
      {
        ar: 'تلاوات عمير شميم',
        en: 'Umair Shamim recitations',
        byAr: 'القارئ عمير شميم، عن موقع مداد (midad.com). الحقوق للقارئ.',
        byEn: 'The reciter Umair Shamim, from midad.com. All rights stay with the reciter.',
        url: 'https://midad.com',
      },
    ],
  },
  {
    ar: 'اختبار التلاوة',
    en: 'Recitation check',
    items: [
      {
        ar: 'نموذج الاستماع Tilawi FastConformer',
        en: 'Tilawi FastConformer listening model',
        byAr: 'muhdur، رخصة CC BY 4.0. مبني على نموذج NVIDIA للعربية stt_ar_fastconformer_hybrid_large_pcd_v1.0 (رخصة CC BY 4.0).',
        byEn: 'By muhdur, CC BY 4.0. Fine tuned from the NVIDIA Arabic model stt_ar_fastconformer_hybrid_large_pcd_v1.0 (CC BY 4.0).',
        url: 'https://huggingface.co/muhdur/tilawi-fastconformer-quran',
      },
      {
        ar: 'مكتبة @tilawi/quran-asr و ONNX Runtime Web',
        en: '@tilawi/quran-asr and ONNX Runtime Web',
        byAr: 'Tilawi و Microsoft، رخصة MIT.',
        byEn: 'Tilawi and Microsoft, MIT.',
        url: 'https://github.com/Tilawi/quran-asr',
      },
    ],
  },
  {
    ar: 'الخطوط',
    en: 'Fonts',
    items: [
      { ar: 'أميري للقرآن', en: 'Amiri Quran', byAr: 'خالد حسني، رخصة SIL Open Font License 1.1.', byEn: 'Khaled Hosny, SIL Open Font License 1.1.', url: 'https://github.com/aliftype/amiri' },
      { ar: 'شهرزاد ولطيف', en: 'Scheherazade New and Lateef', byAr: 'SIL International، رخصة SIL Open Font License 1.1.', byEn: 'SIL International, SIL Open Font License 1.1.', url: 'https://software.sil.org/arabicfonts/' },
      { ar: 'نوتو نسخ العربي', en: 'Noto Naskh Arabic', byAr: 'Google، رخصة SIL Open Font License 1.1.', byEn: 'Google, SIL Open Font License 1.1.', url: 'https://fonts.google.com/noto' },
      { ar: 'عارف رقعة', en: 'Aref Ruqaa', byAr: 'عبد الله عارف وخالد حسني، رخصة SIL Open Font License 1.1.', byEn: 'Abdullah Aref and Khaled Hosny, SIL Open Font License 1.1.', url: 'https://github.com/aliftype/aref-ruqaa' },
      { ar: 'ريم كوفي', en: 'Reem Kufi', byAr: 'خالد حسني، رخصة SIL Open Font License 1.1.', byEn: 'Khaled Hosny, SIL Open Font License 1.1.', url: 'https://github.com/aliftype/reem-kufi' },
    ],
  },
  {
    ar: 'البرمجيات',
    en: 'Software',
    items: [
      { ar: 'React', en: 'React', byAr: 'Meta، رخصة MIT.', byEn: 'Meta, MIT.', url: 'https://react.dev' },
      { ar: 'Capacitor', en: 'Capacitor', byAr: 'Ionic، رخصة MIT.', byEn: 'Ionic, MIT.', url: 'https://capacitorjs.com' },
      { ar: 'Vite و TypeScript و Fontsource', en: 'Vite, TypeScript and Fontsource', byAr: 'رخص MIT و Apache 2.0.', byEn: 'MIT and Apache 2.0.' },
    ],
  },
];
