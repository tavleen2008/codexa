/**
 * ReviewValidator.ts — Schema validation for raw AI review output.
 *
 * Validates only the fields that the UI depends on.
 * Throws descriptive errors so the repair prompt has useful context.
 * score and confidence are both validated as numbers in the 0–100 range.
 */

/**
 * Validates that the raw JSON object conforms to the expected review schema.
 * Throws a descriptive Error if any required field is missing or invalid.
 * Does NOT throw on empty arrays — those are valid (no bugs found, etc.).
 *
 * @throws {Error} with a message describing the first validation failure found.
 */
export function validateReviewSchema(json: any): void {
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    throw new Error('Review result is not a JSON object.');
  }

  // Required string fields
  const requiredStrings = ['status', 'summary'] as const;
  for (const key of requiredStrings) {
    if (typeof json[key] !== 'string') {
      throw new Error(`Missing or invalid field: "${key}" must be a string.`);
    }
  }

  // score: number in [0, 100]
  if (typeof json.score !== 'number') {
    throw new Error('Missing or invalid field: "score" must be a number.');
  }
  if (json.score < 0 || json.score > 100) {
    throw new Error(`Invalid field: "score" must be between 0 and 100, got ${json.score}.`);
  }

  // confidence: number in [0, 100]
  if (typeof json.confidence !== 'number') {
    throw new Error('Missing or invalid field: "confidence" must be a number.');
  }
  if (json.confidence < 0 || json.confidence > 100) {
    throw new Error(
      `Invalid field: "confidence" must be between 0 and 100, got ${json.confidence}.`,
    );
  }

  // Required array fields
  const requiredArrays = ['bugs', 'optimizations', 'edgeCases', 'style'] as const;
  for (const key of requiredArrays) {
    if (!Array.isArray(json[key])) {
      throw new Error(`Missing or invalid field: "${key}" must be an array.`);
    }
  }
}
