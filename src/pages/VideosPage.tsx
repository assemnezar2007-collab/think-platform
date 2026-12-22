import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { CHAPTERS } from '../data/courseData';
import { useApp } from '../context/AppContext';
import { YouTubeEmbed } from '../components/video/YouTubeEmbed';

function normalizeAr(s: string): string {
  return s
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();
}

export const VideosPage: React.FC = () => {
  const { stats } = useApp();
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');

  const filteredChapters = useMemo(() => {
    const q = normalizeAr(search.trim());
    return CHAPTERS.filter((ch) => chapterFilter === 'all' || String(ch.id) === chapterFilter)
      .map((ch) => ({
        ...ch,
        videos: ch.videos.filter((v) => {
          if (!q) return true;
          return (
            normalizeAr(v.title).includes(q) ||
            v.topics.some((t) => normalizeAr(t).includes(q)) ||
            normalizeAr(ch.title).includes(q)
          );
        }),
      }))
      .filter((ch) => ch.videos.length > 0);
  }, [chapterFilter, search]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            الفيديوهات ({stats.videosCompleted} / {stats.totalVideos})
          </h1>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setChapterFilter('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                chapterFilter === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              الكل
            </button>
            {CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setChapterFilter(String(ch.id))}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  chapterFilter === String(ch.id)
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                الفصل {ch.id}
              </button>
            ))}
          </div>
        </div>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute right-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن فيديو..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-10 pl-4 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
      </div>

      <div className="space-y-7">
        {filteredChapters.map((ch) => (
          <section key={ch.id} className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {ch.numberLabel}: {ch.title}
              </h2>
              <Link
                to={`/curriculum/chapter/${ch.id}`}
                className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                صفحة الفصل
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              {ch.videos.map((v) => (
                <YouTubeEmbed key={v.id} video={v} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
