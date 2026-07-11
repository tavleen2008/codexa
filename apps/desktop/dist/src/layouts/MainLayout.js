import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Outlet } from 'react-router-dom';
import { Sidebar } from '../components/sidebar/Sidebar';
export function MainLayout() {
    return (_jsxs("div", { className: "flex h-screen bg-background text-primary overflow-hidden", children: [_jsx(Sidebar, {}), _jsx("main", { className: "flex-1 relative flex flex-col min-w-0", children: _jsx(Outlet, {}) })] }));
}
