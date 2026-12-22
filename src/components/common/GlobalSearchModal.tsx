import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, FileText, HelpCircle, PlayCircle, Search, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  ALL_PDFS,
  ALL_QUESTIONS,
  CHAPTERS,
  OFFICIAL_VIDEOS,
} from '../../data/courseData';

function normalizeAr(s: string): string {
  return s
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();
}

export const GlobalSearchModal: React.FC = () => {
  const { searchOpen, setSearchOpen, openPdf } = useApp();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, setSearchOpen]);

  const results = useMemo(() => {
    const q = normalizeAr(query.trim());
    if (!q || q.length < 2) {
      return { chapters: CHAPTERS, videos: [], pdfs: [], questions: [] };
    }

    const chapters = CHAPTERS.filter(
      (c) =>
        normalizeAr(c.title).includes(q) ||
        normalizeAr(c.description).includes(q) ||
        c.topics.some((t) => normalizeAr(t).includes(q))
    );

    const videos = OFFICIAL_VIDEOS.filter(
      (v) =>
        normalizeAr(v.title).includes(q) ||
        normalizeAr(v.description).includes(q) ||
        v.topics.some((t) => normalizeAr(t).includes(q))
    ).slice(0, 6);

    const pdfs = ALL_PDFS.filter(
      (p) =>
        normalizeAr(p.title).includes(q) || normalizeAr(p.description || '').includes(q)
    ).slice(0, 6);

    const questions = ALL_QUESTIONS.filter(
      (item) =>
        normalizeAr(item.question).includes(q) ||
        normalizeAr(item.explanation || '').includes(q) ||
        normalizeAr(item.topic || '').includes(q)
    ).slice(0, 12);

    return { chapters, videos, pdfs, questions };
  }, [query]);

  if (!searchOpen) return null;

  const hasResults =
    results.chapters.length > 0 ||
    results.videos.length > 0 ||
    results.pdfs.length > 0 ||
    results.questions.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-16 backdrop-blur-xs sm:pt-24"
      onClick={() => setSearchOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="البحث العام داخل المنصة"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
          <Search className="h-5 w-5 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن فصل، فيديو، ملخص PDF، أو أي سؤال في المنهج..."
            className="flex-1 bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="مسح البحث"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            Esc
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4">
          {!hasResults ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              لم يتم العثور على نتائج مطابقة لعبارة «{query}». جرّب كلمات أخرى مثل «التفكير الناقد» أو «TRIZ» أو «الأزمات».
            </div>
          ) : (
            <div className="space-y-5">
              {results.chapters.length > 0 && (
                <div>
                  <h4 className="mb-2 text-xs font-bold text-slate-400">الفصول الدراسية</h4>
                  <div className="space-y-1.5">
                    {results.chapters.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(`/curriculum/chapter/${ch.id}`);
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-right hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <BookOpen className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {ch.numberLabel}: {ch.title}
                          </div>
                          <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {ch.topics.join(' • ')}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.videos.length > 0 && (
                <div>
                  <h4 className="mb-2 text-xs font-bold text-slate-400">فيديوهات الشرح</h4>
                  <div className="space-y-1.5">
                    {results.videos.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(`/curriculum/chapter/${v.chapterId}`);
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-right hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <PlayCircle className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {v.title}
                          </div>
                          <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {v.description}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.pdfs.length > 0 && (
                <div>
                  <h4 className="mb-2 text-xs font-bold text-slate-400">الملخصات وملفات PDF</h4>
                  <div className="space-y-1.5">
                    {results.pdfs.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          openPdf(p);
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-right hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <FileText className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {p.title}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {p.pages} صفحة — فتح داخل المنصة
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.questions.length > 0 && (
                <div>
                  <h4 className="mb-2 text-xs font-bold text-slate-400">
                    أسئلة مطابقة (أول {results.questions.length} نتيجة)
                  </h4>
                  <div className="space-y-1.5">
                    {results.questions.map((item) => {
                      const targetRoute =
                        item.section === 'chapter' && item.chapterId
                          ? `/curriculum/chapter/${item.chapterId}?tab=questions`
                          : item.section === 'past-exam'
                          ? '/past-exams'
                          : item.section === 'previous-data'
                          ? '/previous-data'
                          : `/comprehensive-bank?q=${encodeURIComponent(query.trim())}`;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            navigate(targetRoute);
                          }}
                          className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-right hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                          <div className="min-w-0 flex-1">
                            <div className="line-clamp-2 text-sm font-semibold text-slate-900 dark:text-white">
                              {item.question}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                              {item.sourceLabel} •{' '}
                              {item.type === 'mcq'
                                ? 'اختيار من متعدد'
                                : item.type === 'tf'
                                ? 'صح وخطأ'
                                : 'سؤال مقالي'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
