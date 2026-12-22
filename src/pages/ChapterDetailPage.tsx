import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  HelpCircle,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import { formatBytes, getChapterById } from '../data/courseData';
import { useApp } from '../context/AppContext';
import { logActivity, recordPdfProgress } from '../storage/dataLayer';
import { ProgressBar } from '../components/common/ProgressBar';
import { YouTubeEmbed } from '../components/video/YouTubeEmbed';
import { QuestionEngine } from '../components/questions/QuestionEngine';

type ChapterTab = 'videos' | 'summary' | 'questions';

export const ChapterDetailPage: React.FC = () => {
  const { chapterId } = useParams<{ chapterId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const id = Number(chapterId);
  const chapter = getChapterById(id);

  const { stats, pdfProgressMap, openPdf, showToast } = useApp();

  const initialTab = (searchParams.get('tab') as ChapterTab) || 'videos';
  const [activeTab, setActiveTab] = useState<ChapterTab>(
    initialTab === 'summary' || initialTab === 'questions' ? initialTab : 'videos'
  );
  const [includeExtraTf, setIncludeExtraTf] = useState<boolean>(false);

  useEffect(() => {
    const t = searchParams.get('tab') as ChapterTab | null;
    if (t === 'videos' || t === 'summary' || t === 'questions') {
      setActiveTab(t);
    }
  }, [searchParams]);

  useEffect(() => {
    if (chapter) {
      void logActivity({
        type: 'chapter',
        title: `${chapter.numberLabel}: ${chapter.title}`,
        route: `/curriculum/chapter/${chapter.id}`,
      });
    }
  }, [chapter?.id]);

  if (!chapter) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
          لم يتم العثور على هذا الفصل
        </h1>
        <Link
          to="/curriculum"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white"
        >
          العودة إلى المنهج
        </Link>
      </div>
    );
  }

  const prog = stats.chapterProgress[chapter.id];
  const summaryRec = pdfProgressMap.get(chapter.summaryPdf.id);
  const summaryCompleted = Boolean(summaryRec?.completed);

  const chapterQuestions = includeExtraTf
    ? [...chapter.primaryQuestions, ...chapter.extraQuestions]
    : chapter.primaryQuestions;

  const switchTab = (tab: ChapterTab) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSummaryComplete = async () => {
    const next = !summaryCompleted;
    await recordPdfProgress(
      chapter.summaryPdf.id,
      chapter.summaryPdf.pages,
      summaryRec?.lastPage || 1,
      chapter.id,
      next
    );
    showToast(next ? 'تم تسجيل مراجعة الملخص ✔' : 'تم إلغاء علامة المراجعة.', next ? 'success' : 'info');
  };

  const nextChapter = getChapterById(chapter.id + 1);
  const prevChapter = getChapterById(chapter.id - 1);

  return (
    <div className="space-y-5">
      {/* Compact Chapter Header & 3 Tabs */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-extrabold text-white">
              {chapter.numberLabel}
            </span>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
              {chapter.title}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-28 sm:w-36">
              <ProgressBar
                value={prog?.percent ?? 0}
                size="sm"
                color={prog?.isCompleted ? 'emerald' : 'indigo'}
              />
            </div>
            <span className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
              {prog?.percent ?? 0}%
            </span>
          </div>
        </div>

        {/* 3 Main Units Tabs */}
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={() => switchTab('videos')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all sm:text-sm ${
              activeTab === 'videos'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <PlayCircle className="h-4 w-4 shrink-0" />
            <span>الفيديوهات ({prog?.videosCompleted ?? 0}/2)</span>
          </button>

          <button
            type="button"
            onClick={() => switchTab('summary')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all sm:text-sm ${
              activeTab === 'summary'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <FileText className="h-4 w-4 shrink-0" />
            <span>الملخصات والكتاب</span>
          </button>

          <button
            type="button"
            onClick={() => switchTab('questions')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all sm:text-sm ${
              activeTab === 'questions'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <HelpCircle className="h-4 w-4 shrink-0" />
            <span>الأسئلة ({chapter.primaryQuestions.length})</span>
          </button>
        </div>
      </section>

      {/* UNIT 1: VIDEOS */}
      {activeTab === 'videos' && (
        <section className="grid gap-5 lg:grid-cols-2">
          {chapter.videos.map((video) => (
            <YouTubeEmbed key={video.id} video={video} />
          ))}
        </section>
      )}

      {/* UNIT 2: SUMMARY PDFs */}
      {activeTab === 'summary' && (
        <section className="space-y-4">
          {/* Main Summary Card */}
          <div className="rounded-2xl border border-indigo-200/80 bg-white p-5 shadow-2xs dark:border-indigo-900/50 dark:bg-slate-900">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
                    {chapter.summaryPdf.title}
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-slate-500">
                    {chapter.summaryPdf.pages} صفحة • {formatBytes(chapter.summaryPdf.sizeBytes)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openPdf(chapter.summaryPdf)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-700"
                >
                  <Eye className="h-4 w-4" />
                  فتح الملخص
                </button>

                <a
                  href={chapter.summaryPdf.url}
                  download={chapter.summaryPdf.downloadName}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Download className="h-4 w-4" />
                  تحميل PDF
                </a>

                <button
                  type="button"
                  onClick={() => void handleToggleSummaryComplete()}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold ${
                    summaryCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'border border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {summaryCompleted ? 'تمت المراجعة ✔' : 'تمت القراءة'}
                </button>
              </div>
            </div>
          </div>

          {/* Part 1 & Part 2 Summaries */}
          <div className="grid gap-4 sm:grid-cols-2">
            {chapter.partPdfs.map((pdf) => (
              <div
                key={pdf.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {pdf.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {pdf.pages} صفحات • {formatBytes(pdf.sizeBytes)}
                  </p>
                </div>
                <div className="mt-3.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openPdf(pdf)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-indigo-600"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    فتح
                  </button>
                  <a
                    href={pdf.url}
                    download={pdf.downloadName}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Download className="h-3.5 w-3.5" />
                    تحميل
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Chapter Section from Dr. Wael's Official Textbook */}
          <div className="rounded-2xl border border-teal-200/80 bg-white p-5 shadow-2xs dark:border-teal-900/50 dark:bg-slate-900">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                  <BookOpen className="h-6 w-6" />
                </div>
                <div>
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                    من كتاب د. وائل
                  </span>
                  <h3 className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                    {chapter.bookPdf.title}
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold text-slate-500">
                    {chapter.bookPdf.pages} صفحة • {formatBytes(chapter.bookPdf.sizeBytes)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openPdf(chapter.bookPdf)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-700"
                >
                  <Eye className="h-4 w-4" />
                  فتح جزء الكتاب
                </button>
                <a
                  href={chapter.bookPdf.url}
                  download={chapter.bookPdf.downloadName}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Download className="h-4 w-4" />
                  تحميل PDF
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* UNIT 3: CHAPTER QUESTIONS (Immediate!) */}
      {activeTab === 'questions' && (
        <QuestionEngine
          key={`${chapter.id}_${includeExtraTf}`}
          title={`أسئلة ${chapter.numberLabel}: ${chapter.title}`}
          sourceId={`ch${chapter.id}`}
          section="chapter"
          chapterId={chapter.id}
          questions={chapterQuestions}
          initialMode="study"
          recommendedMinutes={45}
          routePath={`/curriculum/chapter/${chapter.id}?tab=questions`}
          extraToolbarSlot={
            chapter.extraQuestions.length > 0 ? (
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={includeExtraTf}
                  onChange={(e) => setIncludeExtraTf(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                />
                +{chapter.extraQuestions.length} ص/خ إضافية
              </label>
            ) : undefined
          }
        />
      )}

      {/* Smart Bottom Navigation: Videos -> Summary -> Questions -> Next Chapter */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
        {activeTab === 'summary' ? (
          <button
            type="button"
            onClick={() => switchTab('videos')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowRight className="h-4 w-4" />
            السابق: الفيديوهات
          </button>
        ) : activeTab === 'questions' ? (
          <button
            type="button"
            onClick={() => switchTab('summary')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowRight className="h-4 w-4" />
            السابق: الملخصات والكتاب
          </button>
        ) : prevChapter ? (
          <Link
            to={`/curriculum/chapter/${prevChapter.id}`}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowRight className="h-4 w-4" />
            {prevChapter.numberLabel}: {prevChapter.shortTitle}
          </Link>
        ) : (
          <Link
            to="/curriculum"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowRight className="h-4 w-4" />
            كل الفصول
          </Link>
        )}

        {activeTab === 'videos' ? (
          <button
            type="button"
            onClick={() => switchTab('summary')}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-indigo-700"
          >
            التالي: الملخصات والكتاب
            <ArrowLeft className="h-4 w-4" />
          </button>
        ) : activeTab === 'summary' ? (
          <button
            type="button"
            onClick={() => switchTab('questions')}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-indigo-700"
          >
            التالي: أسئلة الفصل
            <ArrowLeft className="h-4 w-4" />
          </button>
        ) : nextChapter ? (
          <Link
            to={`/curriculum/chapter/${nextChapter.id}`}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-indigo-700"
          >
            التالي: {nextChapter.numberLabel} – {nextChapter.shortTitle}
            <ArrowLeft className="h-4 w-4" />
          </Link>
        ) : (
          <Link
            to="/past-exams"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-teal-700"
          >
            <Sparkles className="h-4 w-4" />
            الامتحانات السابقة
            <ArrowLeft className="h-4 w-4" />
          </Link>
        )}
      </div>
    </div>
  );
};
