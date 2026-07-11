import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Library, Star, Clock, FileText, Settings, PanelLeftClose, PanelLeftOpen, Plus } from 'lucide-react';
import { Logo } from '../common/Logo';
import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';
export function Sidebar() {
    const [collapsed, setCollapsed] = useState(false);
    const navItems = [
        { icon: _jsx(Library, { className: "w-4 h-4" }), label: 'Library', to: '/library' },
        { icon: _jsx(Star, { className: "w-4 h-4" }), label: 'Favorites', to: '/favorites' },
        { icon: _jsx(Clock, { className: "w-4 h-4" }), label: 'Recent', to: '/recent' },
        { icon: _jsx(FileText, { className: "w-4 h-4" }), label: 'Notes', to: '/notes' },
    ];
    const recentSessions = [
        { title: 'Two Sum', to: '/workspace?id=1' },
        { title: 'LRU Cache', to: '/workspace?id=2' },
        { title: 'Merge Intervals', to: '/workspace?id=3' },
        { title: 'Valid Parentheses', to: '/workspace?id=4' },
        { title: 'Binary Tree Inorder Traversal', to: '/workspace?id=5' },
    ];
    return (_jsxs("div", { className: cn("flex flex-col h-screen bg-sidebar border-r border-border transition-all duration-300", collapsed ? "w-[72px]" : "w-[260px]"), children: [_jsxs("div", { className: "flex items-center justify-between p-4 h-[72px]", children: [!collapsed && _jsx(Logo, {}), _jsx(Button, { variant: "ghost", size: "icon", onClick: () => setCollapsed(!collapsed), className: cn(collapsed && "mx-auto"), children: collapsed ? _jsx(PanelLeftOpen, { className: "w-4 h-4 text-secondary" }) : _jsx(PanelLeftClose, { className: "w-4 h-4 text-secondary" }) })] }), !collapsed && (_jsxs("div", { className: "px-4 mb-6", children: [_jsxs("p", { className: "text-xs text-muted mb-4 font-medium tracking-wide", children: ["Practice Anywhere.", _jsx("br", {}), "Submit Later."] }), _jsx(Button, { asChild: true, className: "w-full justify-start gap-2", children: _jsxs(NavLink, { to: "/session/new", children: [_jsx(Plus, { className: "w-4 h-4" }), "Start Offline Session"] }) })] })), collapsed && (_jsx("div", { className: "px-2 mb-6 flex justify-center", children: _jsx(Button, { asChild: true, variant: "default", size: "icon", children: _jsx(NavLink, { to: "/session/new", children: _jsx(Plus, { className: "w-4 h-4" }) }) }) })), _jsxs("nav", { className: "flex-1 overflow-y-auto px-2 space-y-1", children: [navItems.map((item) => (_jsxs(NavLink, { to: item.to, className: ({ isActive }) => cn("flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors", isActive
                            ? "bg-surface text-primary"
                            : "text-secondary hover:bg-surface/50 hover:text-primary", collapsed && "justify-center px-0"), title: collapsed ? item.label : undefined, children: [item.icon, !collapsed && _jsx("span", { children: item.label })] }, item.label))), !collapsed && (_jsxs("div", { className: "pt-6 pb-2", children: [_jsx("h4", { className: "px-3 text-xs font-semibold text-muted uppercase tracking-wider mb-2", children: "Recent Sessions" }), _jsxs("div", { className: "space-y-1", children: [recentSessions.map((session) => (_jsxs(NavLink, { to: session.to, className: ({ isActive }) => cn("flex items-center gap-2 px-3 py-1.5 rounded-md text-sm transition-colors", isActive
                                            ? "text-primary bg-surface/50"
                                            : "text-muted hover:text-secondary hover:bg-surface/30"), children: [_jsx("div", { className: "w-1.5 h-1.5 rounded-full bg-accent/50" }), _jsx("span", { className: "truncate", children: session.title })] }, session.title))), _jsx(NavLink, { to: "/recent", className: "block px-3 py-2 text-xs text-accent hover:underline", children: "View All" })] })] }))] }), _jsxs("div", { className: "p-2 mt-auto border-t border-border/50", children: [_jsxs(NavLink, { to: "/preferences", className: ({ isActive }) => cn("flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors", isActive
                            ? "bg-surface text-primary"
                            : "text-secondary hover:bg-surface/50 hover:text-primary", collapsed && "justify-center px-0"), title: collapsed ? 'Preferences' : undefined, children: [_jsx(Settings, { className: "w-4 h-4" }), !collapsed && _jsx("span", { children: "Preferences" })] }), !collapsed && (_jsx("div", { className: "px-3 pt-4 pb-2", children: _jsx("span", { className: "text-xs text-muted", children: "Codexa v0.1.0" }) }))] })] }));
}
