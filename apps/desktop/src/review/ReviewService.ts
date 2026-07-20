/**
 * ReviewService.ts — Orchestrates the full AI Review pipeline.
 *
 * Pipeline:
 *   buildReviewPrompt()
 *   → aiService.generateJson()        (inference)
 *   → JSON.parse + validateReviewSchema()
 *   → [if invalid] buildReviewRepairPrompt() → aiService.generateJson()
 *   → mapAIReview()
 *   → { review: AIReview, timing: ReviewTiming }
 *
 * Public API (single entry point, per architecture decision #11):
 *   reviewCode(request: ReviewRequest): Promise<{ review: AIReview; timing: ReviewTiming }>
 *
 * Future services (Hint, Explain, Optimize, TestGen) must be separate
 * service files following this same pattern. Do not add them here.
 */

import { aiService } from '../services/ai.service.js';
import { buildReviewPrompt, buildReviewRepairPrompt } from './ReviewPromptBuilder.js';
import { validateReviewSchema } from './ReviewValidator.js';
import { mapAIReview } from './ReviewMapper.js';
import { ReviewError } from './ReviewTypes.js';
import type { ReviewRequest, AIReview, ReviewTiming } from './ReviewTypes.js';

// ---------------------------------------------------------------------------
// Cache key — djb2 hash
// ---------------------------------------------------------------------------

/**
 * djb2 hash — fast, no external dependencies.
 * Returns a hex string suitable for use as a Map key.
 */
function djb2(str: string): string {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) ^ str.charCodeAt(i);
    hash |= 0; // keep 32-bit integer
  }
  return (hash >>> 0).toString(16);
}

function buildCacheKey(req: ReviewRequest): string {
  // Use problemId when available (stable), fall back to statement text.
  const problemKey = req.problemId != null
    ? String(req.problemId)
    : req.problemStatement;
  return djb2(problemKey + '|' + req.language + '|' + req.userCode);
}

// ---------------------------------------------------------------------------
// Random request ID — lightweight UUID alternative
// ---------------------------------------------------------------------------

function newRequestId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// ---------------------------------------------------------------------------
// ReviewService class
// ---------------------------------------------------------------------------

interface CacheEntry {
  review: AIReview;
  timing: ReviewTiming;
}

export class ReviewService {
  private static instance: ReviewService;

  private readonly cache = new Map<string, CacheEntry>();

  /**
   * ID of the request that is currently in-flight.
   * Null when no review is running.
   * Each call acquires a new ID; stale (superseded) calls are dropped.
   */
  private activeRequestId: string | null = null;

  private constructor() {}

  public static getInstance(): ReviewService {
    if (!ReviewService.instance) {
      ReviewService.instance = new ReviewService();
    }
    return ReviewService.instance;
  }

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------

  /**
   * Generates an AI review for the provided request.
   *
   * - Returns a cached result immediately if the code and language haven't changed.
   * - If a review is already in-flight, the new call supersedes it; the previous
   *   in-flight call silently discards its result when it eventually resolves.
   *
   * @throws {ReviewError} with errorKind 'unavailable' | 'timeout' | 'parse_failure'
   */
  public async reviewCode(
    request: ReviewRequest,
  ): Promise<{ review: AIReview; timing: ReviewTiming }> {
    // ── Cache check ──────────────────────────────────────────────────────────
    const cacheKey = buildCacheKey(request);
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    // ── Acquire request ID ───────────────────────────────────────────────────
    const requestId = newRequestId();
    this.activeRequestId = requestId;

    const totalStart = performance.now();
    let promptMs = 0;
    let inferenceMs = 0;
    let repairMs = 0;
    let mappingMs = 0;

    // ── Phase 1: Build prompt ────────────────────────────────────────────────
    const promptStart = performance.now();
    const { system, user } = buildReviewPrompt(request);
    promptMs = performance.now() - promptStart;

    // ── Phase 2: Initial inference ───────────────────────────────────────────
    let rawJsonOutput: string;
    const inferenceStart = performance.now();
    try {
      rawJsonOutput = await aiService.generateJson(system, user);
    } catch (err: any) {
      this.clearIfOwner(requestId);
      throw this.classifyError(err);
    }
    inferenceMs = performance.now() - inferenceStart;

    // Stale check — another call superseded us during inference
    if (this.activeRequestId !== requestId) {
      throw new ReviewError('parse_failure', 'Review superseded by a newer request.');
    }

    // ── Phase 3: Parse + validate ────────────────────────────────────────────
    let parsedJson: any;
    let validationError: Error | null = null;
    try {
      parsedJson = JSON.parse(rawJsonOutput);
      validateReviewSchema(parsedJson);
    } catch (err: any) {
      validationError = err;
    }

    // ── Phase 4: Repair if needed ────────────────────────────────────────────
    if (validationError) {
      const repairStart = performance.now();
      const { system: repairSys, user: repairUser } =
        buildReviewRepairPrompt(rawJsonOutput, validationError.message);
      try {
        const repairedOutput = await aiService.generateJson(repairSys, repairUser);
        parsedJson = JSON.parse(repairedOutput);
        validateReviewSchema(parsedJson);
      } catch (repairErr: any) {
        repairMs = performance.now() - repairStart;
        this.clearIfOwner(requestId);
        // Classify AI connectivity errors even in the repair phase
        if (repairErr.name === 'AbortError') {
          throw new ReviewError('timeout', 'AI Review timed out during repair.');
        }
        throw new ReviewError(
          'parse_failure',
          `AI Review could not be generated: ${repairErr.message}`,
        );
      }
      repairMs = performance.now() - repairStart;

      // Stale check after repair
      if (this.activeRequestId !== requestId) {
        throw new ReviewError('parse_failure', 'Review superseded by a newer request.');
      }
    }

    // ── Phase 5: Map ─────────────────────────────────────────────────────────
    const mappingStart = performance.now();
    const review = mapAIReview(parsedJson);
    mappingMs = performance.now() - mappingStart;

    const totalMs = performance.now() - totalStart;

    const timing: ReviewTiming = {
      promptMs: Math.round(promptMs),
      inferenceMs: Math.round(inferenceMs),
      repairMs: Math.round(repairMs),
      mappingMs: Math.round(mappingMs),
      totalMs: Math.round(totalMs),
    };

    const entry: CacheEntry = { review, timing };
    this.cache.set(cacheKey, entry);
    this.clearIfOwner(requestId);

    return entry;
  }

  // -------------------------------------------------------------------------
  // Helpers
  // -------------------------------------------------------------------------

  /** Returns true when a review is currently in-flight. */
  public get isGenerating(): boolean {
    return this.activeRequestId !== null;
  }

  /** Clears the active request ID only if this request still owns it. */
  private clearIfOwner(requestId: string): void {
    if (this.activeRequestId === requestId) {
      this.activeRequestId = null;
    }
  }

  /**
   * Converts a raw fetch/network error into a ReviewError with the
   * appropriate errorKind for user-facing messaging.
   */
  private classifyError(err: any): ReviewError {
    if (err?.name === 'AbortError') {
      return new ReviewError('timeout', 'AI Review timed out.');
    }
    // Network failure (fetch threw, or HTTP error from ai.service)
    if (
      err?.message?.includes('fetch') ||
      err?.message?.includes('Failed') ||
      err?.message?.includes('ECONNREFUSED') ||
      err?.message?.includes('unavailable') ||
      err?.message?.includes('AI Request Failed')
    ) {
      return new ReviewError('unavailable', 'AI Review is unavailable.');
    }
    return new ReviewError('parse_failure', `AI Review could not be generated: ${err?.message}`);
  }
}

export const reviewService = ReviewService.getInstance();
