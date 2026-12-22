import React from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Clock,
  RotateCcw,
  Star,
  XCircle,
} from 'lucide-react';
import type { ExamAttemptRecord, UnifiedQuestion } from '../../types';
import { useApp } from '../../context/AppContext';
import { setQuestionInMistakesList, toggleQuestionFavorite } from '../../storage/dataLayer';

interface ExamResultViewProps {
  attempt: ExamAttemptRecord;
  questions: UnifiedQuestion[];
  onRetryWrong: (wrongQuestions: UnifiedQuestion[]) => void;
  onRetakeAll: () => void;
  onExit: () => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs} ثانية`;
  return `${mins} دقيقة و${secs} ثانية`;
}

function getPerformanceRating(percent: number): { label: string; tone: string; message: string } {
  if (percent >= 90) {
    return {
      label: 'ممتاز',
      tone: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/50 dark:border-emerald-800',
      message: 'أداء رائع جداً! مستوى استيعابك متقدم وجاهز للامتحان بثقة.',
    };
  }
  if (percent >= 80) {
    return {
      label: 'جيد جداً',
      tone: 'text-teal-700 bg-teal-50 border-teal-200 dark:text-teal-300 dark:bg-teal-950/50 dark:border-teal-800',
      message: 'ممتاز، بقي القليل فقط للوصول إلى الدرجة النهائية. راجع أخطاءك الآن.',
    };
  }
  if (percent >= 65) {
    return {
      label: 'جيد',
      tone: 'text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-950/50 dark:border-indigo-800',
      message: 'مستوى جيد، ويُفضل إعادة حل الأسئلة الخاطئة لتثبيت المفاهيم.',
    };
  }
  if (percent >= 50) {
    return {
      label: 'مقبول',
      tone: 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/50 dark:border-amber-800',
      message: 'بداية جيدة، راجع الملخص والفيديوهات ثم أعد المحاولة لرفع نتيجتك.',
    };
  }
  return {
    label: 'يحتاج مراجعة',
    tone: 'text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-300 dark:bg-rose-950/50 dark:border-rose-800',
    message: 'لا تقلق! كل خطأ الآن هو درجة مضمونة في الامتحان. ابدأ بمراجعة الأخطاء أدناه.',
  };
}

export const ExamResultView: React.FC<ExamResultViewProps> = ({
  attempt,
  questions,
  onRetryWrong,
  onRetakeAll,
  onExit,
}) => {
  const { questionProgressMap, showToast } = useApp();
  const rating = getPerformanceRating(attempt.scorePercent);
  const qMap = new Map(questions.map((q) => [q.id, q]));

  const wrongDetails = attempt.details.filter((d) => !d.isCorrect);
  const wrongQuestions = wrongDetails
    .map((d) => qMap.get(d.questionId))
    .filter((q): q is UnifiedQuestion => Boolean(q));

  const handleToggleFavorite = async (q: UnifiedQuestion) => {
    const added = await toggleQuestionFavorite(q);
    showToast(added ? 'تمت إضافة السؤال إلى المفضلة.' : 'تمت إزالة السؤال من المفضلة.', 'info');
  };

  const handleToggleMistake = async (q: UnifiedQuestion, currentlyIn: boolean) => {
    await setQuestionInMistakesList(q, !currentlyIn);
    showToast(
      !currentlyIn ? 'تمت إضافة السؤال إلى قائمة مراجعة الأخطاء.' : 'تمت إزالة السؤال من قائمة الأخطاء.',
      'info'
    );
  };

  return (
    <div className="space-y-6">
      {/* Main Score Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Award className="h-3.5 w-3.5" />
              نتيجة الامتحان
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {attempt.sourceTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{rating.message}</p>
          </div>

          <div className={`rounded-2xl border px-5 py-3 text-center ${rating.tone}`}>
            <div className="text-3xl font-extrabold">{attempt.scorePercent}%</div>
            <div className="mt-0.5 text-xs font-bold">التقييم: {rating.label}</div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              الدرجة النهائية
            </div>
            <div className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
              {attempt.correctCount} / {attempt.totalQuestions}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <div className="flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              إجابات صحيحة
            </div>
            <div className="mt-1 text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
              {attempt.correctCount}
            </div>
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 dark:border-rose-900/50 dark:bg-rose-950/30">
            <div className="flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-300">
              <XCircle className="h-3.5 w-3.5" />
              إجابات خاطئة
            </div>
            <div className="mt-1 text-xl font-extrabold text-rose-700 dark:text-rose-300">
              {attempt.wrongCount}
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/30">
            <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
              غير مجابة
            </div>
            <div className="mt-1 text-xl font-extrabold text-amber-700 dark:text-amber-300">
              {attempt.unansweredCount}
            </div>
          </div>

          <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60 sm:col-span-1">
            <div className="flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Clock className="h-3.5 w-3.5" />
              وقت الامتحان
            </div>
            <div className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
              {formatDuration(attempt.durationSeconds)}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
          {wrongQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => onRetryWrong(wrongQuestions)}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-rose-700"
            >
              <RotateCcw className="h-4 w-4" />
              إعادة حل الأسئلة الخاطئة ({wrongQuestions.length})
            </button>
          )}
          <button
            type="button"
            onClick={onRetakeAll}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            <RotateCcw className="h-4 w-4" />
            إعادة الاختبار بالكامل
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            العودة إلى الإعدادات
          </button>
        </div>
      </div>

      {/* Wrong / Unanswered Questions Review */}
      {wrongDetails.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              مراجعة الأسئلة الخاطئة وغير المجابة ({wrongDetails.length})
            </h3>
          </div>

          {wrongDetails.map((detail, index) => {
            const q = qMap.get(detail.questionId);
            if (!q) return null;
            const prog = questionProgressMap.get(q.id);
            const isFav = Boolean(prog?.isFavorite);
            const inMistakes = Boolean(prog?.inMistakesList);

            const studentOpt = q.options.find((o) => o.id === detail.selectedOptionId);
            const correctOpt = q.options.find((o) => o.id === q.correctOptionId);

            return (
              <article
                key={q.id}
                className="rounded-2xl border border-rose-200/80 bg-white p-5 shadow-xs dark:border-rose-900/50 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                    سؤال #{index + 1} •{' '}
                    {detail.selectedOptionId === undefined && detail.essayEvaluation === undefined
                      ? 'لم تتم الإجابة'
                      : 'إجابة خاطئة'}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleToggleMistake(q, inMistakes)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                        inMistakes
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <AlertCircle className="h-3.5 w-3.5" />
                      {inMistakes ? 'في قائمة الأخطاء ✔' : 'إضافة لقائمة الأخطاء'}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleToggleFavorite(q)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                        isFav
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} />
                      {isFav ? 'في المفضلة' : 'مفضلة'}
                    </button>
                  </div>
                </div>

                <h4 className="mt-3 text-base font-bold leading-relaxed text-slate-900 dark:text-white">
                  {q.question}
                </h4>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-sm dark:border-rose-900/50 dark:bg-rose-950/30">
                    <span className="block text-xs font-bold text-rose-600 dark:text-rose-400">
                      إجابتك:
                    </span>
                    <span className="font-semibold text-rose-900 dark:text-rose-200">
                      {q.type === 'essay'
                        ? detail.essayEvaluation === 'wrong'
                          ? 'قمت بتقييمها كغير متقنة'
                          : 'لم يتم التقييم'
                        : studentOpt
                        ? studentOpt.text
                        : 'لم يتم اختيار إجابة'}
                    </span>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-sm dark:border-emerald-900/50 dark:bg-emerald-950/30">
                    <span className="block text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      الإجابة الصحيحة:
                    </span>
                    <span className="font-semibold text-emerald-900 dark:text-emerald-200">
                      {q.type === 'essay' ? q.modelAnswer : correctOpt?.text}
                    </span>
                  </div>
                </div>

                {q.explanation && (
                  <div className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                    <strong className="text-indigo-700 dark:text-indigo-400">التوضيح: </strong>
                    {q.explanation}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center dark:border-emerald-900/50 dark:bg-emerald-950/30">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" />
          <h3 className="mt-2 text-lg font-extrabold text-emerald-900 dark:text-emerald-200">
            مذهل! لم تخطئ في أي سؤال!
          </h3>
          <p className="mt-1 text-sm text-emerald-700 dark:text-emerald-300">
            أجبت على جميع الأسئلة بشكل صحيح تماماً. استمر في هذا المستوى المتميز!
          </p>
        </div>
      )}
    </div>
  );
};
