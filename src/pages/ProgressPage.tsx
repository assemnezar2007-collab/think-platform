import React from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Clock,
  Database,
  FileText,
  Flag,
  PlayCircle,
  Target,
} from 'lucide-react';
import { CHAPTERS, PREVIOUS_DATA_SETS } from '../data/courseData';
import { useApp } from '../context/AppContext';
import { ProgressBar } from '../components/common/ProgressBar';

function formatStudyTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  if (mins < 60) return `${mins} دقيقة`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs} ساعة و${remMins} دقيقة`;
}

export const ProgressPage: React.FC = () => {
  const { stats, examAttempts, questionReports, questionProgressMap, pdfProgressMap } = useApp();

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const correctOffset = circumference - (stats.accuracyPercent / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Compact Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          تقدمي وإحصائياتي
        </h1>
      </div>

      {/* Metrics Grid */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold text-slate-500">إنجاز المنهج</div>
          <div className="mt-1.5 text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
            {stats.curriculumPercent}%
          </div>
          <div className="mt-1 text-[11px] text-slate-400">{stats.chaptersCompleted} من 4 فصول</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>الفيديوهات</span>
            <PlayCircle className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            {stats.videosCompleted} / {stats.totalVideos}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>الملخصات</span>
            <FileText className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            {stats.summariesCompleted} / {stats.totalSummaries}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>الأسئلة المحلولة</span>
            <Target className="h-4 w-4 text-teal-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            {stats.uniqueQuestionsSolved}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            صحيح: {stats.correctAnswersCount} • خطأ: {stats.wrongAnswersCount}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold text-slate-500">نسبة الإجابات الصحيحة</div>
          <div className="mt-1.5 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {stats.accuracyPercent}%
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>الاختبارات</span>
            <Award className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            {stats.examsCompletedCount}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold text-slate-500">أفضل / متوسط النتائج</div>
          <div className="mt-1.5 text-2xl font-extrabold text-teal-600 dark:text-teal-400">
            {stats.bestExamScore}%{' '}
            <span className="text-sm font-semibold text-slate-400">/ {stats.averageExamScore}%</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>وقت المذاكرة</span>
            <Clock className="h-4 w-4 text-violet-500" />
          </div>
          <div className="mt-1.5 text-lg font-extrabold text-slate-900 dark:text-white">
            {formatStudyTime(stats.totalStudySeconds)}
          </div>
        </div>
      </section>

      {/* Per-Chapter Progress + Accuracy Donut */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">تقدم الفصول</h2>

          <div className="mt-4 space-y-4">
            {CHAPTERS.map((ch) => {
              const prog = stats.chapterProgress[ch.id];
              return (
                <div key={ch.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <Link
                      to={`/curriculum/chapter/${ch.id}`}
                      className="font-bold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                    >
                      {ch.numberLabel}: {ch.title}
                    </Link>
                    <span className="font-extrabold text-indigo-600 dark:text-indigo-400">
                      {prog?.percent ?? 0}%
                    </span>
                  </div>
                  <ProgressBar
                    value={prog?.percent ?? 0}
                    size="sm"
                    color={prog?.isCompleted ? 'emerald' : 'indigo'}
                  />
                  <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <span>فيديوهات: {prog?.videosCompleted ?? 0}/2</span>
                    <span>•</span>
                    <span>ملخص: {prog?.summaryCompleted ? 'مكتمل ✔' : 'جاري'}</span>
                    <span>•</span>
                    <span>
                      أسئلة: {prog?.questionsSolved ?? 0}/{ch.primaryQuestions.length}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">معدل الدقة</h2>
          <div className="relative mt-4 flex items-center justify-center">
            <svg className="h-36 w-36 -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                strokeWidth="10"
                className="stroke-slate-200 dark:stroke-slate-800"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={correctOffset}
                strokeLinecap="round"
                className="stroke-emerald-500 transition-all duration-700"
              />
            </svg>
            <div className="absolute text-center">
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {stats.accuracyPercent}%
              </div>
            </div>
          </div>

          <div className="mt-4 grid w-full grid-cols-2 gap-2 text-xs font-bold">
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
              صحيحة: {stats.correctAnswersCount}
            </div>
            <div className="rounded-xl bg-rose-50 p-2 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
              خاطئة: {stats.wrongAnswersCount}
            </div>
          </div>
        </section>
      </div>

      {/* Previous Batches (Data) Progress */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <Database className="h-4.5 w-4.5 text-sky-600 dark:text-sky-400" />
            تقدم أسئلة الدفعات السابقة (الداتا)
          </h2>
          <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-extrabold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
            {stats.dataSetsCompleted} / {stats.totalDataSets} مكتملة
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {PREVIOUS_DATA_SETS.map((ds) => {
            const solved = ds.questions.filter((q) => questionProgressMap.get(q.id)?.solved).length;
            const completed =
              Boolean(pdfProgressMap.get(ds.pdf.id)?.completed) ||
              (ds.questions.length > 0 && solved === ds.questions.length);
            const pct =
              ds.questions.length > 0 ? Math.round((solved / ds.questions.length) * 100) : 0;

            return (
              <Link
                key={ds.id}
                to="/previous-data"
                className={`rounded-xl border p-3.5 transition-colors hover:border-indigo-300 dark:hover:border-indigo-700 ${
                  completed
                    ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/60 dark:bg-emerald-950/20'
                    : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                  <span className="truncate text-slate-800 dark:text-slate-100">{ds.title}</span>
                  {completed && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                </div>
                <ProgressBar
                  value={completed ? 100 : pct}
                  size="sm"
                  color={completed ? 'emerald' : 'indigo'}
                  className="mt-2.5"
                />
                <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                  <span>
                    محلول: {solved}/{ds.questions.length}
                  </span>
                  <span className={completed ? 'text-emerald-600 dark:text-emerald-400' : ''}>
                    {completed ? 'تمت المذاكرة ✔' : `${pct}%`}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Exam Attempts History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
          سجل الاختبارات ({examAttempts.length})
        </h2>

        {examAttempts.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">لا توجد اختبارات مكتملة بعد.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="py-2 font-bold">الامتحان</th>
                  <th className="py-2 font-bold">الدرجة</th>
                  <th className="py-2 font-bold">النسبة</th>
                  <th className="py-2 font-bold">المدة</th>
                  <th className="py-2 font-bold">التاريخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {examAttempts.slice(0, 20).map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 font-bold text-slate-800 dark:text-slate-200">
                      {a.sourceTitle}
                    </td>
                    <td className="py-2.5 font-semibold">
                      {a.correctCount} / {a.totalQuestions}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          a.scorePercent >= 80
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : a.scorePercent >= 60
                            ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}
                      >
                        {a.scorePercent}%
                      </span>
                    </td>
                    <td className="py-2.5 text-slate-500">
                      {Math.floor(a.durationSeconds / 60)} د {a.durationSeconds % 60} ث
                    </td>
                    <td className="py-2.5 text-slate-500">
                      {new Date(a.createdAt).toLocaleDateString('ar-EG')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Local Question Reports */}
      {questionReports.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <Flag className="h-4 w-4 text-amber-500" />
            ملاحظات الأسئلة ({questionReports.length})
          </h2>
          <div className="mt-3 space-y-2">
            {questionReports.slice(0, 10).map((rep) => (
              <div
                key={rep.id}
                className="rounded-xl bg-slate-50 px-4 py-2.5 text-xs dark:bg-slate-800/60"
              >
                <div className="font-bold text-slate-800 dark:text-slate-100">
                  {rep.reason} — <span className="text-indigo-600">{rep.sourceLabel}</span>
                </div>
                <div className="mt-0.5 text-slate-600 dark:text-slate-400">
                  {rep.questionSnippet}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
