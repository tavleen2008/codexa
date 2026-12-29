import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Play, Sparkles, Copy, ExternalLink, ChevronDown, ChevronRight, Pin, MoreVertical, Star, X, Plus, CheckCircle2, Circle, Loader2, Trash, FileText } from 'lucide-react';
import MonacoEditor from '@monaco-editor/react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import type { TestCase, StructuredTestCaseRow } from '../database/schema.js';
import type { ProblemMetadata } from '../parser/types.js';
import type { RunAllResult } from '../services/judge/types.js';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/Tabs';
import { EditorPanel } from '../components/workspace/EditorPanel';
import { ReviewPanel } from '../components/workspace/ReviewPanel';
import { InterviewTestCasePanel } from '../components/workspace/InterviewTestCasePanel';
import { cn } from '../lib/utils';
import { parseProblem } from '../parser/index';
import { reviewService } from '../review/ReviewService';
import { ReviewError } from '../review/ReviewTypes';
import type { AIReview, ReviewTiming } from '../review/ReviewTypes';
import { aiService } from '../services/ai.service';

// ---------------------------------------------------------------------------
// TestCaseEditor — Monaco-backed editor with a manual Save button
// ---------------------------------------------------------------------------
function TestCaseEditor({ value, onSave }: { value: string; onSave: (val: string) => void }) {
  const [localValue, setLocalValue] = React.useState(value);

  React.useEffect(() => {
    setLocalValue(value);
  }, [value]);

  return (
    <div className="flex flex-col gap-2">
      <div className="border border-border/50 rounded-md overflow-hidden bg-background">
        <MonacoEditor
          height="110px"
          language="text"
          theme="vs-dark"
          value={localValue}
          onChange={(v) => setLocalValue(v || '')}
          options={{
            minimap: { enabled: false },
            lineNumbers: 'off',
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            padding: { top: 8, bottom: 8 },
            fontSize: 12,
          }}
        />
      </div>
      <div className="flex justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onSave(localValue)}
          disabled={localValue === value}
          className="h-7 text-xs bg-surface hover:bg-surface-elevated"
        >
          {localValue === value ? 'Saved' : 'Save'}
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// WorkspacePage
// ---------------------------------------------------------------------------
export function WorkspacePage() {
  const navigate = useNavigate();
  const { sessionId } = useParams<{ sessionId: string }>();
  const [searchParams] = useSearchParams();
  const [statementCollapsed, setStatementCollapsed] = useState(false);
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [structuredTestCases, setStructuredTestCases] = useState<StructuredTestCaseRow[]>([]);
  const [selectedTestCaseId, setSelectedTestCaseId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'testcases');
  const [runAllResult, setRunAllResult] = useState<RunAllResult | null>(null);
  const [selectedResultCaseIndex, setSelectedResultCaseIndex] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState('');

  // AI Review state
  const [review, setReview] = useState<AIReview | null>(null);
  const [reviewTiming, setReviewTiming] = useState<ReviewTiming | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Managed here so autosave can read it without structural changes.
  const [code, setCode] = useState('');
  const [notesTitle, setNotesTitle] = useState('');
  const [notesText, setNotesText] = useState('');
  const [notesStatus, setNotesStatus] = useState<'idle' | 'saving'>('idle');
  const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);

  type SaveStatus = 'unsaved' | 'saving' | 'saved';
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const isSaving = useRef(false);
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // -------------------------------------------------------------------------
  // Data loading
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (!sessionId) return;

    let cancelled = false;

    const loadWorkspace = async () => {
      const workspaceData = await window.codexa.workspace.open(Number(sessionId));
      if (cancelled) return;

      setData(workspaceData || null);

      const savedCode = workspaceData?.solution?.code ?? '';
      const starterCode = workspaceData?.problem?.mode === 'interview'
        ? await window.codexa.session.getStarterCode(Number(sessionId))
        : null;

      setCode(savedCode || starterCode || '');
      setNotesTitle(workspaceData?.notes?.title ?? '');
      setNotesText(workspaceData?.notes?.content ?? '');

      const tcs = workspaceData?.testCases || [];
      setTestCases(tcs);

      const stcs = workspaceData?.structuredTestCases || [];
      setStructuredTestCases(stcs);

      const firstId = workspaceData?.problem?.mode === 'interview'
        ? (stcs.length > 0 ? stcs[0].id : null)
        : (tcs.length > 0 ? tcs[0].id : null);
      setSelectedTestCaseId(firstId);

      setSaveStatus('saved');
      setLoading(false);
    };

    void loadWorkspace();

    return () => { cancelled = true; };
  }, [sessionId]);

  // -------------------------------------------------------------------------
  // Toast
  // -------------------------------------------------------------------------
  const showToast = useCallback((message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), type === 'success' ? 2000 : 4000);
  }, []);

  // Listen for toast events bubbled up from child components (e.g. InterviewTestCasePanel)
  useEffect(() => {
    const handler = (e: Event) => {
      const { msg, type } = (e as CustomEvent<{ msg: string; type: 'success' | 'error' }>).detail;
      showToast(msg, type);
    };
    window.addEventListener('codexa:toast', handler);
    return () => window.removeEventListener('codexa:toast', handler);
  }, [showToast]);


  // -------------------------------------------------------------------------
  // Code autosave
  // -------------------------------------------------------------------------
  const save = useCallback(async (currentCode: string, showSuccessToast = false) => {
    if (!sessionId || isSaving.current) return;
    isSaving.current = true;
    setSaveStatus('saving');
    try {
      await window.codexa.solution.save(Number(sessionId), currentCode);
      setSaveStatus('saved');
      setLastSavedAt(new Date());
      if (showSuccessToast) showToast('Saved', 'success');
    } catch {
      setSaveStatus('unsaved');
      showToast('Save failed. Will retry.', 'error');
    } finally {
      isSaving.current = false;
    }
  }, [sessionId, showToast]);

  const handleCodeChange = useCallback((newCode: string) => {
    setCode(newCode);
    setSaveStatus('unsaved');
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => save(newCode, false), 3000);
  }, [save]);

  // -------------------------------------------------------------------------
  // Notes auto-save
  // -------------------------------------------------------------------------
  const notesTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveNotes = useCallback(async (currentTitle: string, currentText: string) => {
    if (!data?.problem?.id) return;
    setNotesStatus('saving');
    try {
      await window.codexa.notes.save(data.problem.id, currentTitle, currentText);
      // Optional: showToast('Notes saved', 'success'); (Silent autosave is preferred)
    } catch {
      showToast('Failed to save notes', 'error');
    } finally {
      setNotesStatus('idle');
    }
  }, [data?.problem?.id, showToast]);

  const handleNotesTitleChange = useCallback((newTitle: string) => {
    setNotesTitle(newTitle);
    if (notesTimer.current) clearTimeout(notesTimer.current);
    notesTimer.current = setTimeout(() => saveNotes(newTitle, notesText), 1500);
  }, [saveNotes, notesText]);

  const handleNotesTextChange = useCallback((newText: string) => {
    setNotesText(newText);
    if (notesTimer.current) clearTimeout(notesTimer.current);
    notesTimer.current = setTimeout(() => saveNotes(notesTitle, newText), 1500);
  }, [saveNotes, notesTitle]);

  const handleGenerateAINotes = async () => {
    if (!data?.problem) return;
    
    let action = 'replace';
    if (notesText.trim() !== '') {
      const choice = window.prompt("Notes already exist. Type 'replace' to overwrite, 'append' to add to the bottom, or 'cancel' to abort.", "cancel");
      if (!choice || choice.toLowerCase() === 'cancel') return;
      if (choice.toLowerCase() === 'append') action = 'append';
      else if (choice.toLowerCase() === 'replace') action = 'replace';
      else return;
    }

    setIsGeneratingNotes(true);
    const systemPrompt = `You are an expert technical interviewer and DSA coach. Generate structured revision notes for the given problem.

The purpose of these notes is quick revision (2-3 minutes). Keep them extremely dense, concise, and easy to skim.

Format requirements:
- Use short bullet points for the Approach section.
- Avoid long paragraphs. Use short sentences.
- Do NOT generate: Time/Space Complexity, Code Review, Common Mistakes, Correctness Analysis.

Output format MUST be valid JSON with the following structure:
{
  "title": "A short, descriptive title for the note (e.g. 'Sudoku Validation using Hash Sets')",
  "content": "The markdown content containing the following sections:\\n\\n# Pattern\\n...\\n\\n# Core Idea\\n...\\n\\n# Intuition\\n...\\n\\n# Approach\\n(Use bullet points)\\n\\n# Key Observation\\n...\\n\\n# Related Patterns\\n..."
}`;

    const userMessage = `Problem: ${data.problem.title}\n\nDescription:\n${data.problem.statement}`;

    try {
      const settings = aiService.getSettings();
      const response = await fetch(settings.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: settings.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userMessage },
          ],
          temperature: 0.2,
          max_tokens: 600,
          response_format: { type: 'json_object' }
        }),
      });

      if (!response.ok) throw new Error(`AI Request Failed: ${response.status}`);
      const resData = await response.json();
      const content = resData.choices?.[0]?.message?.content;
      if (!content) throw new Error('AI returned empty response.');

      let parsed;
      try {
        parsed = JSON.parse(content);
      } catch (e) {
        const match = content.match(/```json\n([\s\S]*?)\n```/);
        if (match) parsed = JSON.parse(match[1]);
        else throw new Error('Failed to parse AI response as JSON.');
      }

      if (parsed.title && (notesTitle.trim() === '' || action === 'replace')) {
        handleNotesTitleChange(parsed.title);
      }
      
      const newText = action === 'append' ? `${notesText}\n\n${parsed.content}` : parsed.content;
      handleNotesTextChange(newText);
    } catch (err: any) {
      showToast(err.message || 'Failed to generate notes', 'error');
    } finally {
      setIsGeneratingNotes(false);
    }
  };

  // -------------------------------------------------------------------------
  // Run
  // -------------------------------------------------------------------------
  const handleRun = useCallback(async () => {
    if (!sessionId) return;
    setIsRunning(true);
    setActiveTab('output');
    setRunAllResult(null);
    setSelectedResultCaseIndex(0);
    try {
      await save(code, false);
      const result = await window.codexa.judge.runAll(Number(sessionId));
      setRunAllResult(result);
      const firstFailedIdx = result.results.findIndex((r) => !r.success);
      setSelectedResultCaseIndex(firstFailedIdx >= 0 ? firstFailedIdx : 0);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An unexpected internal error occurred.';
      setRunAllResult({
        success: false,
        compileError: false,
        total: 0,
        passed: 0,
        executionTime: 0,
        errors: message,
        results: [],
      });
      showToast('Execution failed.', 'error');
    } finally {
      setIsRunning(false);
    }
  }, [sessionId, code, save, showToast]);

  // -------------------------------------------------------------------------
  // AI Review
  // -------------------------------------------------------------------------
  const handleAIReview = useCallback(async () => {
    if (!data || !sessionId || isReviewing) return;

    setIsReviewing(true);
    setReviewError(null);
    setActiveTab('ai-review');

    const activeCaseResult = runAllResult?.results[selectedResultCaseIndex] ?? runAllResult?.results[0];

    // Build selectedTestCase block from last judge result
    const selectedTestCase = activeCaseResult
      ? {
          input: activeCaseResult.input,
          expectedOutput: activeCaseResult.expectedOutput,
          actualOutput: activeCaseResult.output || activeCaseResult.errors || '',
        }
      : selectedTestCaseId
      ? (() => {
          const tc = testCases.find(t => t.id === selectedTestCaseId);
          return tc ? {
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            actualOutput: '',
          } : undefined;
        })()
      : undefined;

    // Derive a human-readable execution status from the last judge result
    const executionStatus = runAllResult
      ? runAllResult.compileError              ? 'Compilation Error'
        : activeCaseResult?.runtimeError      ? 'Runtime Error'
        : activeCaseResult?.timeLimitExceeded ? 'Time Limit Exceeded'
        : runAllResult.success                ? 'Accepted'
        : 'Wrong Answer'
      : 'Not Run';

    try {
      const { review: result, timing } = await reviewService.reviewCode({
        sessionId: Number(sessionId),
        problemId: data.problem.id,
        language: data.session.language,
        problemStatement: data.problem.statement,
        userCode: code,
        executionStatus,
        executionOutput:  activeCaseResult?.output ?? '',
        compilerErrors:   runAllResult?.compileError ? (runAllResult.errors || '') : '',
        runtimeErrors:    activeCaseResult?.runtimeError ? (activeCaseResult.errors || '') : '',
        executionTime:    runAllResult?.executionTime ?? 0,
        selectedTestCase,
      });
      setReview(result);
      setReviewTiming(timing);
    } catch (err: any) {
      // Map ReviewError kinds to user-facing messages
      if (err instanceof ReviewError) {
        const messages: Record<string, string> = {
          unavailable:   'AI Review is unavailable.',
          timeout:       'AI Review timed out.',
          parse_failure: 'AI Review could not be generated.',
        };
        setReviewError(messages[err.errorKind] ?? 'AI Review could not be generated.');
      } else {
        setReviewError('AI Review is unavailable.');
      }
      console.error('[ReviewService]', err);
    } finally {
      setIsReviewing(false);
    }
  }, [data, sessionId, isReviewing, code, runAllResult, selectedResultCaseIndex, selectedTestCaseId, testCases]);

  // -------------------------------------------------------------------------
  // Keyboard shortcuts
  // -------------------------------------------------------------------------
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (saveStatus === 'unsaved') {
          if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
          save(code, true);
        } else {
          showToast('Already saved.', 'success');
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleRun();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [code, saveStatus, save, showToast, handleRun]);

  useEffect(() => {
    const handler = () => {
      if (document.visibilityState === 'hidden' && saveStatus === 'unsaved') {
        save(code, false);
      }
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, [code, saveStatus, save]);

  useEffect(() => {
    return () => { if (autosaveTimer.current) clearTimeout(autosaveTimer.current); };
  }, []);

  // -------------------------------------------------------------------------
  // Guards
  // -------------------------------------------------------------------------
  if (loading) {
    return <div className="flex h-full items-center justify-center text-muted bg-background">Loading workspace...</div>;
  }
  if (!data) {
    return <div className="flex h-full items-center justify-center text-muted bg-background">Problem not found.</div>;
  }

  const { problem, session } = data;

  // -------------------------------------------------------------------------
  // Test case handlers — Competitive Mode (stdin/stdout)
  // -------------------------------------------------------------------------
  const handleAddTestCase = async () => {
    if (!data?.problem) return;
    try {
      const tc = await window.codexa.testCase.create({
        problemId: data.problem.id, input: '', expectedOutput: '', isExample: false,
      });
      setTestCases(prev => [...prev, tc]);
      setSelectedTestCaseId(tc.id);
    } catch {
      showToast('Failed to add test case', 'error');
    }
  };

  const handleImportExamples = async () => {
    if (!data?.problem) return;
    setIsImporting(true);
    setImportProgress('Starting import...');
    let parsed;
    try {
      parsed = await parseProblem(data.problem.statement, undefined, (msg) => {
        setImportProgress(msg);
      }, '', 'competitive');
    } catch (error: any) {
      showToast(`Parsing failed: ${error.message}`, 'error');
      setIsImporting(false);
      setImportProgress('');
      return;
    }

    if (parsed.warnings && parsed.warnings.length > 0) {
      showToast(`Warning: ${parsed.warnings[0]}`, 'error');
    }

    try {
      if (!parsed.examples || parsed.examples.length === 0) {
        showToast('No new examples were found in the saved problem text.', 'error');
        return;
      }
      const created: TestCase[] = [];
      for (const ex of parsed.examples) {
        const tc = await window.codexa.testCase.create({
          problemId: data.problem.id,
          input: ex.input,
          expectedOutput: ex.expectedOutput,
          isExample: true,
        });
        created.push(tc);
      }
      setTestCases(prev => [...prev, ...created]);
      if (created.length > 0) setSelectedTestCaseId(created[0].id);
      showToast(`Imported ${created.length} example(s)`, 'success');
    } catch {
      showToast('Could not import example test cases.', 'error');
    } finally {
      setIsImporting(false);
      setImportProgress('');
    }
  };

  const handleDeleteTestCase = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await window.codexa.testCase.delete(id);
      setTestCases(prev => {
        const next = prev.filter(tc => tc.id !== id);
        if (selectedTestCaseId === id) {
          setSelectedTestCaseId(next.length > 0 ? next[0].id : null);
        }
        return next;
      });
    } catch {
      showToast('Failed to delete test case', 'error');
    }
  };

  const handleUpdateTestCase = async (id: number, field: 'input' | 'expectedOutput', value: string) => {
    try {
      setTestCases(prev => prev.map(tc => tc.id === id ? { ...tc, [field]: value } : tc));
      await window.codexa.testCase.update(id, { [field]: value });
    } catch {
      showToast('Failed to save test case', 'error');
    }
  };

  // -------------------------------------------------------------------------
  // Test case handlers — Interview Mode (structured JSON)
  // -------------------------------------------------------------------------
  const handleDeleteStructuredTestCase = async (id: number) => {
    try {
      await window.codexa.structuredTestCase.delete(id);
      setStructuredTestCases(prev => {
        const next = prev.filter(tc => tc.id !== id);
        if (selectedTestCaseId === id) {
          setSelectedTestCaseId(next.length > 0 ? next[0].id : null);
        }
        return next;
      });
    } catch {
      showToast('Failed to delete test case', 'error');
    }
  };

  const handleAddStructuredTestCase = (row: StructuredTestCaseRow) => {
    setStructuredTestCases(prev => [...prev, row]);
    setSelectedTestCaseId(row.id);
    showToast('Custom test case saved!', 'success');
  };

  const handleCopySolution = async () => {
    try {
      await navigator.clipboard.writeText(code);
      showToast('Copied to clipboard', 'success');
    } catch {
      showToast('Could not copy solution.', 'error');
    }
  };

  const handleOpenOriginal = () => {
    if (problem?.sourceUrl) {
      window.codexa.system.openExternal(problem.sourceUrl).catch(() => {
        showToast('Could not open the original problem.', 'error');
      });
    }
  };

  const selectedTestCase = testCases.find(tc => tc.id === selectedTestCaseId);
  let selectedInput = '';
  let selectedExpectedOutput = '';

  if (problem?.mode === 'interview') {
    const stc = structuredTestCases.find(tc => tc.id === selectedTestCaseId);
    if (stc) {
      try {
        const inputObj = JSON.parse(stc.inputJson);
        selectedInput = Object.entries(inputObj).map(([k, v]) => `${k}\n${JSON.stringify(v)}`).join('\n\n');
      } catch {
        selectedInput = stc.inputJson;
      }
      try {
        const expObj = JSON.parse(stc.expectedJson);
        selectedExpectedOutput = JSON.stringify(expObj);
      } catch {
        selectedExpectedOutput = stc.expectedJson;
      }
    }
  } else {
    selectedInput = selectedTestCase?.input ?? '';
    selectedExpectedOutput = selectedTestCase?.expectedOutput ?? '';
  }

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <div className="flex flex-col h-full w-full bg-background overflow-hidden relative">

      {/* Toast Notification */}
      {toast && (
        <div className="absolute top-16 right-4 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className={cn(
            "flex items-center gap-2 px-4 py-2.5 rounded-md border shadow-lg text-sm font-medium",
            toast.type === 'success'
              ? "bg-success/10 border-success/20 text-success"
              : "bg-destructive/10 border-destructive/20 text-destructive"
          )}>
            {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <X className="w-4 h-4" />}
            {toast.message}
          </div>
        </div>
      )}

      {/* ── Top Toolbar ── */}
      <header className="flex items-center justify-between px-4 h-14 border-b border-border shrink-0 bg-sidebar/50">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/library')} className="h-8 w-8 text-secondary">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-3">
            <h1 className="font-semibold text-primary text-base">{problem.title}</h1>
            <Star className="w-4 h-4 text-muted cursor-pointer hover:text-primary" />
            <Badge variant="success" className="bg-success/20 text-success rounded-full px-3 py-0.5 font-medium capitalize">
              {problem.difficulty}
            </Badge>
      
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Save Status */}
          <div className="flex flex-col items-end justify-center mr-2">
            <div className="flex items-center gap-1.5 text-xs font-medium">
              {saveStatus === 'saved'   && <><CheckCircle2 className="w-3.5 h-3.5 text-success" /><span className="text-success">Saved</span></>}
              {saveStatus === 'saving'  && <><Loader2 className="w-3.5 h-3.5 text-muted animate-spin" /><span className="text-muted">Saving...</span></>}
              {saveStatus === 'unsaved' && <><Circle className="w-3.5 h-3.5 text-warning fill-warning" /><span className="text-warning">Unsaved</span></>}
            </div>
            {lastSavedAt && saveStatus === 'saved' && (
              <span className="text-[9px] text-muted font-mono leading-none mt-0.5">
                Last saved: {lastSavedAt.toLocaleTimeString()}
              </span>
            )}
          </div>
          <div className="w-px h-6 bg-border mx-1" />

          <Button
            variant="outline" size="sm"
            onClick={handleRun} disabled={isRunning}
            className="h-9 px-4 gap-2 border-border/80 bg-surface hover:bg-surface-elevated"
          >
            {isRunning ? <Loader2 className="w-4 h-4 text-muted animate-spin" /> : <Play className="w-4 h-4 text-primary" />}
            <div className="flex flex-col items-start leading-none gap-0.5">
              <span className="text-sm font-medium">{isRunning ? 'Running...' : 'Run'}</span>
              
            </div>
          </Button>

          <Button
            variant="outline" size="sm"
            onClick={handleAIReview}
            disabled={isReviewing}
            className="h-9 px-4 gap-2 border-border/80 bg-surface hover:bg-surface-elevated"
          >
            {isReviewing
              ? <Loader2 className="w-4 h-4 text-accent animate-spin" />
              : <Sparkles className="w-4 h-4 text-accent" />}
            <div className="flex flex-col items-start leading-none gap-0.5">
              <span className="text-sm font-medium">{isReviewing ? 'Generating…' : 'AI Review'}</span>
            </div>
          </Button>

          <div className="w-px h-6 bg-border mx-1" />
          <Button variant="ghost" size="sm" className="h-9 gap-2 text-secondary hover:text-primary" onClick={handleCopySolution}>
            <Copy className="w-4 h-4" /> Copy Solution
          </Button>
          <Button variant="ghost" size="sm" className="h-9 gap-2 text-secondary hover:text-primary" disabled={!problem.sourceUrl} onClick={handleOpenOriginal}>
            <ExternalLink className="w-4 h-4" /> Open Original
          </Button>
          <Button variant="ghost" size="icon" className="h-9 w-9 text-secondary">
            <MoreVertical className="w-4 h-4" />
          </Button>
        </div>
      </header>

      {/* ── Main Area ── */}
      <div className="flex flex-1 min-h-0 p-2 gap-2 bg-background">

        {/* Left: Problem Statement */}
        <div className={cn(
          "flex flex-col bg-surface border border-border rounded-lg overflow-hidden shrink-0 transition-all duration-300 ease-in-out",
          statementCollapsed ? "w-12" : "w-[42%]"
        )}>
          <div
            className="flex items-center justify-between px-3 h-11 border-b border-border bg-surface/50 cursor-pointer hover:bg-surface-elevated/50 select-none"
            onClick={() => setStatementCollapsed(!statementCollapsed)}
          >
            {!statementCollapsed && (
              <div className="flex items-center gap-2 text-sm font-medium text-secondary">
                <ChevronDown className="w-4 h-4" />
                Problem Statement
              </div>
            )}
            {statementCollapsed && <ChevronRight className="w-4 h-4 mx-auto text-secondary" />}
            {!statementCollapsed && <Pin className="w-3.5 h-3.5 text-muted" />}
          </div>

          {!statementCollapsed && (
            <div className="flex-1 p-5 overflow-y-auto prose prose-sm prose-invert max-w-none text-secondary whitespace-pre-wrap">
              {problem.statement}
            </div>
          )}
        </div>

        {/* Right: Editor + Bottom Tabs */}
        <Group orientation="vertical" className="flex-1 min-w-0">
          <Panel defaultSize={60} minSize={30}>
            {/* Editor Panel */}
            <div className="flex flex-col h-full bg-surface border border-border rounded-lg overflow-hidden shadow-sm">
            <div className="flex items-center h-10 border-b border-border bg-surface/50 px-2 gap-1 overflow-x-auto">
              <div className="flex items-center gap-1.5 px-3 py-1 text-xs bg-surface-elevated border border-border rounded-md text-primary cursor-pointer hover:bg-border/50 transition-colors mr-2 capitalize">
                {session.language} <ChevronDown className="w-3.5 h-3.5 text-muted" />
              </div>
              <div className="flex items-center gap-2 px-4 py-1.5 text-xs text-primary border-r border-border/50 bg-background/50 rounded-t-md">
                Solution.java <X className="w-3.5 h-3.5 text-muted hover:text-primary cursor-pointer" />
              </div>
              <div className="flex items-center justify-center w-8 h-8 rounded hover:bg-surface-elevated cursor-pointer">
                <Plus className="w-4 h-4 text-muted" />
              </div>
            </div>
            <EditorPanel code={code} language={session.language} onChange={handleCodeChange} />
            </div>
          </Panel>

          <Separator className="bg-border/50 hover:bg-border" />

          <Panel defaultSize={40} minSize={30}>
            {/* Bottom: Test Cases / Output / Notes Tabs */}
            <div className="flex flex-col h-full bg-surface border border-border rounded-lg overflow-hidden shadow-sm">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col h-full">

              {/* Tab bar */}
              <div className="flex items-center justify-between border-b border-border bg-surface/50 pr-4 shrink-0">
                <TabsList className="bg-transparent h-10 p-0 rounded-none">
                  {(['testcases', 'output', 'ai-review', 'notes'] as const).map(val => {
                    const labels: Record<string, React.ReactNode> = {
                      testcases: <span className="flex items-center gap-2"><span className="text-accent/70 font-mono text-[10px]">T</span> Test Cases</span>,
                      output:    <span className="flex items-center gap-2"><span className="text-muted font-mono text-[10px]">O</span> Output</span>,
                      'ai-review': <span className="flex items-center gap-2"><Sparkles className="w-3.5 h-3.5 text-accent/70" /> AI Review</span>,
                      notes:     <span className="flex items-center gap-2"><span className="text-muted font-mono text-[10px]">N</span> Notes</span>,
                    };
                    return (
                      <TabsTrigger
                        key={val}
                        value={val}
                        className="text-xs h-10 px-6 data-[state=active]:bg-background data-[state=active]:border-t-2 data-[state=active]:border-accent rounded-none shadow-none text-secondary data-[state=active]:text-primary border-t-2 border-transparent"
                      >
                        {labels[val]}
                      </TabsTrigger>
                    );
                  })}
                </TabsList>

                {/* Only show import/add buttons for competitive mode; interview mode has its own controls */}
                {problem.mode !== 'interview' && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost" size="sm"
                      className="h-7 text-xs text-secondary hover:text-primary bg-surface-elevated border border-border/50"
                      onClick={handleImportExamples}
                      disabled={isImporting}
                    >
                      {isImporting ? importProgress || 'Importing...' : 'Import Examples'}
                    </Button>
                    <Button
                      variant="ghost" size="sm"
                      className="h-7 text-xs text-secondary hover:text-primary bg-surface-elevated border border-border/50"
                      onClick={handleAddTestCase}
                    >
                      <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Custom Test Case
                    </Button>
                  </div>
                )}
              </div>

              {/* Tab contents */}
              <div className="flex-1 overflow-hidden bg-background">

                {/* ── Test Cases ── */}
                <TabsContent value="testcases" className="h-full m-0 overflow-hidden">
                  {problem.mode === 'interview' && problem.metadata ? (
                    // ── Interview Mode: structured test case panel ──
                    <InterviewTestCasePanel
                      testCases={structuredTestCases}
                      metadata={JSON.parse(problem.metadata) as ProblemMetadata}
                      selectedId={selectedTestCaseId}
                      onSelect={setSelectedTestCaseId}
                      onDelete={handleDeleteStructuredTestCase}
                      onAdd={handleAddStructuredTestCase}
                      showToast={showToast}
                      problemId={problem.id}
                    />
                  ) : (
                    // ── Competitive Mode: stdin/stdout editor ──
                    <div className="flex h-full">
                      {/* Sidebar list */}
                      <div className="w-48 flex flex-col border-r border-border p-2 gap-1 bg-surface/30 overflow-y-auto shrink-0">
                        {(() => {
                          let exIdx = 0, customIdx = 0;
                          return testCases.map(tc => {
                            const label = tc.isExample ? `Example ${++exIdx}` : `Custom ${++customIdx}`;
                            return (
                              <button
                                key={tc.id}
                                onClick={() => setSelectedTestCaseId(tc.id)}
                                className={cn(
                                  'group flex items-center justify-between px-3 py-2 text-xs font-medium rounded-md text-left transition-colors',
                                  selectedTestCaseId === tc.id
                                    ? 'bg-surface-elevated text-primary border border-border/50'
                                    : 'text-secondary hover:bg-surface-elevated/50 hover:text-primary'
                                )}
                              >
                                <div className="flex items-center overflow-hidden">
                                  <div className={cn('shrink-0 w-2 h-2 rounded-full mr-2.5', tc.isExample ? 'bg-success' : 'bg-muted')} />
                                  <span className="truncate">{label}</span>
                                </div>
                                <Trash
                                  className="shrink-0 w-3.5 h-3.5 text-muted opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity"
                                  onClick={(e) => handleDeleteTestCase(tc.id, e)}
                                />
                              </button>
                            );
                          });
                        })()}
                        {testCases.length === 0 && (
                          <div className="text-xs text-muted text-center mt-4">No test cases found.</div>
                        )}
                      </div>

                      {/* Editor area */}
                      <div className="flex-1 flex flex-col p-4 gap-4 overflow-y-auto">
                        {selectedTestCase ? (
                          <>
                            <div className="flex flex-col gap-2">
                              <label className="text-xs font-medium text-secondary">Input</label>
                              <TestCaseEditor
                                value={selectedTestCase.input}
                                onSave={(val) => handleUpdateTestCase(selectedTestCase.id, 'input', val)}
                              />
                            </div>
                            <div className="flex flex-col gap-2">
                              <label className="text-xs font-medium text-secondary">Expected Output</label>
                              <TestCaseEditor
                                value={selectedTestCase.expectedOutput}
                                onSave={(val) => handleUpdateTestCase(selectedTestCase.id, 'expectedOutput', val)}
                              />
                            </div>
                          </>
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-muted">
                            Select or add a test case to edit.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </TabsContent>

                {/* ── Output ── */}
                <TabsContent value="output" className="h-full m-0 p-5 overflow-y-auto">
                  {(() => {
                    const selectedCase = runAllResult?.results[selectedResultCaseIndex];
                    const hasRuntimeError = runAllResult?.results.some(r => r.runtimeError);
                    const hasTle = runAllResult?.results.some(r => r.timeLimitExceeded);
                    const verdictLabel = !runAllResult
                      ? null
                      : runAllResult.compileError
                      ? 'Compile Error'
                      : runAllResult.success
                      ? 'Accepted'
                      : hasRuntimeError
                      ? 'Runtime Error'
                      : hasTle
                      ? 'Time Limit Exceeded'
                      : 'Wrong Answer';

                    return (
                      <div className="flex flex-col h-full max-w-3xl gap-5">
                        {isRunning ? (
                          <div className="rounded-lg border border-border bg-surface p-4 text-sm text-secondary">
                            <div className="flex items-center gap-2 text-primary">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span className="font-medium">Compiling and running all test cases...</span>
                            </div>
                          </div>
                        ) : !runAllResult ? (
                          <div className="rounded-lg border border-border bg-surface p-4 text-sm text-secondary">
                            Run your Java solution to execute all test cases and see results here.
                          </div>
                        ) : (
                          <>
                            {/* LeetCode-style Verdict Header */}
                            <div className="flex flex-wrap items-baseline gap-4">
                              <span className={cn(
                                'text-lg font-semibold',
                                runAllResult.success ? 'text-success' : 'text-destructive'
                              )}>
                                {verdictLabel}
                              </span>
                              <span className="text-xs text-muted">
                                {runAllResult.passed} / {runAllResult.total} testcases passed
                              </span>
                              <span className="text-xs text-muted">
                                Runtime: {runAllResult.executionTime} ms
                              </span>
                            </div>

                            {/* Compile Error or Top-Level Error */}
                            {(runAllResult.compileError || (runAllResult.results.length === 0 && runAllResult.errors)) ? (
                              <div className="flex flex-col gap-2">
                                <label className="text-xs font-medium text-destructive">
                                  {runAllResult.compileError ? 'Compilation Error' : 'Error'}
                                </label>
                                <pre className="whitespace-pre-wrap break-words rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs font-mono text-destructive">
                                  {runAllResult.errors || 'Execution failed.'}
                                </pre>
                              </div>
                            ) : (
                              <>
                                {/* Case Selector Pills */}
                                <div className="flex flex-wrap items-center gap-2">
                                  {runAllResult.results.map((res, idx) => {
                                    const isSelected = idx === selectedResultCaseIndex;
                                    return (
                                      <button
                                        key={res.testCaseId ?? idx}
                                        onClick={() => setSelectedResultCaseIndex(idx)}
                                        className={cn(
                                          'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors border',
                                          isSelected
                                            ? 'bg-surface-elevated text-primary border-border'
                                            : 'bg-surface/40 text-secondary border-transparent hover:bg-surface-elevated/60 hover:text-primary'
                                        )}
                                      >
                                        {res.success ? (
                                          <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                                        ) : (
                                          <X className="w-3.5 h-3.5 text-destructive shrink-0" />
                                        )}
                                        <span>Case {idx + 1}</span>
                                      </button>
                                    );
                                  })}
                                </div>

                                {/* Selected Case Details */}
                                {selectedCase && (
                                  <div className="flex flex-col gap-4">
                                    <div className="flex flex-col gap-1.5">
                                      <div className="text-xs font-medium text-muted">Input</div>
                                      <pre className="whitespace-pre-wrap break-words rounded-md border border-border/60 bg-surface p-3 text-xs font-mono text-primary">
                                        {selectedCase.input || '(empty)'}
                                      </pre>
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                      <div className="flex items-center justify-between">
                                        <span className="text-xs font-medium text-muted">
                                          {selectedCase.runtimeError
                                            ? 'Runtime Error'
                                            : selectedCase.timeLimitExceeded
                                            ? 'Time Limit Exceeded'
                                            : 'Output'}
                                        </span>
                                        <span className="text-[11px] text-muted">{selectedCase.executionTime} ms</span>
                                      </div>
                                      <pre className={cn(
                                        'whitespace-pre-wrap break-words rounded-md border p-3 text-xs font-mono',
                                        selectedCase.success
                                          ? 'border-border/60 bg-surface text-primary'
                                          : 'border-destructive/40 bg-destructive/5 text-destructive'
                                      )}>
                                        {selectedCase.runtimeError || selectedCase.timeLimitExceeded
                                          ? (selectedCase.errors || selectedCase.output || '(No output captured.)')
                                          : (selectedCase.output || '(Program produced no output.)')}
                                      </pre>
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                      <div className="text-xs font-medium text-muted">Expected</div>
                                      <pre className="whitespace-pre-wrap break-words rounded-md border border-border/60 bg-surface p-3 text-xs font-mono text-primary">
                                        {selectedCase.expectedOutput || '(empty)'}
                                      </pre>
                                    </div>

                                    {!selectedCase.success && selectedCase.errors && !selectedCase.runtimeError && !selectedCase.timeLimitExceeded && (
                                      <div className="flex flex-col gap-1.5">
                                        <div className="text-xs font-medium text-muted">Details</div>
                                        <pre className="whitespace-pre-wrap break-words rounded-md border border-border/50 bg-surface/60 p-3 text-xs font-mono text-secondary">
                                          {selectedCase.errors}
                                        </pre>
                                      </div>
                                    )}

                                    {selectedCase.success && selectedCase.errors && (
                                      <details className="text-xs">
                                        <summary className="cursor-pointer text-muted hover:text-secondary mb-1">stderr</summary>
                                        <pre className="whitespace-pre-wrap break-words rounded-md border border-border/50 bg-surface p-3 font-mono text-muted">
                                          {selectedCase.errors}
                                        </pre>
                                      </details>
                                    )}
                                  </div>
                                )}
                              </>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })()}
                </TabsContent>

                {/* ── AI Review ── */}
                <TabsContent value="ai-review" className="h-full m-0 overflow-hidden">
                  <ReviewPanel
                    review={review}
                    timing={reviewTiming}
                    isGenerating={isReviewing}
                    error={reviewError}
                    onRequestReview={handleAIReview}
                  />
                </TabsContent>

                {/* ── Notes ── */}
                <TabsContent value="notes" className="h-full m-0 overflow-hidden flex flex-col bg-background">
                  <div className="flex flex-col border-b border-border/50 shrink-0 px-4 py-3 bg-surface">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-secondary flex items-center gap-2">
                        <FileText className="w-4 h-4" /> Notes
                        {notesStatus === 'saving' && <span className="text-[10px] text-muted animate-pulse">Saving...</span>}
                      </span>
                    </div>
                    <input
                      type="text"
                      placeholder="Note Title (e.g. Multi Source BFS)"
                      value={notesTitle}
                      onChange={(e) => handleNotesTitleChange(e.target.value)}
                      className="bg-transparent text-lg font-semibold text-primary outline-none placeholder:text-muted/50"
                    />
                  </div>
                  <div className="flex-1 relative flex flex-col">
                    <textarea
                      className="flex-1 w-full bg-transparent resize-none outline-none text-sm text-secondary placeholder:text-muted/50 px-4 py-4"
                      placeholder="Write your notes for this problem here... (Markdown supported)"
                      value={notesText}
                      onChange={(e) => handleNotesTextChange(e.target.value)}
                    />
                    <div className="absolute bottom-4 right-4">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleGenerateAINotes}
                        disabled={isGeneratingNotes}
                        className="shadow-md bg-surface-elevated border border-border/50 hover:bg-surface-elevated/80"
                      >
                        {isGeneratingNotes ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin mr-2" />
                            Generating interview notes...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 mr-2 text-indigo-400" />
                            {notesText.trim() !== '' ? '↻ Regenerate' : 'Generate AI Notes'}
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </TabsContent>

              </div>
            </Tabs>
            </div>
          </Panel>
        </Group>
      </div>
    </div>
  );
}
