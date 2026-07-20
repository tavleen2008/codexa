/**
 * ReviewMapper.ts — Converts raw AI JSON into a fully-typed AIReview object.
 *
 * All fields are mapped with safe defaults:
 * - null / undefined strings  → ""  (trimmed)
 * - null / undefined arrays   → []
 * - score / confidence        → clamped to [0, 100]
 * - undefined never reaches the renderer
 */

import type {
  AIReview,
  ReviewBug,
  ReviewOptimization,
  ReviewEdgeCase,
  ReviewStyle,
  BugSeverity,
} from './ReviewTypes.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Safely converts a value to a trimmed string, defaulting to "". */
function safeString(val: any): string {
  if (val == null) return '';
  return String(val).trim();
}

/** Clamps a number to [0, 100]. Non-numbers become 0. */
function clamp100(val: any): number {
  const n = typeof val === 'number' ? val : parseFloat(val);
  if (isNaN(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

/** Safely converts a value to an array, defaulting to []. */
function safeArray(val: any): any[] {
  return Array.isArray(val) ? val : [];
}

const VALID_SEVERITIES: BugSeverity[] = ['critical', 'warning', 'info'];

function mapBugs(raw: any[]): ReviewBug[] {
  return raw
    .filter((b) => b && typeof b === 'object')
    .map((b): ReviewBug => ({
      issue: safeString(b.issue),
      severity: VALID_SEVERITIES.includes(b.severity) ? b.severity : 'info',
      fix: safeString(b.fix),
    }))
    .filter((b) => b.issue !== ''); // drop empty entries
}

function mapOptimizations(raw: any[]): ReviewOptimization[] {
  return raw
    .filter((o) => o && typeof o === 'object')
    .map((o): ReviewOptimization => ({
      suggestion: safeString(o.suggestion),
      impact: safeString(o.impact),
    }))
    .filter((o) => o.suggestion !== '');
}

function mapEdgeCases(raw: any[]): ReviewEdgeCase[] {
  return raw
    .filter((e) => e && typeof e === 'object')
    .map((e): ReviewEdgeCase => ({
      case: safeString(e.case),
      risk: safeString(e.risk),
    }))
    .filter((e) => e.case !== '');
}

function mapStyle(raw: any[]): ReviewStyle[] {
  return raw
    .filter((s) => s && typeof s === 'object')
    .map((s): ReviewStyle => ({
      observation: safeString(s.observation),
      suggestion: safeString(s.suggestion),
    }))
    .filter((s) => s.observation !== '');
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Maps a raw AI JSON object to a fully-typed AIReview.
 * Never throws — all missing or malformed fields receive safe defaults.
 */
export function mapAIReview(raw: any): AIReview {
  return {
    status:         safeString(raw.status),
    verdict:        safeString(raw.verdict),
    score:          clamp100(raw.score),
    summary:        safeString(raw.summary),
    correctness:    safeString(raw.correctness),
    timeComplexity: safeString(raw.timeComplexity),
    spaceComplexity:safeString(raw.spaceComplexity),
    bugs:           mapBugs(safeArray(raw.bugs)),
    optimizations:  mapOptimizations(safeArray(raw.optimizations)),
    edgeCases:      mapEdgeCases(safeArray(raw.edgeCases)),
    style:          mapStyle(safeArray(raw.style)),
    confidence:     clamp100(raw.confidence),
  };
}
