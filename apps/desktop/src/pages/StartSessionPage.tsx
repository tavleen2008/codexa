import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { PageHeader } from '../components/common/PageHeader';
import { ArrowLeft, Lightbulb } from 'lucide-react';

export function StartSessionPage() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto w-full p-6">
      <div className="mb-6">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-4 -ml-3 text-muted hover:text-primary">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <PageHeader 
          title="Start Offline Session" 
          description="Create a new offline coding session by pasting the problem details."
        />
      </div>

      <div className="flex-1 flex flex-col gap-6">
        <div className="flex flex-col gap-2 flex-1">
          <label className="text-sm font-medium text-primary">Problem Details</label>
          <Textarea 
            placeholder="Paste the entire problem page here...&#10;(LeetCode, GFG, Codeforces, AtCoder...)" 
            className="flex-1 resize-none font-mono text-sm leading-relaxed"
          />
          <div className="flex items-start gap-2 mt-2 p-3 bg-surface-elevated rounded-md border border-border">
            <Lightbulb className="w-4 h-4 text-warning mt-0.5 shrink-0" />
            <p className="text-xs text-secondary">
              <strong className="text-primary">Tip:</strong> Open the problem page in your browser, press <kbd className="bg-surface px-1 py-0.5 rounded text-primary">Ctrl + A</kbd> to select all, <kbd className="bg-surface px-1 py-0.5 rounded text-primary">Ctrl + C</kbd> to copy, and paste it here.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-primary">Source URL <span className="text-muted font-normal">(Optional)</span></label>
          <Input 
            placeholder="https://leetcode.com/problems/two-sum/" 
            className="font-mono text-sm"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <Button variant="outline" onClick={() => navigate('/library')}>
            Save for Later
          </Button>
          <Button onClick={() => navigate('/workspace?id=new')}>
            Start Offline Session
          </Button>
        </div>
      </div>
    </div>
  );
}
