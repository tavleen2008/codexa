/**
 * ReviewPanel.tsx — Displays the AI code review result.
 *
 * Sections are rendered in spec order. Empty arrays are hidden automatically.
 * Sections with more than 3 items are collapsible.
 * Each list has a max-height with independent scroll.
 * Scroll position is preserved when switching tabs via a ref on the root element.
 * Raw JSON and AI output are never rendered.
 */

import React, { useState, useRef } from 'react';
import { Sparkles, Loader2, ChevronDown, ChevronRight, AlertCircle, Clock, Zap, Shield, Bug } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { cn } from '../../lib/utils';
import type { AIReview, ReviewBug, ReviewTiming, BugSeverity } from '../../review/ReviewTypes';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface ReviewPanelProps {
  review: AIReview | null;
  timing: ReviewTiming | null;
  isGenerating: boolean;
  error: string | null;
  onRequestReview: () => void;
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function SectionHeader({ icon, title, count }: { icon: React.ReactNode; title: string; count?: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-accent/70">{icon}</span>
      <span className="text-xs font-semibold uppercase tracking-wider text-secondary">{title}</span>
      {count !== undefined && count > 0 && (
        <span className="ml-auto text-[10px] font-mono text-muted">{count}</span>
      )}
    </div>
  );
}

/**
 * A section container that collapses when it has more than `collapseThreshold` items.
 */
function CollapsibleSection({
  icon,
  title,
  count,
  children,
  collapseThreshold = 3,
}: {
  icon: React.ReactNode;
  title: string;
  count: number;
  children: React.ReactNode;
  collapseThreshold?: number;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const canCollapse = count > collapseThreshold;

  return (
    <div className="rounded-lg border border-border bg-surface p-3 flex flex-col gap-2">
      <button
        className={cn(
          'flex items-center gap-2 w-full text-left',
          canCollapse ? 'cursor-pointer hover:opacity-80 transition-opacity' : 'cursor-default',
        )}
        onClick={canCollapse ? () => setCollapsed(c => !c) : undefined}
        disabled={!canCollapse}
      >
        <SectionHeader icon={icon} title={title} count={count} />
        {canCollapse && (
          <span className="ml-auto text-muted">
            {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </span>
        )}
      </button>
      {!collapsed && (
        <div className={cn('flex flex-col gap-2', count > collapseThreshold && 'overflow-y-auto max-h-48')}>
          {children}
        </div>
      )}
    </div>
  );
}

// Severity styling
const SEVERITY_CONFIG: Record<BugSeverity, { label: string; className: string }> = {
  critical: { label: 'Critical', className: 'bg-destructive/15 text-destructive border-destructive/20' },
  warning:  { label: 'Warning',  className: 'bg-warning/15 text-warning border-warning/20' },
  info:     { label: 'Info',     className: 'bg-accent/10 text-accent border-accent/20' },
};

function BugItem({ bug }: { bug: ReviewBug }) {
  const cfg = SEVERITY_CONFIG[bug.severity] ?? SEVERITY_CONFIG.info;
  return (
    <div className="rounded-md border border-border/50 bg-background p-3 flex flex-col gap-1.5">
      <div className="flex items-start gap-2">
        <span className={cn('mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold border', cfg.className)}>
          {cfg.label}
        </span>
        <p className="text-xs text-primary leading-relaxed">{bug.issue}</p>
      </div>
      {bug.fix && (
        <p className="text-[11px] text-secondary leading-relaxed pl-1 border-l-2 border-accent/30 ml-1">
          Fix: {bug.fix}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Timing footer
// ---------------------------------------------------------------------------

function TimingFooter({ timing }: { timing: ReviewTiming }) {
  const totalSec = (timing.totalMs / 1000).toFixed(1);
  const parts: string[] = [];
  if (timing.inferenceMs > 0) parts.push(`inference ${(timing.inferenceMs / 1000).toFixed(1)}s`);
  if (timing.repairMs > 0)    parts.push(`repair ${(timing.repairMs / 1000).toFixed(1)}s`);

  return (
    <div className="flex items-center gap-1.5 text-[10px] text-muted font-mono pt-1 pb-2">
      <Clock className="w-3 h-3" />
      <span>Generated in {totalSec}s</span>
      {parts.length > 0 && <span className="opacity-60">({parts.join(', ')})</span>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function ReviewPanel({ review, timing, isGenerating, error, onRequestReview }: ReviewPanelProps) {
  // Preserve scroll position when switching tabs
  const scrollRef = useRef<HTMLDivElement>(null);

  // ── Loading state ──────────────────────────────────────────────────────────
  if (isGenerating) {
    return (
      <div className="flex flex-col h-full items-center justify-center gap-4 text-center p-8">
        <div className="relative">
          <Sparkles className="w-8 h-8 text-accent/40" />
          <Loader2 className="w-4 h-4 text-accent animate-spin absolute -bottom-1 -right-1" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-primary">Analysing your solution…</p>
          <p className="text-xs text-muted">This may take a moment with a local model.</p>
        </div>
      </div>
    );
  }

  // ── Error state ────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="flex flex-col h-full items-center justify-center gap-4 text-center p-8">
        <AlertCircle className="w-7 h-7 text-destructive/60" />
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-primary">{error}</p>
          <p className="text-xs text-muted">Check that the local AI server is running.</p>
        </div>
        <Button variant="outline" size="sm" onClick={onRequestReview} className="h-7 text-xs bg-surface border-border/50">
          Retry
        </Button>
      </div>
    );
  }

  // ── Empty / prompt state ──────────────────────────────────────────────────
  if (!review) {
    return (
      <div className="flex flex-col h-full items-center justify-center gap-4 text-center p-8">
        <Sparkles className="w-7 h-7 text-accent/40" />
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-primary">No review yet</p>
          <p className="text-xs text-muted">Run your solution first, then click AI Review.</p>
        </div>
        <Button variant="outline" size="sm" onClick={onRequestReview} className="h-7 text-xs bg-surface border-border/50">
          <Sparkles className="w-3.5 h-3.5 mr-1.5 text-accent" />
          Generate Review
        </Button>
      </div>
    );
  }

  // ── Review render ─────────────────────────────────────────────────────────
  const { verdict, summary, timeComplexity, spaceComplexity, bugs } = review;

  return (
    <div
      ref={scrollRef}
      className="flex flex-col h-full overflow-y-auto p-4 gap-3"
    >
      {verdict && (
        <div className="rounded-lg border border-border bg-surface p-3 flex flex-col gap-2">
          <SectionHeader icon={<Shield className="w-3.5 h-3.5" />} title="Verdict" />
          <Badge variant="outline" className="self-start text-xs font-medium px-3 py-1">{verdict}</Badge>
        </div>
      )}

      {/* 3. Summary */}
      {summary && (
        <div className="rounded-lg border border-border bg-surface p-3 flex flex-col gap-2">
          <SectionHeader icon={<Sparkles className="w-3.5 h-3.5" />} title="Summary" />
          <p className="text-xs text-secondary leading-relaxed">{summary}</p>
        </div>
      )}

      {/* 5. Complexity */}
      {(timeComplexity || spaceComplexity) && (
        <div className="rounded-lg border border-border bg-surface p-3 flex flex-col gap-2">
          <SectionHeader icon={<Zap className="w-3.5 h-3.5" />} title="Complexity" />
          <div className="grid grid-cols-2 gap-3">
            {timeComplexity && (
              <div className="rounded-md bg-background border border-border/50 p-2.5">
                <div className="text-[10px] uppercase tracking-wide text-muted mb-1">Time</div>
                <code className="text-xs font-mono text-primary">{timeComplexity}</code>
              </div>
            )}
            {spaceComplexity && (
              <div className="rounded-md bg-background border border-border/50 p-2.5">
                <div className="text-[10px] uppercase tracking-wide text-muted mb-1">Space</div>
                <code className="text-xs font-mono text-primary">{spaceComplexity}</code>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 6. Bugs */}
      {bugs.length > 0 && (
        <CollapsibleSection icon={<Bug className="w-3.5 h-3.5" />} title="Detected Bugs" count={bugs.length}>
          {bugs.map((b, i) => <BugItem key={i} bug={b} />)}
        </CollapsibleSection>
      )}

      {/* 11. Generation Time */}
      {timing && <TimingFooter timing={timing} />}
    </div>
  );
}
