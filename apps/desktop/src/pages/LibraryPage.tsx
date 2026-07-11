import React, { useEffect, useState } from 'react';
import { Search, MonitorOff } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { useNavigate } from 'react-router-dom';
import type { Problem } from '../database/schema';

export function LibraryPage() {
  const navigate = useNavigate();
  const [problems, setProblems] = useState<Problem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    window.codexa.problem.getAll().then((data) => {
      setProblems(data);
      setIsLoading(false);
    });
  }, []);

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
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center text-muted">
            Loading...
          </div>
        ) : problems.length === 0 ? (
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
        ) : (
          <div className="flex-1 overflow-y-auto">
            {problems.map((problem) => (
              <div 
                key={problem.id}
                onClick={() => navigate(`/workspace/${problem.id}`)}
                className="flex items-center justify-between p-4 border-b border-border hover:bg-elevated cursor-pointer"
              >
                <div>
                  <h3 className="text-primary font-medium">{problem.title}</h3>
                  <div className="flex items-center gap-2 mt-1 text-sm text-muted">
                    <span className="capitalize">{problem.difficulty}</span>
                    <span>•</span>
                    <span className="capitalize">{problem.source}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
