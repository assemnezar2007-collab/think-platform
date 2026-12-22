import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Download, Eye, FileText, Play } from 'lucide-react';
import { formatBytes, PREVIOUS_DATA_SETS } from '../data/courseData';
import type { PreviousDataItem } from '../types';
import { useApp } from '../context/AppContext';
import { QuestionEngine, type EngineMode } from '../components/questions/QuestionEngine';

export const PreviousDataPage: React.FC = () => {
  const { openPdf, questionProgressMap } = useApp();
  const [selectedSet, setSelectedSet] = useState<PreviousDataItem | null>(null);
  const [selectedMode, setSelectedMode] = useState<EngineMode>('study');
  const [dedupeData1, setDedupeData1] = useState<boolean>(false);

  const activeQuestions = useMemo(() => {
    if (!selectedSet) return [];
    if (selectedSet.id === 'data-1' && dedupeData1) {
      const seen = new Set<string>();
      return selectedSet.questions.filter((q) => {
        if (seen.has(q.canonicalKey)) return false;
        seen.add(q.canonicalKey);
        return true;
      });
    }
    return selectedSet.questions;
  }, [selectedSet, dedupeData1]);

  if (selectedSet) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedSet(null)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowRight className="h-4 w-4" />
            العودة إلى أسئلة الدفعات السابقة
          </button>

          <button
            type="button"
            onClick={() => openPdf(selectedSet.pdf)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
          >
            <FileText className="h-4 w-4" />
            فتح PDF
          </button>
        </div>

        <QuestionEngine
          key={`${selectedSet.id}_${selectedMode}_${dedupeData1}`}
          title={selectedSet.title}
          sourceId={selectedSet.id}
          section="previous-data"
          questions={activeQuestions}
          initialMode={selectedMode}
          autoStart={selectedMode === 'exam'}
          recommendedMinutes={35}
          routePath="/previous-data"
          showChapterFilter={selectedSet.id === 'data-3'}
          extraToolbarSlot={
            selectedSet.id === 'data-1' ? (
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={dedupeData1}
                  onChange={(e) => setDedupeData1(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                />
                بدون تكرار ({selectedSet.uniqueCount})
              </label>
            ) : undefined
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          أسئلة الدفعات السابقة (جروب الداتا)
        </h1>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {PREVIOUS_DATA_SETS.map((item) => {
          const solved = item.questions.filter(
            (q) => questionProgressMap.get(q.id)?.solved
          ).length;

          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-extrabold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                    {item.questions.length} سؤال
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    محلول: {solved}/{item.questions.length}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-white">
                  {item.title}
                </h2>
                <p className="mt-1 text-xs font-semibold text-slate-500">{item.subtitle}</p>
              </div>

              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMode('study');
                      setSelectedSet(item);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-700"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    حل الأسئلة
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMode('exam');
                      setSelectedSet(item);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-700"
                  >
                    <Play className="h-3.5 w-3.5" />
                    اختبار
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openPdf(item.pdf)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    فتح PDF ({item.pdf.pages} ص)
                  </button>
                  <a
                    href={item.pdf.url}
                    download={item.pdf.downloadName}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Download className="h-3.5 w-3.5" />
                    تحميل ({formatBytes(item.pdf.sizeBytes)})
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
