import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  Brain,
  ChevronLeft,
  Database,
  FileCheck2,
  HelpCircle,
  Home,
  Layers,
  Menu,
  Moon,
  PlayCircle,
  Search,
  Star,
  Sun,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getChapterById, TEXTBOOK_PDF } from '../../data/courseData';
import { PdfViewerModal } from '../pdf/PdfViewerModal';
import { GlobalSearchModal } from '../common/GlobalSearchModal';
import { ToastContainer } from '../common/ToastContainer';
import { StudyTimerWidget } from './StudyTimerWidget';

interface NavItem {
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: number;
  badgeTone?: 'rose' | 'amber';
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings, toggleTheme, stats, setSearchOpen, openPdf } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navItems: NavItem[] = [
    { to: '/', label: 'الرئيسية', icon: Home },
    { to: '/curriculum', label: 'مذاكرة المنهج', icon: BookOpen },
    { to: '/past-exams', label: 'الامتحانات السابقة', icon: FileCheck2 },
    { to: '/previous-data', label: 'أسئلة الدفعات السابقة (الداتا)', icon: Database },
    { to: '/comprehensive-bank', label: 'بنك الأسئلة الشامل', icon: Layers },
    { to: '/videos', label: 'الفيديوهات', icon: PlayCircle },
    {
      to: '/mistakes',
      label: 'مراجعة الأخطاء',
      icon: AlertCircle,
      badge: stats.activeMistakesCount,
      badgeTone: 'rose',
    },
    {
      to: '/favorites',
      label: 'الأسئلة المفضلة',
      icon: Star,
      badge: stats.favoritesCount,
      badgeTone: 'amber',
    },
    { to: '/progress', label: 'تقدمي وإحصائياتي', icon: BarChart3 },
  ];

  const breadcrumbs = (() => {
    const path = location.pathname;
    if (path === '/') return [];
    const items: { label: string; to?: string }[] = [{ label: 'الرئيسية', to: '/' }];
    if (path === '/curriculum') {
      items.push({ label: 'مذاكرة المنهج' });
    } else if (path.startsWith('/curriculum/chapter/')) {
      const id = Number(path.split('/').pop());
      const ch = getChapterById(id);
      items.push({ label: 'مذاكرة المنهج', to: '/curriculum' });
      items.push({ label: ch ? `${ch.numberLabel}: ${ch.title}` : `الفصل ${id}` });
    } else if (path === '/past-exams') {
      items.push({ label: 'الامتحانات السابقة' });
    } else if (path === '/previous-data') {
      items.push({ label: 'أسئلة الدفعات السابقة (الداتا)' });
    } else if (path === '/comprehensive-bank') {
      items.push({ label: 'بنك الأسئلة الشامل' });
    } else if (path === '/videos') {
      items.push({ label: 'الفيديوهات' });
    } else if (path === '/mistakes') {
      items.push({ label: 'مراجعة الأخطاء' });
    } else if (path === '/favorites') {
      items.push({ label: 'الأسئلة المفضلة' });
    } else if (path === '/progress') {
      items.push({ label: 'تقدمي وإحصائياتي' });
    } else if (path === '/help') {
      items.push({ label: 'دليل الاستخدام' });
    }
    return items;
  })();

  const renderSidebarLinks = () => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="القائمة الرئيسية">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `group flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-indigo-300'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex min-w-0 items-center gap-3">
                  <Icon
                    className={`h-4.5 w-4.5 shrink-0 ${
                      isActive
                        ? 'text-white'
                        : 'text-slate-400 group-hover:text-indigo-600 dark:text-slate-500 dark:group-hover:text-indigo-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : item.badgeTone === 'rose'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </>
            )}
          </NavLink>
        );
      })}

      <div className="my-3 border-t border-slate-200 dark:border-slate-800" />

      <button
        type="button"
        onClick={() => openPdf(TEXTBOOK_PDF)}
        className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-indigo-300"
      >
        <BookOpen className="h-4.5 w-4.5 shrink-0 text-teal-600 dark:text-teal-400" />
        <span className="truncate">كتاب د. وائل (PDF)</span>
      </button>

      <NavLink
        to="/help"
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
            isActive
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-100 hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-indigo-300'
          }`
        }
      >
        <HelpCircle className="h-4.5 w-4.5 shrink-0 opacity-80" />
        <span>دليل الاستخدام</span>
      </NavLink>
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-l border-slate-200 bg-white dark:border-slate-800/90 dark:bg-slate-900 lg:flex">
        <Link
          to="/"
          className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-teal-600 text-white shadow-sm">
            <Brain className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
              منصة مادة التفكير الإبداعي
            </div>
            <div className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
              عاصم البن
            </div>
          </div>
        </Link>

        {renderSidebarLinks()}

        {/* Sidebar Footer Mini Progress */}
        <div className="border-t border-slate-200 p-4 dark:border-slate-800">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-600 dark:text-slate-300">إنجاز المنهج</span>
              <span className="text-indigo-600 dark:text-indigo-400">
                {stats.curriculumPercent}%
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-500 dark:bg-indigo-500"
                style={{ width: `${stats.curriculumPercent}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>{stats.chaptersCompleted}/4 فصول</span>
              <span>{stats.videosCompleted}/8 فيديوهات</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-teal-600 text-white">
                  <Brain className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                    منصة مادة التفكير الإبداعي
                  </div>
                  <div className="text-[11px] text-slate-500">عاصم البن</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="إغلاق القائمة"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderSidebarLinks()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-900/90">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
                aria-label="فتح القائمة الجانبية"
              >
                <Menu className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-500 transition-colors hover:border-indigo-300 hover:bg-white hover:text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400 dark:hover:border-indigo-600 dark:hover:text-slate-200 sm:w-72"
              >
                <Search className="h-4 w-4 shrink-0" />
                <span className="hidden truncate sm:inline">ابحث في المنهج والأسئلة...</span>
                <span className="sm:hidden">بحث</span>
                <kbd className="mr-auto hidden rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-400 dark:border-slate-700 dark:bg-slate-900 sm:inline">
                  Ctrl+K
                </kbd>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <StudyTimerWidget />

              {settings.lastRoute && location.pathname !== settings.lastRoute && (
                <button
                  type="button"
                  onClick={() => navigate(settings.lastRoute)}
                  className="hidden items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/60 md:inline-flex"
                >
                  استكمال المذاكرة
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:border-indigo-500"
                title={settings.theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
                aria-label="تبديل المظهر"
              >
                {settings.theme === 'dark' ? (
                  <Sun className="h-4.5 w-4.5" />
                ) : (
                  <Moon className="h-4.5 w-4.5" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Breadcrumbs */}
        {breadcrumbs.length > 0 && (
          <div className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6">
            <nav aria-label="مسار التنقل" className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={crumb.label}>
                  {idx > 0 && <ChevronLeft className="h-3.5 w-3.5 opacity-60" />}
                  {crumb.to ? (
                    <Link
                      to={crumb.to}
                      className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="text-slate-800 dark:text-slate-200">{crumb.label}</span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>
        )}

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200/80 bg-white/60 px-4 py-4 text-center text-xs font-bold text-slate-600 dark:border-slate-800/80 dark:bg-slate-900/40 dark:text-slate-400">
          تم إعداد الموقع بواسطة م. عاصم البن
        </footer>
      </div>

      {/* Global Overlays */}
      <PdfViewerModal />
      <GlobalSearchModal />
      <ToastContainer />
    </div>
  );
};
