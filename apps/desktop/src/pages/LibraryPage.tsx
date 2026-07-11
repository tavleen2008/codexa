import React from 'react';
import { Search, MonitorOff } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { useNavigate } from 'react-router-dom';

export function LibraryPage() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col h-full p-6">
      <PageHeader title="Library">
        <Button onClick={() => navigate('/session/new')}>
          + Start Offline Session
        </Button>
      </PageHeader>

      <div className="flex items-center gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <Input 
            placeholder="Search problems..." 
            className="pl-9 bg-surface border-border"
          />
        </div>
      </div>

      <div className="flex-1 bg-surface border border-border rounded-lg overflow-hidden flex flex-col">
        {/* We will show Empty State by default for V1 as there is no DB yet */}
        <EmptyState 
          icon={<MonitorOff className="w-12 h-12" />}
          title="No Offline Sessions Yet"
          description="Start your first offline session to practice coding anywhere."
          action={
            <Button onClick={() => navigate('/session/new')}>
              Start Offline Session
            </Button>
          }
        />
      </div>
    </div>
  );
}
