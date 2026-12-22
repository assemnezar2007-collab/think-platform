import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Play, RotateCcw, Star } from 'lucide-react';
import { QUESTION_BY_ID } from '../data/courseData';
import type { QuestionSection, UnifiedQuestion } from '../types';
import { useApp } from '../context/AppContext';
import { setQuestionInMistakesList, toggleQuestionFavorite } from '../storage/dataLayer';
import { QuestionEngine, type EngineMode } from '../components/questions/QuestionEngine';

export const MistakesPage: React.FC = () => {
  const { questionProgressMap, showToast } = useApp();
  const [sectionFilter, setSectionFilter] = useState<'all' | QuestionSection>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [practiceQuestions, setPracticeQuestions] = useState<UnifiedQuestion[] | null>(null);
  const [practiceMode, setPracticeMode] = useState<EngineMode>('study');

  const mistakeEntries = useMemo(() => {
    const items: { question: UnifiedQuestion; lastSelected?: string }[] = [];
    for (const rec of questionProgressMap.values()) {
      if (!rec.inMistakesList) continue;
      const q = QUESTION_BY_ID[rec.questionId];
      if (!q) continue;
      items.push({ question: q, lastSelected: rec.lastSelectedOptionId });
    }
    return items;
  }, [questionProgressMap]);

  const filteredEntries = useMemo(() => {
    return mistakeEntries.filter(({ question }) => {
      if (sectionFilter !== 'all' && question.section !== sectionFilter) return false;
      if (chapterFilter !== 'all' && String(question.chapterId || '') !== chapterFilter) return false;
      return true;
    });
  }, [mistakeEntries, sectionFilter, chapterFilter]);

  if (practiceQuestions) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setPracticeQuestions(null)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowRight className="h-4 w-4" />
          العودة إلى مراجعة الأخطاء
        </button>

        <QuestionEngine
          title="مراجعة الأخطاء"
          sourceId="mistakes-review"
          section="comprehensive-bank"
          questions={practiceQuestions}
          initialMode={practiceMode}
          autoStart={practiceMode === 'exam'}
          recommendedMinutes={25}
          routePath="/mistakes"
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          مراجعة الأخطاء ({mistakeEntries.length})
        </h1>

        {filteredEntries.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value as 'all' | QuestionSection)}
              aria-label="المصدر"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="all">كل المصادر</option>
              <option value="chapter">الفصول</option>
              <option value="past-exam">الامتحانات السابقة</option>
              <option value="previous-data">الداتا</option>
              <option value="comprehensive-bank">البنك الشامل</option>
            </select>

            <select
              value={chapterFilter}
              onChange={(e) => setChapterFilter(e.target.value)}
              aria-label="الفصل"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="all">كل الفصول</option>
              <option value="1">الفصل الأول</option>
              <option value="2">الفصل الثاني</option>
              <option value="3">الفصل الثالث</option>
              <option value="4">الفصل الرابع</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setPracticeMode('study');
                setPracticeQuestions(filteredEntries.map((e) => e.question));
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-rose-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              إعادة الحل ({filteredEntries.length})
            </button>

            <button
              type="button"
              onClick={() => {
                const objective = filteredEntries
                  .map((e) => e.question)
                  .filter((q) => q.type !== 'essay');
                if (objective.length === 0) {
                  showToast('الأخطاء الحالية مقالية فقط؛ استخدم «إعادة الحل».', 'warning');
                  return;
                }
                setPracticeMode('exam');
                setPracticeQuestions(objective);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-teal-700"
            >
              <Play className="h-3.5 w-3.5" />
              اختبار
            </button>
          </div>
        )}
      </div>

      {filteredEntries.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <p className="mt-2 text-base font-extrabold text-slate-900 dark:text-white">
            لا توجد أخطاء حالياً
          </p>
          <Link
            to="/curriculum"
            className="mt-4 inline-flex rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white"
          >
            مذاكرة المنهج
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEntries.map(({ question: q, lastSelected }) => {
            const isFav = Boolean(questionProgressMap.get(q.id)?.isFavorite);
            const correctOpt = q.options.find((o) => o.id === q.correctOptionId);
            const wrongOpt = q.options.find((o) => o.id === lastSelected);

            return (
              <article
                key={q.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {q.sourceLabel}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        const added = await toggleQuestionFavorite(q);
                        showToast(added ? 'تمت الإضافة للمفضلة' : 'تمت الإزالة من المفضلة', 'info');
                      }}
                      className={`rounded-xl px-2.5 py-1.5 text-xs font-bold ${
                        isFav
                          ? 'bg-amber-100 text-amber-700'
                          : 'border border-slate-200 text-slate-500 dark:border-slate-700'
                      }`}
                    >
                      <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        await setQuestionInMistakesList(q, false);
                        showToast('تمت الإزالة من قائمة الأخطاء ✔', 'success');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      أتقنته
                    </button>
                  </div>
                </div>

                <h3 className="mt-3 text-base font-extrabold text-slate-900 dark:text-white">
                  {q.question}
                </h3>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {wrongOpt && (
                    <div className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                      إجابتك: {wrongOpt.text}
                    </div>
                  )}
                  <div className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                    الصواب: {q.type === 'essay' ? q.modelAnswer : correctOpt?.text}
                  </div>
                </div>

                {q.explanation && (
                  <p className="mt-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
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
