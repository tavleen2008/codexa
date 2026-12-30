import React, { useEffect, useState } from 'react';
import { Search, FileText } from 'lucide-react';
import { Input } from '../components/ui/Input';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { useNavigate } from 'react-router-dom';
import type { Note, Problem } from '../database/schema';

type NoteWithProblem = { note: Note; problem: Problem };

export function NotesPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<NoteWithProblem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    window.codexa.notes.getAll().then((data) => {
      if (active) {
        setItems(data);
        setIsLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const openNote = async (problemId: number) => {
    try {
      const session = await window.codexa.session.getOrCreate(problemId, 'java');
      navigate(`/workspace/${session.id}?tab=notes`);
    } catch {
      console.error('Failed to open workspace for note.');
    }
  };

  const filteredItems = items.filter(({ note, problem }) => {
    const q = searchQuery.toLowerCase();
    return (
      note.title.toLowerCase().includes(q) ||
      note.content.toLowerCase().includes(q) ||
      problem.title.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-background overflow-hidden">
      <div className="flex-none p-8 pb-4">
        <PageHeader title="Notes" description="Your personal notebook for revision." />
        
        <div className="mt-6 max-w-xl">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <Input
              type="text"
              placeholder="Search notes or problems..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-surface border-border/50"
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-8 pb-8">
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-40 rounded-xl bg-surface/50 animate-pulse border border-border/50" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-8 h-8" />}
            title="No notes found"
            description={searchQuery ? "Try adjusting your search terms." : "Create notes in the workspace to see them here."}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredItems.map(({ note, problem }) => {
              const previewLines = note.content.split('\n').filter(l => l.trim().length > 0).slice(0, 3);
              
              return (
                <div
                  key={note.id}
                  onClick={() => openNote(problem.id)}
                  className="group relative flex flex-col rounded-xl border border-border/50 bg-surface p-5 hover:bg-surface-elevated hover:border-border transition-all cursor-pointer h-48"
                >
                  <div className="mb-1 flex items-start justify-between gap-4">
                    <h3 className="font-semibold text-primary truncate" title={note.title || 'Untitled Note'}>
                      {note.title || 'Untitled Note'}
                    </h3>
                  </div>
                  <div className="mb-3">
                    <span className="text-xs font-medium text-secondary bg-background/50 px-2 py-0.5 rounded-sm truncate inline-block max-w-full">
                      {problem.title || 'Untitled Problem'}
                    </span>
                  </div>
                  <div className="flex-1 text-sm text-muted overflow-hidden space-y-1 mask-bottom">
                    {previewLines.map((line, i) => (
                      <p key={i} className="truncate">{line}</p>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
