import chaptersRaw from './generated/chapters-questions.json';
import examsRaw from './generated/exams-questions.json';
import dataRaw from './generated/data-questions.json';
import comprehensiveRaw from './generated/comprehensive-bank.json';
import pdfsManifestRaw from './generated/pdfs-manifest.json';
import type {
  ChapterInfo,
  PastExamItem,
  PdfResource,
  PreviousDataItem,
  UnifiedQuestion,
  VideoResource,
} from '../types';

type RawPdfEntry = {
  id: string;
  title: string;
  url: string;
  downloadName: string;
  pages: number;
  sizeBytes: number;
  originalPath: string;
};

type RawChapterEntry = {
  chapterId: number;
  sourceFile: string;
  totalInSource: number;
  mcqCount: number;
  tfCount: number;
  primaryCount: number;
  extraCount: number;
  exceededByMcq: boolean;
  primaryQuestions: UnifiedQuestion[];
  extraQuestions: UnifiedQuestion[];
};

const pdfManifest = pdfsManifestRaw as Record<string, RawPdfEntry>;
const chaptersJson = chaptersRaw as Record<string, RawChapterEntry>;
const examsJson = examsRaw as {
  midterm2026: UnifiedQuestion[];
  final2026: UnifiedQuestion[];
};
const dataJson = dataRaw as {
  data1All: UnifiedQuestion[];
  data1UniqueCount: number;
  data2All: UnifiedQuestion[];
  data3All: UnifiedQuestion[];
};

function makePdf(
  id: string,
  kind: PdfResource['kind'],
  extra?: { chapterId?: number; description?: string }
): PdfResource {
  const entry = pdfManifest[id];
  if (!entry) {
    throw new Error(`Missing PDF manifest entry: ${id}`);
  }
  return {
    ...entry,
    kind,
    chapterId: extra?.chapterId,
    description: extra?.description,
  };
}

export const OFFICIAL_VIDEOS: VideoResource[] = [
  {
    id: 'vid-ch1-p1',
    chapterId: 1,
    part: 1,
    title: 'الفصل الأول – الجزء الأول: ماهية التفكير وخصائصه ومستوياته وأدواته',
    description:
      'يتناول تعريف التفكير والاتجاهات المفسرة له، خصائص التفكير ومستوياته، التفكير الفاعل وغير الفاعل، ومزايا التفكير وأدواته.',
    youtubeUrl: 'https://youtu.be/XRhCDycCZzs',
    youtubeId: 'XRhCDycCZzs',
    topics: ['ماهية التفكير', 'الخصائص والمستويات', 'المزايا والأدوات'],
  },
  {
    id: 'vid-ch1-p2',
    chapterId: 1,
    part: 2,
    title: 'الفصل الأول – الجزء الثاني: ضرورة التفكير ومعوقاته والمعلم وأنماط التفكير',
    description:
      'يتناول ضروريات وبواعث التفكير، معوقات التفكير السليم الـ17، دور المعلم والبيئة الجامعية، وأنماط التفكير وأشكاله.',
    youtubeUrl: 'https://youtu.be/C-5dNI9yx0I',
    youtubeId: 'C-5dNI9yx0I',
    topics: ['الضرورة والبواعث', 'المعوقات', 'المعلم والبيئة', 'أنماط التفكير'],
  },
  {
    id: 'vid-ch2-p1',
    chapterId: 2,
    part: 1,
    title: 'الفصل الثاني – الجزء الأول: مفهوم المهارة وأبعادها والمهارات الذهنية',
    description:
      'يتناول مفهوم المهارة وخصائصها وشروط اكتسابها، التنظيم الهرمي للمهارة، الأبعاد الخمسة، وخطوات تعلم المهارة الذهنية.',
    youtubeUrl: 'https://youtu.be/kIvnkCs_mTs',
    youtubeId: 'kIvnkCs_mTs',
    topics: ['مفهوم المهارة', 'التنظيم الهرمي والأبعاد', 'المهارات الذهنية'],
  },
  {
    id: 'vid-ch2-p2',
    chapterId: 2,
    part: 2,
    title: 'الفصل الثاني – الجزء الثاني: مهارات التفكير الأساسية وفن التفكير الواضح وذكاء الإقناع',
    description:
      'يتناول مهارات التفكير الأساسية الثماني، الأخطاء العشرة الشائعة في فن التفكير الواضح، ومبادئ وأساليب ذكاء الإقناع.',
    youtubeUrl: 'https://youtu.be/2x5IypKB4sg',
    youtubeId: '2x5IypKB4sg',
    topics: ['مهارات التفكير الأساسية', 'فن التفكير الواضح', 'ذكاء الإقناع'],
  },
  {
    id: 'vid-ch3-p1',
    chapterId: 3,
    part: 1,
    title: 'الفصل الثالث – الجزء الأول: التفكير الابتكاري والمهارات المعلوماتية',
    description:
      'يتناول ماهية التفكير الابتكاري ومراحله وخصائصه وسمات المبتكرين ومعوقاته، ثم المهارات المعلوماتية العشر لتوليد المعلومات.',
    youtubeUrl: 'https://youtu.be/lx9l5zrQTDg',
    youtubeId: 'lx9l5zrQTDg',
    topics: ['التفكير الابتكاري', 'المهارات المعلوماتية'],
  },
  {
    id: 'vid-ch3-p2',
    chapterId: 3,
    part: 2,
    title: 'الفصل الثالث – الجزء الثاني: استراتيجيات TRIZ وإدارة التغيير وذكاء الإقناع',
    description:
      'يتناول مبادئ الحل الإبداعي للمشكلات TRIZ، وأساليب إدارة التغيير والتعامل مع مقاومته، وتطبيقات ذكاء الإقناع.',
    youtubeUrl: 'https://youtu.be/xqVzirfq1LQ',
    youtubeId: 'xqVzirfq1LQ',
    topics: ['استراتيجيات TRIZ', 'إدارة التغيير', 'ذكاء الإقناع'],
  },
  {
    id: 'vid-ch4-p1',
    chapterId: 4,
    part: 1,
    title: 'الفصل الرابع – الجزء الأول: حل المشكلات واتخاذ القرار',
    description:
      'يتناول مفهوم حل المشكلات واستراتيجياتها (ستيرنبرج وهايس)، مصادر الخطأ، أصناف المشكلات، ومراحل وعوامل واستراتيجيات اتخاذ القرار.',
    youtubeUrl: 'https://youtu.be/MDmQCAJBt48',
    youtubeId: 'MDmQCAJBt48',
    topics: ['حل المشكلات', 'اتخاذ القرار'],
  },
  {
    id: 'vid-ch4-p2',
    chapterId: 4,
    part: 2,
    title: 'الفصل الرابع – الجزء الثاني: إدارة الأزمات وتمارين ماذا لو؟',
    description:
      'يتناول مفهوم الأزمة وسماتها، مراحل إدارة الأزمات الخمس، أساليب الحل الإبداعي للأزمات، وتمارين الخيال «ماذا لو؟».',
    youtubeUrl: 'https://youtu.be/lDmD4F0H_8E',
    youtubeId: 'lDmD4F0H_8E',
    topics: ['إدارة الأزمات', 'ماذا لو؟'],
  },
];

export const CHAPTERS: ChapterInfo[] = [
  {
    id: 1,
    numberLabel: 'الفصل الأول',
    title: 'التفكير ومهاراته',
    shortTitle: 'التفكير ومهاراته',
    description:
      'مدخل شامل لماهية التفكير واتجاهاته وخصائصه ومستوياته وأدواته وبواعثه ومعوقاته ودور المعلم والبيئة وأنماط التفكير.',
    topics: [
      'ماهية التفكير',
      'الخصائص والمستويات',
      'المزايا والأدوات',
      'الضرورة والبواعث',
      'معوقات التفكير السليم',
      'المعلم والبيئة الجامعية',
      'أنماط التفكير',
    ],
    videos: OFFICIAL_VIDEOS.filter((v) => v.chapterId === 1),
    summaryPdf: makePdf('ch1-summary', 'chapter-summary', {
      chapterId: 1,
      description: 'الملخص الشامل للفصل الأول بالجداول والرسوم التوضيحية مع 200 سؤال محلول.',
    }),
    partPdfs: [
      makePdf('ch1-part1', 'chapter-part', {
        chapterId: 1,
        description: 'ملخص شرح الجزء الأول من الفصل الأول (5 صفحات).',
      }),
      makePdf('ch1-part2', 'chapter-part', {
        chapterId: 1,
        description: 'ملخص شرح الجزء الثاني من الفصل الأول (5 صفحات).',
      }),
    ],
    bookPdf: makePdf('ch1-book', 'chapter-book', {
      chapterId: 1,
      description: 'الجزء الخاص بالفصل الأول من كتاب د. وائل (ص 4 – 40 بالكتاب).',
    }),
    sourceTotalQuestions: chaptersJson['1'].totalInSource,
    primaryQuestions: chaptersJson['1'].primaryQuestions,
    extraQuestions: chaptersJson['1'].extraQuestions,
    accentColor: 'indigo',
  },
  {
    id: 2,
    numberLabel: 'الفصل الثاني',
    title: 'مهارات التفكير',
    shortTitle: 'مهارات التفكير',
    description:
      'دراسة متعمقة لمفهوم المهارة وشروط اكتسابها وأبعادها الخمسة، المهارات الذهنية، مهارات التفكير الأساسية، فن التفكير الواضح، وذكاء الإقناع.',
    topics: ['مفهوم المهارة', 'مهارات التفكير الأساسية', 'فن التفكير الواضح', 'ذكاء الإقناع'],
    videos: OFFICIAL_VIDEOS.filter((v) => v.chapterId === 2),
    summaryPdf: makePdf('ch2-summary', 'chapter-summary', {
      chapterId: 2,
      description: 'الملخص الشامل للفصل الثاني بالكامل مع خرائط المفاهيم والأسئلة.',
    }),
    partPdfs: [
      makePdf('ch2-part1', 'chapter-part', {
        chapterId: 2,
        description: 'ملخص شرح الجزء الأول من الفصل الثاني (6 صفحات).',
      }),
      makePdf('ch2-part2', 'chapter-part', {
        chapterId: 2,
        description: 'ملخص شرح الجزء الثاني من الفصل الثاني (7 صفحات).',
      }),
    ],
    bookPdf: makePdf('ch2-book', 'chapter-book', {
      chapterId: 2,
      description: 'الجزء الخاص بالفصل الثاني من كتاب د. وائل (ص 40 – 81 بالكتاب).',
    }),
    sourceTotalQuestions: chaptersJson['2'].totalInSource,
    primaryQuestions: chaptersJson['2'].primaryQuestions,
    extraQuestions: chaptersJson['2'].extraQuestions,
    accentColor: 'teal',
  },
  {
    id: 3,
    numberLabel: 'الفصل الثالث',
    title: 'فن التفكير الإبداعي',
    shortTitle: 'فن التفكير الإبداعي',
    description:
      'مراحل وخصائص التفكير الابتكاري، سمات الشخصية المبدعة، المهارات المعلوماتية العشر، استراتيجيات TRIZ الإبداعية، وإدارة التغيير.',
    topics: [
      'التفكير الابتكاري',
      'المهارات المعلوماتية',
      'استراتيجيات TRIZ',
      'إدارة التغيير',
      'ذكاء الإقناع',
    ],
    videos: OFFICIAL_VIDEOS.filter((v) => v.chapterId === 3),
    summaryPdf: makePdf('ch3-summary', 'chapter-summary', {
      chapterId: 3,
      description: 'الملخص الشامل للفصل الثالث بالرسوم البيانية والمقارنات مع الأسئلة المحلولة.',
    }),
    partPdfs: [
      makePdf('ch3-part1', 'chapter-part', {
        chapterId: 3,
        description: 'ملخص شرح الجزء الأول من الفصل الثالث (9 صفحات).',
      }),
      makePdf('ch3-part2', 'chapter-part', {
        chapterId: 3,
        description: 'ملخص شرح الجزء الثاني من الفصل الثالث (10 صفحات).',
      }),
    ],
    bookPdf: makePdf('ch3-book', 'chapter-book', {
      chapterId: 3,
      description: 'الجزء الخاص بالفصل الثالث من كتاب د. وائل (ص 82 – 149 بالكتاب).',
    }),
    sourceTotalQuestions: chaptersJson['3'].totalInSource,
    primaryQuestions: chaptersJson['3'].primaryQuestions,
    extraQuestions: chaptersJson['3'].extraQuestions,
    accentColor: 'amber',
  },
  {
    id: 4,
    numberLabel: 'الفصل الرابع',
    title: 'حل المشكلات واتخاذ القرارات',
    shortTitle: 'حل المشكلات واتخاذ القرارات',
    description:
      'استراتيجيات حل المشكلات ومصادر الخطأ، مراحل وعوامل اتخاذ القرار، إدارة الأزمات ومراحلها الخمس، وتمارين الخيال الإبداعي «ماذا لو؟».',
    topics: ['حل المشكلات', 'اتخاذ القرار', 'إدارة الأزمات', 'ماذا لو؟'],
    videos: OFFICIAL_VIDEOS.filter((v) => v.chapterId === 4),
    summaryPdf: makePdf('ch4-summary', 'chapter-summary', {
      chapterId: 4,
      description: 'الملخص الشامل للفصل الرابع بالكامل مع الاستراتيجيات والأمثلة والأسئلة.',
    }),
    partPdfs: [
      makePdf('ch4-part1', 'chapter-part', {
        chapterId: 4,
        description: 'ملخص شرح الجزء الأول من الفصل الرابع (8 صفحات).',
      }),
      makePdf('ch4-part2', 'chapter-part', {
        chapterId: 4,
        description: 'ملخص شرح الجزء الثاني من الفصل الرابع (6 صفحات).',
      }),
    ],
    bookPdf: makePdf('ch4-book', 'chapter-book', {
      chapterId: 4,
      description: 'الجزء الخاص بالفصل الرابع من كتاب د. وائل (ص 150 – 206 بالكتاب).',
    }),
    sourceTotalQuestions: chaptersJson['4'].totalInSource,
    primaryQuestions: chaptersJson['4'].primaryQuestions,
    extraQuestions: chaptersJson['4'].extraQuestions,
    accentColor: 'rose',
  },
];

export const PAST_EXAMS: PastExamItem[] = [
  {
    id: 'exam-midterm-2026',
    title: 'امتحان الميد تيرم 2025/2026',
    subtitle: 'امتحان منتصف الفصل الدراسي الأول – مقرر التفكير الإبداعي',
    year: '2025/2026 (26 نوفمبر 2025)',
    courseCode: 'HU332',
    university: 'جامعة دمياط الأهلية – أ.د. وائل عبد القادر عوض',
    totalPoints: 15,
    recommendedMinutes: 30,
    questions: examsJson.midterm2026,
    pdf: makePdf('exam-midterm-2026-pdf', 'past-exam', {
      description: 'النسخة المصورة الأصلية لورقة امتحان الميد تيرم (صفحتان).',
    }),
    sourceHtmlFile: 'امتحانات عام 2026 مادة التفكير/امتحانات الميد تيرم والفاينل 2025-2026.html',
  },
  {
    id: 'exam-final-2026',
    title: 'امتحان الفاينل 2025/2026',
    subtitle: 'امتحان نهاية الفصل الدراسي الأول – مقرر التفكير الإبداعي',
    year: '2025/2026',
    courseCode: 'HU332',
    university: 'جامعة دمياط الأهلية – أ.د. وائل عبد القادر عوض',
    totalPoints: 60,
    recommendedMinutes: 60,
    questions: examsJson.final2026,
    pdf: makePdf('exam-final-2026-pdf', 'past-exam', {
      description: 'النسخة المصورة الأصلية لورقة امتحان نهاية الفصل الدراسي (4 صفحات).',
    }),
    sourceHtmlFile: 'امتحانات عام 2026 مادة التفكير/امتحانات الميد تيرم والفاينل 2025-2026.html',
  },
];

export const PREVIOUS_DATA_SETS: PreviousDataItem[] = [
  {
    id: 'data-1',
    title: 'أسئلة الدفعات السابقة – المجموعة الأولى (داتا 1)',
    subtitle: '110 أسئلة اختيار من متعدد من تجميعات الدفعات السابقة',
    description:
      'تجميع أسئلة الدفعات السابقة كما وردت في جروب الداتا موزعة على 14 مفهوماً رئيسياً (22 صياغة فريدة مع توضيح عدد مرات التكرار في الامتحانات السابقة).',
    questions: dataJson.data1All,
    uniqueCount: dataJson.data1UniqueCount,
    pdf: makePdf('data-1-pdf', 'previous-data', {
      description: 'ملف PDF الأصلي لتجميعة داتا 1 (13 صفحة).',
    }),
    sourceHtmlFile: 'أسئلة الدفعات السابقة (الداتا)/أسئلة الدفعات السابقة (داتا).html',
  },
  {
    id: 'data-2',
    title: 'أسئلة الدفعات السابقة – المجموعة الثانية (داتا 2)',
    subtitle: 'مراجعة شاملة: 30 اختياري + 10 صح وخطأ + 20 سؤالاً مقالياً',
    description:
      'حزمة مراجعة شاملة متكاملة تغطي المفاهيم الأساسية وأنماط التفكير والمستويات والمعوقات والأدوات بإجابات نموذجية كاملة للأسئلة المقالية.',
    questions: dataJson.data2All,
    pdf: makePdf('data-2-pdf', 'previous-data', {
      description: 'ملف PDF الأصلي لتجميعة داتا 2 (6 صفحات).',
    }),
    sourceHtmlFile: 'أسئلة الدفعات السابقة (الداتا)/أسئلة الدفعات السابقة (داتا) 2.html',
  },
  {
    id: 'data-3',
    title: 'أسئلة الدفعات السابقة – المجموعة الثالثة (داتا 3)',
    subtitle: '96 سؤالاً على الفصول الأربعة: 46 اختياري + 50 صح وخطأ',
    description:
      'تجميع أسئلة الدفعات السابقة على الفصول الأربعة بالكامل مع التوضيح الكامل لكل سؤال.',
    questions: dataJson.data3All,
    pdf: makePdf('data-3-pdf', 'previous-data', {
      description: 'ملف PDF الأصلي لتجميعة داتا 3 (14 صفحة).',
    }),
    sourceHtmlFile: 'أسئلة الدفعات السابقة (الداتا)/أسئلة الدفعات السابقة داتا 3.html',
  },
];

export const COMPREHENSIVE_BANK_QUESTIONS: UnifiedQuestion[] = comprehensiveRaw as UnifiedQuestion[];

export const COMPREHENSIVE_BANK_PDF: PdfResource = makePdf('comprehensive-bank-pdf', 'comprehensive-bank', {
  description: 'النسخة المطبوعة من بنك الأسئلة الشامل للمنهج بالكامل (39 صفحة).',
});

export const TEXTBOOK_PDF: PdfResource = makePdf('textbook-pdf', 'textbook', {
  description: 'الكتاب الجامعي الكامل لمقرر التفكير العلمي والإبداعي – د. وائل عبد القادر (208 صفحات).',
});

export const ALL_QUESTIONS: UnifiedQuestion[] = [
  ...CHAPTERS.flatMap((c) => [...c.primaryQuestions, ...c.extraQuestions]),
  ...PAST_EXAMS.flatMap((e) => e.questions),
  ...PREVIOUS_DATA_SETS.flatMap((d) => d.questions),
  ...COMPREHENSIVE_BANK_QUESTIONS,
];

export const QUESTION_BY_ID: Record<string, UnifiedQuestion> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q])
);

export const ALL_PDFS: PdfResource[] = [
  ...CHAPTERS.flatMap((c) => [c.summaryPdf, ...c.partPdfs, c.bookPdf]),
  ...PAST_EXAMS.map((e) => e.pdf),
  ...PREVIOUS_DATA_SETS.map((d) => d.pdf),
  COMPREHENSIVE_BANK_PDF,
  TEXTBOOK_PDF,
];

export function getChapterById(id: number): ChapterInfo | undefined {
  return CHAPTERS.find((c) => c.id === id);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} كيلوبايت`;
  return `${(kb / 1024).toFixed(2)} ميجابايت`;
}
