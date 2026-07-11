import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '../components/sidebar/Sidebar';

export function MainLayout() {
  return (
    <div className="flex h-screen bg-background text-primary overflow-hidden">
      <Sidebar />
      <main className="flex-1 relative flex flex-col min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
