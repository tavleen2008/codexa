/**
 * InterviewTestCasePanel.tsx
 *
 * Renders the test-case panel for Interview Mode problems.
 *
 * - Imported examples → read-only expandable cards (no JSON exposed).
 * - Custom test cases → parameter-based form generated from the method signature.
 *   The form is fully generic: adding a new type only requires a new <ParamInput>.
 *
 * This component is renderer-safe (no Node.js imports).
 */

import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Plus, Trash, Check, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';
import type { StructuredTestCaseRow } from '../../database/schema.js';
import type { ProblemMetadata, ProblemParameter } from '../../parser/types.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface InterviewTestCasePanelProps {
  /** All structured test cases (examples + custom) for the problem. */
  testCases: StructuredTestCaseRow[];
  /** Parsed method signature — drives the custom test case form. */
  metadata: ProblemMetadata;
  /** Currently selected test case id. */
  selectedId: number | null;
  onSelect: (id: number) => void;
  onDelete: (id: number) => Promise<void>;
  /** Called with the new row after a custom test case is saved. */
  onAdd: (row: StructuredTestCaseRow) => void;
  /** The problem ID (needed to create new rows). */
  problemId: number;
  /** Bubble toast messages up to WorkspacePage. */
  showToast: (msg: string, type: 'success' | 'error') => void;
}

// ---------------------------------------------------------------------------
// Helpers — pretty-print a JSON value for display
// ---------------------------------------------------------------------------

function prettyValue(raw: unknown): string {
  if (raw === null || raw === undefined) return 'null';
  if (typeof raw === 'string') return raw;
  return JSON.stringify(raw, null, 2);
}

// ---------------------------------------------------------------------------
// ParamInput — generic parameter editor for the custom test case form
// Each type maps to a different input widget.
// ---------------------------------------------------------------------------

interface ParamInputProps {
  param: ProblemParameter;
  value: unknown;
  onChange: (name: string, value: unknown) => void;
}

function ParamInput({ param, value, onChange }: ParamInputProps) {
  const { type, name } = param;

  const handleChange = (raw: string) => {
    try {
      onChange(name, JSON.parse(raw));
    } catch {
      // If unparseable keep as string so the user can keep typing
      onChange(name, raw);
    }
  };

  // For primitive int/long/double/float — numeric input
  if (/^(int|long|double|float)$/.test(type)) {
    return (
      <input
        type="number"
        className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-primary font-mono focus:outline-none focus:ring-1 focus:ring-accent"
        value={value === null || value === undefined ? '' : String(value)}
        onChange={(e) => {
          const n = parseFloat(e.target.value);
          onChange(name, isNaN(n) ? 0 : n);
        }}
      />
    );
  }

  // boolean
  if (type === 'boolean') {
    return (
      <div className="flex gap-3">
        {(['true', 'false'] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange(name, v === 'true')}
            className={cn(
              'px-4 py-1.5 rounded-md text-xs font-medium border transition-colors',
              String(value) === v
                ? 'bg-accent text-white border-accent'
                : 'bg-surface border-border text-secondary hover:bg-surface-elevated'
            )}
          >
            {v}
          </button>
        ))}
      </div>
    );
  }

  // String
  if (type === 'String' || type === 'string') {
    return (
      <input
        type="text"
        className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-primary font-mono focus:outline-none focus:ring-1 focus:ring-accent"
        value={typeof value === 'string' ? value : ''}
        onChange={(e) => onChange(name, e.target.value)}
        placeholder='e.g. "hello"'
      />
    );
  }

  // char
  if (type === 'char') {
    return (
      <input
        type="text"
        maxLength={1}
        className="w-24 bg-background border border-border rounded-md px-3 py-2 text-sm text-primary font-mono focus:outline-none focus:ring-1 focus:ring-accent"
        value={typeof value === 'string' ? value : ''}
        onChange={(e) => onChange(name, e.target.value.slice(0, 1))}
        placeholder="a"
      />
    );
  }

  // Arrays, TreeNode, ListNode, nested structures → JSON textarea
  const defaultText = value === null || value === undefined
    ? getDefaultJson(type)
    : (typeof value === 'string' ? value : JSON.stringify(value, null, 2));

  return (
    <textarea
      className="w-full bg-background border border-border rounded-md px-3 py-2 text-xs text-primary font-mono focus:outline-none focus:ring-1 focus:ring-accent resize-none leading-relaxed"
      rows={Math.min(6, (defaultText.split('\n').length || 1) + 1)}
      defaultValue={defaultText}
      onChange={(e) => handleChange(e.target.value)}
      spellCheck={false}
      placeholder={getPlaceholder(type)}
    />
  );
}

function getDefaultJson(type: string): string {
  if (type.endsWith('[][]')) return '[[]]';
  if (type.endsWith('[]')) return '[]';
  if (type === 'TreeNode') return '[1, 2, 3]';
  if (type === 'ListNode') return '[1, 2, 3]';
  return 'null';
}

function getPlaceholder(type: string): string {
  if (type.endsWith('[][]')) return 'e.g. [[1,2],[3,4]]';
  if (type.endsWith('[]')) return 'e.g. [1, 2, 3]';
  if (type === 'TreeNode') return 'Level-order, e.g. [1,2,3,null,4]';
  if (type === 'ListNode') return 'e.g. [1, 2, 3]';
  return 'JSON value';
}

// ---------------------------------------------------------------------------
// CustomTestCaseDialog — parameter-based form
// ---------------------------------------------------------------------------

interface CustomTestCaseDialogProps {
  metadata: ProblemMetadata;
  problemId: number;
  onSave: (row: StructuredTestCaseRow) => void;
  onClose: () => void;
  showToast: (msg: string, type: 'success' | 'error') => void;
}

function buildInitialValues(metadata: ProblemMetadata): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const p of metadata.parameters) {
    values[p.name] = getDefaultValue(p.type);
  }
  return values;
}

function getDefaultValue(type: string): unknown {
  if (/^(int|long|double|float)$/.test(type)) return 0;
  if (type === 'boolean') return false;
  if (type === 'String' || type === 'string') return '';
  if (type === 'char') return '';
  if (type.endsWith('[]') || type === 'TreeNode' || type === 'ListNode') return [];
  return null;
}

function CustomTestCaseDialog({ metadata, problemId, onSave, onClose, showToast }: CustomTestCaseDialogProps) {
  const [inputs, setInputs] = useState<Record<string, unknown>>(() => buildInitialValues(metadata));
  const [expected, setExpected] = useState<string>(() => getDefaultJson(metadata.returnType));
  const [saving, setSaving] = useState(false);

  const handleParamChange = (name: string, value: unknown) => {
    setInputs((prev) => ({ ...prev, [name]: value }));
  };

  const handleExpectedChange = (raw: string) => {
    setExpected(raw);
  };

  const handleSave = async () => {
    setSaving(true);
    let parsedExpected: unknown;
    try {
      parsedExpected = JSON.parse(expected);
    } catch {
      showToast('Expected output is not valid JSON.', 'error');
      setSaving(false);
      return;
    }

    try {
      const row = await window.codexa.structuredTestCase.create({
        problemId,
        inputJson: JSON.stringify(inputs),
        expectedJson: JSON.stringify(parsedExpected),
        isExample: false,
      });
      onSave(row);
    } catch (err: any) {
      showToast(`Failed to save: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-surface border border-border rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-primary">Add Custom Test Case</h2>
            <p className="text-xs text-muted mt-0.5 font-mono">
              {metadata.returnType} {metadata.methodName}({metadata.parameters.map(p => `${p.type} ${p.name}`).join(', ')})
            </p>
          </div>
          <button onClick={onClose} className="text-muted hover:text-primary transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-5">
          {/* Parameters */}
          <div className="flex flex-col gap-4">
            <h3 className="text-xs font-semibold text-secondary uppercase tracking-wider">Parameters</h3>
            {metadata.parameters.map((param) => (
              <div key={param.name} className="flex flex-col gap-1.5">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-semibold text-primary font-mono">{param.name}</span>
                  <span className="text-[10px] text-muted font-mono bg-surface-elevated px-1.5 py-0.5 rounded">{param.type}</span>
                </div>
                <ParamInput
                  param={param}
                  value={inputs[param.name]}
                  onChange={handleParamChange}
                />
              </div>
            ))}
          </div>

          {/* Expected Output */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline gap-2">
              <h3 className="text-xs font-semibold text-secondary uppercase tracking-wider">Expected Output</h3>
              <span className="text-[10px] text-muted font-mono bg-surface-elevated px-1.5 py-0.5 rounded">{metadata.returnType}</span>
            </div>
            <textarea
              className="w-full bg-background border border-border rounded-md px-3 py-2 text-xs text-primary font-mono focus:outline-none focus:ring-1 focus:ring-accent resize-none"
              rows={3}
              defaultValue={expected}
              onChange={(e) => handleExpectedChange(e.target.value)}
              spellCheck={false}
              placeholder={getPlaceholder(metadata.returnType)}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-border shrink-0">
          <Button variant="ghost" size="sm" onClick={onClose} className="text-secondary">
            Cancel
          </Button>
          <Button size="sm" onClick={handleSave} disabled={saving} className="gap-1.5">
            {saving ? 'Saving...' : <><Check className="w-3.5 h-3.5" /> Save Test Case</>}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ReadOnlyExampleCard — pretty-printed expandable example card
// ---------------------------------------------------------------------------

interface ReadOnlyExampleCardProps {
  index: number;
  tc: StructuredTestCaseRow;
  metadata: ProblemMetadata;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
}

function ReadOnlyExampleCard({ index, tc, metadata, isSelected, onSelect, onDelete }: ReadOnlyExampleCardProps) {
  const [expanded, setExpanded] = useState(true);

  const inputs: Record<string, unknown> = (() => {
    try { return JSON.parse(tc.inputJson); } catch { return {}; }
  })();

  const expected: unknown = (() => {
    try { return JSON.parse(tc.expectedJson); } catch { return tc.expectedJson; }
  })();

  return (
    <button
      onClick={() => { onSelect(); setExpanded((v) => !v); }}
      className={cn(
        'w-full text-left rounded-md border transition-colors',
        isSelected
          ? 'bg-surface-elevated border-accent/40'
          : 'bg-surface border-border/50 hover:bg-surface-elevated/60 hover:border-border'
      )}
    >
      {/* Card header */}
      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-success shrink-0" />
          <span className="text-xs font-medium text-primary">Example {index}</span>
        </div>
        <div className="flex items-center gap-1">
          {expanded
            ? <ChevronDown className="w-3.5 h-3.5 text-muted" />
            : <ChevronRight className="w-3.5 h-3.5 text-muted" />
          }
        </div>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div className="px-3 pb-3 flex flex-col gap-3 text-left" onClick={(e) => e.stopPropagation()}>
          <div className="h-px bg-border/50" />

          {/* Parameters */}
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">Parameters</span>
            {metadata.parameters.map((p) => (
              <div key={p.name} className="flex flex-col gap-0.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xs font-semibold text-primary font-mono">{p.name}</span>
                  <span className="text-[9px] text-muted font-mono">{p.type}</span>
                </div>
                <pre className="text-xs font-mono text-secondary bg-background rounded px-2 py-1.5 overflow-x-auto whitespace-pre-wrap break-words">
                  {prettyValue(inputs[p.name])}
                </pre>
              </div>
            ))}
          </div>

          <div className="h-px bg-border/50" />

          {/* Expected Output */}
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">Expected Output</span>
            <pre className="text-xs font-mono text-success bg-background rounded px-2 py-1.5 overflow-x-auto whitespace-pre-wrap break-words">
              {prettyValue(expected)}
            </pre>
          </div>
        </div>
      )}
    </button>
  );
}

// ---------------------------------------------------------------------------
// CustomCard — same visual but for user-added custom test cases
// ---------------------------------------------------------------------------

interface CustomCardProps {
  index: number;
  tc: StructuredTestCaseRow;
  metadata: ProblemMetadata;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
}

function CustomCard({ index, tc, metadata, isSelected, onSelect, onDelete }: CustomCardProps) {
  const [expanded, setExpanded] = useState(false);

  const inputs: Record<string, unknown> = (() => {
    try { return JSON.parse(tc.inputJson); } catch { return {}; }
  })();

  const expected: unknown = (() => {
    try { return JSON.parse(tc.expectedJson); } catch { return tc.expectedJson; }
  })();

  return (
    <button
      onClick={() => { onSelect(); setExpanded((v) => !v); }}
      className={cn(
        'w-full text-left rounded-md border transition-colors',
        isSelected
          ? 'bg-surface-elevated border-accent/40'
          : 'bg-surface border-border/50 hover:bg-surface-elevated/60 hover:border-border'
      )}
    >
      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-muted shrink-0" />
          <span className="text-xs font-medium text-primary">Custom {index}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="p-1 rounded hover:text-destructive text-muted transition-colors"
            title="Delete"
          >
            <Trash className="w-3 h-3" />
          </button>
          {expanded
            ? <ChevronDown className="w-3.5 h-3.5 text-muted" />
            : <ChevronRight className="w-3.5 h-3.5 text-muted" />
          }
        </div>
      </div>

      {expanded && (
        <div className="px-3 pb-3 flex flex-col gap-3 text-left" onClick={(e) => e.stopPropagation()}>
          <div className="h-px bg-border/50" />
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">Parameters</span>
            {metadata.parameters.map((p) => (
              <div key={p.name} className="flex flex-col gap-0.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xs font-semibold text-primary font-mono">{p.name}</span>
                  <span className="text-[9px] text-muted font-mono">{p.type}</span>
                </div>
                <pre className="text-xs font-mono text-secondary bg-background rounded px-2 py-1.5 overflow-x-auto whitespace-pre-wrap break-words">
                  {prettyValue(inputs[p.name])}
                </pre>
              </div>
            ))}
          </div>
          <div className="h-px bg-border/50" />
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">Expected Output</span>
            <pre className="text-xs font-mono text-success bg-background rounded px-2 py-1.5 overflow-x-auto whitespace-pre-wrap break-words">
              {prettyValue(expected)}
            </pre>
          </div>
        </div>
      )}
    </button>
  );
}

// ---------------------------------------------------------------------------
// InterviewTestCasePanel — main export
// ---------------------------------------------------------------------------

export function InterviewTestCasePanel({
  testCases,
  metadata,
  selectedId,
  onSelect,
  onDelete,
  onAdd,
  problemId,
  showToast,
}: InterviewTestCasePanelProps) {
  const [showDialog, setShowDialog] = useState(false);

  const examples = testCases.filter((tc) => tc.isExample);
  const customs = testCases.filter((tc) => !tc.isExample);

  let exIdx = 0;
  let customIdx = 0;

  return (
    <div className="flex flex-col h-full">
      {/* Scrollable list */}
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
        {examples.length === 0 && customs.length === 0 && (
          <div className="text-xs text-muted text-center mt-8">
            No test cases yet. Import examples or add a custom one.
          </div>
        )}

        {examples.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted px-1">Examples</span>
            {examples.map((tc) => (
              <ReadOnlyExampleCard
                key={tc.id}
                index={++exIdx}
                tc={tc}
                metadata={metadata}
                isSelected={selectedId === tc.id}
                onSelect={() => onSelect(tc.id)}
                onDelete={() => onDelete(tc.id)}
              />
            ))}
          </div>
        )}

        {customs.length > 0 && (
          <div className="flex flex-col gap-1.5 mt-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted px-1">Custom</span>
            {customs.map((tc) => (
              <CustomCard
                key={tc.id}
                index={++customIdx}
                tc={tc}
                metadata={metadata}
                isSelected={selectedId === tc.id}
                onSelect={() => onSelect(tc.id)}
                onDelete={() => onDelete(tc.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add button */}
      <div className="px-3 py-2 border-t border-border shrink-0">
        <Button
          variant="ghost"
          size="sm"
          className="w-full h-8 text-xs text-secondary hover:text-primary border border-border/50 bg-surface hover:bg-surface-elevated gap-1.5"
          onClick={() => setShowDialog(true)}
        >
          <Plus className="w-3.5 h-3.5" />
          Add Custom Test Case
        </Button>
      </div>

      {/* Dialog */}
      {showDialog && (
        <CustomTestCaseDialog
          metadata={metadata}
          problemId={problemId}
          onSave={(row) => { onAdd(row); setShowDialog(false); }}
          onClose={() => setShowDialog(false)}
          showToast={showToast}
        />
      )}
    </div>
  );
}
