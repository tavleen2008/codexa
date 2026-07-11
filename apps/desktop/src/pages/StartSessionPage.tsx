import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { PageHeader } from '../components/common/PageHeader';
import { ArrowLeft, Lightbulb } from 'lucide-react';

export function StartSessionPage() {
  const navigate = useNavigate();
  const [statement, setStatement] = useState('');
  const [url, setUrl] = useState('');
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    if (type === 'error') {
      setTimeout(() => setToast(null), 3000);
    }
  };

  const saveProblem = async () => {
    if (!statement.trim()) {
      showToast('Problem statement cannot be empty.', 'error');
      return null;
    }

    const firstLine = statement.trim().split('\n')[0].trim();
    const title = firstLine.substring(0, 100) || 'Untitled Problem';
    
    let source = 'Custom';
    if (url.trim()) {
      try {
        const urlObj = new URL(url.trim());
        if (urlObj.hostname.includes('leetcode.com')) source = 'LeetCode';
        else if (urlObj.hostname.includes('geeksforgeeks.org')) source = 'GeeksforGeeks';
        else if (urlObj.hostname.includes('codeforces.com')) source = 'Codeforces';
        else source = urlObj.hostname.replace('www.', '');
      } catch (e) {
        // Fallback for invalid URLs
      }
    }

    try {
      return await window.codexa.problem.create({
        title,
        statement: statement.trim(),
        difficulty: 'medium',
        source,
        sourceUrl: url.trim() || null
      });
    } catch (error) {
      console.error(error);
      showToast('Failed to save problem.', 'error');
      return null;
    }
  };

  const handleSaveForLater = async () => {
    const problem = await saveProblem();
    if (problem) {
      showToast('Problem saved successfully!', 'success');
      setTimeout(() => navigate('/library'), 750);
    }
  };

  const handleStartSession = async () => {
    const problem = await saveProblem();
    if (problem) {
      try {
        const session = await window.codexa.session.create(problem.id, 'java');
        showToast('Session started successfully!', 'success');
        setTimeout(() => navigate(`/workspace/${session.id}`), 750);
      } catch (error) {
        console.error(error);
        showToast('Failed to create session.', 'error');
      }
    }
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto w-full p-6 relative">
      {toast && (
        <div className={`absolute top-4 right-6 px-4 py-2 rounded-md shadow-lg text-sm font-medium z-50 ${
          toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {toast.message}
        </div>
      )}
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
            value={statement}
            onChange={(e) => setStatement(e.target.value)}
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
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <Button variant="outline" onClick={handleSaveForLater}>
            Save for Later
          </Button>
          <Button onClick={handleStartSession}>
            Start Offline Session
          </Button>
        </div>
      </div>
    </div>
  );
}
