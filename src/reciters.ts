export interface Reciter {
  id: string; // folder name on everyayah.com
  ar: string;
  en: string;
  style?: 'murattal' | 'mujawwad' | 'teacher';
  /**
   * Recitations that exist as one recording per surah (mp3quran.net). A timing file in
   * public/data says where every ayah starts, so they still play ayah by ayah.
   */
  timed?: { base: string; file: string };
}

// Every entry was checked against everyayah.com (first, last and long ayahs).
export const RECITERS: Reciter[] = [
  { id: 'Alafasy_128kbps', ar: 'مشاري راشد العفاسي', en: 'Mishary Rashid Alafasy' },
  {
    id: 'mq-luhaidan',
    ar: 'محمد اللحيدان',
    en: 'Muhammad Al-Luhaidan',
    timed: { base: 'https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/', file: 'timing-luhaidan.json' },
  },
  {
    id: 'mq-balushi',
    ar: 'هزاع البلوشي',
    en: 'Hazza Al-Balushi',
    timed: { base: 'https://cdn.mp3quran.net/audio/hazza-balushi/r1/', file: 'timing-balushi.json' },
  },
  { id: 'Husary_128kbps', ar: 'محمود خليل الحصري', en: 'Mahmoud Khalil Al-Husary' },
  { id: 'Husary_Muallim_128kbps', ar: 'محمود خليل الحصري', en: 'Mahmoud Khalil Al-Husary', style: 'teacher' },
  { id: 'Husary_128kbps_Mujawwad', ar: 'محمود خليل الحصري', en: 'Mahmoud Khalil Al-Husary', style: 'mujawwad' },
  { id: 'Minshawy_Murattal_128kbps', ar: 'محمد صديق المنشاوي', en: 'Mohamed Siddiq Al-Minshawi' },
  { id: 'Minshawy_Teacher_128kbps', ar: 'محمد صديق المنشاوي', en: 'Mohamed Siddiq Al-Minshawi', style: 'teacher' },
  { id: 'Minshawy_Mujawwad_192kbps', ar: 'محمد صديق المنشاوي', en: 'Mohamed Siddiq Al-Minshawi', style: 'mujawwad' },
  { id: 'Abdul_Basit_Murattal_192kbps', ar: 'عبد الباسط عبد الصمد', en: 'Abdul Basit Abdus Samad' },
  { id: 'Abdul_Basit_Mujawwad_128kbps', ar: 'عبد الباسط عبد الصمد', en: 'Abdul Basit Abdus Samad', style: 'mujawwad' },
  { id: 'Abdurrahmaan_As-Sudais_192kbps', ar: 'عبد الرحمن السديس', en: 'Abdurrahman As-Sudais' },
  { id: 'Saood_ash-Shuraym_128kbps', ar: 'سعود الشريم', en: 'Saud Ash-Shuraim' },
  { id: 'MaherAlMuaiqly128kbps', ar: 'ماهر المعيقلي', en: 'Maher Al-Muaiqly' },
  { id: 'Ghamadi_40kbps', ar: 'سعد الغامدي', en: 'Saad Al-Ghamdi' },
  { id: 'Abu_Bakr_Ash-Shaatree_128kbps', ar: 'أبو بكر الشاطري', en: 'Abu Bakr Ash-Shatri' },
  { id: 'Hudhaify_128kbps', ar: 'علي الحذيفي', en: 'Ali Al-Hudhaify' },
  { id: 'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net', ar: 'أحمد بن علي العجمي', en: 'Ahmed Al-Ajmi' },
  { id: 'Muhammad_Ayyoub_128kbps', ar: 'محمد أيوب', en: 'Muhammad Ayyub' },
  { id: 'Muhammad_Jibreel_128kbps', ar: 'محمد جبريل', en: 'Muhammad Jibreel' },
  { id: 'Yasser_Ad-Dussary_128kbps', ar: 'ياسر الدوسري', en: 'Yasser Ad-Dossari' },
  { id: 'Nasser_Alqatami_128kbps', ar: 'ناصر القطامي', en: 'Nasser Al-Qatami' },
  { id: 'Hani_Rifai_192kbps', ar: 'هاني الرفاعي', en: 'Hani Ar-Rifai' },
  { id: 'Abdullah_Basfar_192kbps', ar: 'عبد الله بصفر', en: 'Abdullah Basfar' },
  { id: 'Abdullaah_3awwaad_Al-Juhaynee_128kbps', ar: 'عبد الله عواد الجهني', en: 'Abdullah Awad Al-Juhany' },
  { id: 'Salah_Al_Budair_128kbps', ar: 'صلاح البدير', en: 'Salah Al-Budair' },
  { id: 'Muhsin_Al_Qasim_192kbps', ar: 'محسن القاسم', en: 'Muhsin Al-Qasim' },
  { id: 'Ali_Jaber_64kbps', ar: 'علي جابر', en: 'Ali Jaber' },
  { id: 'Fares_Abbad_64kbps', ar: 'فارس عباد', en: 'Fares Abbad' },
  { id: 'Khaalid_Abdullaah_al-Qahtaanee_192kbps', ar: 'خالد القحطاني', en: 'Khalid Al-Qahtani' },
  { id: 'Mohammad_al_Tablaway_128kbps', ar: 'محمد محمود الطبلاوي', en: 'Mohammad Al-Tablawi' },
  { id: 'Mustafa_Ismail_48kbps', ar: 'مصطفى إسماعيل', en: 'Mustafa Ismail' },
  { id: 'mahmoud_ali_al_banna_32kbps', ar: 'محمود علي البنا', en: 'Mahmoud Ali Al-Banna' },
  { id: 'Ahmed_Neana_128kbps', ar: 'أحمد نعينع', en: 'Ahmed Neana' },
  { id: 'Ali_Hajjaj_AlSuesy_128kbps', ar: 'علي حجاج السويسي', en: 'Ali Hajjaj Al-Suesy' },
  { id: 'Ayman_Sowaid_64kbps', ar: 'أيمن سويد', en: 'Ayman Sowaid' },
  { id: 'Ibrahim_Akhdar_32kbps', ar: 'إبراهيم الأخضر', en: 'Ibrahim Al-Akhdar' },
  { id: 'Abdullah_Matroud_128kbps', ar: 'عبد الله مطرود', en: 'Abdullah Matroud' },
  { id: 'Akram_AlAlaqimy_128kbps', ar: 'أكرم العلاقمي', en: 'Akram Al-Alaqimy' },
  { id: 'Salaah_AbdulRahman_Bukhatir_128kbps', ar: 'صلاح بوخاطر', en: 'Salah Bukhatir' },
  { id: 'khalefa_al_tunaiji_64kbps', ar: 'خليفة الطنيجي', en: 'Khalifa Al-Tunaiji' },
  { id: 'Yaser_Salamah_128kbps', ar: 'ياسر سلامة', en: 'Yaser Salamah' },
  { id: 'Sahl_Yassin_128kbps', ar: 'سهل ياسين', en: 'Sahl Yassin' },
  { id: 'Nabil_Rifa3i_48kbps', ar: 'نبيل الرفاعي', en: 'Nabil Ar-Rifai' },
  { id: 'aziz_alili_128kbps', ar: 'عزيز عليلي', en: 'Aziz Alili' },
  { id: 'Muhammad_AbdulKareem_128kbps', ar: 'محمد عبد الكريم', en: 'Muhammad Abdul Kareem' },
  { id: 'Parhizgar_48kbps', ar: 'شهريار پرهيزگار', en: 'Shahriar Parhizgar' },
  { id: 'Karim_Mansoori_40kbps', ar: 'كريم منصوري', en: 'Karim Mansoori' },
];

const pad = (n: number) => String(n).padStart(3, '0');

export function ayahUrl(reciter: string, surah: number, ayah: number): string {
  return `https://everyayah.com/data/${reciter}/${pad(surah)}${pad(ayah)}.mp3`;
}

export const surahUrl = (r: Reciter, surah: number) => `${r.timed!.base}${pad(surah)}.mp3`;

/** Used when a recitation does not include the requested surah. */
export const FALLBACK_RECITER = 'Alafasy_128kbps';

export function findReciter(id: string): Reciter {
  return RECITERS.find((r) => r.id === id) ?? RECITERS[0];
}
