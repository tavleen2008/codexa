import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { 
  Library, 
  Star, 
  Clock, 
  FileText, 
  Settings, 
  PanelLeftClose, 
  PanelLeftOpen,
  Plus
} from 'lucide-react';
import { Logo } from '../common/Logo';
import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);

  const navItems = [
    { icon: <Library className="w-4 h-4" />, label: 'Library', to: '/library' },
    { icon: <Star className="w-4 h-4" />, label: 'Favorites', to: '/favorites' },
    { icon: <Clock className="w-4 h-4" />, label: 'Recent', to: '/recent' },
    { icon: <FileText className="w-4 h-4" />, label: 'Notes', to: '/notes' },
  ];

  const recentSessions = [
    { title: 'Two Sum', to: '/workspace?id=1' },
    { title: 'LRU Cache', to: '/workspace?id=2' },
    { title: 'Merge Intervals', to: '/workspace?id=3' },
    { title: 'Valid Parentheses', to: '/workspace?id=4' },
    { title: 'Binary Tree Inorder Traversal', to: '/workspace?id=5' },
  ];

  return (
    <div 
      className={cn(
        "flex flex-col h-screen bg-sidebar border-r border-border transition-all duration-300",
        collapsed ? "w-[72px]" : "w-[260px]"
      )}
    >
      <div className="flex items-center justify-between p-4 h-[72px]">
        {!collapsed && <Logo />}
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => setCollapsed(!collapsed)}
          className={cn(collapsed && "mx-auto")}
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4 text-secondary" /> : <PanelLeftClose className="w-4 h-4 text-secondary" />}
        </Button>
      </div>

      {!collapsed && (
        <div className="px-4 mb-6">
          <p className="text-xs text-muted mb-4 font-medium tracking-wide">
            Practice Anywhere.<br/>Submit Later.
          </p>
          <Button asChild className="w-full justify-start gap-2">
            <NavLink to="/session/new">
              <Plus className="w-4 h-4" />
              Start Offline Session
            </NavLink>
          </Button>
        </div>
      )}

      {collapsed && (
        <div className="px-2 mb-6 flex justify-center">
          <Button asChild variant="default" size="icon">
            <NavLink to="/session/new">
              <Plus className="w-4 h-4" />
            </NavLink>
          </Button>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-2 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.label}
            to={item.to}
            className={({ isActive }) => cn(
              "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
              isActive 
                ? "bg-surface text-primary" 
                : "text-secondary hover:bg-surface/50 hover:text-primary",
              collapsed && "justify-center px-0"
            )}
            title={collapsed ? item.label : undefined}
          >
            {item.icon}
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}

        {!collapsed && (
          <div className="pt-6 pb-2">
            <h4 className="px-3 text-xs font-semibold text-muted uppercase tracking-wider mb-2">
              Recent Sessions
            </h4>
            <div className="space-y-1">
              {recentSessions.map((session) => (
                <NavLink
                  key={session.title}
                  to={session.to}
                  className={({ isActive }) => cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-md text-sm transition-colors",
                    isActive 
                      ? "text-primary bg-surface/50" 
                      : "text-muted hover:text-secondary hover:bg-surface/30"
                  )}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-accent/50" />
                  <span className="truncate">{session.title}</span>
                </NavLink>
              ))}
              <NavLink 
                to="/recent" 
                className="block px-3 py-2 text-xs text-accent hover:underline"
              >
                View All
              </NavLink>
            </div>
          </div>
        )}
      </nav>

      <div className="p-2 mt-auto border-t border-border/50">
        <NavLink
          to="/preferences"
          className={({ isActive }) => cn(
            "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
            isActive 
              ? "bg-surface text-primary" 
              : "text-secondary hover:bg-surface/50 hover:text-primary",
            collapsed && "justify-center px-0"
          )}
          title={collapsed ? 'Preferences' : undefined}
        >
          <Settings className="w-4 h-4" />
          {!collapsed && <span>Preferences</span>}
        </NavLink>
        
        {!collapsed && (
          <div className="px-3 pt-4 pb-2">
            <span className="text-xs text-muted">Codexa v0.1.0</span>
          </div>
        )}
      </div>
    </div>
  );
}
