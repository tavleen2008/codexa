import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { LibraryPage } from './pages/LibraryPage';
import { StartSessionPage } from './pages/StartSessionPage';
import { WorkspacePage } from './pages/WorkspacePage';
import { PreferencesPage } from './pages/PreferencesPage';
import { NotesPage } from './pages/NotesPage';
import { RecentPage } from './pages/RecentPage';

const App = () => {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Navigate to="/library" replace />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="session/new" element={<StartSessionPage />} />
          <Route path="workspace/:sessionId" element={<WorkspacePage />} />
          <Route path="preferences" element={<PreferencesPage />} />
          
          <Route path="favorites" element={<LibraryPage favoritesOnly />} />
          <Route path="recent" element={<RecentPage />} />
          <Route path="notes" element={<NotesPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
};

export default App;
