import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { LibraryPage } from './pages/LibraryPage';
import { StartSessionPage } from './pages/StartSessionPage';
import { WorkspacePage } from './pages/WorkspacePage';
import { PreferencesPage } from './pages/PreferencesPage';
const App = () => {
    return (_jsx(HashRouter, { children: _jsx(Routes, { children: _jsxs(Route, { path: "/", element: _jsx(MainLayout, {}), children: [_jsx(Route, { index: true, element: _jsx(Navigate, { to: "/library", replace: true }) }), _jsx(Route, { path: "library", element: _jsx(LibraryPage, {}) }), _jsx(Route, { path: "session/new", element: _jsx(StartSessionPage, {}) }), _jsx(Route, { path: "workspace", element: _jsx(WorkspacePage, {}) }), _jsx(Route, { path: "preferences", element: _jsx(PreferencesPage, {}) }), _jsx(Route, { path: "favorites", element: _jsx(LibraryPage, {}) }), _jsx(Route, { path: "recent", element: _jsx(LibraryPage, {}) }), _jsx(Route, { path: "notes", element: _jsx(LibraryPage, {}) })] }) }) }));
};
export default App;
