import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, PlayCircle } from 'lucide-react';
import type { VideoResource } from '../../types';
import { useApp } from '../../context/AppContext';
import { markVideoOpened, setVideoCompleted } from '../../storage/dataLayer';

interface YouTubeEmbedProps {
  video: VideoResource;
}

export const YouTubeEmbed: React.FC<YouTubeEmbedProps> = ({ video }) => {
  const { videoProgressMap, showToast } = useApp();
  const [playerActive, setPlayerActive] = useState(false);

  const progress = videoProgressMap.get(video.id);
  const isCompleted = Boolean(progress?.completed);

  const handleOpenPlayer = async () => {
    setPlayerActive(true);
    await markVideoOpened(video.id, video.chapterId);
  };

  const handleToggleCompleted = async () => {
    const next = !isCompleted;
    await setVideoCompleted(video.id, video.chapterId, next, video.title);
    showToast(
      next ? 'تم تسجيل إتمام الفيديو ✔' : 'تم إلغاء علامة الإتمام.',
      next ? 'success' : 'info'
    );
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="relative aspect-video w-full bg-slate-900">
        {playerActive ? (
          <iframe
            src={`https://www.youtube.com/embed/${video.youtubeId}?rel=0&modestbranding=1`}
            title={video.title}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button
            type="button"
            onClick={() => void handleOpenPlayer()}
            className="group relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-white"
          >
            <img
              src={`https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`}
              alt={video.title}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-40 transition-opacity group-hover:opacity-55"
            />
            <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600/95 text-white shadow-lg transition-transform group-hover:scale-105">
              <PlayCircle className="h-9 w-9" />
            </div>
          </button>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            الجزء {video.part === 1 ? 'الأول' : 'الثاني'}
          </span>
          {isCompleted && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              تمت المشاهدة
            </span>
          )}
        </div>

        <h3 className="mt-2 text-sm font-extrabold leading-snug text-slate-900 dark:text-white sm:text-base">
          {video.title}
        </h3>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={() => void handleToggleCompleted()}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
              isCompleted
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {isCompleted ? 'تم الانتهاء ✔' : 'تم الانتهاء من الفيديو'}
          </button>

          <a
            href={video.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400"
          >
            YouTube
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
