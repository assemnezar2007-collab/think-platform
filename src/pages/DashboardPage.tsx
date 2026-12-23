import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Database,
  FileCheck2,
  FileText,
  Layers,
  PlayCircle,
  Sparkles,
  Star,
  Target,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CHAPTERS,
  COMPREHENSIVE_BANK_QUESTIONS,
  OFFICIAL_VIDEOS,
  PAST_EXAMS,
  PREVIOUS_DATA_SETS,
  TEXTBOOK_PDF,
} from '../data/courseData';
import { ProgressBar } from '../components/common/ProgressBar';

function formatRelativeTime(timestamp: number): string {
  const diffMin = Math.floor((Date.now() - timestamp) / 60_000);
  if (diffMin < 1) return 'الآن';
  if (diffMin < 60) return `منذ ${diffMin} د`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `منذ ${diffHrs} س`;
  return `منذ ${Math.floor(diffHrs / 24)} ي`;
}

export const DashboardPage: React.FC = () => {
  const { stats, settings, activityLogs, openPdf } = useApp();
  const navigate = useNavigate();

  const nextChapter =
    CHAPTERS.find((c) => !stats.chapterProgress[c.id]?.isCompleted) || CHAPTERS[0];
  const resumeRoute = settings.lastRoute || `/curriculum/chapter/${nextChapter.id}`;

  const sectionsCards = [
    {
      to: '/curriculum',
      title: 'مذاكرة المنهج',
      meta: `${stats.chaptersCompleted} / 4 فصول`,
      icon: BookOpen,
      tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
    },
    {
      to: '/past-exams',
      title: 'الامتحانات السابقة',
      meta: `${PAST_EXAMS.length} امتحانات`,
      icon: FileCheck2,
      tone: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
    },
    {
      to: '/previous-data',
      title: 'أسئلة الدفعات السابقة (الداتا)',
      meta: `${stats.dataSetsCompleted}/${stats.totalDataSets} مكتملة • ${PREVIOUS_DATA_SETS.reduce((s, d) => s + d.questions.length, 0)} سؤال`,
      icon: Database,
      tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
    },
    {
      to: '/comprehensive-bank',
      title: 'بنك الأسئلة الشامل',
      meta: `${COMPREHENSIVE_BANK_QUESTIONS.length} سؤال`,
      icon: Layers,
      tone: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
    },
    {
      to: '/videos',
      title: 'الفيديوهات',
      meta: `${stats.videosCompleted} / ${OFFICIAL_VIDEOS.length} فيديو`,
      icon: PlayCircle,
      tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    },
    {
      to: '/mistakes',
      title: 'مراجعة الأخطاء',
      meta: `${stats.activeMistakesCount} سؤال`,
      icon: AlertCircle,
      tone: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    },
    {
      to: '/favorites',
      title: 'الأسئلة المفضلة',
      meta: `${stats.favoritesCount} سؤال`,
      icon: Star,
      tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    },
    {
      to: '/progress',
      title: 'تقدمي وإحصائياتي',
      meta: `دقة ${stats.accuracyPercent}%`,
      icon: BarChart3,
      tone: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Clean Hero */}
      <section className="rounded-3xl bg-gradient-to-l from-indigo-700 via-indigo-600 to-teal-600 p-6 text-white shadow-sm sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <p className="text-xs font-bold text-indigo-100">د. وائل عبد القادر • HU332</p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
              منصة مادة التفكير الإبداعي
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate(resumeRoute)}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-extrabold text-indigo-700 shadow-xs hover:bg-indigo-50"
              >
                استكمال المذاكرة
                <ArrowLeft className="h-4 w-4" />
              </button>

              <Link
                to="/curriculum"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/20"
              >
                <BookOpen className="h-4 w-4" />
                الفصول الأربعة
              </Link>

              <button
                type="button"
                onClick={() => openPdf(TEXTBOOK_PDF)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-slate-950/15 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-950/25"
              >
                <FileText className="h-4 w-4" />
                كتاب المادة (PDF)
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-xs lg:w-56">
            <div className="flex items-center justify-between text-xs font-bold text-indigo-100">
              <span>إنجاز المنهج</span>
              <span className="text-lg font-extrabold text-white">{stats.curriculumPercent}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-white transition-all duration-500"
                style={{ width: `${stats.curriculumPercent}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Compact Stats Row */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>الفصول</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            {stats.chaptersCompleted}
            <span className="text-sm font-semibold text-slate-400"> / 4</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>الفيديوهات</span>
            <PlayCircle className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            {stats.videosCompleted}
            <span className="text-sm font-semibold text-slate-400"> / 8</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>المحلولة</span>
            <Target className="h-4 w-4 text-teal-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            {stats.uniqueQuestionsSolved}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>الصحيحة</span>
            <BarChart3 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {stats.accuracyPercent}%
          </div>
        </div>

        <Link
          to="/mistakes"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-rose-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>الأخطاء</span>
            <AlertCircle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-rose-600 dark:text-rose-400">
            {stats.activeMistakesCount}
          </div>
        </Link>

        <Link
          to="/favorites"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-amber-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>المفضلة</span>
            <Star className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-amber-600 dark:text-amber-400">
            {stats.favoritesCount}
          </div>
        </Link>
      </section>

      {/* Chapters + Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              الفصول الدراسية
            </h2>
            <Link to="/curriculum" className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
              عرض الكل ←
            </Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {CHAPTERS.map((ch) => {
              const prog = stats.chapterProgress[ch.id];
              return (
                <Link
                  key={ch.id}
                  to={`/curriculum/chapter/${ch.id}`}
                  className="group rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 transition-all hover:border-indigo-300 hover:bg-white dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-indigo-700"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-indigo-600 dark:text-indigo-400">{ch.numberLabel}</span>
                    <span className="text-slate-700 dark:text-slate-200">{prog?.percent ?? 0}%</span>
                  </div>
                  <h3 className="mt-1 text-base font-extrabold text-slate-900 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300">
                    {ch.title}
                  </h3>
                  <ProgressBar
                    value={prog?.percent ?? 0}
                    size="sm"
                    className="mt-2.5"
                    color={prog?.isCompleted ? 'emerald' : 'indigo'}
                  />
                  <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span>فيديوهات: {prog?.videosCompleted ?? 0}/2</span>
                    <span>
                      أسئلة: {prog?.questionsSolved ?? 0}/{ch.primaryQuestions.length}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">آخر نشاط</h2>
            <Clock className="h-4 w-4 text-slate-400" />
          </div>

          {activityLogs.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-slate-200 p-5 text-center dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-500">ابدأ الفصل الأول الآن</p>
              <Link
                to="/curriculum/chapter/1"
                className="mt-3 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
              >
                دخول الفصل الأول
              </Link>
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {activityLogs.slice(0, 6).map((act) => (
                <li key={act.id}>
                  <Link
                    to={act.route}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs hover:bg-indigo-50/70 dark:bg-slate-800/50 dark:hover:bg-slate-800"
                  >
                    <span className="truncate font-bold text-slate-800 dark:text-slate-100">
                      {act.title}
                    </span>
                    <span className="shrink-0 text-[10px] text-slate-400">
                      {formatRelativeTime(act.createdAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Compact Platform Sections Grid */}
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {sectionsCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.to}
              to={card.to}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition-all hover:border-indigo-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.tone}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-extrabold text-slate-900 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300">
                    {card.title}
                  </h3>
                  <div className="text-xs font-semibold text-slate-500">{card.meta}</div>
                </div>
              </div>
              <ArrowLeft className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:-translate-x-1 group-hover:text-indigo-600" />
            </Link>
          );
        })}
      </section>

      {/* Live Updates Notice */}
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-amber-300/90 bg-amber-50 px-4 py-3 text-center text-sm font-bold text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
        <Sparkles className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <span>ملحوظة: لو دكتور وائل نزل أي أسئلة جديدة هتنزل على الموقع مباشرةً أول بأول.</span>
      </div>
    </div>
  );
};
