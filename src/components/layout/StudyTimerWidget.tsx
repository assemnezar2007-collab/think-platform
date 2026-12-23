import React, { useEffect, useState } from 'react';
import { Pause, Play, Square, Timer } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const STORAGE_KEY = 'think_platform_study_timer_v1';

interface StoredTimer {
  running: boolean;
  accumulatedMs: number;
  startedAt: number | null;
}

function loadTimer(): StoredTimer {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { running: false, accumulatedMs: 0, startedAt: null };
    const parsed = JSON.parse(raw) as Partial<StoredTimer>;
    const running = Boolean(parsed.running);
    const accumulatedMs =
      typeof parsed.accumulatedMs === 'number' && parsed.accumulatedMs >= 0
        ? parsed.accumulatedMs
        : 0;
    const startedAt =
      running && typeof parsed.startedAt === 'number' ? parsed.startedAt : null;
    return {
      running: running && startedAt !== null,
      accumulatedMs,
      startedAt,
    };
  } catch {
    return { running: false, accumulatedMs: 0, startedAt: null };
  }
}

function saveTimer(state: StoredTimer): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export const StudyTimerWidget: React.FC = () => {
  const { showToast } = useApp();
  const [timer, setTimer] = useState<StoredTimer>(() => loadTimer());
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    saveTimer(timer);
  }, [timer]);

  useEffect(() => {
    if (!timer.running) return;
    setNow(Date.now());
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer.running]);

  const elapsedMs =
    timer.accumulatedMs + (timer.running && timer.startedAt ? Math.max(0, now - timer.startedAt) : 0);
  const elapsedSeconds = Math.floor(elapsedMs / 1000);
  const isActive = timer.running || elapsedMs > 0;

  const handleStart = () => {
    const current = Date.now();
    setNow(current);
    setTimer((prev) => ({
      running: true,
      accumulatedMs: prev.accumulatedMs,
      startedAt: current,
    }));
  };

  const handlePause = () => {
    const current = Date.now();
    setNow(current);
    setTimer((prev) => ({
      running: false,
      accumulatedMs:
        prev.accumulatedMs + (prev.running && prev.startedAt ? Math.max(0, current - prev.startedAt) : 0),
      startedAt: null,
    }));
  };

  const handleStop = () => {
    const finalSecs = elapsedSeconds;
    setTimer({ running: false, accumulatedMs: 0, startedAt: null });
    if (finalSecs >= 10) {
      showToast(`أحسنت! تم إنهاء جلسة المذاكرة (${formatDuration(finalSecs)})`, 'success');
    }
  };

  if (!isActive) {
    return (
      <button
        type="button"
        onClick={handleStart}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-extrabold text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
        title="ابدأ مؤقت جلسة المذاكرة"
      >
        <Timer className="h-4 w-4 shrink-0" />
        <span>بدء مذاكرة</span>
      </button>
    );
  }

  return (
    <div
      className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-colors ${
        timer.running
          ? 'border-emerald-300 bg-emerald-50/90 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
          : 'border-amber-300 bg-amber-50/90 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
      }`}
      aria-label="مؤقت المذاكرة"
    >
      <span
        className={`h-2 w-2 shrink-0 rounded-full ${
          timer.running ? 'animate-pulse bg-emerald-500' : 'bg-amber-500'
        }`}
      />
      <span
        dir="ltr"
        className="min-w-[44px] text-center font-mono text-xs font-extrabold tabular-nums"
      >
        {formatDuration(elapsedSeconds)}
      </span>

      <button
        type="button"
        onClick={timer.running ? handlePause : handleStart}
        className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/80 text-slate-700 transition-colors hover:bg-white dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
        title={timer.running ? 'إيقاف مؤقت' : 'استئناف المذاكرة'}
        aria-label={timer.running ? 'إيقاف مؤقت' : 'استئناف المذاكرة'}
      >
        {timer.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
      </button>

      <button
        type="button"
        onClick={handleStop}
        className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/80 text-rose-600 transition-colors hover:bg-rose-50 dark:bg-slate-800/80 dark:text-rose-400 dark:hover:bg-rose-950/60"
        title="إنهاء وتصفير المؤقت"
        aria-label="إنهاء وتصفير المؤقت"
      >
        <Square className="h-3 w-3 fill-current" />
      </button>
    </div>
  );
};
