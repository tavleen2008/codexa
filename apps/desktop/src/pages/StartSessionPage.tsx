import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { PageHeader } from '../components/common/PageHeader';
import { ArrowLeft, Lightbulb } from 'lucide-react';
import { parseProblem } from '../parser/index';

/**
 * Some sites put mathematical exponents in <sup> tags. Their plain-text
 * clipboard representation can collapse 2<sup>31</sup> into 231; recover the
 * intended caret notation before the problem is ever parsed or stored.
 */
function getProblemPasteText(event: React.ClipboardEvent<HTMLTextAreaElement>): string {
  const plainText = event.clipboardData.getData('text/plain');
  const html = event.clipboardData.getData('text/html');
  if (!html || !/<sup\b/i.test(html)) return plainText;

  const container = document.createElement('div');
  container.innerHTML = html;
  container.querySelectorAll('sup').forEach((superscript) => {
    superscript.textContent = `^${superscript.textContent ?? ''}`;
  });
  const reconstructed = container.innerText.trim();
  return reconstructed || plainText;
}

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

  const handleProblemPaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pastedText = getProblemPasteText(event);
    const plainText = event.clipboardData.getData('text/plain');
    if (pastedText === plainText) return;

    event.preventDefault();
    const { selectionStart, selectionEnd } = event.currentTarget;
    setStatement((current) => `${current.slice(0, selectionStart)}${pastedText}${current.slice(selectionEnd)}`);
  };

  const saveProblem = async () => {
    if (!statement.trim()) {
      showToast('Problem statement cannot be empty.', 'error');
      return null;
    }

    // Parse the pasted text to extract title, difficulty, source, and a
    // cleaned statement.  Falls back to safe defaults on failure so data
    // is never lost.
    // The source URL is a reliable platform hint when copied page text omits
    // LeetCode's branding or the numbered title.
    const parsed = parseProblem(statement, url.trim());

    try {
      // The schema allows only 'easy' | 'medium' | 'hard'.
      // 'unknown' (parser fallback) maps to 'medium' as a safe default.
      const difficulty = (parsed.difficulty === 'unknown' ? 'medium' : parsed.difficulty) as 'easy' | 'medium' | 'hard';

      const problem = await window.codexa.problem.create({
        title:      parsed.title,
        statement:  parsed.statement,
        difficulty,
        source:     parsed.source,
        sourceUrl:  url.trim() || null,
      });

      // Auto-create one TestCase row for every parsed example.
      // isExample=true marks them as platform-provided (not user-created).
      const exampleResults = await Promise.allSettled(parsed.examples.map((example) =>
        window.codexa.testCase.create({
          problemId:      problem.id,
          input:          example.input,
          expectedOutput: example.expectedOutput,
          isExample:      true,
        })
      ));
      const failedExamples = exampleResults.filter((result) => result.status === 'rejected').length;
      if (failedExamples > 0) {
        showToast(`${failedExamples} example test case${failedExamples === 1 ? '' : 's'} could not be imported.`, 'error');
      }

      return problem;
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
            onPaste={handleProblemPaste}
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
