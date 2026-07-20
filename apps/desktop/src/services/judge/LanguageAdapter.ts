/**
 * LanguageAdapter.ts — Abstract interface for language-specific code generation.
 *
 * Every supported language (Java, C++, Python, Go, Rust) implements this
 * interface. The DriverGenerator calls the adapter to produce language-specific
 * source files. Only the code-generation logic differs between languages; the
 * metadata schema and test case format remain the same for all.
 *
 * This module is main-process only (Node.js). Do not import from the renderer.
 */

import type { ProblemMetadata } from '../../parser/types.js';
import type { StructuredTestCase } from '../../parser/types.js';

// ---------------------------------------------------------------------------
// DriverOutput — what a language adapter produces
// ---------------------------------------------------------------------------
export interface DriverOutput {
  /**
   * Map of filename → source code string.
   * e.g. { 'Runner.java': '...', 'TreeBuilder.java': '...' }
   */
  files: Record<string, string>;
  /**
   * The entry-point class or module to execute after compilation.
   * e.g. 'Runner' for Java.
   */
  entryPoint: string;
  /**
   * Whether this language requires a separate compilation step before running.
   * True for Java/C++/Go/Rust, false for Python.
   */
  requiresCompilation: boolean;
  /**
   * Source file extensions used by this language (for compilation commands).
   * e.g. ['.java'] for Java, ['.cpp'] for C++.
   */
  sourceExtensions: string[];
}

// ---------------------------------------------------------------------------
// LanguageAdapter — interface every language adapter must implement
// ---------------------------------------------------------------------------
export interface LanguageAdapter {
  /** Language identifier, e.g. 'java', 'python', 'cpp' */
  readonly language: string;

  /**
   * Generate all driver source files needed to execute the user's solution
   * against a single structured test case.
   *
   * @param metadata  - Problem metadata (className, methodName, returnType, parameters)
   * @param testCase  - Structured test case with typed JSON inputs and expected output
   * @param solutionSource - The user's solution source code (for reference only;
   *                         not modified by the adapter)
   * @returns DriverOutput containing generated files and execution metadata
   */
  generateDriver(
    metadata: ProblemMetadata,
    testCase: StructuredTestCase,
    solutionSource: string,
  ): DriverOutput;

  /**
   * Generate the starter code template that pre-populates the editor
   * when a new Interview Mode session is created.
   *
   * @param metadata - Problem metadata
   * @returns Source code string shown in the editor
   */
  generateStarterCode(metadata: ProblemMetadata): string;
}
