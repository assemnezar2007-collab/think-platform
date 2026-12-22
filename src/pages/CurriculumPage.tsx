import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  FileText,
  HelpCircle,
  PlayCircle,
} from 'lucide-react';
import { CHAPTERS } from '../data/courseData';
import { useApp } from '../context/AppContext';
import { ProgressBar } from '../components/common/ProgressBar';

export const CurriculumPage: React.FC = () => {
  const { stats } = useApp();

  return (
    <div className="space-y-6">
      {/* Clean Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            رحلة مذاكرة المنهج
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            اختر أي فصل للبدء — جميع الفصول والمحتويات متاحة مباشرة.
          </p>
        </div>

        <div className="w-full rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60 sm:w-56">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-600 dark:text-slate-300">الإنجاز الكلي</span>
            <span className="text-indigo-600 dark:text-indigo-400">{stats.curriculumPercent}%</span>
          </div>
          <ProgressBar value={stats.curriculumPercent} size="sm" className="mt-2" color="indigo" />
        </div>
      </div>

      {/* 4 Open Chapter Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {CHAPTERS.map((ch) => {
          const prog = stats.chapterProgress[ch.id];

          return (
            <article
              key={ch.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-all hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-sm font-extrabold text-white">
                      {ch.id}
                    </span>
                    <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                      {ch.numberLabel}
                    </span>
                  </div>
                  {prog?.isCompleted && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      مكتمل
                    </span>
                  )}
                </div>

                <h2 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
                  {ch.title}
                </h2>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {ch.topics.map((topic) => (
                    <span
                      key={topic}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {topic}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <PlayCircle className="h-4 w-4 text-indigo-500" />
                    {prog?.videosCompleted ?? 0}/{ch.videos.length} فيديو
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <FileText className="h-4 w-4 text-amber-500" />
                    الملخص ({ch.summaryPdf.pages} ص)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <HelpCircle className="h-4 w-4 text-teal-500" />
                    {prog?.questionsSolved ?? 0}/{ch.primaryQuestions.length} سؤال
                  </span>
                </div>
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <ProgressBar
                    value={prog?.percent ?? 0}
                    size="sm"
                    color={prog?.isCompleted ? 'emerald' : 'indigo'}
                  />
                  <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    {prog?.percent ?? 0}%
                  </span>
                </div>

                <Link
                  to={`/curriculum/chapter/${ch.id}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-indigo-700"
                >
                  <BookOpen className="h-4 w-4" />
                  {prog?.percent ? 'استكمال الفصل' : 'دخول الفصل'}
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {/* Quick shortcut to Past Exams */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 dark:border-teal-900/50 dark:bg-teal-950/30">
        <div className="flex items-center gap-2.5 text-sm font-extrabold text-teal-900 dark:text-teal-200">
          <FileCheck2 className="h-5 w-5 text-teal-600 dark:text-teal-400" />
          جاهز للتدريب على الامتحانات الرسمية؟
        </div>
        <Link
          to="/past-exams"
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-teal-700"
        >
          الامتحانات السابقة
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
};
