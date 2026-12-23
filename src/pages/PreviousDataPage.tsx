import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Download, Eye, FileText, Play } from 'lucide-react';
import { formatBytes, PREVIOUS_DATA_SETS } from '../data/courseData';
import type { PreviousDataItem } from '../types';
import { useApp } from '../context/AppContext';
import { setPreviousDataSetCompleted } from '../storage/dataLayer';
import { QuestionEngine, type EngineMode } from '../components/questions/QuestionEngine';

export const PreviousDataPage: React.FC = () => {
  const { openPdf, questionProgressMap, pdfProgressMap, showToast } = useApp();
  const [selectedSet, setSelectedSet] = useState<PreviousDataItem | null>(null);
  const [selectedMode, setSelectedMode] = useState<EngineMode>('study');
  const [dedupeData1, setDedupeData1] = useState<boolean>(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleToggleCompleted = async (item: PreviousDataItem, currentlyCompleted: boolean) => {
    setBusyId(item.id);
    try {
      const next = !currentlyCompleted;
      const res = await setPreviousDataSetCompleted(item, next);
      if (next) {
        showToast('تم تعليم المجموعة كمكتملة وتحديث إحصائيات الحساب ✔', 'success');
      } else if (res.alreadyAllManuallySolved) {
        showToast('جميع أسئلة هذه المجموعة محلولة يدوياً بالفعل ✔', 'info');
      } else {
        showToast('تم إلغاء علامة الاكتمال وتحديث الإحصائيات.', 'info');
      }
    } catch {
      showToast('حدث خطأ أثناء تحديث الحالة.', 'error');
    } finally {
      setBusyId(null);
    }
  };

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
          const isPdfCompleted = Boolean(pdfProgressMap.get(item.pdf.id)?.completed);
          const isCompleted =
            isPdfCompleted || (item.questions.length > 0 && solved === item.questions.length);

          return (
            <article
              key={item.id}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-2xs transition-colors dark:bg-slate-900 ${
                isCompleted
                  ? 'border-emerald-300 dark:border-emerald-800/80'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-extrabold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                      {item.questions.length} سؤال
                    </span>
                    {isCompleted && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-extrabold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        تمت المذاكرة
                      </span>
                    )}
                  </div>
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

                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void handleToggleCompleted(item, isCompleted)}
                  className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition-colors disabled:opacity-60 ${
                    isCompleted
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isCompleted ? 'تمت المذاكرة ✔' : 'تعليم كمكتمل (تمت المذاكرة)'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
