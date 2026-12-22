import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Eye } from 'lucide-react';
import {
  COMPREHENSIVE_BANK_PDF,
  COMPREHENSIVE_BANK_QUESTIONS,
} from '../data/courseData';
import { useApp } from '../context/AppContext';
import { QuestionEngine } from '../components/questions/QuestionEngine';

export const ComprehensiveBankPage: React.FC = () => {
  const { openPdf } = useApp();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  return (
    <div className="space-y-5">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            بنك الأسئلة الشامل ({COMPREHENSIVE_BANK_QUESTIONS.length} سؤال)
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openPdf(COMPREHENSIVE_BANK_PDF)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-violet-700"
          >
            <Eye className="h-4 w-4" />
            فتح PDF ({COMPREHENSIVE_BANK_PDF.pages} ص)
          </button>
          <a
            href={COMPREHENSIVE_BANK_PDF.url}
            download={COMPREHENSIVE_BANK_PDF.downloadName}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
          >
            <Download className="h-4 w-4" />
            تحميل PDF
          </a>
        </div>
      </div>

      {/* Immediate Questions */}
      <QuestionEngine
        title="بنك الأسئلة الشامل"
        sourceId="comprehensive-bank"
        section="comprehensive-bank"
        questions={COMPREHENSIVE_BANK_QUESTIONS}
        initialMode="study"
        recommendedMinutes={60}
        routePath="/comprehensive-bank"
        initialSearch={initialQuery}
        showChapterFilter
        showDifficultyFilter
      />
    </div>
  );
};
