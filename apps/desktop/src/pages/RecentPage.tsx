import React, { useEffect, useState } from 'react';
import { Search, Clock, FolderOpen } from 'lucide-react';
import { Input } from '../components/ui/Input';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/ui/Badge';
import { useNavigate } from 'react-router-dom';
import type { Problem } from '../database/schema';

const DIFFICULTY_VARIANT: Record<string, 'default' | 'success' | 'warning' | 'destructive'> = {
  easy: 'success',
  medium: 'warning',
  hard: 'destructive',
};

export function RecentPage() {
  const navigate = useNavigate();
  const [problems, setProblems] = useState<Problem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    window.codexa.problem.getRecent(50).then((data) => {
      if (active) {
        setProblems(data);
        setIsLoading(false);
      }
    });
    return () => { active = false; };
  }, []);

  const openProblem = async (problemId: number) => {
    try {
      const session = await window.codexa.session.getOrCreate(problemId, 'java');
      navigate(`/workspace/${session.id}`);
    } catch {
      setProblems((current) => current.filter((p) => p.id !== problemId));
    }
  };

  const filteredProblems = problems.filter((p) => {
    const q = searchQuery.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.source.toLowerCase().includes(q) ||
      p.difficulty.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-background overflow-hidden">
      {/* Header */}
      <div className="flex-none p-8 pb-4">
        <PageHeader title="Recent" description="Your most recently opened problems." />
        <div className="mt-6 max-w-xl">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <Input
              type="text"
              placeholder="Search by title, source, or difficulty..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-surface border-border/50"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-8 pb-8">
        {isLoading ? (
          <div className="flex flex-col divide-y divide-border/50 bg-surface rounded-xl border border-border/50 overflow-hidden">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-48 rounded bg-surface-elevated animate-pulse" />
                  <div className="h-3 w-28 rounded bg-surface-elevated animate-pulse" />
                </div>
                <div className="h-5 w-14 rounded-full bg-surface-elevated animate-pulse" />
              </div>
            ))}
          </div>
        ) : filteredProblems.length === 0 ? (
          <EmptyState
            icon={<FolderOpen className="w-8 h-8" />}
            title={searchQuery ? 'No matching problems' : 'No recent problems yet'}
            description={
              searchQuery
                ? 'Try adjusting your search terms.'
                : 'Open a problem from your Library to start building your history.'
            }
          />
        ) : (
          <div className="flex flex-col bg-surface rounded-xl border border-border/50 overflow-hidden">
            {filteredProblems.map((problem, index) => (
              <div
                key={problem.id}
                onClick={() => openProblem(problem.id)}
                className={`group flex items-center gap-4 px-5 py-4 hover:bg-surface-elevated transition-colors cursor-pointer ${
                  index !== 0 ? 'border-t border-border/50' : ''
                }`}
              >
                {/* Rank indicator */}
                <div className="shrink-0 w-6 text-center">
                  <Clock className="w-3.5 h-3.5 text-muted/50 group-hover:text-muted transition-colors" />
                </div>

                {/* Problem info */}
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-primary truncate group-hover:text-accent transition-colors">
                    {problem.title}
                  </h3>
                  <p className="text-xs text-muted mt-0.5 capitalize">{problem.source}</p>
                </div>

                {/* Difficulty badge */}
                <div className="shrink-0">
                  <Badge variant={DIFFICULTY_VARIANT[problem.difficulty] ?? 'default'}>
                    {problem.difficulty}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
