import { db } from './db';
import { loadSettings, resetSettings, saveSettings } from './settings';
import { CHAPTERS, OFFICIAL_VIDEOS, PREVIOUS_DATA_SETS, QUESTION_BY_ID } from '../data/courseData';
import type {
  ActivityLogRecord,
  BackupPayload,
  ChapterComputedProgress,
  ExamAnswerDetail,
  ExamAttemptRecord,
  OverallStats,
  PdfProgressRecord,
  PreviousDataItem,
  QuestionProgressRecord,
  StudyTimeRecord,
  UnifiedQuestion,
  VideoProgressRecord,
} from '../types';

export class StorageQuotaError extends Error {
  constructor(message = 'مساحة التخزين المحلية في المتصفح ممتلئة. يُرجى تصدير نسخة احتياطية وتفريغ بعض مساحة المتصفح.') {
    super(message);
    this.name = 'StorageQuotaError';
  }
}

function handleStorageError(err: unknown): never {
  if (
    err instanceof DOMException &&
    (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014)
  ) {
    throw new StorageQuotaError();
  }
  throw err instanceof Error ? err : new Error('حدث خطأ أثناء حفظ البيانات محلياً');
}

function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function logActivity(
  entry: Omit<ActivityLogRecord, 'id' | 'createdAt'>
): Promise<void> {
  try {
    await db.activityLogs.add({
      ...entry,
      createdAt: Date.now(),
    });
    saveSettings({
      lastRoute: entry.route,
      lastActivityLabel: entry.title,
    });
    // Trim old logs beyond latest 80 to keep storage light
    const count = await db.activityLogs.count();
    if (count > 80) {
      const oldest = await db.activityLogs.orderBy('createdAt').limit(count - 80).primaryKeys();
      await db.activityLogs.bulkDelete(oldest);
    }
  } catch (err) {
    handleStorageError(err);
  }
}

export async function addStudySeconds(seconds: number): Promise<void> {
  if (seconds <= 0) return;
  try {
    const dateKey = getTodayKey();
    const existing = await db.studyTime.get(dateKey);
    if (existing) {
      await db.studyTime.put({
        dateKey,
        seconds: existing.seconds + seconds,
        updatedAt: Date.now(),
      });
    } else {
      await db.studyTime.put({
        dateKey,
        seconds,
        updatedAt: Date.now(),
      });
    }
  } catch {
    // Non-fatal background ticker
  }
}

export async function recordQuestionAnswer(
  question: UnifiedQuestion,
  payload: {
    selectedOptionId?: string;
    essayEvaluation?: 'correct' | 'wrong';
    isCorrect: boolean;
    addToMistakesOnWrong?: boolean;
  }
): Promise<QuestionProgressRecord> {
  try {
    const existing = await db.questionProgress.get(question.id);
    const now = Date.now();
    const shouldAddMistake = !payload.isCorrect && (payload.addToMistakesOnWrong ?? true);

    const record: QuestionProgressRecord = {
      questionId: question.id,
      canonicalKey: question.canonicalKey,
      sourceId: question.sourceId,
      section: question.section,
      chapterId: question.chapterId,
      type: question.type,
      solved: true,
      lastSelectedOptionId: payload.selectedOptionId,
      lastEssayEvaluation: payload.essayEvaluation,
      lastIsCorrect: payload.isCorrect,
      attemptsCount: (existing?.attemptsCount || 0) + 1,
      correctCount: (existing?.correctCount || 0) + (payload.isCorrect ? 1 : 0),
      wrongCount: (existing?.wrongCount || 0) + (payload.isCorrect ? 0 : 1),
      inMistakesList: shouldAddMistake ? true : (existing?.inMistakesList ?? false),
      isFavorite: existing?.isFavorite ?? false,
      isSavedForReview: existing?.isSavedForReview ?? false,
      updatedAt: now,
    };

    await db.questionProgress.put(record);
    return record;
  } catch (err) {
    handleStorageError(err);
  }
}

export async function toggleQuestionFavorite(question: UnifiedQuestion): Promise<boolean> {
  try {
    const existing = await db.questionProgress.get(question.id);
    const nextVal = !(existing?.isFavorite ?? false);
    const record: QuestionProgressRecord = existing
      ? { ...existing, isFavorite: nextVal, updatedAt: Date.now() }
      : {
          questionId: question.id,
          canonicalKey: question.canonicalKey,
          sourceId: question.sourceId,
          section: question.section,
          chapterId: question.chapterId,
          type: question.type,
          solved: false,
          attemptsCount: 0,
          correctCount: 0,
          wrongCount: 0,
          inMistakesList: false,
          isFavorite: nextVal,
          isSavedForReview: false,
          updatedAt: Date.now(),
        };
    await db.questionProgress.put(record);
    return nextVal;
  } catch (err) {
    handleStorageError(err);
  }
}

export async function toggleQuestionSavedForReview(question: UnifiedQuestion): Promise<boolean> {
  try {
    const existing = await db.questionProgress.get(question.id);
    const nextVal = !(existing?.isSavedForReview ?? false);
    const record: QuestionProgressRecord = existing
      ? { ...existing, isSavedForReview: nextVal, updatedAt: Date.now() }
      : {
          questionId: question.id,
          canonicalKey: question.canonicalKey,
          sourceId: question.sourceId,
          section: question.section,
          chapterId: question.chapterId,
          type: question.type,
          solved: false,
          attemptsCount: 0,
          correctCount: 0,
          wrongCount: 0,
          inMistakesList: false,
          isFavorite: false,
          isSavedForReview: nextVal,
          updatedAt: Date.now(),
        };
    await db.questionProgress.put(record);
    return nextVal;
  } catch (err) {
    handleStorageError(err);
  }
}

export async function setQuestionInMistakesList(
  question: UnifiedQuestion,
  inList: boolean
): Promise<void> {
  try {
    const existing = await db.questionProgress.get(question.id);
    // Preserve full historical attempt record when removing from review list
    const record: QuestionProgressRecord = existing
      ? { ...existing, inMistakesList: inList, updatedAt: Date.now() }
      : {
          questionId: question.id,
          canonicalKey: question.canonicalKey,
          sourceId: question.sourceId,
          section: question.section,
          chapterId: question.chapterId,
          type: question.type,
          solved: false,
          attemptsCount: 0,
          correctCount: 0,
          wrongCount: 0,
          inMistakesList: inList,
          isFavorite: false,
          isSavedForReview: false,
          updatedAt: Date.now(),
        };
    await db.questionProgress.put(record);
  } catch (err) {
    handleStorageError(err);
  }
}

export async function submitQuestionReport(
  question: UnifiedQuestion,
  reason: string,
  note: string
): Promise<void> {
  try {
    await db.questionReports.add({
      questionId: question.id,
      sourceLabel: question.sourceLabel,
      questionSnippet: question.question.slice(0, 140),
      reason,
      note: note.trim(),
      createdAt: Date.now(),
    });
  } catch (err) {
    handleStorageError(err);
  }
}

export async function markVideoOpened(videoId: string, chapterId: number): Promise<void> {
  try {
    const existing = await db.videoProgress.get(videoId);
    // Opening a video NEVER marks it as completed!
    await db.videoProgress.put({
      videoId,
      chapterId,
      completed: existing?.completed ?? false,
      openedCount: (existing?.openedCount ?? 0) + 1,
      completedAt: existing?.completedAt,
      updatedAt: Date.now(),
    });
  } catch (err) {
    handleStorageError(err);
  }
}

export async function setVideoCompleted(
  videoId: string,
  chapterId: number,
  completed: boolean,
  videoTitle: string
): Promise<void> {
  try {
    const existing = await db.videoProgress.get(videoId);
    await db.videoProgress.put({
      videoId,
      chapterId,
      completed,
      openedCount: Math.max(1, existing?.openedCount ?? 1),
      completedAt: completed ? Date.now() : undefined,
      updatedAt: Date.now(),
    });
    if (completed) {
      await logActivity({
        type: 'video',
        title: `إتمام فيديو: ${videoTitle}`,
        route: `/curriculum/chapter/${chapterId}`,
        meta: `الفصل ${chapterId}`,
      });
    }
  } catch (err) {
    handleStorageError(err);
  }
}

export async function setPreviousDataSetCompleted(
  item: PreviousDataItem,
  completed: boolean
): Promise<{ changedCount: number; alreadyAllManuallySolved: boolean }> {
  try {
    const now = Date.now();
    let changedCount = 0;
    let manuallySolvedCount = 0;

    await db.transaction('rw', [db.questionProgress, db.pdfProgress], async () => {
      const existingRecords = await db.questionProgress.bulkGet(item.questions.map((q) => q.id));
      const toPut: QuestionProgressRecord[] = [];

      item.questions.forEach((q, idx) => {
        const existing = existingRecords[idx];
        const isManuallySolved = Boolean(
          existing?.solved && (existing.lastSelectedOptionId || existing.lastEssayEvaluation)
        );
        if (isManuallySolved) manuallySolvedCount++;

        if (completed) {
          if (!existing?.solved) {
            toPut.push({
              questionId: q.id,
              canonicalKey: q.canonicalKey,
              sourceId: q.sourceId,
              section: q.section,
              chapterId: q.chapterId,
              type: q.type,
              solved: true,
              lastIsCorrect: true,
              attemptsCount: Math.max(1, existing?.attemptsCount ?? 0),
              correctCount: Math.max(1, existing?.correctCount ?? 0),
              wrongCount: existing?.wrongCount ?? 0,
              inMistakesList: existing?.inMistakesList ?? false,
              isFavorite: existing?.isFavorite ?? false,
              isSavedForReview: existing?.isSavedForReview ?? false,
              updatedAt: now,
            });
            changedCount++;
          }
        } else {
          // Only revert questions auto-marked by "تعليم كمكتمل", never erase real manual answers
          if (existing?.solved && !existing.lastSelectedOptionId && !existing.lastEssayEvaluation) {
            toPut.push({
              ...existing,
              solved: false,
              lastIsCorrect: undefined,
              attemptsCount: 0,
              correctCount: 0,
              wrongCount: 0,
              updatedAt: now,
            });
            changedCount++;
          }
        }
      });

      if (toPut.length > 0) {
        await db.questionProgress.bulkPut(toPut);
      }

      const existingPdf = await db.pdfProgress.get(item.pdf.id);
      await db.pdfProgress.put({
        pdfId: item.pdf.id,
        opened: existingPdf?.opened ?? completed,
        completed,
        lastPage: existingPdf?.lastPage ?? 1,
        totalPages: item.pdf.pages || existingPdf?.totalPages || 1,
        openedAt: existingPdf?.openedAt ?? (completed ? now : undefined),
        completedAt: completed ? (existingPdf?.completedAt ?? now) : undefined,
        updatedAt: now,
      });
    });

    if (completed) {
      await logActivity({
        type: 'study',
        title: `تمت المذاكرة: ${item.title}`,
        route: '/previous-data',
        meta: `${item.questions.length} سؤال`,
      });
    }

    return {
      changedCount,
      alreadyAllManuallySolved:
        !completed && item.questions.length > 0 && manuallySolvedCount === item.questions.length,
    };
  } catch (err) {
    handleStorageError(err);
  }
}

export async function recordPdfProgress(
  pdfId: string,
  totalPages: number,
  lastPage: number,
  chapterId?: number,
  markCompleted?: boolean
): Promise<void> {
  try {
    const existing = await db.pdfProgress.get(pdfId);
    const completed = markCompleted !== undefined ? markCompleted : (existing?.completed ?? false);
    await db.pdfProgress.put({
      pdfId,
      chapterId: chapterId ?? existing?.chapterId,
      opened: true,
      completed,
      lastPage: Math.max(1, Math.min(lastPage, totalPages || lastPage)),
      totalPages: totalPages || existing?.totalPages || 1,
      openedAt: existing?.openedAt ?? Date.now(),
      completedAt: completed ? (existing?.completedAt ?? Date.now()) : undefined,
      updatedAt: Date.now(),
    });
  } catch (err) {
    handleStorageError(err);
  }
}

export async function saveExamAttempt(params: {
  sourceId: string;
  sourceTitle: string;
  section: ExamAttemptRecord['section'];
  chapterId?: number;
  questions: UnifiedQuestion[];
  details: ExamAnswerDetail[];
  durationSeconds: number;
  sessionId: string;
  route: string;
}): Promise<ExamAttemptRecord> {
  try {
    // Prevent duplicate saving of the exact same exam attempt session
    const attemptSignature = `${params.sourceId}::${params.sessionId}`;
    const existing = await db.examAttempts.where('attemptSignature').equals(attemptSignature).first();
    if (existing) {
      return existing;
    }

    const totalQuestions = params.questions.length;
    const answeredCount = params.details.filter(
      (d) => d.selectedOptionId !== undefined || d.essayEvaluation !== undefined
    ).length;
    const correctCount = params.details.filter((d) => d.isCorrect).length;
    const wrongCount = params.details.filter(
      (d) => (d.selectedOptionId !== undefined || d.essayEvaluation !== undefined) && !d.isCorrect
    ).length;
    const unansweredCount = Math.max(0, totalQuestions - answeredCount);
    const scorePercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    const record: ExamAttemptRecord = {
      id: `exam_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      attemptSignature,
      sourceId: params.sourceId,
      sourceTitle: params.sourceTitle,
      section: params.section,
      chapterId: params.chapterId,
      mode: 'exam',
      totalQuestions,
      answeredCount,
      correctCount,
      wrongCount,
      unansweredCount,
      scorePercent,
      durationSeconds: params.durationSeconds,
      details: params.details,
      createdAt: Date.now(),
    };

    await db.examAttempts.put(record);

    // Update individual question progress records in a transaction
    await db.transaction('rw', db.questionProgress, async () => {
      for (const detail of params.details) {
        if (detail.selectedOptionId === undefined && detail.essayEvaluation === undefined) continue;
        const q = QUESTION_BY_ID[detail.questionId];
        if (!q) continue;
        await recordQuestionAnswer(q, {
          selectedOptionId: detail.selectedOptionId,
          essayEvaluation: detail.essayEvaluation,
          isCorrect: detail.isCorrect,
          addToMistakesOnWrong: true,
        });
      }
    });

    await logActivity({
      type: 'exam',
      title: `إنهاء امتحان: ${params.sourceTitle} (${scorePercent}%)`,
      route: params.route,
      meta: `${correctCount}/${totalQuestions}`,
    });

    return record;
  } catch (err) {
    handleStorageError(err);
  }
}

export function computeOverallStats(
  questionProgress: QuestionProgressRecord[],
  videoProgress: VideoProgressRecord[],
  pdfProgress: PdfProgressRecord[],
  examAttempts: ExamAttemptRecord[],
  studyTime: StudyTimeRecord[]
): OverallStats {
  const qMap = new Map(questionProgress.map((q) => [q.questionId, q]));
  const vMap = new Map(videoProgress.map((v) => [v.videoId, v]));
  const pMap = new Map(pdfProgress.map((p) => [p.pdfId, p]));

  const chapterProgress: Record<number, ChapterComputedProgress> = {};
  let chaptersCompleted = 0;
  let totalChapterPercentSum = 0;

  for (const ch of CHAPTERS) {
    const videosCompleted = ch.videos.filter((v) => vMap.get(v.id)?.completed).length;
    const videosTotal = ch.videos.length;
    const summaryRec = pMap.get(ch.summaryPdf.id);
    const summaryOpened = Boolean(summaryRec?.opened);
    const summaryCompleted = Boolean(summaryRec?.completed);

    const questionsTotal = ch.primaryQuestions.length;
    let questionsSolved = 0;
    let questionsCorrect = 0;
    for (const q of ch.primaryQuestions) {
      const rec = qMap.get(q.id);
      if (rec?.solved) {
        questionsSolved++;
        if (rec.lastIsCorrect) questionsCorrect++;
      }
    }

    const passedChapterExam = examAttempts.some(
      (a) =>
        a.chapterId === ch.id &&
        a.section === 'chapter' &&
        a.totalQuestions >= 10 &&
        a.scorePercent >= 60
    );

    // Weighted transparent progress:
    // Videos: 30% (15% each)
    // Summary explicit completion: 20%
    // Chapter Questions (150 target): 50%
    const videoScore = videosTotal > 0 ? (videosCompleted / videosTotal) * 30 : 0;
    const summaryScore = summaryCompleted ? 20 : 0;
    const questionRatio = questionsTotal > 0 ? Math.min(1, questionsSolved / questionsTotal) : 0;
    const questionScore = Math.max(questionRatio, passedChapterExam ? 1 : 0) * 50;

    const percent = Math.round(videoScore + summaryScore + questionScore);
    const isCompleted =
      videosCompleted === videosTotal &&
      summaryCompleted &&
      (questionRatio >= 0.7 || passedChapterExam);

    const hasAnyProgress =
      videosCompleted > 0 || summaryOpened || summaryCompleted || questionsSolved > 0;
    const status: ChapterComputedProgress['status'] = isCompleted
      ? 'completed'
      : hasAnyProgress
      ? 'in-progress'
      : 'not-started';

    if (isCompleted) chaptersCompleted++;
    totalChapterPercentSum += percent;

    chapterProgress[ch.id] = {
      chapterId: ch.id,
      videosCompleted,
      videosTotal,
      summaryOpened,
      summaryCompleted,
      questionsSolved,
      questionsTotal,
      questionsCorrect,
      percent,
      isCompleted,
      status,
      passedChapterExam,
    };
  }

  const curriculumPercent = Math.round(totalChapterPercentSum / CHAPTERS.length);
  const videosCompleted = OFFICIAL_VIDEOS.filter((v) => vMap.get(v.id)?.completed).length;

  const chapterSummaryIds = CHAPTERS.map((c) => c.summaryPdf.id);
  const summariesOpened = chapterSummaryIds.filter((id) => pMap.get(id)?.opened).length;
  const summariesCompleted = chapterSummaryIds.filter((id) => pMap.get(id)?.completed).length;

  const dataSetsCompleted = PREVIOUS_DATA_SETS.filter((ds) => {
    if (pMap.get(ds.pdf.id)?.completed) return true;
    return ds.questions.length > 0 && ds.questions.every((q) => qMap.get(q.id)?.solved);
  }).length;

  // Unique solved questions across platform (deduped by canonicalKey so same question solved in 2 banks isn't double-counted!)
  const uniqueSolvedByCanonical = new Map<string, QuestionProgressRecord>();
  for (const rec of questionProgress) {
    if (!rec.solved) continue;
    const prev = uniqueSolvedByCanonical.get(rec.canonicalKey);
    if (!prev || rec.updatedAt > prev.updatedAt) {
      uniqueSolvedByCanonical.set(rec.canonicalKey, rec);
    }
  }

  const uniqueQuestionsSolved = uniqueSolvedByCanonical.size;
  let correctAnswersCount = 0;
  let wrongAnswersCount = 0;
  for (const rec of uniqueSolvedByCanonical.values()) {
    if (rec.lastIsCorrect) correctAnswersCount++;
    else wrongAnswersCount++;
  }

  const accuracyPercent =
    uniqueQuestionsSolved > 0 ? Math.round((correctAnswersCount / uniqueQuestionsSolved) * 100) : 0;

  const activeMistakesCount = questionProgress.filter((q) => q.inMistakesList).length;
  const favoritesCount = questionProgress.filter((q) => q.isFavorite).length;
  const savedForReviewCount = questionProgress.filter((q) => q.isSavedForReview).length;

  const examsCompletedCount = examAttempts.length;
  const bestExamScore =
    examsCompletedCount > 0 ? Math.max(...examAttempts.map((a) => a.scorePercent)) : 0;
  const averageExamScore =
    examsCompletedCount > 0
      ? Math.round(examAttempts.reduce((sum, a) => sum + a.scorePercent, 0) / examsCompletedCount)
      : 0;

  const totalStudySeconds = studyTime.reduce((sum, s) => sum + s.seconds, 0);
  const totalPrimaryQuestions = CHAPTERS.reduce((s, c) => s + c.primaryQuestions.length, 0);

  return {
    curriculumPercent,
    chaptersCompleted,
    totalChapters: CHAPTERS.length,
    videosCompleted,
    totalVideos: OFFICIAL_VIDEOS.length,
    summariesOpened,
    summariesCompleted,
    totalSummaries: CHAPTERS.length,
    dataSetsCompleted,
    totalDataSets: PREVIOUS_DATA_SETS.length,
    uniqueQuestionsSolved,
    totalPrimaryQuestions,
    correctAnswersCount,
    wrongAnswersCount,
    accuracyPercent,
    activeMistakesCount,
    favoritesCount,
    savedForReviewCount,
    examsCompletedCount,
    bestExamScore,
    averageExamScore,
    totalStudySeconds,
    chapterProgress,
  };
}

export async function exportBackupData(): Promise<BackupPayload> {
  const [
    questionProgress,
    videoProgress,
    pdfProgress,
    examAttempts,
    questionReports,
    activityLogs,
    studyTime,
  ] = await Promise.all([
    db.questionProgress.toArray(),
    db.videoProgress.toArray(),
    db.pdfProgress.toArray(),
    db.examAttempts.toArray(),
    db.questionReports.toArray(),
    db.activityLogs.toArray(),
    db.studyTime.toArray(),
  ]);

  return {
    schemaVersion: 1,
    app: 'think-platform',
    exportedAt: new Date().toISOString(),
    settings: loadSettings(),
    data: {
      questionProgress,
      videoProgress,
      pdfProgress,
      examAttempts,
      questionReports,
      activityLogs,
      studyTime,
    },
  };
}

export async function importBackupData(rawJson: string): Promise<{
  questionsRestored: number;
  examsRestored: number;
  videosRestored: number;
}> {
  let parsed: BackupPayload;
  try {
    parsed = JSON.parse(rawJson) as BackupPayload;
  } catch {
    throw new Error('ملف النسخة الاحتياطية غير صالح (تنسيق JSON غير صحيح).');
  }

  if (
    !parsed ||
    parsed.app !== 'think-platform' ||
    parsed.schemaVersion !== 1 ||
    !parsed.data ||
    !Array.isArray(parsed.data.questionProgress)
  ) {
    throw new Error('هذا الملف ليس نسخة احتياطية صالحة لمنصة التفكير العلمي والإبداعي.');
  }

  try {
    await db.transaction(
      'rw',
      [
        db.questionProgress,
        db.videoProgress,
        db.pdfProgress,
        db.examAttempts,
        db.questionReports,
        db.activityLogs,
        db.studyTime,
      ],
      async () => {
        await Promise.all([
          db.questionProgress.clear(),
          db.videoProgress.clear(),
          db.pdfProgress.clear(),
          db.examAttempts.clear(),
          db.questionReports.clear(),
          db.activityLogs.clear(),
          db.studyTime.clear(),
        ]);

        if (parsed.data.questionProgress?.length) {
          await db.questionProgress.bulkPut(parsed.data.questionProgress);
        }
        if (parsed.data.videoProgress?.length) {
          await db.videoProgress.bulkPut(parsed.data.videoProgress);
        }
        if (parsed.data.pdfProgress?.length) {
          await db.pdfProgress.bulkPut(parsed.data.pdfProgress);
        }
        if (parsed.data.examAttempts?.length) {
          await db.examAttempts.bulkPut(parsed.data.examAttempts);
        }
        if (parsed.data.questionReports?.length) {
          await db.questionReports.bulkPut(parsed.data.questionReports);
        }
        if (parsed.data.activityLogs?.length) {
          await db.activityLogs.bulkPut(parsed.data.activityLogs);
        }
        if (parsed.data.studyTime?.length) {
          await db.studyTime.bulkPut(parsed.data.studyTime);
        }
      }
    );

    if (parsed.settings) {
      saveSettings(parsed.settings);
    }

    return {
      questionsRestored: parsed.data.questionProgress.length,
      examsRestored: parsed.data.examAttempts?.length || 0,
      videosRestored: parsed.data.videoProgress?.filter((v) => v.completed).length || 0,
    };
  } catch (err) {
    handleStorageError(err);
  }
}

export async function resetAllProgress(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.questionProgress,
      db.videoProgress,
      db.pdfProgress,
      db.examAttempts,
      db.questionReports,
      db.activityLogs,
      db.studyTime,
    ],
    async () => {
      await Promise.all([
        db.questionProgress.clear(),
        db.videoProgress.clear(),
        db.pdfProgress.clear(),
        db.examAttempts.clear(),
        db.questionReports.clear(),
        db.activityLogs.clear(),
        db.studyTime.clear(),
      ]);
    }
  );
  const currentTheme = loadSettings().theme;
  resetSettings();
  saveSettings({ theme: currentTheme });
}

export async function getStorageEstimate(): Promise<{
  usageBytes?: number;
  quotaBytes?: number;
  percentUsed?: number;
}> {
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      const usage = est.usage ?? 0;
      const quota = est.quota ?? 0;
      return {
        usageBytes: usage,
        quotaBytes: quota,
        percentUsed: quota > 0 ? Math.round((usage / quota) * 100) : 0,
      };
    }
  } catch {
    // ignore
  }
  return {};
}
