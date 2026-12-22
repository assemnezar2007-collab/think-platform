import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../storage/db';
import { loadSettings, saveSettings } from '../storage/settings';
import { addStudySeconds, computeOverallStats } from '../storage/dataLayer';
import type {
  ActivityLogRecord,
  ExamAttemptRecord,
  OverallStats,
  PdfProgressRecord,
  PdfResource,
  QuestionProgressRecord,
  QuestionReportRecord,
  UserSettings,
  VideoProgressRecord,
} from '../types';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

interface AppContextValue {
  settings: UserSettings;
  updateSettings: (partial: Partial<UserSettings>) => void;
  reloadSettings: () => void;
  toggleTheme: () => void;
  stats: OverallStats;
  questionProgressMap: Map<string, QuestionProgressRecord>;
  videoProgressMap: Map<string, VideoProgressRecord>;
  pdfProgressMap: Map<string, PdfProgressRecord>;
  examAttempts: ExamAttemptRecord[];
  activityLogs: ActivityLogRecord[];
  questionReports: QuestionReportRecord[];
  activePdf: PdfResource | null;
  openPdf: (pdf: PdfResource) => void;
  closePdf: () => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [activePdf, setActivePdf] = useState<PdfResource | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Apply theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Global keyboard shortcut Ctrl+K / Cmd+K for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Active study time tracker (adds 30s ticks only while tab is visible)
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void addStudySeconds(30);
      }
    }, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  const questionProgress = useLiveQuery(() => db.questionProgress.toArray(), [], []);
  const videoProgress = useLiveQuery(() => db.videoProgress.toArray(), [], []);
  const pdfProgress = useLiveQuery(() => db.pdfProgress.toArray(), [], []);
  const examAttempts = useLiveQuery(
    () => db.examAttempts.orderBy('createdAt').reverse().toArray(),
    [],
    []
  );
  const activityLogs = useLiveQuery(
    () => db.activityLogs.orderBy('createdAt').reverse().limit(30).toArray(),
    [],
    []
  );
  const questionReports = useLiveQuery(
    () => db.questionReports.orderBy('createdAt').reverse().toArray(),
    [],
    []
  );
  const studyTime = useLiveQuery(() => db.studyTime.toArray(), [], []);

  const questionProgressMap = useMemo(
    () => new Map(questionProgress.map((r) => [r.questionId, r])),
    [questionProgress]
  );
  const videoProgressMap = useMemo(
    () => new Map(videoProgress.map((r) => [r.videoId, r])),
    [videoProgress]
  );
  const pdfProgressMap = useMemo(
    () => new Map(pdfProgress.map((r) => [r.pdfId, r])),
    [pdfProgress]
  );

  const stats = useMemo(
    () =>
      computeOverallStats(
        questionProgress,
        videoProgress,
        pdfProgress,
        examAttempts,
        studyTime
      ),
    [questionProgress, videoProgress, pdfProgress, examAttempts, studyTime]
  );

  const updateSettings = useCallback((partial: Partial<UserSettings>) => {
    const next = saveSettings(partial);
    setSettings(next);
  }, []);

  const reloadSettings = useCallback(() => {
    setSettings(loadSettings());
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const nextTheme = prev.theme === 'dark' ? 'light' : 'dark';
      return saveSettings({ theme: nextTheme });
    });
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastItem['type'] = 'info') => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const openPdf = useCallback((pdf: PdfResource) => {
    setActivePdf(pdf);
  }, []);

  const closePdf = useCallback(() => {
    setActivePdf(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        settings,
        updateSettings,
        reloadSettings,
        toggleTheme,
        stats,
        questionProgressMap,
        videoProgressMap,
        pdfProgressMap,
        examAttempts,
        activityLogs,
        questionReports,
        activePdf,
        openPdf,
        closePdf,
        searchOpen,
        setSearchOpen,
        toasts,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
