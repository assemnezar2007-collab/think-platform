import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Download,
  Eye,
  FileText,
  Play,
} from 'lucide-react';
import { formatBytes, PAST_EXAMS } from '../data/courseData';
import type { PastExamItem } from '../types';
import { useApp } from '../context/AppContext';
import { QuestionEngine, type EngineMode } from '../components/questions/QuestionEngine';

export const PastExamsPage: React.FC = () => {
  const { openPdf, examAttempts, questionProgressMap } = useApp();
  const [selectedExam, setSelectedExam] = useState<PastExamItem | null>(null);
  const [selectedMode, setSelectedMode] = useState<EngineMode>('study');

  if (selectedExam) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedExam(null)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowRight className="h-4 w-4" />
            العودة إلى الامتحانات السابقة
          </button>

          <button
            type="button"
            onClick={() => openPdf(selectedExam.pdf)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
          >
            <FileText className="h-4 w-4" />
            ورقة الامتحان (PDF)
          </button>
        </div>

        <QuestionEngine
          key={`${selectedExam.id}_${selectedMode}`}
          title={selectedExam.title}
          sourceId={selectedExam.id}
          section="past-exam"
          questions={selectedExam.questions}
          initialMode={selectedMode}
          autoStart={selectedMode === 'exam'}
          recommendedMinutes={selectedExam.recommendedMinutes}
          routePath="/past-exams"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          الامتحانات السابقة
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          امتحانات 2025/2026 الرسمية (تفاعلي + PDF)
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {PAST_EXAMS.map((exam) => {
          const attempts = examAttempts.filter((a) => a.sourceId === exam.id);
          const bestScore = attempts.length
            ? Math.max(...attempts.map((a) => a.scorePercent))
            : null;
          const solvedCount = exam.questions.filter(
            (q) => questionProgressMap.get(q.id)?.solved
          ).length;

          return (
            <article
              key={exam.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-extrabold text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                    {exam.courseCode} • {exam.totalPoints} درجة
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {exam.questions.length} سؤال • {exam.pdf.pages} صفحات PDF
                  </span>
                </div>

                <h2 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
                  {exam.title}
                </h2>
                <p className="mt-1 text-xs text-slate-500">{exam.university}</p>

                <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    محلول: {solvedCount}/{exam.questions.length}
                  </span>
                  {bestScore !== null && (
                    <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      أفضل نتيجة: {bestScore}%
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMode('study');
                      setSelectedExam(exam);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-700"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    حل ومذاكرة
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMode('exam');
                      setSelectedExam(exam);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-700"
                  >
                    <Play className="h-3.5 w-3.5" />
                    امتحان بمؤقت
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openPdf(exam.pdf)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    فتح PDF
                  </button>
                  <a
                    href={exam.pdf.url}
                    download={exam.pdf.downloadName}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Download className="h-3.5 w-3.5" />
                    تحميل ({formatBytes(exam.pdf.sizeBytes)})
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {examAttempts.filter((a) => a.section === 'past-exam').length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <Award className="h-5 w-5 text-teal-600" />
            محاولاتك السابقة
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="py-2 font-bold">الامتحان</th>
                  <th className="py-2 font-bold">الدرجة</th>
                  <th className="py-2 font-bold">النسبة</th>
                  <th className="py-2 font-bold">التاريخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {examAttempts
                  .filter((a) => a.section === 'past-exam')
                  .slice(0, 10)
                  .map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 font-bold">{a.sourceTitle}</td>
                      <td className="py-2.5">
                        {a.correctCount} / {a.totalQuestions}
                      </td>
                      <td className="py-2.5 font-bold text-teal-600">{a.scorePercent}%</td>
                      <td className="py-2.5 text-slate-500">
                        {new Date(a.createdAt).toLocaleDateString('ar-EG')}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
