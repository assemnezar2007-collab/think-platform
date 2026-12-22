import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { CurriculumPage } from './pages/CurriculumPage';
import { ChapterDetailPage } from './pages/ChapterDetailPage';
import { PastExamsPage } from './pages/PastExamsPage';
import { PreviousDataPage } from './pages/PreviousDataPage';
import { ComprehensiveBankPage } from './pages/ComprehensiveBankPage';
import { VideosPage } from './pages/VideosPage';
import { MistakesPage } from './pages/MistakesPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { ProgressPage } from './pages/ProgressPage';
import { HelpPage } from './pages/HelpPage';

export const App: React.FC = () => {
  return (
    <HashRouter>
      <AppProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/curriculum" element={<CurriculumPage />} />
            <Route path="/curriculum/chapter/:chapterId" element={<ChapterDetailPage />} />
            <Route path="/past-exams" element={<PastExamsPage />} />
            <Route path="/previous-data" element={<PreviousDataPage />} />
            <Route path="/comprehensive-bank" element={<ComprehensiveBankPage />} />
            <Route path="/videos" element={<VideosPage />} />
            <Route path="/mistakes" element={<MistakesPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/help" element={<HelpPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </AppProvider>
    </HashRouter>
  );
};

export default App;
