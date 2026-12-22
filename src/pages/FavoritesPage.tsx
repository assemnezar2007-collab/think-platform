import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, BookOpen, Play, Star, Trash2 } from 'lucide-react';
import { QUESTION_BY_ID } from '../data/courseData';
import type { UnifiedQuestion } from '../types';
import { useApp } from '../context/AppContext';
import { toggleQuestionFavorite, toggleQuestionSavedForReview } from '../storage/dataLayer';
import { QuestionEngine, type EngineMode } from '../components/questions/QuestionEngine';

export const FavoritesPage: React.FC = () => {
  const { questionProgressMap, showToast } = useApp();
  const [tab, setTab] = useState<'favorites' | 'saved'>('favorites');
  const [activePractice, setActivePractice] = useState<{
    questions: UnifiedQuestion[];
    mode: EngineMode;
  } | null>(null);

  const favoriteQuestions = useMemo(() => {
    const out: UnifiedQuestion[] = [];
    for (const rec of questionProgressMap.values()) {
      if (rec.isFavorite && QUESTION_BY_ID[rec.questionId]) {
        out.push(QUESTION_BY_ID[rec.questionId]);
      }
    }
    return out;
  }, [questionProgressMap]);

  const savedQuestions = useMemo(() => {
    const out: UnifiedQuestion[] = [];
    for (const rec of questionProgressMap.values()) {
      if (rec.isSavedForReview && QUESTION_BY_ID[rec.questionId]) {
        out.push(QUESTION_BY_ID[rec.questionId]);
      }
    }
    return out;
  }, [questionProgressMap]);

  const currentList = tab === 'favorites' ? favoriteQuestions : savedQuestions;

  if (activePractice) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setActivePractice(null)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowRight className="h-4 w-4" />
          العودة إلى المفضلة
        </button>

        <QuestionEngine
          title={tab === 'favorites' ? 'الأسئلة المفضلة' : 'الأسئلة المحفوظة'}
          sourceId={tab === 'favorites' ? 'favorites-quiz' : 'saved-quiz'}
          section="comprehensive-bank"
          questions={activePractice.questions}
          initialMode={activePractice.mode}
          autoStart={activePractice.mode === 'exam'}
          recommendedMinutes={25}
          routePath="/favorites"
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            الأسئلة المفضلة
          </h1>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setTab('favorites')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                tab === 'favorites'
                  ? 'bg-amber-500 text-white'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Star className="h-3.5 w-3.5" />
              المفضلة ({favoriteQuestions.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('saved')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                tab === 'saved'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              المحفوظة ({savedQuestions.length})
            </button>
          </div>
        </div>

        {currentList.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActivePractice({ questions: currentList, mode: 'study' })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-indigo-700"
            >
              <BookOpen className="h-3.5 w-3.5" />
              مذاكرة ({currentList.length})
            </button>
            <button
              type="button"
              onClick={() => {
                const objective = currentList.filter((q) => q.type !== 'essay');
                if (objective.length === 0) {
                  showToast('القائمة تحتوي على أسئلة مقالية فقط؛ استخدم «مذاكرة».', 'warning');
                  return;
                }
                setActivePractice({ questions: objective, mode: 'exam' });
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-amber-700"
            >
              <Play className="h-3.5 w-3.5" />
              اختبار
            </button>
          </div>
        )}
      </div>

      {currentList.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <Star className="mx-auto h-10 w-10 text-amber-400" />
          <p className="mt-2 text-base font-extrabold text-slate-900 dark:text-white">
            لا توجد أسئلة هنا بعد
          </p>
          <Link
            to="/comprehensive-bank"
            className="mt-4 inline-flex rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white"
          >
            تصفح الأسئلة
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {currentList.map((q) => {
            const correctOpt = q.options.find((o) => o.id === q.correctOptionId);
            return (
              <article
                key={q.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    {q.sourceLabel}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      if (tab === 'favorites') {
                        await toggleQuestionFavorite(q);
                      } else {
                        await toggleQuestionSavedForReview(q);
                      }
                      showToast('تمت الإزالة', 'info');
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-500 hover:text-rose-600 dark:border-slate-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    إزالة
                  </button>
                </div>

                <h3 className="mt-3 text-base font-extrabold text-slate-900 dark:text-white">
                  {q.question}
                </h3>

                <div className="mt-3 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                  الصواب: {q.type === 'essay' ? q.modelAnswer : correctOpt?.text}
                </div>

                {q.explanation && (
                  <p className="mt-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                    <strong>التوضيح: </strong>
                    {q.explanation}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
