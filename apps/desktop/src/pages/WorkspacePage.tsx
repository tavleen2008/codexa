import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Play, Sparkles, Copy, ExternalLink, ChevronDown, ChevronRight, Pin, MoreVertical, Star, X, Plus, CheckCircle2, Circle, Loader2, Trash } from 'lucide-react';
import MonacoEditor from '@monaco-editor/react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import type { TestCase } from '../database/schema.js';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/Tabs';
import { EditorPanel } from '../components/workspace/EditorPanel';
import { cn } from '../lib/utils';
import { parseProblem } from '../parser/index';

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
  const [statementCollapsed, setStatementCollapsed] = useState(false);
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [selectedTestCaseId, setSelectedTestCaseId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState('testcases');
  const [judgeResult, setJudgeResult] = useState<any>(null);
  const [isRunning, setIsRunning] = useState(false);

  // Managed here so autosave can read it without structural changes.
  const [code, setCode] = useState('');
  const [notesText, setNotesText] = useState('');
  const [notesStatus, setNotesStatus] = useState<'idle' | 'saving'>('idle');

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

    window.codexa.workspace.open(Number(sessionId)).then((workspaceData) => {
      setData(workspaceData || null);
      setCode(workspaceData?.solution?.code ?? '');
      setNotesText(workspaceData?.notes?.content ?? '');

      const tcs = workspaceData?.testCases || [];
      setTestCases(tcs);
      if (tcs.length > 0) setSelectedTestCaseId(tcs[0].id);

      setSaveStatus('saved');
      setLoading(false);
    });
  }, [sessionId]);

  // -------------------------------------------------------------------------
  // Toast
  // -------------------------------------------------------------------------
  const showToast = useCallback((message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), type === 'success' ? 2000 : 4000);
  }, []);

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
  // Notes save
  // -------------------------------------------------------------------------
  const handleSaveNotes = useCallback(async () => {
    if (!sessionId) return;
    setNotesStatus('saving');
    try {
      await window.codexa.notes.save(Number(sessionId), notesText);
      showToast('Notes saved', 'success');
    } catch {
      showToast('Failed to save notes', 'error');
    } finally {
      setNotesStatus('idle');
    }
  }, [sessionId, notesText, showToast]);

  // -------------------------------------------------------------------------
  // Run
  // -------------------------------------------------------------------------
  const handleRun = useCallback(async () => {
    if (!sessionId) return;
    setIsRunning(true);
    setActiveTab('output');
    setJudgeResult(null);
    try {
      await save(code, false);
      const result = await window.codexa.judge.run(Number(sessionId), selectedTestCaseId ?? undefined);
      setJudgeResult(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An unexpected internal error occurred.';
      setJudgeResult({
        success: false, compileError: false, runtimeError: false, timeLimitExceeded: false,
        output: '', errors: message, executionTime: 0, exitCode: 1,
      });
      showToast('Execution failed.', 'error');
    } finally {
      setIsRunning(false);
    }
  }, [sessionId, code, save, selectedTestCaseId, showToast]);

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
  // Test case handlers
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
    try {
      const parsed = parseProblem(data.problem.statement);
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

  const handleCopySolution = async () => {
    try {
      await navigator.clipboard.writeText(code);
      showToast('Copied to clipboard', 'success');
    } catch {
      showToast('Could not copy solution.', 'error');
    }
  };

  const handleOpenOriginal = () => {
    if (problem.sourceUrl) {
      window.codexa.system.openExternal(problem.sourceUrl).catch(() => {
        showToast('Could not open the original problem.', 'error');
      });
    }
  };

  const selectedTestCase = testCases.find(tc => tc.id === selectedTestCaseId);
  const selectedInput = selectedTestCase?.input ?? '';
  const selectedExpectedOutput = selectedTestCase?.expectedOutput ?? '';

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

          <Button variant="outline" size="sm" className="h-9 px-4 gap-2 border-border/80 bg-surface hover:bg-surface-elevated">
            <Sparkles className="w-4 h-4 text-accent" />
            <div className="flex flex-col items-start leading-none gap-0.5">
              <span className="text-sm font-medium">AI Review</span>
            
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

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost" size="sm"
                    className="h-7 text-xs text-secondary hover:text-primary bg-surface-elevated border border-border/50"
                    onClick={handleImportExamples}
                  >
                    Import Examples
                  </Button>
                  <Button
                    variant="ghost" size="sm"
                    className="h-7 text-xs text-secondary hover:text-primary bg-surface-elevated border border-border/50"
                    onClick={handleAddTestCase}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Custom Test Case
                  </Button>
                </div>
              </div>

              {/* Tab contents */}
              <div className="flex-1 overflow-hidden bg-background">

                {/* ── Test Cases ── */}
                <TabsContent value="testcases" className="h-full m-0 overflow-hidden flex">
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
                </TabsContent>

                {/* ── Output ── */}
                <TabsContent value="output" className="h-full m-0 p-5 overflow-y-auto">
                  <div className="flex flex-col h-full max-w-3xl gap-6">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-medium text-primary">Output</h3>
                      <span className={cn(
                        'text-xs font-medium flex items-center gap-1.5',
                        isRunning ? 'text-muted' : judgeResult?.success ? 'text-success' : 'text-destructive'
                      )}>
                        <div className={cn('w-1.5 h-1.5 rounded-full', isRunning ? 'bg-muted' : judgeResult?.success ? 'bg-success' : 'bg-destructive')} />
                        {isRunning ? 'Running' : judgeResult?.success ? 'Success' : 'Failed'}
                      </span>
                    </div>

                    {isRunning ? (
                      <div className="rounded-lg border border-border bg-surface p-4 text-sm text-secondary">
                        <div className="flex items-center gap-2 text-primary">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span className="font-medium">Compiling and running your Java solution...</span>
                        </div>
                      </div>
                    ) : !judgeResult ? (
                      <div className="rounded-lg border border-border bg-surface p-4 text-sm text-secondary">
                        Run your Java solution to see compiler output, runtime errors, and program output here.
                      </div>
                    ) : (
                      <>
                        <div className="rounded-lg border border-border bg-surface p-4">
                          <div className="text-xs text-muted mb-2">Selected Test Case</div>
                          <div className="grid gap-3 md:grid-cols-2">
                            <div>
                              <div className="text-[11px] uppercase tracking-wide text-muted mb-1">Input</div>
                              <pre className="whitespace-pre-wrap break-words rounded-md border border-border/50 bg-background p-3 text-xs font-mono text-primary">
                                {selectedInput || '(empty)'}
                              </pre>
                            </div>
                            <div>
                              <div className="text-[11px] uppercase tracking-wide text-muted mb-1">Expected Output</div>
                              <pre className="whitespace-pre-wrap break-words rounded-md border border-border/50 bg-background p-3 text-xs font-mono text-primary">
                                {selectedExpectedOutput || '(empty)'}
                              </pre>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col gap-3">
                          <label className="text-xs font-medium text-secondary">
                            {judgeResult.compileError ? 'Compilation Error'
                              : judgeResult.runtimeError ? 'Runtime Error'
                              : judgeResult.timeLimitExceeded ? 'Time Limit Exceeded'
                              : 'Program Output'}
                          </label>
                          <pre className="min-h-[6rem] whitespace-pre-wrap break-words rounded-md border border-border bg-surface p-3 text-xs font-mono text-primary">
                            {judgeResult.compileError || judgeResult.runtimeError || judgeResult.timeLimitExceeded
                              ? (judgeResult.errors || judgeResult.output || '(No output captured.)')
                              : (judgeResult.output || judgeResult.errors || '(Program produced no output.)')}
                          </pre>
                          {judgeResult.success && judgeResult.errors && (
                            <details className="text-xs">
                              <summary className="cursor-pointer text-muted hover:text-secondary mb-1">stderr</summary>
                              <pre className="whitespace-pre-wrap break-words rounded-md border border-border/50 bg-surface p-3 font-mono text-muted">
                                {judgeResult.errors}
                              </pre>
                            </details>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div className="rounded-md border border-border bg-surface p-3">
                            <div className="text-xs text-muted mb-1">Execution Time</div>
                            <div className="text-primary font-medium">{judgeResult.executionTime} ms</div>
                          </div>
                          <div className="rounded-md border border-border bg-surface p-3">
                            <div className="text-xs text-muted mb-1">Exit Code</div>
                            <div className={cn('font-medium', judgeResult.exitCode === 0 ? 'text-success' : 'text-destructive')}>
                              {judgeResult.exitCode}
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </TabsContent>

                {/* ── AI Review ── */}
                <TabsContent value="ai-review" className="h-full m-0 p-5 overflow-y-auto">
                  <div className="flex flex-col max-w-2xl h-full">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-sm font-medium text-primary">AI Review</h3>
                      <Button variant="outline" size="sm" className="h-7 text-xs bg-surface-elevated border-border/50">New Review</Button>
                    </div>
                    <div className="space-y-4">
                      <p className="text-sm text-success font-medium">Great job! 🎉</p>
                      <p className="text-sm text-secondary leading-relaxed">
                        Your solution is correct and optimal. You used a HashMap to store the numbers and their indices, which gives O(n) time complexity and O(n) space complexity.
                      </p>
                      <div className="mt-4">
                        <h4 className="text-sm text-primary mb-2">Complexity</h4>
                        <ul className="list-disc pl-5 text-sm text-secondary space-y-1">
                          <li>Time: <code className="font-mono text-xs">O(n)</code></li>
                          <li>Space: <code className="font-mono text-xs">O(n)</code></li>
                        </ul>
                      </div>
                      <div className="mt-4">
                        <h4 className="text-sm text-primary mb-2">Suggestions</h4>
                        <ul className="list-disc pl-5 text-sm text-secondary space-y-1">
                          <li>Consider adding null/empty array checks for better robustness.</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* ── Notes ── */}
                <TabsContent value="notes" className="h-full m-0 overflow-hidden flex flex-col">
                  <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b border-border/50 shrink-0">
                    <span className="text-xs font-medium text-secondary">Notes</span>
                    <Button
                      variant="outline" size="sm"
                      onClick={handleSaveNotes}
                      disabled={notesStatus === 'saving'}
                      className="h-7 text-xs bg-surface hover:bg-surface-elevated"
                    >
                      {notesStatus === 'saving' ? 'Saving...' : 'Save Notes'}
                    </Button>
                  </div>
                  <textarea
                    className="flex-1 w-full bg-transparent resize-none outline-none text-sm text-secondary placeholder:text-muted px-4 py-3"
                    placeholder="Write your notes for this problem here... (Markdown supported)"
                    value={notesText}
                    onChange={(e) => setNotesText(e.target.value)}
                  />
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
