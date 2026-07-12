/**
 * EditorPanel.tsx — Monaco-powered code editor
 *
 * Wraps @monaco-editor/react with Codexa's dark theme and sensible defaults.
 * Code state is owned by the parent (WorkspacePage) and passed via props,
 * making this component ready for Sprint 5's autosave without structural changes.
 *
 * Props:
 *   code      — current source code string (controlled)
 *   language  — Monaco language id: 'java' | 'python' | 'cpp' | …
 *   onChange  — called on every editor change with the new code string
 */

import React from 'react';
import MonacoEditor, { OnChange } from '@monaco-editor/react';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface EditorPanelProps {
  code: string;
  language: string;
  onChange: (value: string) => void;
}

// ---------------------------------------------------------------------------
// Language ID normalisation
// ---------------------------------------------------------------------------
// Monaco uses specific language identifiers. Map Codexa's language strings
// to the correct Monaco IDs.  Unmapped languages fall through as-is so
// future languages work automatically if Monaco already knows them.
const LANGUAGE_MAP: Record<string, string> = {
  java:       'java',
  python:     'python',
  javascript: 'javascript',
  typescript: 'typescript',
  cpp:        'cpp',
  c:          'c',
  go:         'go',
  rust:       'rust',
};

function toMonacoLanguage(language: string): string {
  return LANGUAGE_MAP[language.toLowerCase()] ?? language.toLowerCase();
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function EditorPanel({ code, language, onChange }: EditorPanelProps) {
  const handleChange: OnChange = (value) => {
    onChange(value ?? '');
  };

  return (
    <div className="flex-1 flex flex-col bg-background/50 overflow-hidden relative">
      <div className="flex-1 overflow-hidden">
        <MonacoEditor
          height="100%"
          language={toMonacoLanguage(language)}
          value={code}
          theme="vs-dark"
          onChange={handleChange}
          loading={
            <div className="flex h-full items-center justify-center text-muted text-xs font-mono">
              Loading editor…
            </div>
          }
          options={{
            fontSize: 13,
            fontFamily: '"JetBrains Mono", "Fira Code", "Cascadia Code", Menlo, monospace',
            fontLigatures: true,
            lineNumbers: 'on',
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            tabSize: 4,
            insertSpaces: true,
            automaticLayout: true,       // re-measures when the panel resizes
            scrollbar: {
              verticalScrollbarSize: 6,
              horizontalScrollbarSize: 6,
            },
            renderLineHighlight: 'line',
            cursorBlinking: 'smooth',
            cursorSmoothCaretAnimation: 'on',
            smoothScrolling: true,
            padding: { top: 16, bottom: 16 },
            overviewRulerBorder: false,
            hideCursorInOverviewRuler: true,
          }}
        />
      </div>

      {/* Status bar — matches the original design */}
      <div className="flex justify-end items-center px-4 h-8 bg-surface border-t border-border/50 text-[10px] text-muted font-mono gap-6 shrink-0">
        <span className="capitalize">{language}</span>
        <span>Spaces: 4</span>
        <span>UTF-8</span>
        <span>LF</span>
      </div>
    </div>
  );
}
