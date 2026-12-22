import React from 'react';
import { BookOpen, Download, Eye, FileText, Keyboard } from 'lucide-react';
import { formatBytes, TEXTBOOK_PDF } from '../data/courseData';
import { useApp } from '../context/AppContext';

export const HelpPage: React.FC = () => {
  const { openPdf } = useApp();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">دليل الاستخدام</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <BookOpen className="h-5 w-5 text-indigo-600" />
            خطوات المذاكرة السريعة
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pr-5 text-sm text-slate-600 dark:text-slate-300">
            <li>اختر الفصل من «مذاكرة المنهج».</li>
            <li>شاهد الفيديوهين ثم انتقل للملخصات ثم الأسئلة.</li>
            <li>درّب نفسك في «الامتحانات السابقة» و«الداتا» و«بنك الأسئلة الشامل».</li>
            <li>راجع أخطاءك وأسئلتك المفضلة قبل الامتحان.</li>
          </ol>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <Keyboard className="h-5 w-5 text-amber-500" />
            اختصارات
          </h2>
          <div className="mt-3 space-y-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800">
              <span>البحث السريع</span>
              <kbd className="rounded border border-slate-300 bg-white px-2 py-0.5 dark:border-slate-600 dark:bg-slate-900">
                Ctrl + K
              </kbd>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800">
              <span>إغلاق عارض PDF</span>
              <kbd className="rounded border border-slate-300 bg-white px-2 py-0.5 dark:border-slate-600 dark:bg-slate-900">
                Esc أو الضغط خارج الصفحة
              </kbd>
            </div>
          </div>
        </div>
      </div>

      {/* Textbook Card */}
      <section className="rounded-2xl border border-teal-200/80 bg-white p-5 shadow-2xs dark:border-teal-900/50 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                {TEXTBOOK_PDF.title}
              </h2>
              <p className="text-xs text-slate-500">
                {TEXTBOOK_PDF.pages} صفحة • {formatBytes(TEXTBOOK_PDF.sizeBytes)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openPdf(TEXTBOOK_PDF)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-teal-700"
            >
              <Eye className="h-4 w-4" />
              فتح الكتاب
            </button>
            <a
              href={TEXTBOOK_PDF.url}
              download={TEXTBOOK_PDF.downloadName}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              <Download className="h-4 w-4" />
              تحميل PDF
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
