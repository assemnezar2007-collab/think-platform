import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flag,
  LayoutList,
  Maximize2,
  Minimize2,
  RotateCcw,
  Search,
  Shuffle,
  Square,
  Star,
  XCircle,
} from 'lucide-react';
import type {
  ExamAnswerDetail,
  ExamAttemptRecord,
  QuestionOption,
  QuestionSection,
  QuestionType,
  UnifiedQuestion,
} from '../../types';
import { useApp } from '../../context/AppContext';
import {
  logActivity,
  recordQuestionAnswer,
  saveExamAttempt,
  submitQuestionReport,
  toggleQuestionFavorite,
  toggleQuestionSavedForReview,
} from '../../storage/dataLayer';
import { ProgressBar } from '../common/ProgressBar';
import { ConfirmModal } from '../common/ConfirmModal';
import { ExamResultView } from './ExamResultView';

export type EngineMode = 'study' | 'exam';
type StudyLayout = 'list' | 'single';

interface QuestionEngineProps {
  title: string;
  sourceId: string;
  section: QuestionSection;
  chapterId?: number;
  questions: UnifiedQuestion[];
  initialMode?: EngineMode;
  autoStart?: boolean;
  recommendedMinutes?: number;
  routePath: string;
  initialSearch?: string;
  showChapterFilter?: boolean;
  showDifficultyFilter?: boolean;
  extraToolbarSlot?: React.ReactNode;
}

const ARABIC_LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ'];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function isSafeToShuffleOptions(options: QuestionOption[]): boolean {
  const positionalRegex =
    /(كل ما سبق|جميع ما سبق|لا شيء مما سبق|ليس مما سبق|غير ذلك|أ\s*[،,و]\s*ب|أ\s*[،,و]\s*ج|ب\s*[،,و]\s*ج|الأول والثاني|كلاهما)/;
  return !options.some((opt) => positionalRegex.test(opt.text));
}

function normalizeAr(s: string): string {
  return s
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// Sleek thin gray side quick-scroll rail for fast jumping across long question lists
const QuickScrollRail: React.FC<{ total: number; listRef: React.RefObject<HTMLDivElement | null> }> = ({
  total,
  listRef,
}) => {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [ratio, setRatio] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [hoverQ, setHoverQ] = useState<number | null>(null);

  useEffect(() => {
    const updateRatio = () => {
      const el = listRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = Math.max(1, el.offsetHeight - window.innerHeight * 0.65);
      const passed = Math.max(0, -rect.top + 120);
      setRatio(Math.min(1, passed / totalScrollable));
    };
    updateRatio();
    window.addEventListener('scroll', updateRatio, { passive: true });
    window.addEventListener('resize', updateRatio);
    return () => {
      window.removeEventListener('scroll', updateRatio);
      window.removeEventListener('resize', updateRatio);
    };
  }, [listRef, total]);

  const jumpToClientY = useCallback(
    (clientY: number) => {
      const rail = railRef.current;
      const list = listRef.current;
      if (!rail || !list) return;
      const rect = rail.getBoundingClientRect();
      const r = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      setRatio(r);
      const targetIndex = Math.min(total - 1, Math.floor(r * total));
      setHoverQ(targetIndex + 1);
      const card = list.querySelector(`[data-q-idx="${targetIndex}"]`);
      if (card) {
        card.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    },
    [listRef, total]
  );

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => jumpToClientY(e.clientY);
    const onUp = () => {
      setDragging(false);
      setHoverQ(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [dragging, jumpToClientY]);

  if (total < 6) return null;

  const currentApprox = Math.max(1, Math.min(total, Math.round(ratio * (total - 1)) + 1));

  return (
    <div
      className="fixed left-2 top-1/2 z-30 hidden -translate-y-1/2 select-none flex-col items-center sm:flex"
      aria-label="شريط التنقل السريع بين الأسئلة"
    >
      <div
        ref={railRef}
        onPointerDown={(e) => {
          e.preventDefault();
          setDragging(true);
          jumpToClientY(e.clientY);
        }}
        onPointerMove={(e) => {
          if (dragging) return;
          const rail = railRef.current;
          if (!rail) return;
          const rect = rail.getBoundingClientRect();
          const r = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
          setHoverQ(Math.min(total, Math.floor(r * total) + 1));
        }}
        onPointerLeave={() => {
          if (!dragging) setHoverQ(null);
        }}
        className="group relative flex h-64 w-5 cursor-pointer items-center justify-center"
        title="اسحب أو اضغط للانتقال السريع بين الأسئلة"
      >
        {/* Thin gray vertical line */}
        <div className="h-full w-1 rounded-full bg-slate-300/80 transition-all group-hover:w-1.5 group-hover:bg-slate-400/90 dark:bg-slate-700 dark:group-hover:bg-slate-600" />

        {/* Draggable thin gray handle */}
        <div
          className="pointer-events-none absolute w-2 rounded-full bg-slate-500 shadow-xs transition-all group-hover:w-2.5 group-hover:bg-indigo-600 dark:bg-slate-400 dark:group-hover:bg-indigo-400"
          style={{
            height: '32px',
            top: `calc(${ratio * 100}% - ${ratio * 32}px)`,
          }}
        />

        {/* Floating Question # Pill on Hover/Drag */}
        {(hoverQ !== null || dragging) && (
          <div className="pointer-events-none absolute left-6 whitespace-nowrap rounded-lg bg-slate-900/90 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-md dark:bg-slate-100 dark:text-slate-900">
            سؤال {hoverQ ?? currentApprox} / {total}
          </div>
        )}
      </div>
    </div>
  );
};

export const QuestionEngine: React.FC<QuestionEngineProps> = ({
  title,
  sourceId,
  section,
  chapterId,
  questions,
  initialMode = 'study',
  recommendedMinutes = 30,
  routePath,
  initialSearch = '',
  showChapterFilter = false,
  showDifficultyFilter = false,
  extraToolbarSlot,
}) => {
  const { questionProgressMap, showToast } = useApp();
  const listContainerRef = useRef<HTMLDivElement | null>(null);

  // Mode & Study layout (both Study AND Exam launch IMMEDIATELY with zero setup screen!)
  const [mode, setMode] = useState<EngineMode>(initialMode);
  const [studyLayout, setStudyLayout] = useState<StudyLayout>('list');
  const [examPhase, setExamPhase] = useState<'active' | 'result'>('active');

  // Filters & Custom Question Count
  const [typeFilter, setTypeFilter] = useState<'all' | QuestionType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unsolved' | 'solved' | 'wrong'>('all');
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'med' | 'hard'>('all');
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [questionCountLimit, setQuestionCountLimit] = useState<number>(0); // 0 = all
  const [customCountInput, setCustomCountInput] = useState<string>('');
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(false);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(false);
  const [timerEnabled, setTimerEnabled] = useState<boolean>(true);
  const [timerMinutes, setTimerMinutes] = useState<number>(recommendedMinutes);

  // Study interactive state
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [essayEvals, setEssayEvals] = useState<Record<string, 'correct' | 'wrong'>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [singleIndex, setSingleIndex] = useState<number>(0);

  // Exam active session state
  const [sessionId, setSessionId] = useState<string>(() => `sess_${Date.now()}`);
  const [examQuestions, setExamQuestions] = useState<UnifiedQuestion[]>([]);
  const [examOptionOrderMap, setExamOptionOrderMap] = useState<Record<string, QuestionOption[]>>({});
  const [examIndex, setExamIndex] = useState<number>(0);
  const [examSelected, setExamSelected] = useState<Record<string, string>>({});
  const [examFlagged, setExamFlagged] = useState<Record<string, boolean>>({});
  const [focusMode, setFocusMode] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(recommendedMinutes * 60);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState<boolean>(false);
  const [lastAttempt, setLastAttempt] = useState<ExamAttemptRecord | null>(null);
  const [customRetryPool, setCustomRetryPool] = useState<UnifiedQuestion[] | null>(null);
  const submittingRef = useRef(false);

  // Report modal
  const [reportingQuestion, setReportingQuestion] = useState<UnifiedQuestion | null>(null);
  const [reportReason, setReportReason] = useState<string>('خطأ إملائي أو في الصياغة');
  const [reportNote, setReportNote] = useState<string>('');

  const baseQuestions = customRetryPool ?? questions;

  // Exclude essays in Exam Mode automatically
  const modeCompatibleQuestions = useMemo(() => {
    if (mode === 'exam') {
      return baseQuestions.filter((q) => q.type !== 'essay');
    }
    return baseQuestions;
  }, [baseQuestions, mode]);

  const objectivePoolCount = useMemo(
    () => baseQuestions.filter((q) => q.type !== 'essay').length,
    [baseQuestions]
  );

  const availableTopics = useMemo(() => {
    const set = new Set<string>();
    for (const q of modeCompatibleQuestions) {
      if (q.topic) set.add(q.topic);
    }
    return [...set];
  }, [modeCompatibleQuestions]);

  const availableTypes = useMemo(() => {
    const set = new Set<QuestionType>();
    for (const q of modeCompatibleQuestions) set.add(q.type);
    return set;
  }, [modeCompatibleQuestions]);

  useEffect(() => {
    if (mode === 'exam' && typeFilter === 'essay') {
      setTypeFilter('all');
    }
  }, [mode, typeFilter]);

  const filteredQuestions = useMemo(() => {
    const needle = normalizeAr(searchQuery.trim());
    return modeCompatibleQuestions.filter((q) => {
      if (typeFilter !== 'all' && q.type !== typeFilter) return false;
      if (topicFilter !== 'all' && q.topic !== topicFilter) return false;
      if (chapterFilter !== 'all' && String(q.chapterId || '') !== chapterFilter) return false;
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;

      const prog = questionProgressMap.get(q.id);
      if (statusFilter === 'unsolved' && prog?.solved) return false;
      if (statusFilter === 'solved' && !prog?.solved) return false;
      if (statusFilter === 'wrong' && !(prog?.solved && prog?.lastIsCorrect === false)) return false;

      if (needle) {
        const hay = normalizeAr(
          `${q.question} ${q.options.map((o) => o.text).join(' ')} ${q.explanation || ''} ${q.topic || ''}`
        );
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [
    modeCompatibleQuestions,
    typeFilter,
    topicFilter,
    chapterFilter,
    difficultyFilter,
    statusFilter,
    searchQuery,
    questionProgressMap,
  ]);

  // Filtered objective questions (used when clicking Exam tab directly from Study mode!)
  const filteredObjectiveQuestions = useMemo(
    () => filteredQuestions.filter((q) => q.type !== 'essay'),
    [filteredQuestions]
  );

  const studyQuestions = useMemo(() => {
    let list = shuffleQuestions ? shuffleArray(filteredQuestions) : filteredQuestions;
    if (questionCountLimit > 0 && questionCountLimit < list.length) {
      list = list.slice(0, questionCountLimit);
    }
    return list;
  }, [filteredQuestions, shuffleQuestions, shuffleSeed, questionCountLimit]);

  const studyOptionOrderMap = useMemo(() => {
    const map: Record<string, QuestionOption[]> = {};
    for (const q of studyQuestions) {
      if (q.type === 'mcq' && shuffleOptions && isSafeToShuffleOptions(q.options)) {
        map[q.id] = shuffleArray(q.options);
      } else {
        map[q.id] = q.options;
      }
    }
    return map;
  }, [studyQuestions, shuffleOptions, shuffleSeed]);

  useEffect(() => {
    if (singleIndex >= studyQuestions.length && studyQuestions.length > 0) {
      setSingleIndex(0);
    }
  }, [studyQuestions.length, singleIndex]);

  const launchExamImmediately = useCallback(
    (opts?: {
      overrideQuestions?: UnifiedQuestion[];
      limit?: number;
      doShuffle?: boolean;
      minutes?: number;
    }) => {
      const rawPool = opts?.overrideQuestions ?? filteredObjectiveQuestions;
      const pool = rawPool.filter((q) => q.type !== 'essay');
      if (pool.length === 0) {
        showToast('لا توجد أسئلة اختيار من متعدد أو صح وخطأ متاحة للامتحان.', 'warning');
        setMode('study');
        return;
      }

      const useShuffle = opts?.doShuffle ?? shuffleQuestions;
      const useLimit = opts?.limit !== undefined ? opts.limit : questionCountLimit;
      const useMinutes = opts?.minutes ?? timerMinutes;

      let chosen = useShuffle && !opts?.overrideQuestions ? shuffleArray(pool) : [...pool];
      if (!opts?.overrideQuestions && useLimit > 0 && useLimit < chosen.length) {
        chosen = chosen.slice(0, useLimit);
      }

      const optMap: Record<string, QuestionOption[]> = {};
      for (const q of chosen) {
        if (q.type === 'mcq' && (opts?.doShuffle ?? shuffleOptions) && isSafeToShuffleOptions(q.options)) {
          optMap[q.id] = shuffleArray(q.options);
        } else {
          optMap[q.id] = q.options;
        }
      }

      setMode('exam');
      setSessionId(`sess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      setExamQuestions(chosen);
      setExamOptionOrderMap(optMap);
      setExamIndex(0);
      setExamSelected({});
      setExamFlagged({});
      setElapsedSeconds(0);
      setRemainingSeconds(useMinutes * 60);
      setLastAttempt(null);
      submittingRef.current = false;
      setExamPhase('active');

      void logActivity({
        type: 'exam',
        title: `بدء امتحان: ${title}`,
        route: routePath,
        meta: `${chosen.length} سؤال`,
      });
    },
    [
      filteredObjectiveQuestions,
      shuffleQuestions,
      shuffleOptions,
      questionCountLimit,
      timerMinutes,
      title,
      routePath,
      showToast,
    ]
  );

  // Auto-launch Exam immediately if page opened with initialMode === 'exam'
  useEffect(() => {
    if (initialMode === 'exam' && questions.length > 0 && examQuestions.length === 0 && examPhase === 'active') {
      launchExamImmediately({ overrideQuestions: questions });
    }
  }, [initialMode, questions.length]);

  // Exam Timer
  useEffect(() => {
    if (mode !== 'exam' || examPhase !== 'active') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      if (timerEnabled) {
        setRemainingSeconds((prev) => Math.max(0, prev - 1));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, examPhase, timerEnabled, sessionId]);

  useEffect(() => {
    if (
      mode === 'exam' &&
      examPhase === 'active' &&
      timerEnabled &&
      remainingSeconds === 0 &&
      examQuestions.length > 0 &&
      !submittingRef.current
    ) {
      void handleFinalizeExam(true);
    }
  }, [mode, examPhase, timerEnabled, remainingSeconds, examQuestions.length]);

  const applyCustomCount = (valStr: string, restartExamIfActive = false) => {
    setCustomCountInput(valStr);
    const trimmed = valStr.trim();
    if (!trimmed) {
      setQuestionCountLimit(0);
      if (restartExamIfActive && mode === 'exam' && examPhase === 'active') {
        launchExamImmediately({ limit: 0 });
      }
      return;
    }
    const parsed = parseInt(trimmed, 10);
    if (!Number.isNaN(parsed) && parsed >= 1) {
      const clamped = Math.min(parsed, Math.max(1, filteredQuestions.length));
      setQuestionCountLimit(clamped);
      if (restartExamIfActive && mode === 'exam' && examPhase === 'active') {
        launchExamImmediately({ limit: clamped });
      }
    }
  };

  const handleSelectStudyOption = (question: UnifiedQuestion, optionId: string) => {
    if (revealedIds[question.id]) return;
    setSelectedOptions((prev) => ({ ...prev, [question.id]: optionId }));
  };

  const handleRevealStudyAnswer = async (question: UnifiedQuestion) => {
    setRevealedIds((prev) => ({ ...prev, [question.id]: true }));
    const picked = selectedOptions[question.id];
    if (question.type !== 'essay' && picked) {
      const isCorrect = picked === question.correctOptionId;
      try {
        await recordQuestionAnswer(question, {
          selectedOptionId: picked,
          isCorrect,
          addToMistakesOnWrong: true,
        });
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'تعذر حفظ الإجابة', 'error');
      }
    }
  };

  const handleEvaluateEssay = async (
    question: UnifiedQuestion,
    evaluation: 'correct' | 'wrong'
  ) => {
    setEssayEvals((prev) => ({ ...prev, [question.id]: evaluation }));
    try {
      await recordQuestionAnswer(question, {
        essayEvaluation: evaluation,
        isCorrect: evaluation === 'correct',
        addToMistakesOnWrong: true,
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر حفظ التقييم', 'error');
    }
  };

  const handleToggleFavorite = async (question: UnifiedQuestion) => {
    const added = await toggleQuestionFavorite(question);
    showToast(added ? 'تمت الإضافة للمفضلة ★' : 'تمت الإزالة من المفضلة', 'info');
  };

  const handleToggleSaveForReview = async (question: UnifiedQuestion) => {
    const added = await toggleQuestionSavedForReview(question);
    showToast(added ? 'تم الحفظ للمراجعة' : 'تمت الإزالة من المحفوظات', 'info');
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingQuestion) return;
    await submitQuestionReport(reportingQuestion, reportReason, reportNote);
    setReportingQuestion(null);
    setReportNote('');
    showToast('تم حفظ ملاحظتك بنجاح.', 'success');
  };

  const handleFinalizeExam = async (autoTimedOut = false) => {
    if (submittingRef.current || examQuestions.length === 0) return;
    submittingRef.current = true;
    setConfirmSubmitOpen(false);
    setFocusMode(false);

    const details: ExamAnswerDetail[] = examQuestions.map((q) => {
      const picked = examSelected[q.id];
      return {
        questionId: q.id,
        selectedOptionId: picked,
        isCorrect: picked !== undefined && picked === q.correctOptionId,
        flagged: Boolean(examFlagged[q.id]),
      };
    });

    try {
      const attempt = await saveExamAttempt({
        sourceId,
        sourceTitle: title,
        section,
        chapterId,
        questions: examQuestions,
        details,
        durationSeconds: elapsedSeconds,
        sessionId,
        route: routePath,
      });
      setLastAttempt(attempt);
      setExamPhase('result');
      showToast(
        autoTimedOut ? 'انتهى الوقت وتم تسليم الامتحان تلقائياً.' : 'تم تصحيح الامتحان بنجاح!',
        autoTimedOut ? 'warning' : 'success'
      );
    } catch (err) {
      submittingRef.current = false;
      showToast(err instanceof Error ? err.message : 'تعذر حفظ النتيجة', 'error');
    }
  };

  const examStats = useMemo(() => {
    let answered = 0;
    let flagged = 0;
    for (const q of examQuestions) {
      if (examSelected[q.id] !== undefined) answered++;
      if (examFlagged[q.id]) flagged++;
    }
    return {
      total: examQuestions.length,
      answered,
      unanswered: Math.max(0, examQuestions.length - answered),
      flagged,
    };
  }, [examQuestions, examSelected, examFlagged]);

  // Render one Study Question Card
  const renderStudyQuestionCard = (q: UnifiedQuestion, displayNumber: number, idxInList: number) => {
    const qProgress = questionProgressMap.get(q.id);
    const isFavorite = Boolean(qProgress?.isFavorite);
    const isSaved = Boolean(qProgress?.isSavedForReview);
    const isRevealed = Boolean(revealedIds[q.id]);
    const pickedOptionId = selectedOptions[q.id];
    const pickedEssayEval = essayEvals[q.id];
    const opts = studyOptionOrderMap[q.id] || q.options;

    return (
      <article
        key={q.id}
        data-q-idx={idxInList}
        className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-7 min-w-[1.75rem] items-center justify-center rounded-lg bg-indigo-600 px-2 text-xs font-extrabold text-white">
              {displayNumber}
            </span>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {q.type === 'mcq' ? 'اختيار من متعدد' : q.type === 'tf' ? 'صح أو خطأ' : 'مقالي'}
            </span>
            {q.topic && (
              <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {q.topic}
              </span>
            )}
            {q.difficulty && (
              <span
                className={`rounded-lg px-2 py-0.5 text-xs font-bold ${
                  q.difficulty === 'hard'
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
              >
                {q.difficulty === 'hard' ? 'صعب' : 'متوسط'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void handleToggleFavorite(q)}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors ${
                isFavorite
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  : 'border border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400'
              }`}
              title="مفضلة"
            >
              <Star className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => void handleToggleSaveForReview(q)}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors ${
                isSaved
                  ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'border border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400'
              }`}
              title="حفظ للمراجعة"
            >
              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setReportingQuestion(q)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:hover:bg-rose-950/40"
              title="إبلاغ عن ملاحظة"
            >
              <Flag className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <h3 className="mt-4 text-base font-extrabold leading-relaxed text-slate-900 dark:text-white sm:text-lg">
          {q.question}
        </h3>

        {q.type !== 'essay' ? (
          <div className={`mt-4 grid gap-2.5 ${q.type === 'tf' ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
            {opts.map((opt, idx) => {
              const isSelected = pickedOptionId === opt.id;
              const isCorrectOpt = opt.id === q.correctOptionId;

              let btnClass =
                'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100 dark:hover:border-indigo-500';

              if (isRevealed) {
                if (isCorrectOpt) {
                  btnClass =
                    'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100';
                } else if (isSelected && !isCorrectOpt) {
                  btnClass =
                    'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-100';
                } else {
                  btnClass =
                    'border-slate-200 bg-white opacity-60 dark:border-slate-800 dark:bg-slate-900';
                }
              } else if (isSelected) {
                btnClass =
                  'border-indigo-600 bg-indigo-50 text-indigo-950 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-indigo-100';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isRevealed}
                  onClick={() => handleSelectStudyOption(q, opt.id)}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-right transition-all ${btnClass}`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                        isRevealed && isCorrectOpt
                          ? 'bg-emerald-600 text-white'
                          : isRevealed && isSelected && !isCorrectOpt
                          ? 'bg-rose-600 text-white'
                          : isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white text-slate-600 shadow-2xs dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {q.type === 'tf'
                        ? opt.id === 'tf-true'
                          ? '✔'
                          : '✘'
                        : ARABIC_LETTERS[idx] || idx + 1}
                    </span>
                    <span className="text-sm font-bold leading-relaxed">{opt.text}</span>
                  </span>

                  {isRevealed && isCorrectOpt && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {isRevealed && isSelected && !isCorrectOpt && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                  )}
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="mt-4">
          {!isRevealed ? (
            <button
              type="button"
              onClick={() => void handleRevealStudyAnswer(q)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow-2xs transition-colors hover:bg-indigo-700"
            >
              <Eye className="h-4 w-4" />
              إظهار الإجابة
            </button>
          ) : (
            <div
              className={`rounded-xl border p-4 ${
                q.type === 'essay' || !pickedOptionId
                  ? 'border-indigo-200 bg-indigo-50/70 dark:border-indigo-900/60 dark:bg-indigo-950/30'
                  : pickedOptionId === q.correctOptionId
                  ? 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-900/60 dark:bg-emerald-950/30'
                  : 'border-rose-200 bg-rose-50/80 dark:border-rose-900/60 dark:bg-rose-950/30'
              }`}
            >
              {q.type !== 'essay' ? (
                <>
                  <div className="text-xs font-extrabold sm:text-sm">
                    {!pickedOptionId ? (
                      <span className="text-indigo-800 dark:text-indigo-300">
                        الإجابة الصحيحة:{' '}
                        {q.options.find((o) => o.id === q.correctOptionId)?.text}
                      </span>
                    ) : pickedOptionId === q.correctOptionId ? (
                      <span className="text-emerald-700 dark:text-emerald-300">✔ إجابة صحيحة</span>
                    ) : (
                      <span className="text-rose-700 dark:text-rose-300">
                        ✘ إجابة خاطئة — الصواب:{' '}
                        {q.options.find((o) => o.id === q.correctOptionId)?.text}
                      </span>
                    )}
                  </div>
                  {q.explanation && (
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
                      <strong>التوضيح: </strong>
                      {q.explanation}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <div className="text-xs font-extrabold text-indigo-800 dark:text-indigo-300">
                    الإجابة النموذجية:
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                    {q.modelAnswer}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleEvaluateEssay(q, 'correct')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        pickedEssayEval === 'correct'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white text-emerald-700 ring-1 ring-emerald-300 dark:bg-slate-900 dark:text-emerald-300'
                      }`}
                    >
                      ✔ فاهمها
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleEvaluateEssay(q, 'wrong')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        pickedEssayEval === 'wrong'
                          ? 'bg-rose-600 text-white'
                          : 'bg-white text-rose-700 ring-1 ring-rose-300 dark:bg-slate-900 dark:text-rose-300'
                      }`}
                    >
                      ✘ أحتاج مراجعتها
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </article>
    );
  };

  // =================== EXAM RESULT VIEW ===================
  if (mode === 'exam' && examPhase === 'result' && lastAttempt) {
    return (
      <ExamResultView
        attempt={lastAttempt}
        questions={examQuestions}
        onRetryWrong={(wrongQs) => {
          setCustomRetryPool(wrongQs);
          setMode('study');
          setStudyLayout('list');
          setSelectedOptions({});
          setRevealedIds({});
        }}
        onRetakeAll={() => launchExamImmediately({ overrideQuestions: examQuestions })}
        onExit={() => setMode('study')}
      />
    );
  }

  // =================== EXAM ACTIVE VIEW (STARTS IMMEDIATELY!) ===================
  if (mode === 'exam' && examPhase === 'active') {
    const currentExamQ = examQuestions[examIndex];
    if (!currentExamQ) {
      return (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setMode('study')}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white"
          >
            العودة إلى المذاكرة
          </button>
        </div>
      );
    }

    const opts = examOptionOrderMap[currentExamQ.id] || currentExamQ.options;
    const picked = examSelected[currentExamQ.id];
    const isFlagged = Boolean(examFlagged[currentExamQ.id]);
    const progressPercent = ((examIndex + 1) / examQuestions.length) * 100;

    return (
      <div className={focusMode ? 'fixed inset-0 z-50 overflow-y-auto bg-slate-50 p-4 dark:bg-slate-950 sm:p-8' : ''}>
        <div className={`mx-auto space-y-4 ${focusMode ? 'max-w-5xl' : ''}`}>
          {/* Exam Top Bar with Mode Switcher + Inline Count Picker + Timer */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setFocusMode(false);
                    setMode('study');
                  }}
                  className="rounded-lg px-3 py-1 text-xs font-extrabold text-slate-600 hover:text-slate-900 dark:text-slate-300"
                >
                  المذاكرة
                </button>
                <span className="rounded-lg bg-teal-600 px-3 py-1 text-xs font-extrabold text-white">
                  وضع الامتحان ({examQuestions.length})
                </span>
              </div>

              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 sm:text-sm">
                سؤال {examIndex + 1} من {examQuestions.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Quick Custom Count Selector right inside Exam Bar */}
              <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">
                <span className="font-bold text-slate-500">العدد:</span>
                <input
                  type="number"
                  min={1}
                  max={filteredObjectiveQuestions.length}
                  value={customCountInput}
                  onChange={(e) => applyCustomCount(e.target.value, true)}
                  placeholder={`${filteredObjectiveQuestions.length}`}
                  aria-label="تحديد عدد أسئلة الامتحان"
                  className="w-14 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-center text-xs font-bold dark:border-slate-600 dark:bg-slate-900"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  const nextShuffle = !shuffleQuestions;
                  setShuffleQuestions(nextShuffle);
                  setShuffleOptions(nextShuffle);
                  launchExamImmediately({ doShuffle: nextShuffle });
                }}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold ${
                  shuffleQuestions
                    ? 'border-teal-500 bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}
                title="ترتيب عشوائي"
              >
                <Shuffle className="h-3.5 w-3.5" />
                عشوائي
              </button>

              {timerEnabled && (
                <button
                  type="button"
                  onClick={() => setTimerEnabled(false)}
                  title="اضغط لإيقاف المؤقت"
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                    remainingSeconds <= 120
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {formatTimer(remainingSeconds)}
                </button>
              )}

              <button
                type="button"
                onClick={() => setFocusMode((f) => !f)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                title="وضع التركيز"
              >
                {focusMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(true)}
                className="rounded-xl bg-teal-600 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-teal-700"
              >
                إنهاء الامتحان
              </button>
            </div>
          </div>

          <ProgressBar value={progressPercent} size="sm" color="teal" />

          <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 sm:p-7">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {currentExamQ.type === 'mcq' ? 'اختيار من متعدد' : 'صح أو خطأ'}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setExamFlagged((prev) => ({
                      ...prev,
                      [currentExamQ.id]: !prev[currentExamQ.id],
                    }))
                  }
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${
                    isFlagged
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                      : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  {isFlagged ? 'محدد للمراجعة' : 'علامة مراجعة'}
                </button>
              </div>

              <h3 className="mt-5 text-lg font-extrabold leading-relaxed text-slate-900 dark:text-white sm:text-xl">
                {currentExamQ.question}
              </h3>

              <div className={`mt-5 grid gap-3 ${currentExamQ.type === 'tf' ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
                {opts.map((opt, idx) => {
                  const isSelected = picked === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setExamSelected((prev) => ({ ...prev, [currentExamQ.id]: opt.id }))
                      }
                      className={`flex items-center gap-3 rounded-2xl border p-4 text-right transition-all ${
                        isSelected
                          ? 'border-teal-600 bg-teal-50 text-teal-950 ring-2 ring-teal-500/20 dark:border-teal-400 dark:bg-teal-950/50 dark:text-teal-100'
                          : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-teal-400 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                          isSelected
                            ? 'bg-teal-600 text-white'
                            : 'bg-white text-slate-600 shadow-2xs dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {currentExamQ.type === 'tf'
                          ? opt.id === 'tf-true'
                            ? '✔'
                            : '✘'
                          : ARABIC_LETTERS[idx] || idx + 1}
                      </span>
                      <span className="text-sm font-bold leading-relaxed sm:text-base">
                        {opt.text}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-7 flex items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setExamIndex((i) => Math.max(0, i - 1))}
                  disabled={examIndex === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <ChevronRight className="h-4 w-4" />
                  السابق
                </button>

                {examIndex < examQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setExamIndex((i) => Math.min(examQuestions.length - 1, i + 1))}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 dark:bg-indigo-600"
                  >
                    التالي
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmSubmitOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-teal-700"
                  >
                    إنهاء وتسليم الامتحان
                  </button>
                )}
              </div>
            </article>

            {/* Exam Question Grid Sidebar */}
            <aside className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  أرقام الأسئلة
                </h4>
                <span className="text-xs font-bold text-teal-600 dark:text-teal-400">
                  {examStats.answered}/{examStats.total}
                </span>
              </div>

              <div className="mt-3 grid max-h-80 grid-cols-5 gap-2 overflow-y-auto p-1">
                {examQuestions.map((q, idx) => {
                  const answered = examSelected[q.id] !== undefined;
                  const flagged = Boolean(examFlagged[q.id]);
                  const isCurrent = idx === examIndex;

                  let boxCls =
                    'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300';
                  if (answered && flagged) boxCls = 'bg-amber-500 text-white';
                  else if (flagged)
                    boxCls = 'bg-amber-100 text-amber-800 border border-amber-400 dark:bg-amber-950/70 dark:text-amber-200';
                  else if (answered) boxCls = 'bg-teal-600 text-white';

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setExamIndex(idx)}
                      className={`flex h-9 items-center justify-center rounded-xl text-xs font-extrabold ${boxCls} ${
                        isCurrent
                          ? 'ring-2 ring-indigo-600 ring-offset-2 dark:ring-indigo-400 dark:ring-offset-slate-900'
                          : ''
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(true)}
                className="mt-4 w-full rounded-xl bg-teal-600 py-2.5 text-xs font-extrabold text-white hover:bg-teal-700"
              >
                إنهاء الامتحان
              </button>
            </aside>
          </div>
        </div>

        <ConfirmModal
          open={confirmSubmitOpen}
          title="تأكيد إنهاء الامتحان"
          description="هل تريد تسليم إجاباتك وعرض النتيجة الآن؟"
          confirmLabel="تسليم وإظهار النتيجة"
          cancelLabel="متابعة الامتحان"
          onConfirm={() => void handleFinalizeExam(false)}
          onCancel={() => setConfirmSubmitOpen(false)}
        >
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-teal-50 p-3 dark:bg-teal-950/40">
              <div className="text-lg font-extrabold text-teal-700 dark:text-teal-300">
                {examStats.answered}
              </div>
              <div className="text-[11px] font-bold text-teal-800 dark:text-teal-200">مجاب</div>
            </div>
            <div className="rounded-xl bg-rose-50 p-3 dark:bg-rose-950/40">
              <div className="text-lg font-extrabold text-rose-700 dark:text-rose-300">
                {examStats.unanswered}
              </div>
              <div className="text-[11px] font-bold text-rose-800 dark:text-rose-200">غير مجاب</div>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 dark:bg-amber-950/40">
              <div className="text-lg font-extrabold text-amber-700 dark:text-amber-300">
                {examStats.flagged}
              </div>
              <div className="text-[11px] font-bold text-amber-800 dark:text-amber-200">للمراجعة</div>
            </div>
          </div>
        </ConfirmModal>
      </div>
    );
  }

  // =================== IMMEDIATE STUDY VIEW ===================
  return (
    <div className="space-y-4">
      {/* Compact Top Control Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Mode Switcher — Clicking "وضع الامتحان" starts Exam IMMEDIATELY! */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode('study')}
              className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-extrabold text-white shadow-2xs"
            >
              المذاكرة ({studyQuestions.length})
            </button>
            <button
              type="button"
              onClick={() => launchExamImmediately()}
              className="rounded-lg px-4 py-1.5 text-xs font-extrabold text-slate-600 transition-colors hover:bg-teal-50 hover:text-teal-700 dark:text-slate-300 dark:hover:bg-teal-950/40 dark:hover:text-teal-300"
            >
              وضع الامتحان ({filteredObjectiveQuestions.length > 0 ? (questionCountLimit > 0 ? Math.min(questionCountLimit, filteredObjectiveQuestions.length) : filteredObjectiveQuestions.length) : objectivePoolCount})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 p-0.5 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setStudyLayout('list')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                  studyLayout === 'list'
                    ? 'bg-slate-900 text-white dark:bg-indigo-600'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <LayoutList className="h-3.5 w-3.5" />
                قائمة واحدة
              </button>
              <button
                type="button"
                onClick={() => setStudyLayout('single')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                  studyLayout === 'single'
                    ? 'bg-slate-900 text-white dark:bg-indigo-600'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Square className="h-3.5 w-3.5" />
                سؤال بسؤال
              </button>
            </div>

            {customRetryPool && (
              <button
                type="button"
                onClick={() => setCustomRetryPool(null)}
                className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
              >
                عرض كل الأسئلة
              </button>
            )}

            {extraToolbarSlot}
          </div>
        </div>

        {/* Clean Single-Row Filters + Custom Question Count Input */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="relative min-w-[160px] flex-1">
            <Search className="pointer-events-none absolute right-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث في الأسئلة..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-8 pl-3 text-xs font-medium focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | QuestionType)}
            aria-label="النوع"
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">كل الأنواع</option>
            {availableTypes.has('mcq') && <option value="mcq">اختيار من متعدد</option>}
            {availableTypes.has('tf') && <option value="tf">صح أو خطأ</option>}
            {availableTypes.has('essay') && <option value="essay">مقالي</option>}
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | 'unsolved' | 'solved' | 'wrong')
            }
            aria-label="الحالة"
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">الكل</option>
            <option value="unsolved">غير المحلولة</option>
            <option value="solved">المحلولة</option>
            <option value="wrong">الخاطئة</option>
          </select>

          {showChapterFilter && (
            <select
              value={chapterFilter}
              onChange={(e) => setChapterFilter(e.target.value)}
              aria-label="الفصل"
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="all">كل الفصول</option>
              <option value="1">الفصل الأول</option>
              <option value="2">الفصل الثاني</option>
              <option value="3">الفصل الثالث</option>
              <option value="4">الفصل الرابع</option>
            </select>
          )}

          {showDifficultyFilter && (
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as 'all' | 'med' | 'hard')}
              aria-label="الصعوبة"
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="all">كل المستويات</option>
              <option value="med">متوسط</option>
              <option value="hard">صعب</option>
            </select>
          )}

          {availableTopics.length > 1 && (
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              aria-label="الموضوع"
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="all">كل الموضوعات</option>
              {availableTopics.map((tp) => (
                <option key={tp} value={tp}>
                  {tp}
                </option>
              ))}
            </select>
          )}

          {/* Custom Question Count Selector (Presets + Free Numeric Input!) */}
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 dark:border-slate-700 dark:bg-slate-800">
            <span className="text-[11px] font-bold text-slate-500">عدد الأسئلة:</span>
            <input
              type="number"
              min={1}
              max={filteredQuestions.length}
              value={customCountInput}
              onChange={(e) => applyCustomCount(e.target.value)}
              placeholder={`الكل (${filteredQuestions.length})`}
              aria-label="اختر عدد الأسئلة"
              className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-center text-xs font-bold text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            />
            <select
              value={[0, 10, 20, 30, 50, 100].includes(questionCountLimit) ? questionCountLimit : -1}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v >= 0) {
                  setQuestionCountLimit(v);
                  setCustomCountInput(v === 0 ? '' : String(v));
                }
              }}
              aria-label="اختيار سريع لعدد الأسئلة"
              className="rounded-lg bg-transparent py-0.5 text-xs font-bold text-slate-600 focus:outline-none dark:text-slate-300"
            >
              <option value={0}>الكل</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={30}>30</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              {![0, 10, 20, 30, 50, 100].includes(questionCountLimit) && (
                <option value={-1}>{questionCountLimit}</option>
              )}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setShuffleQuestions((s) => !s);
              setShuffleOptions((s) => !s);
              setShuffleSeed((n) => n + 1);
            }}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-colors ${
              shuffleQuestions
                ? 'border-indigo-400 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
            title="ترتيب عشوائي"
          >
            <Shuffle className="h-3.5 w-3.5" />
            عشوائي
          </button>

          {(searchQuery ||
            typeFilter !== 'all' ||
            statusFilter !== 'all' ||
            topicFilter !== 'all' ||
            chapterFilter !== 'all' ||
            difficultyFilter !== 'all' ||
            questionCountLimit > 0) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setTypeFilter('all');
                setStatusFilter('all');
                setTopicFilter('all');
                setChapterFilter('all');
                setDifficultyFilter('all');
                setQuestionCountLimit(0);
                setCustomCountInput('');
              }}
              className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
              title="إعادة ضبط الفلاتر"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Study Questions */}
      {studyQuestions.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          لا توجد أسئلة مطابقة للفلاتر الحالية.
        </div>
      ) : studyLayout === 'list' ? (
        <>
          <div ref={listContainerRef} className="space-y-4">
            {studyQuestions.map((q, idx) => renderStudyQuestionCard(q, idx + 1, idx))}
          </div>
          <QuickScrollRail total={studyQuestions.length} listRef={listContainerRef} />
        </>
      ) : (
        (() => {
          const q = studyQuestions[singleIndex];
          if (!q) return null;
          const isRevealed = Boolean(revealedIds[q.id]);
          return (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>
                  سؤال {singleIndex + 1} من {studyQuestions.length}
                </span>
                <div className="w-40">
                  <ProgressBar
                    value={((singleIndex + 1) / studyQuestions.length) * 100}
                    size="sm"
                  />
                </div>
              </div>

              {renderStudyQuestionCard(q, singleIndex + 1, singleIndex)}

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSingleIndex((i) => Math.max(0, i - 1))}
                  disabled={singleIndex === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <ChevronRight className="h-4 w-4" />
                  السابق
                </button>

                <div className="flex items-center gap-2">
                  {!isRevealed && (
                    <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                      اضغط «إظهار الإجابة» أولاً
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setSingleIndex((i) => Math.min(studyQuestions.length - 1, i + 1))
                    }
                    disabled={!isRevealed || singleIndex >= studyQuestions.length - 1}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-indigo-600"
                  >
                    التالي
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })()
      )}

      {/* Report Question Modal */}
      {reportingQuestion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setReportingQuestion(null)}
        >
          <form
            onSubmit={(e) => void handleSubmitReport(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              إبلاغ عن ملاحظة في السؤال
            </h3>
            <div className="mt-4 space-y-3">
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="خطأ إملائي أو في الصياغة">خطأ إملائي أو في الصياغة</option>
                <option value="شك في الإجابة الصحيحة">شك في الإجابة الصحيحة</option>
                <option value="الشرح يحتاج توضيحاً إضافياً">الشرح يحتاج توضيحاً إضافياً</option>
              </select>
              <textarea
                rows={3}
                value={reportNote}
                onChange={(e) => setReportNote(e.target.value)}
                placeholder="ملاحظة إضافية (اختياري)..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportingQuestion(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
              >
                حفظ
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
