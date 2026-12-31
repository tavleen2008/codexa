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
  if (!html || !/<sup\b|<math\b|katex/i.test(html)) return plainText;

  // DOMParser gives an inert document (no scripts or image loads). innerText
  // needs layout, which it lacks, so line breaks are rebuilt by hand.
  const body = new DOMParser().parseFromString(html, 'text/html').body;
  const reconstructed = htmlToText(body).replace(/\n{3,}/g, '\n\n').trim();
  return reconstructed || plainText;
}

const BLOCK_TAGS = /^(P|DIV|PRE|UL|OL|LI|H[1-6]|TABLE|TR|SECTION|ARTICLE|BLOCKQUOTE)$/;

function htmlToText(node: Node, inPre = false): string {
  if (node.nodeType === 3) {
    const text = node.textContent ?? '';
    return inPre ? text : text.replace(/\s+/g, ' ');
  }
  const tag = node.nodeName;
  if (tag === 'BR') return '\n';
  if (tag === 'SCRIPT' || tag === 'STYLE') return '';
  // Keep only the MathML copy of a formula: it preserves exponents.
  if ((node as Element).classList?.contains('katex-html') || tag.toLowerCase() === 'annotation') return '';
  if (tag.toLowerCase() === 'math') return mathText(node);
  const text = Array.from(node.childNodes, (child) => htmlToText(child, inPre || tag === 'PRE')).join('');
  if (tag === 'SUP') return `^${text}`;
  return BLOCK_TAGS.test(tag) ? `\n${text}\n` : text;
}

function mathText(node: Node): string {
  if (node.nodeType === 3) return (node.textContent ?? '').trim();
  const tag = node.nodeName.toLowerCase();
  if (tag === 'annotation') return '';
  const parts = Array.from(node.childNodes, mathText).filter(Boolean);
  return tag === 'msup' ? parts.join('^') : parts.join('');
}

export function StartSessionPage() {
  const navigate = useNavigate();
  const [statement, setStatement] = useState('');
  const [url, setUrl] = useState('');
  const [starterCode, setStarterCode] = useState('');
  const [chosenMode, setChosenMode] = useState<'interview' | 'competitive' | null>(null);
  // An explicit click wins; otherwise the URL decides.
  const mode = chosenMode ?? (/codeforces\.com|atcoder\.jp/i.test(url) ? 'competitive' : 'interview');
  const [isParsing, setIsParsing] = useState(false);
  const [parseProgress, setParseProgress] = useState('');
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

    setIsParsing(true);


    let parsed;
    try {
      parsed = await parseProblem(statement, url.trim(), (msg) => {
        setParseProgress(msg);
      }, mode === 'interview' ? starterCode.trim() : '', mode);
    } catch (error: any) {
      console.error(error);
      showToast(`Parsing failed: ${error.message}`, 'error');
      setIsParsing(false);
      return null;
    }

    if (parsed.warnings && parsed.warnings.length > 0) {
      // Show first warning, log the rest
      showToast(`Warning: ${parsed.warnings[0]}`, 'error'); // using error color for visibility
    }
    
    // If confidence is low, we should pause and let the user review.
    // For now, we will show a warning toast, but continue if they click again.
    // In a full implementation, this would show a "Review Metadata" modal.
    if (parsed.confidence < 0.7) {
      showToast('Low confidence parse. Review extracted metadata before proceeding.', 'error');
      // If we had a modal, we would return here and open it.
      // Since we don't, we will just proceed with a warning for now.
    }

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
        mode:       parsed.mode,
        metadata:   parsed.metadata ? JSON.stringify(parsed.metadata) : null,
      });

      // Auto-create one row for every parsed example.
      // isExample=true marks them as platform-provided (not user-created).
      //
      // Interview Mode: examples MUST be stored as structuredTestCase rows
      // (JSON-keyed inputs + JSON expected value) so the judge can call the
      // method directly.  If an example is missing structuredInput (AI parsing
      // failed), skip it rather than silently storing it in the plain testCase
      // table where the interview judge will never find it.
      //
      // Competitive Mode: examples are stored as plain testCase rows (stdin/stdout).
      const exampleResults = await Promise.allSettled(parsed.examples.map((example) => {
        if (parsed.mode === 'interview') {
          // Only store examples that have been fully structured by the parser.
          if (!example.structuredInput || example.structuredExpected === undefined) {
            return Promise.reject(new Error('Example could not be structured (AI parsing incomplete)'));
          }
          return window.codexa.structuredTestCase.create({
            problemId:    problem.id,
            inputJson:    JSON.stringify(example.structuredInput),
            expectedJson: JSON.stringify(example.structuredExpected),
            isExample:    true,
          });
        }
        // Competitive mode: plain stdin/stdout row.
        return window.codexa.testCase.create({
          problemId:      problem.id,
          input:          example.input,
          expectedOutput: example.expectedOutput,
          isExample:      true,
        });
      }));
      const failedExamples = exampleResults.filter((result) => result.status === 'rejected').length;
      if (failedExamples > 0) {
        showToast(`${failedExamples} example test case${failedExamples === 1 ? '' : 's'} could not be imported.`, 'error');
      }

      return problem;
    } catch (error) {
      console.error(error);
      showToast('Failed to save problem.', 'error');
      return null;
    } finally {
      setIsParsing(false);
      setParseProgress('');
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
          title="Import Problem" 
          description="Paste the problem details to begin an interview or competitive session."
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
              <strong className="text-primary">Tip:</strong> Paste the problem statement with proper indentation for a better experience.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant={mode === 'interview' ? undefined : 'outline'} onClick={() => setChosenMode('interview')}>
            Function (LeetCode/GFG)
          </Button>
          <Button size="sm" variant={mode === 'competitive' ? undefined : 'outline'} onClick={() => setChosenMode('competitive')}>
            Stdin (Codeforces/AtCoder)
          </Button>
        </div>

        {mode === 'interview' && (
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-primary">Starter Code <span className="text-muted font-normal">(Required, Java)</span></label>
          <Textarea
            placeholder="class Solution { public int[] twoSum(int[] nums, int target) { } }"
            className="h-28 resize-y font-mono text-sm"
            value={starterCode}
            onChange={(e) => setStarterCode(e.target.value)}
            spellCheck={false}
          />
        </div>
        )}

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-primary">Source URL <span className="text-muted font-normal">(Optional)</span></label>
          <Input 
            placeholder="https://leetcode.com/problems/two-sum/" 
            className="font-mono text-sm opacity-50"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          {isParsing && <div className="text-sm text-secondary animate-pulse mr-auto font-mono">{parseProgress}</div>}
          <Button variant="outline" onClick={handleSaveForLater} disabled={isParsing}>
            Save for Later
          </Button>
          <Button onClick={handleStartSession} disabled={isParsing}>
            {isParsing ? 'Parsing...' : 'Start Session'}
          </Button>
        </div>
      </div>
    </div>
  );
}
