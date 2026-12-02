// A short tajweed guide for the Hafs reading, with examples taken from the mushaf.
// Every example names the ayah it comes from, so it can be heard and opened.

export interface Example {
  /** The word or phrase as written in the mushaf. */
  text: string;
  s: number;
  a: number;
  noteAr?: string;
  noteEn?: string;
}

export interface Rule {
  ar: string;
  en: string;
  bodyAr: string;
  bodyEn: string;
  examples: Example[];
}

export interface Chapter {
  id: string;
  ar: string;
  en: string;
  introAr?: string;
  introEn?: string;
  rules: Rule[];
}

export const TEACHER = 'Husary_Muallim_128kbps';

export const TAJWEED: Chapter[] = [
  {
    id: 'fatiha',
    ar: 'أخطاء شائعة في الفاتحة',
    en: 'Common mistakes in Al-Fatihah',
    introAr: 'الفاتحة ركن في كل ركعة، فالبدء بإتقانها أولى. هذه أكثر المواضع التي يقع فيها الخطأ.',
    introEn: 'Al-Fatihah is recited in every rakah, so it is the first thing to perfect. These are the places where mistakes happen most.',
    rules: [
      {
        ar: 'الشدّة على الياء في «إِيَّاكَ»',
        en: 'The doubled ya in "iyyaka"',
        bodyAr: 'تُنطق الياء مشددة واضحة. تخفيف الياء يغيّر المعنى، فيجب الانتباه لها في الموضعين.',
        bodyEn: 'The ya is doubled and must be held clearly. Reading it without the doubling changes the meaning. It comes twice in the ayah.',
        examples: [{ text: 'إِيَّاكَ نَعۡبُدُ وَإِيَّاكَ نَسۡتَعِينُ', s: 1, a: 5 }],
      },
      {
        ar: 'فتح التاء في «أَنۡعَمۡتَ»',
        en: 'The fatha on the ta of "an\'amta"',
        bodyAr: 'التاء مفتوحة: أنعمتَ. ضمّها أو كسرها يغيّر المعنى.',
        bodyEn: 'The ta carries a fatha: an\'amta. A damma or a kasra there changes who is meant.',
        examples: [{ text: 'أَنۡعَمۡتَ عَلَيۡهِمۡ', s: 1, a: 7 }],
      },
      {
        ar: 'الضاد في «ٱلضَّآلِّينَ» و«ٱلۡمَغۡضُوبِ»',
        en: 'The letter dad in "ad-dallin" and "al-maghdub"',
        bodyAr: 'الضاد تخرج من حافة اللسان مع الأضراس العليا، وهي مفخمة. لا تُنطق دالاً ولا ظاءً. ويُمدّ الألف بعدها ست حركات في «ٱلضَّآلِّينَ».',
        bodyEn: 'Dad comes from the side of the tongue against the upper molars and is a heavy letter. It is not a dal and not a dha. The alif after it in "ad-dallin" is held for six counts.',
        examples: [
          { text: 'غَيۡرِ ٱلۡمَغۡضُوبِ عَلَيۡهِمۡ وَلَا ٱلضَّآلِّينَ', s: 1, a: 7 },
        ],
      },
      {
        ar: 'الصاد والطاء في «ٱلصِّرَٰطَ»',
        en: 'The sad and the ta in "as-sirat"',
        bodyAr: 'الصاد والطاء حرفان مفخمان. لا تُنطق الصاد سيناً ولا الطاء تاءً.',
        bodyEn: 'Sad and the heavy ta are full, heavy letters. Do not let them turn into a sin and a light ta.',
        examples: [{ text: 'ٱهۡدِنَا ٱلصِّرَٰطَ ٱلۡمُسۡتَقِيمَ', s: 1, a: 6 }],
      },
      {
        ar: 'الحاء والعين والهاء',
        en: 'The letters ha, ayn and the soft ha',
        bodyAr: 'الحاء في «ٱلۡحَمۡدُ» و«ٱلرَّحِيمِ» تخرج من وسط الحلق ولا تُنطق هاءً. والعين في «نَعۡبُدُ» و«نَسۡتَعِينُ» لا تُنطق همزة.',
        bodyEn: 'The ha in "al-hamdu" and "ar-rahim" comes from the middle of the throat and is not the soft ha. The ayn in "na\'budu" and "nasta\'in" is not a hamza.',
        examples: [
          { text: 'ٱلۡحَمۡدُ لِلَّهِ رَبِّ ٱلۡعَٰلَمِينَ', s: 1, a: 2 },
          { text: 'ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ', s: 1, a: 3 },
        ],
      },
    ],
  },
  {
    id: 'pairs',
    ar: 'حروف يكثر الخلط بينها',
    en: 'Letters that are often confused',
    introAr: 'استمع إلى كل زوج وانتبه للفرق بين الحرفين، ثم ردّد بعد الشيخ.',
    introEn: 'Listen to each pair, notice the difference between the two letters, then repeat after the teacher.',
    rules: [
      {
        ar: 'الثاء والسين، والذال والزاي',
        en: 'Tha and sin, dhal and zay',
        bodyAr: 'الثاء والذال والظاء تخرج من طرف اللسان مع أطراف الثنايا العليا، فيظهر طرف اللسان قليلاً. أما السين والزاي فاللسان معهما خلف الأسنان.',
        bodyEn: 'Tha, dhal and dha are made with the tip of the tongue touching the edge of the upper front teeth, so the tip shows a little. With sin and zay the tongue stays behind the teeth.',
        examples: [
          { text: 'ثُمَّ', s: 102, a: 4, noteAr: 'ثاء', noteEn: 'tha' },
          { text: 'ٱلنَّاسِ', s: 114, a: 1, noteAr: 'سين', noteEn: 'sin' },
          { text: 'ٱلَّذِينَ', s: 1, a: 7, noteAr: 'ذال', noteEn: 'dhal' },
          { text: 'زُلۡزِلَتِ', s: 99, a: 1, noteAr: 'زاي', noteEn: 'zay' },
        ],
      },
      {
        ar: 'الضاد والظاء',
        en: 'Dad and dha',
        bodyAr: 'الضاد من حافة اللسان مع الأضراس ولا يخرج معها طرف اللسان. والظاء من طرف اللسان مع أطراف الثنايا العليا. وكلاهما مفخم.',
        bodyEn: 'Dad comes from the side of the tongue against the molars and the tip does not come out. Dha comes from the tip of the tongue at the edge of the upper front teeth. Both are heavy.',
        examples: [
          { text: 'وَلَا ٱلضَّآلِّينَ', s: 1, a: 7, noteAr: 'ضاد', noteEn: 'dad' },
          { text: 'ٱلظَّٰلِمِينَ', s: 2, a: 35, noteAr: 'ظاء', noteEn: 'dha' },
        ],
      },
      {
        ar: 'القاف والكاف',
        en: 'Qaf and kaf',
        bodyAr: 'القاف من أقصى اللسان مع ما فوقه من الحنك اللين، وهي مفخمة. والكاف أقرب إلى الفم قليلاً، وهي مرققة.',
        bodyEn: 'Qaf comes from the very back of the tongue against the soft palate and is heavy. Kaf is a little further forward and is light.',
        examples: [
          { text: 'قُلۡ', s: 112, a: 1, noteAr: 'قاف', noteEn: 'qaf' },
          { text: 'كُفُوًا', s: 112, a: 4, noteAr: 'كاف', noteEn: 'kaf' },
        ],
      },
      {
        ar: 'الحاء والهاء، والعين والهمزة',
        en: 'Ha and soft ha, ayn and hamza',
        bodyAr: 'الهمزة والهاء من أقصى الحلق، والعين والحاء من وسطه. الحاء فيها احتكاك واضح بلا صوت، والعين صوتها مجهور.',
        bodyEn: 'Hamza and the soft ha come from the deepest part of the throat. Ayn and ha come from its middle. Ha has clear friction with no voice, and ayn is voiced.',
        examples: [
          { text: 'ٱلۡحَمۡدُ', s: 1, a: 2, noteAr: 'حاء', noteEn: 'ha' },
          { text: 'ٱهۡدِنَا', s: 1, a: 6, noteAr: 'هاء', noteEn: 'soft ha' },
          { text: 'أَعُوذُ', s: 113, a: 1, noteAr: 'همزة ثم عين', noteEn: 'hamza then ayn' },
        ],
      },
      {
        ar: 'الصاد والسين، والطاء والتاء',
        en: 'Sad and sin, heavy ta and light ta',
        bodyAr: 'المخرج واحد في كل زوج، والفرق في التفخيم: الصاد والطاء مفخمتان، والسين والتاء مرققتان.',
        bodyEn: 'Each pair shares one place in the mouth. The difference is weight: sad and the heavy ta are full, sin and the light ta are thin.',
        examples: [
          { text: 'ٱلصَّمَدُ', s: 112, a: 2, noteAr: 'صاد', noteEn: 'sad' },
          { text: 'ٱلۡوَسۡوَاسِ', s: 114, a: 4, noteAr: 'سين', noteEn: 'sin' },
          { text: 'ٱلصِّرَٰطَ', s: 1, a: 6, noteAr: 'طاء', noteEn: 'heavy ta' },
          { text: 'تَبَّتۡ', s: 111, a: 1, noteAr: 'تاء', noteEn: 'light ta' },
        ],
      },
    ],
  },
  {
    id: 'noon',
    ar: 'النون الساكنة والتنوين',
    en: 'Noon sakinah and tanween',
    introAr: 'للنون الساكنة والتنوين أربعة أحكام بحسب الحرف الذي يأتي بعدهما.',
    introEn: 'A noon with sukun, or a tanween, is read in one of four ways depending on the letter that follows.',
    rules: [
      {
        ar: 'الإظهار',
        en: 'Izhar (clear)',
        bodyAr: 'قبل حروف الحلق الستة (ء هـ ع ح غ خ) تُنطق النون واضحة بلا غنة زائدة.',
        bodyEn: 'Before the six throat letters (hamza, ha, ayn, ha, ghayn, kha) the noon is pronounced clearly, with no extra nasal sound.',
        examples: [
          { text: 'أَنۡعَمۡتَ', s: 1, a: 7 },
          { text: 'عَذَابٌ أَلِيمُۢ', s: 2, a: 10 },
          { text: 'كُفُوًا أَحَدُۢ', s: 112, a: 4 },
        ],
      },
      {
        ar: 'الإدغام',
        en: 'Idgham (merging)',
        bodyAr: 'قبل حروف «يرملون» تُدغم النون في الحرف التالي. مع الياء والنون والميم والواو يكون الإدغام بغنة مقدار حركتين، ومع اللام والراء يكون بلا غنة.',
        bodyEn: 'Before the letters ya, ra, mim, lam, waw and nun, the noon merges into the next letter. With ya, nun, mim and waw the merge has a nasal sound of two counts. With lam and ra there is no nasal sound.',
        examples: [
          { text: 'مَن يَقُولُ', s: 2, a: 8, noteAr: 'بغنة', noteEn: 'with ghunnah' },
          { text: 'خَيۡرٗا يَرَهُۥ', s: 99, a: 7, noteAr: 'بغنة', noteEn: 'with ghunnah' },
          { text: 'هُدٗى لِّلۡمُتَّقِينَ', s: 2, a: 2, noteAr: 'بلا غنة', noteEn: 'no ghunnah' },
          { text: 'مِّن رَّبِّهِمۡ', s: 2, a: 5, noteAr: 'بلا غنة', noteEn: 'no ghunnah' },
        ],
      },
      {
        ar: 'الإقلاب',
        en: 'Iqlab (turning into mim)',
        bodyAr: 'قبل الباء تُقلب النون ميماً مخفاة مع غنة مقدار حركتين. وعلامتها في المصحف ميم صغيرة.',
        bodyEn: 'Before ba, the noon turns into a hidden mim with a nasal sound of two counts. The mushaf marks it with a small mim.',
        examples: [
          { text: 'مِنۢ بَعۡدِ', s: 2, a: 27 },
          { text: 'لَيُنۢبَذَنَّ', s: 104, a: 4 },
        ],
      },
      {
        ar: 'الإخفاء',
        en: 'Ikhfa (hiding)',
        bodyAr: 'قبل باقي الحروف الخمسة عشر تُخفى النون: صوت بين الإظهار والإدغام مع غنة مقدار حركتين، واللسان لا يلمس مخرج النون.',
        bodyEn: 'Before the remaining fifteen letters the noon is hidden: a sound between clear and merged, with a nasal sound of two counts, and the tongue does not touch the place of the noon.',
        examples: [
          { text: 'مِن قَبۡلِكَ', s: 2, a: 4 },
          { text: 'أَنتَ', s: 2, a: 32 },
          { text: 'مِن شَرِّ', s: 113, a: 2 },
        ],
      },
    ],
  },
  {
    id: 'meem',
    ar: 'الميم الساكنة والغنة',
    en: 'Mim sakinah and ghunnah',
    rules: [
      {
        ar: 'الإخفاء الشفوي',
        en: 'Hiding the mim',
        bodyAr: 'إذا جاءت الباء بعد الميم الساكنة تُخفى الميم مع غنة.',
        bodyEn: 'When ba follows a mim with sukun, the mim is hidden with a nasal sound.',
        examples: [{ text: 'تَرۡمِيهِم بِحِجَارَةٖ', s: 105, a: 4 }],
      },
      {
        ar: 'إدغام المثلين',
        en: 'Merging two mims',
        bodyAr: 'إذا جاءت ميم بعد الميم الساكنة تُدغمان في ميم واحدة مشددة مع غنة.',
        bodyEn: 'When a mim follows a mim with sukun, the two merge into one doubled mim with a nasal sound.',
        examples: [{ text: 'أَطۡعَمَهُم مِّن جُوعٖ', s: 106, a: 4 }],
      },
      {
        ar: 'الإظهار الشفوي',
        en: 'Clear mim',
        bodyAr: 'مع باقي الحروف تُنطق الميم الساكنة واضحة، وخاصة قبل الواو والفاء.',
        bodyEn: 'Before all other letters the mim is pronounced clearly. Take extra care before waw and fa.',
        examples: [
          { text: 'عَلَيۡهِمۡ وَلَا', s: 1, a: 7 },
          { text: 'ٱلۡحَمۡدُ', s: 1, a: 2 },
        ],
      },
      {
        ar: 'غنة النون والميم المشددتين',
        en: 'Ghunnah on doubled nun and mim',
        bodyAr: 'كل نون أو ميم مشددة تُغنّ مقدار حركتين.',
        bodyEn: 'Every doubled nun or mim is held with a nasal sound for two counts.',
        examples: [
          { text: 'إِنَّآ أَعۡطَيۡنَٰكَ', s: 108, a: 1 },
          { text: 'مِنَ ٱلۡجِنَّةِ وَٱلنَّاسِ', s: 114, a: 6 },
          { text: 'ثُمَّ', s: 102, a: 4 },
        ],
      },
    ],
  },
  {
    id: 'madd',
    ar: 'المدود',
    en: 'Lengthening (madd)',
    introAr: 'الحركة هي زمن قبض الإصبع أو بسطه. حروف المد: الألف، والواو الساكنة بعد ضم، والياء الساكنة بعد كسر.',
    introEn: 'One count is about the time it takes to fold or open a finger. The letters of lengthening are alif, a still waw after a damma, and a still ya after a kasra.',
    rules: [
      {
        ar: 'المد الطبيعي',
        en: 'Natural madd',
        bodyAr: 'حرف مد ليس بعده همز ولا سكون. يُمد حركتين فقط، لا أقل ولا أكثر.',
        bodyEn: 'A madd letter with no hamza and no sukun after it. It is held for exactly two counts.',
        examples: [
          { text: 'مَٰلِكِ يَوۡمِ ٱلدِّينِ', s: 1, a: 4 },
          { text: 'قَالُواْ', s: 2, a: 11 },
        ],
      },
      {
        ar: 'المد المتصل',
        en: 'Connected madd',
        bodyAr: 'حرف المد وبعده همزة في الكلمة نفسها. يُمد أربع أو خمس حركات.',
        bodyEn: 'A madd letter followed by a hamza in the same word. It is held for four or five counts.',
        examples: [
          { text: 'جَآءَ', s: 110, a: 1 },
          { text: 'ٱلسَّمَآءَ', s: 2, a: 22 },
        ],
      },
      {
        ar: 'المد المنفصل',
        en: 'Separated madd',
        bodyAr: 'حرف المد في آخر كلمة والهمزة في أول الكلمة التي بعدها. يُمد أربع أو خمس حركات عند حفص من طريق الشاطبية.',
        bodyEn: 'A madd letter at the end of a word and a hamza at the start of the next. In the common way of reading Hafs it is held for four or five counts.',
        examples: [
          { text: 'إِنَّآ أَعۡطَيۡنَٰكَ', s: 108, a: 1 },
          { text: 'بِمَآ أُنزِلَ', s: 2, a: 4 },
        ],
      },
      {
        ar: 'المد اللازم',
        en: 'Compulsory madd',
        bodyAr: 'حرف المد وبعده حرف مشدد أو ساكن سكوناً أصلياً. يُمد ست حركات دائماً.',
        bodyEn: 'A madd letter followed by a doubled letter or a permanent sukun. It is always held for six counts.',
        examples: [
          { text: 'وَلَا ٱلضَّآلِّينَ', s: 1, a: 7 },
          { text: 'ٱلۡحَآقَّةُ', s: 69, a: 1 },
        ],
      },
      {
        ar: 'المد العارض للسكون',
        en: 'Madd because of stopping',
        bodyAr: 'حرف المد قبل الحرف الأخير عند الوقف. يجوز مده حركتين أو أربعاً أو ستاً، والأفضل الثبات على مقدار واحد في التلاوة.',
        bodyEn: 'A madd letter before the last letter when you stop on the word. Two, four or six counts are all allowed. Keep to one length through the recitation.',
        examples: [
          { text: 'ٱلۡعَٰلَمِينَ', s: 1, a: 2 },
          { text: 'نَسۡتَعِينُ', s: 1, a: 5 },
        ],
      },
      {
        ar: 'مد اللين',
        en: 'Soft madd',
        bodyAr: 'واو أو ياء ساكنة قبلها فتحة وبعدها حرف يوقف عليه. تُمد عند الوقف حركتين أو أربعاً أو ستاً.',
        bodyEn: 'A still waw or ya after a fatha, before the letter you stop on. When stopping it may be held for two, four or six counts.',
        examples: [
          { text: 'قُرَيۡشٍ', s: 106, a: 1 },
          { text: 'خَوۡفِۭ', s: 106, a: 4 },
        ],
      },
    ],
  },
  {
    id: 'letters',
    ar: 'القلقلة والتفخيم والترقيق',
    en: 'Qalqalah, heavy and light letters',
    rules: [
      {
        ar: 'القلقلة',
        en: 'Qalqalah (echo)',
        bodyAr: 'حروفها «قطب جد». إذا سكن أحدها اهتز الصوت به قليلاً بلا حركة زائدة، وتكون أوضح عند الوقف.',
        bodyEn: 'Its letters are qaf, ta (heavy), ba, jim and dal. When one of them has sukun it is released with a small echo and no added vowel. The echo is stronger when stopping.',
        examples: [
          { text: 'قُلۡ هُوَ ٱللَّهُ أَحَدٌ', s: 112, a: 1 },
          { text: 'لَمۡ يَلِدۡ وَلَمۡ يُولَدۡ', s: 112, a: 3 },
          { text: 'بِرَبِّ ٱلۡفَلَقِ', s: 113, a: 1 },
        ],
      },
      {
        ar: 'لام لفظ الجلالة',
        en: 'The lam in the name of Allah',
        bodyAr: 'تُفخّم اللام بعد الفتح أو الضم، وتُرقّق بعد الكسر.',
        bodyEn: 'The lam is heavy after a fatha or a damma, and light after a kasra.',
        examples: [
          { text: 'قُلۡ هُوَ ٱللَّهُ', s: 112, a: 1, noteAr: 'مفخمة', noteEn: 'heavy' },
          { text: 'نَصۡرُ ٱللَّهِ', s: 110, a: 1, noteAr: 'مفخمة', noteEn: 'heavy' },
          { text: 'ٱلۡحَمۡدُ لِلَّهِ', s: 1, a: 2, noteAr: 'مرققة', noteEn: 'light' },
        ],
      },
      {
        ar: 'الراء',
        en: 'The letter ra',
        bodyAr: 'تُفخّم الراء إذا كانت مفتوحة أو مضمومة، أو ساكنة بعد فتح أو ضم. وتُرقّق إذا كانت مكسورة، أو ساكنة بعد كسر أصلي.',
        bodyEn: 'Ra is heavy with a fatha or a damma, or with sukun after a fatha or a damma. It is light with a kasra, or with sukun after a true kasra.',
        examples: [
          { text: 'رَبِّ ٱلۡعَٰلَمِينَ', s: 1, a: 2, noteAr: 'مفخمة', noteEn: 'heavy' },
          { text: 'رِحۡلَةَ ٱلشِّتَآءِ', s: 106, a: 2, noteAr: 'مرققة', noteEn: 'light' },
          { text: 'فِرۡعَوۡنَ', s: 2, a: 49, noteAr: 'مرققة', noteEn: 'light' },
        ],
      },
      {
        ar: 'حروف الاستعلاء',
        en: 'The heavy letters',
        bodyAr: 'سبعة حروف مفخمة دائماً: خ ص ض غ ط ق ظ. يرتفع معها أقصى اللسان ويمتلئ الفم بالصوت. وما عداها مرقق إلا ما سبق في اللام والراء.',
        bodyEn: 'Seven letters are always heavy: kha, sad, dad, ghayn, ta, qaf and dha. The back of the tongue rises and the sound fills the mouth. The others are light, apart from lam and ra as above.',
        examples: [
          { text: 'ٱلصَّمَدُ', s: 112, a: 2 },
          { text: 'غَاسِقٍ إِذَا وَقَبَ', s: 113, a: 3 },
          { text: 'خَلَقَ', s: 96, a: 1 },
        ],
      },
    ],
  },
  {
    id: 'waqf',
    ar: 'علامات الوقف في المصحف',
    en: 'Stopping signs in the mushaf',
    introAr: 'هذه العلامات الصغيرة فوق الكلمات تبيّن مواضع الوقف والوصل.',
    introEn: 'These small signs above the words show where to stop and where to continue.',
    rules: [
      {
        ar: 'مـ  الوقف اللازم',
        en: 'Small mim: must stop',
        bodyAr: 'يلزم الوقف هنا، لأن الوصل قد يوهم معنى غير المراد.',
        bodyEn: 'Stop here. Continuing could suggest a meaning that is not intended.',
        examples: [{ text: 'إِنَّمَا يَسۡتَجِيبُ ٱلَّذِينَ يَسۡمَعُونَۘ', s: 6, a: 36 }],
      },
      {
        ar: 'ج  الوقف الجائز',
        en: 'Small jim: you may stop or continue',
        bodyAr: 'الوقف والوصل سواء.',
        bodyEn: 'Stopping and continuing are equally fine.',
        examples: [{ text: 'لَا تَأۡخُذُهُۥ سِنَةٞ وَلَا نَوۡمٞۚ', s: 2, a: 255 }],
      },
      {
        ar: 'صلى  الوصل أولى',
        en: 'Sili: continuing is better',
        bodyAr: 'يجوز الوقف، والوصل أفضل.',
        bodyEn: 'You may stop, but continuing is better.',
        examples: [{ text: 'وَعَلَىٰ سَمۡعِهِمۡۖ', s: 2, a: 7 }],
      },
      {
        ar: 'قلى  الوقف أولى',
        en: 'Qili: stopping is better',
        bodyAr: 'يجوز الوصل، والوقف أفضل.',
        bodyEn: 'You may continue, but stopping is better.',
        examples: [{ text: 'مَّا يَعۡلَمُهُمۡ إِلَّا قَلِيلٞۗ', s: 18, a: 22 }],
      },
      {
        ar: 'وقف المعانقة (ثلاث نقاط مرتين)',
        en: 'Paired stop (three dots, twice)',
        bodyAr: 'من وقف على أحد الموضعين لا يقف على الآخر.',
        bodyEn: 'Stop at one of the two places, not at both.',
        examples: [{ text: 'لَا رَيۡبَۛ فِيهِۛ', s: 2, a: 2 }],
      },
      {
        ar: 'س  السكتة',
        en: 'Small sin: brief pause',
        bodyAr: 'سكتة قصيرة بلا تنفس ثم تُكمَل القراءة. وهي في أربعة مواضع عند حفص.',
        bodyEn: 'A short pause without taking a breath, then continue. Hafs has four of these.',
        examples: [
          { text: 'عِوَجَاۜ', s: 18, a: 1 },
          { text: 'مِن مَّرۡقَدِنَاۜۗ', s: 36, a: 52 },
          { text: 'مَنۡۜ رَاقٖ', s: 75, a: 27 },
          { text: 'بَلۡۜ رَانَ', s: 83, a: 14 },
        ],
      },
    ],
  },
  {
    id: 'hafs',
    ar: 'كلمات خاصة في رواية حفص',
    en: 'Special words in the Hafs reading',
    introAr: 'كلمات قليلة تُقرأ بطريقة خاصة. استمع إليها من الشيخ ثم ردّدها.',
    introEn: 'A few words are read in a special way. Listen to the teacher, then repeat.',
    rules: [
      {
        ar: 'الإمالة',
        en: 'Imalah',
        bodyAr: 'تُمال الألف بعد الراء نحو الياء في هذه الكلمة فقط من القرآن.',
        bodyEn: 'The alif after the ra leans toward a ya. This is the only such word in the Hafs reading.',
        examples: [{ text: 'مَجۡر۪ىٰهَا', s: 11, a: 41 }],
      },
      {
        ar: 'الإشمام',
        en: 'Ishmam',
        bodyAr: 'تُضم الشفتان عند النون المشددة إشارة إلى الضمة دون صوت.',
        bodyEn: 'The lips round silently on the doubled nun, pointing to a damma without sounding it.',
        examples: [{ text: 'لَا تَأۡمَ۬نَّا', s: 12, a: 11 }],
      },
      {
        ar: 'التسهيل',
        en: 'Tas-hil',
        bodyAr: 'تُنطق الهمزة الثانية مسهّلة بين الهمزة والألف.',
        bodyEn: 'The second hamza is softened, between a hamza and an alif.',
        examples: [{ text: 'ءَا۬عۡجَمِيّٞ وَعَرَبِيّٞ', s: 41, a: 44 }],
      },
    ],
  },
];
