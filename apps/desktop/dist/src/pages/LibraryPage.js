import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Search, MonitorOff } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { useNavigate } from 'react-router-dom';
export function LibraryPage() {
    const navigate = useNavigate();
    return (_jsxs("div", { className: "flex flex-col h-full p-6", children: [_jsx(PageHeader, { title: "Library", children: _jsx(Button, { onClick: () => navigate('/session/new'), children: "+ Start Offline Session" }) }), _jsx("div", { className: "flex items-center gap-4 mb-6", children: _jsxs("div", { className: "relative flex-1 max-w-md", children: [_jsx(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" }), _jsx(Input, { placeholder: "Search problems...", className: "pl-9 bg-surface border-border" })] }) }), _jsx("div", { className: "flex-1 bg-surface border border-border rounded-lg overflow-hidden flex flex-col", children: _jsx(EmptyState, { icon: _jsx(MonitorOff, { className: "w-12 h-12" }), title: "No Offline Sessions Yet", description: "Start your first offline session to practice coding anywhere.", action: _jsx(Button, { onClick: () => navigate('/session/new'), children: "Start Offline Session" }) }) })] }));
}
