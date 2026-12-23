export type QuestionType = 'mcq' | 'tf' | 'essay';

export type QuestionSection = 'chapter' | 'past-exam' | 'previous-data' | 'comprehensive-bank';

export interface QuestionOption {
  id: string;
  text: string;
  originalIndex: number;
}

export interface UnifiedQuestion {
  id: string;
  originalId: string;
  originalNum: number;
  type: QuestionType;
  question: string;
  options: QuestionOption[];
  correctOptionId?: string;
  explanation?: string;
  modelAnswer?: string;
  sourceId: string;
  sourceLabel: string;
  sourceFile: string;
  section: QuestionSection;
  chapterId?: number;
  topic?: string;
  difficulty?: 'med' | 'hard';
  examId?: string;
  points?: number;
  repeatCount?: number;
  canonicalKey: string;
  alsoAppearsIn?: string[];
}

export interface PdfResource {
  id: string;
  title: string;
  url: string;
  downloadName: string;
  pages: number;
  sizeBytes: number;
  originalPath: string;
  description?: string;
  chapterId?: number;
  kind:
    | 'chapter-summary'
    | 'chapter-part'
    | 'chapter-book'
    | 'past-exam'
    | 'previous-data'
    | 'comprehensive-bank'
    | 'textbook';
}

export interface VideoResource {
  id: string;
  chapterId: number;
  part: 1 | 2;
  title: string;
  description: string;
  youtubeUrl: string;
  youtubeId: string;
  topics: string[];
}

export interface ChapterInfo {
  id: number;
  numberLabel: string;
  title: string;
  shortTitle: string;
  description: string;
  topics: string[];
  videos: VideoResource[];
  summaryPdf: PdfResource;
  partPdfs: PdfResource[];
  bookPdf: PdfResource;
  sourceTotalQuestions: number;
  primaryQuestions: UnifiedQuestion[];
  extraQuestions: UnifiedQuestion[];
  accentColor: string;
}

export interface PastExamItem {
  id: string;
  title: string;
  subtitle: string;
  year: string;
  courseCode: string;
  university: string;
  totalPoints: number;
  recommendedMinutes: number;
  questions: UnifiedQuestion[];
  pdf: PdfResource;
  sourceHtmlFile: string;
}

export interface PreviousDataItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  questions: UnifiedQuestion[];
  uniqueCount?: number;
  pdf: PdfResource;
  sourceHtmlFile: string;
}

// IndexedDB Records
export interface QuestionProgressRecord {
  questionId: string;
  canonicalKey: string;
  sourceId: string;
  section: QuestionSection;
  chapterId?: number;
  type: QuestionType;
  solved: boolean;
  lastSelectedOptionId?: string;
  lastEssayEvaluation?: 'correct' | 'wrong';
  lastIsCorrect?: boolean;
  attemptsCount: number;
  correctCount: number;
  wrongCount: number;
  inMistakesList: boolean;
  isFavorite: boolean;
  isSavedForReview: boolean;
  updatedAt: number;
}

export interface VideoProgressRecord {
  videoId: string;
  chapterId: number;
  completed: boolean;
  openedCount: number;
  completedAt?: number;
  updatedAt: number;
}

export interface PdfProgressRecord {
  pdfId: string;
  chapterId?: number;
  opened: boolean;
  completed: boolean;
  lastPage: number;
  totalPages: number;
  openedAt?: number;
  completedAt?: number;
  updatedAt: number;
}

export interface ExamAnswerDetail {
  questionId: string;
  selectedOptionId?: string;
  essayEvaluation?: 'correct' | 'wrong';
  isCorrect: boolean;
  flagged: boolean;
}

export interface ExamAttemptRecord {
  id: string;
  attemptSignature: string;
  sourceId: string;
  sourceTitle: string;
  section: QuestionSection;
  chapterId?: number;
  mode: 'exam';
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  scorePercent: number;
  durationSeconds: number;
  details: ExamAnswerDetail[];
  createdAt: number;
}

export interface QuestionReportRecord {
  id?: number;
  questionId: string;
  sourceLabel: string;
  questionSnippet: string;
  reason: string;
  note: string;
  createdAt: number;
}

export interface ActivityLogRecord {
  id?: number;
  type: 'video' | 'pdf' | 'study' | 'exam' | 'chapter';
  title: string;
  route: string;
  meta?: string;
  createdAt: number;
}

export interface StudyTimeRecord {
  dateKey: string; // YYYY-MM-DD
  seconds: number;
  updatedAt: number;
}

// LocalStorage Settings
export interface UserSettings {
  theme: 'light' | 'dark';
  lastRoute: string;
  lastActivityLabel: string;
  dismissedLocalNotice: boolean;
  studentName: string;
  defaultExamTimerEnabled: boolean;
  focusModeEnabled: boolean;
}

export interface ChapterComputedProgress {
  chapterId: number;
  videosCompleted: number;
  videosTotal: number;
  summaryOpened: boolean;
  summaryCompleted: boolean;
  questionsSolved: number;
  questionsTotal: number;
  questionsCorrect: number;
  percent: number;
  isCompleted: boolean;
  status: 'not-started' | 'in-progress' | 'completed';
  passedChapterExam: boolean;
}

export interface OverallStats {
  curriculumPercent: number;
  chaptersCompleted: number;
  totalChapters: number;
  videosCompleted: number;
  totalVideos: number;
  summariesOpened: number;
  summariesCompleted: number;
  totalSummaries: number;
  dataSetsCompleted: number;
  totalDataSets: number;
  uniqueQuestionsSolved: number;
  totalPrimaryQuestions: number;
  correctAnswersCount: number;
  wrongAnswersCount: number;
  accuracyPercent: number;
  activeMistakesCount: number;
  favoritesCount: number;
  savedForReviewCount: number;
  examsCompletedCount: number;
  bestExamScore: number;
  averageExamScore: number;
  totalStudySeconds: number;
  chapterProgress: Record<number, ChapterComputedProgress>;
}

export interface BackupPayload {
  schemaVersion: 1;
  app: 'think-platform';
  exportedAt: string;
  settings: UserSettings;
  data: {
    questionProgress: QuestionProgressRecord[];
    videoProgress: VideoProgressRecord[];
    pdfProgress: PdfProgressRecord[];
    examAttempts: ExamAttemptRecord[];
    questionReports: QuestionReportRecord[];
    activityLogs: ActivityLogRecord[];
    studyTime: StudyTimeRecord[];
  };
}
