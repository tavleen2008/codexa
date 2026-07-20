import React, { useEffect, useState } from 'react';
import { Search, MonitorOff, Star, Trash } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { useNavigate } from 'react-router-dom';
import type { Problem } from '../database/schema';

export function LibraryPage({ favoritesOnly = false }: { favoritesOnly?: boolean }) {
  const navigate = useNavigate();
  const [problems, setProblems] = useState<Problem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    const loader = favoritesOnly ? window.codexa.problem.getFavorites() : window.codexa.problem.getAll();
    loader.then((data) => {
      setProblems(data);
      setIsLoading(false);
    });
  }, [favoritesOnly]);

  const openProblem = async (problemId: number) => {
    try {
      const session = await window.codexa.session.getOrCreate(problemId, 'java');
      navigate(`/workspace/${session.id}`);
    } catch {
      // A stale row can occur if the item was deleted in another window.
      setProblems((current) => current.filter((problem) => problem.id !== problemId));
    }
  };

  const deleteProblem = async (problemId: number, event: React.MouseEvent) => {
    event.stopPropagation();
    if (!window.confirm('Delete this problem and all of its sessions, solutions, notes, and test cases?')) return;

    setDeletingId(problemId);
    try {
      const deleted = await window.codexa.problem.delete(problemId);
      if (deleted) setProblems((current) => current.filter((problem) => problem.id !== problemId));
    } finally {
      setDeletingId(null);
    }
  };

  const toggleFavorite = async (problem: Problem, event: React.MouseEvent) => {
    event.stopPropagation();
    const updated = await window.codexa.problem.setFavorite(problem.id, !problem.isFavorite);
    if (!updated) return;
    setProblems((current) => favoritesOnly
      ? current.filter((item) => item.id !== problem.id)
      : current.map((item) => item.id === problem.id ? updated : item)
    );
  };

  return (
    <div className="flex flex-col h-full p-6">
      <PageHeader title={favoritesOnly ? 'Favorites' : 'Library'}>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate('/session/new')}>
            Import Problem
          </Button>
          <Button onClick={() => navigate('/session/new')}>
            Start Offline Session
          </Button>
        </div>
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
                onClick={() => openProblem(problem.id)}
                className="group flex items-center justify-between p-4 border-b border-border hover:bg-elevated cursor-pointer"
              >
                <div>
                  <h3 className="text-primary font-medium">{problem.title}</h3>
                  <div className="flex items-center gap-2 mt-1 text-sm text-muted">
                    <span className="capitalize">{problem.difficulty}</span>
                    <span>•</span>
                    <span className="capitalize">{problem.source}</span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={problem.isFavorite ? `Remove ${problem.title} from favorites` : `Add ${problem.title} to favorites`}
                  onClick={(event) => toggleFavorite(problem, event)}
                  className="h-8 w-8 text-muted opacity-0 transition-opacity hover:text-warning group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <Star className={problem.isFavorite ? 'w-4 h-4 fill-warning text-warning' : 'w-4 h-4'} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete ${problem.title}`}
                  disabled={deletingId === problem.id}
                  onClick={(event) => deleteProblem(problem.id, event)}
                  className="h-8 w-8 text-muted opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <Trash className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
