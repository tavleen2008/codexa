import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { db } from '../database/db.js';
import { problems, sessions } from '../database/schema.js';
import { getSolution } from './solution.service.js';
import { getTestCase, getTestCases } from './testCase.service.js';
import { getStructuredTestCase, getStructuredTestCases } from './structuredTestCase.service.js';
import type { JudgeResult, RunAllResult, TestCaseRunResult } from './judge/types.js';
import type { ProblemMetadata, StructuredTestCase } from '../parser/types.js';
import { mainClassName } from './judge/mainClass.js';
import { generateJavaDriver, splitOutput } from './judge/DriverGenerator.js';
import { deserializeOutput } from './judge/TypeDeserializer.js';
import { compareValues } from './judge/OutputComparator.js';
import { ComparatorResolver } from './judge/comparator/ComparatorResolver.js';
import { healTestCase, outputType } from './judge/TypeNormalizer.js';

type ProcessResult = {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
  signal: NodeJS.Signals | null;
};

const TIME_LIMIT_MS = 5000;

function createResult(
  overrides: Partial<JudgeResult> = {}
): JudgeResult {
  return {
    success: false,
    compileError: false,
    runtimeError: false,
    timeLimitExceeded: false,
    output: '',
    errors: '',
    executionTime: 0,
    exitCode: 1,
    ...overrides
  };
}

function getExecutableName(command: 'javac' | 'java'): string {
  return process.platform === 'win32' ? `${command}.exe` : command;
}

function withImports(code: string): string {
  return /^\s*package\s/m.test(code) ? code : `import java.util.*; ${code}`;
}

function normalizeOutput(value: string): string {
  return value.replace(/\r\n/g, '\n').trim();
}

function runProcess(command: 'javac' | 'java', args: string[], cwd: string, timeoutMs: number, stdinData?: string): Promise<ProcessResult> {
  return new Promise((resolve) => {
    const child = spawn(getExecutableName(command), args, {
      cwd,
      env: process.env
    });

    if (stdinData !== undefined) {
      child.stdin.write(stdinData);
    }
    // Always close stdin so the subprocess doesn't hang waiting for more input.
    child.stdin.end();

    let stdout = '';
    let stderr = '';
    let settled = false;

    const finish = (result: ProcessResult) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const timer = setTimeout(() => {
      if (child.exitCode === null && child.signalCode === null) {
        if (process.platform === 'win32' && child.pid) {
          spawn('taskkill', ['/pid', String(child.pid), '/T', '/F']);
        } else {
          child.kill('SIGKILL');
        }
      }
      finish({
        stdout,
        stderr,
        exitCode: null,
        timedOut: true,
        signal: 'SIGTERM'
      });
    }, timeoutMs);

    child.stdout.on('data', (chunk: Buffer | string) => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', (chunk: Buffer | string) => {
      stderr += chunk.toString();
    });

    child.on('error', (error) => {
      clearTimeout(timer);
      finish({
        stdout,
        stderr: `${stderr}${stderr ? '\n' : ''}${error.message}`,
        exitCode: 1,
        timedOut: false,
        signal: null
      });
    });

    child.on('close', (code, signal) => {
      clearTimeout(timer);
      finish({
        stdout,
        stderr,
        exitCode: code,
        timedOut: false,
        signal
      });
    });
  });
}

async function compileJava(tempDir: string, className: string): Promise<ProcessResult> {
  return runProcess('javac', [`${className}.java`], tempDir, TIME_LIMIT_MS);
}

/**
 * Compile all .java files in the temp dir (Solution.java + generated helpers).
 */
async function compileJavaAll(tempDir: string): Promise<ProcessResult> {
  const entries = await fs.readdir(tempDir);
  const javaFiles = entries.filter((f) => f.endsWith('.java'));
  return runProcess('javac', javaFiles, tempDir, TIME_LIMIT_MS);
}

async function runJavaProgram(tempDir: string, className: string, stdinData?: string): Promise<ProcessResult> {
  return runProcess('java', [className], tempDir, TIME_LIMIT_MS, stdinData);
}

async function runJavaRunner(tempDir: string): Promise<ProcessResult> {
  return runProcess('java', ['Runner'], tempDir, TIME_LIMIT_MS);
}

// ---------------------------------------------------------------------------
// Interview Mode helpers
// ---------------------------------------------------------------------------

/**
 * Write all files from DriverOutput.files into tempDir.
 */
async function writeDriverFiles(tempDir: string, files: Record<string, string>): Promise<void> {
  await Promise.all(
    Object.entries(files).map(([filename, source]) =>
      fs.writeFile(path.join(tempDir, filename), source, 'utf8')
    )
  );
}

/**
 * Run a single structured test case in interview mode.
 * Returns a JudgeResult.
 */
async function runInterviewTestCase(
  tempDir: string,
  metadata: ProblemMetadata,
  testCase: StructuredTestCase,
  startedAt: number,
): Promise<JudgeResult> {
  const driver = generateJavaDriver(metadata, testCase);
  await writeDriverFiles(tempDir, driver.files);

  const caseStartedAt = Date.now();
  const runResult = await runJavaRunner(tempDir);
  const executionTime = Date.now() - caseStartedAt;

  if (runResult.timedOut) {
    return createResult({ timeLimitExceeded: true, output: runResult.stdout, errors: `Execution timed out after ${TIME_LIMIT_MS}ms.`, executionTime, exitCode: 124 });
  }
  if (runResult.exitCode !== 0) {
    return createResult({ runtimeError: true, output: runResult.stdout, errors: runResult.stderr || 'The program exited with a runtime error.', executionTime, exitCode: runResult.exitCode ?? 1 });
  }

  const actual = deserializeOutput(splitOutput(runResult.stdout).answer, outputType(metadata));
  const expected = testCase.expected;
  const comparison = compareValues(actual, expected, outputType(metadata));

  return createResult({
    success: comparison.passed,
    output: normalizeOutput(splitOutput(runResult.stdout).shown),
    errors: comparison.passed ? '' : comparison.reason,
    executionTime,
    exitCode: 0,
  });
}

function asTestResult(testCaseId: number, input: string, expectedOutput: string, result: JudgeResult): TestCaseRunResult {
  return { testCaseId, input, expectedOutput, ...result };
}

/** Compile once, then run the active solution against every stored test case. */
export async function runJavaAll(sessionId: number): Promise<RunAllResult> {
  const startedAt = Date.now();
  const session = db.select().from(sessions).where(eq(sessions.id, sessionId)).get();
  if (!session) {
    return { success: false, compileError: false, total: 0, passed: 0, executionTime: 0, errors: 'Session not found.', results: [] };
  }

  const problem = db.select().from(problems).where(eq(problems.id, session.problemId)).get();
  if (!problem) {
    return { success: false, compileError: false, total: 0, passed: 0, executionTime: 0, errors: 'Problem not found.', results: [] };
  }

  // ── Interview Mode ────────────────────────────────────────────────────────
  if (problem.mode === 'interview') {
    if (!problem.metadata) {
      return { success: false, compileError: false, total: 0, passed: 0, executionTime: Date.now() - startedAt, errors: 'This problem is marked as Interview Mode but has no parsed method signature. Please re-import the problem.', results: [] };
    }
    return runInterviewAll(sessionId, problem, startedAt);
  }

  // ── Competitive Mode (original stdin/stdout path) ─────────────────────────
  const testCases = getTestCases(session.problemId);
  if (testCases.length === 0) {
    return { success: false, compileError: false, total: 0, passed: 0, executionTime: 0, errors: 'No test cases are available. Add one or import examples first.', results: [] };
  }

  const solution = getSolution(sessionId);
  if (!solution?.code?.trim()) {
    return {
      success: false,
      compileError: false,
      total: testCases.length,
      passed: 0,
      executionTime: Date.now() - startedAt,
      errors: 'No solution code is available for this session.',
      results: testCases.map((testCase) => asTestResult(testCase.id, testCase.input, testCase.expectedOutput, createResult({ errors: 'No solution code is available for this session.' }))),
    };
  }

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codexa-java-'));
  try {
    const className = mainClassName(solution.code);
    await fs.writeFile(path.join(tempDir, `${className}.java`), solution.code, 'utf8');
    const compileResult = await compileJava(tempDir, className);
    if (compileResult.timedOut || compileResult.exitCode !== 0) {
      const errors = compileResult.stderr || compileResult.stdout || 'Compilation failed.';
      const failure = createResult({ compileError: true, errors, exitCode: compileResult.exitCode ?? 1, executionTime: Date.now() - startedAt });
      return {
        success: false,
        compileError: true,
        total: testCases.length,
        passed: 0,
        executionTime: Date.now() - startedAt,
        errors,
        results: testCases.map((testCase) => asTestResult(testCase.id, testCase.input, testCase.expectedOutput, failure)),
      };
    }

    const results: TestCaseRunResult[] = [];
    for (const testCase of testCases) {
      const caseStartedAt = Date.now();
      const runResult = await runJavaProgram(tempDir, className, testCase.input);
      const executionTime = Date.now() - caseStartedAt;
      let result: JudgeResult;

      if (runResult.timedOut) {
        result = createResult({ timeLimitExceeded: true, output: runResult.stdout, errors: `Execution timed out after ${TIME_LIMIT_MS}ms.`, executionTime, exitCode: 124 });
      } else if (runResult.exitCode !== 0) {
        result = createResult({ runtimeError: true, output: runResult.stdout, errors: runResult.stderr || 'The program exited with a runtime error.', executionTime, exitCode: runResult.exitCode ?? 1 });
      } else {
        const comparison = ComparatorResolver.resolveAndCompare(undefined, testCase.expectedOutput, runResult.stdout);
        result = createResult({
          success: comparison.passed,
          output: runResult.stdout,
          errors: comparison.passed ? runResult.stderr : (comparison.reason ?? `Wrong answer. Expected:\n${testCase.expectedOutput || '(empty)'}\n\nReceived:\n${runResult.stdout || '(empty)'}`),
          executionTime,
          exitCode: runResult.exitCode ?? 0,
        });
      }
      results.push(asTestResult(testCase.id, testCase.input, testCase.expectedOutput, result));
      if (result.timeLimitExceeded) break;
    }

    const passed = results.filter((result) => result.success).length;
    return {
      success: passed === testCases.length,
      compileError: false,
      total: testCases.length,
      passed,
      executionTime: Date.now() - startedAt,
      errors: '',
      results,
    };
  } catch (error) {
    const errors = error instanceof Error ? error.message : 'An unexpected internal error occurred.';
    return { success: false, compileError: false, total: testCases.length, passed: 0, executionTime: Date.now() - startedAt, errors, results: [] };
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

/**
 * Interview Mode: run all structured test cases for the given session.
 */
async function runInterviewAll(
  sessionId: number,
  problem: { id: number; metadata: string | null },
  startedAt: number,
): Promise<RunAllResult> {
  const metadata: ProblemMetadata = JSON.parse(problem.metadata!);
  const structuredCases = getStructuredTestCases(problem.id);

  if (structuredCases.length === 0) {
    return { success: false, compileError: false, total: 0, passed: 0, executionTime: Date.now() - startedAt, errors: 'No structured test cases found. Re-import the problem to generate them.', results: [] };
  }

  const solution = getSolution(sessionId);
  if (!solution?.code?.trim()) {
    return {
      success: false,
      compileError: false,
      total: structuredCases.length,
      passed: 0,
      executionTime: Date.now() - startedAt,
      errors: 'No solution code is available for this session.',
      results: structuredCases.map((tc) => asTestResult(tc.id, tc.inputJson, tc.expectedJson, createResult({ errors: 'No solution code is available for this session.' }))),
    };
  }

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codexa-java-'));
  try {
    await fs.writeFile(path.join(tempDir, 'Solution.java'), withImports(solution.code), 'utf8');

    // First pass: write driver files for the first test case to get helpers in place, then compile everything
    const firstCase: StructuredTestCase = healTestCase(structuredCases[0].inputJson, structuredCases[0].expectedJson, metadata);
    const firstDriver = generateJavaDriver(metadata, firstCase);
    await writeDriverFiles(tempDir, firstDriver.files);

    const compileResult = await compileJavaAll(tempDir);
    if (compileResult.timedOut || compileResult.exitCode !== 0) {
      const errors = compileResult.stderr || compileResult.stdout || 'Compilation failed.';
      const failure = createResult({ compileError: true, errors, exitCode: compileResult.exitCode ?? 1, executionTime: Date.now() - startedAt });
      return {
        success: false,
        compileError: true,
        total: structuredCases.length,
        passed: 0,
        executionTime: Date.now() - startedAt,
        errors,
        results: structuredCases.map((tc) => asTestResult(tc.id, tc.inputJson, tc.expectedJson, failure)),
      };
    }

    // Second pass: regenerate Runner.java for each test case and run it (no recompile needed for helpers/Solution)
    const results: TestCaseRunResult[] = [];
    for (const tc of structuredCases) {
      console.log(`[Interview] Mode detected`);
      const testCase: StructuredTestCase = healTestCase(tc.inputJson, tc.expectedJson, metadata);
      const formattedInput = Object.entries(testCase.input)
        .map(([k, v]) => `${k} =\n${JSON.stringify(v)}`)
        .join('\n\n');
      const formattedExpected = JSON.stringify(testCase.expected);

      // Regenerate Runner.java with this test case's data
      const driver = generateJavaDriver(metadata, testCase);
      await fs.writeFile(path.join(tempDir, 'Runner.java'), driver.files['Runner.java'], 'utf8');
      console.log(`[Interview] Runner generated`);
      
      // Compile only Runner.java (Solution + helpers are already compiled)
      const recompile = await runProcess('javac', ['Runner.java'], tempDir, TIME_LIMIT_MS);
      if (recompile.timedOut || recompile.exitCode !== 0) {
        const errors = recompile.stderr || 'Failed to compile test driver.';
        results.push(asTestResult(tc.id, formattedInput, formattedExpected, createResult({ compileError: true, errors, exitCode: recompile.exitCode ?? 1, executionTime: 0 })));
        continue;
      }
      console.log(`[Interview] Runner compiled`);
      
      // Run java Runner directly
      const caseStartedAt = Date.now();
      console.log(`[Interview] Launching java Runner`);
      const runResult = await runJavaRunner(tempDir);
      console.log(`[Interview] Runner exited`);
      const executionTime = Date.now() - caseStartedAt;

      let result: JudgeResult;
      if (runResult.timedOut) {
        result = createResult({ timeLimitExceeded: true, output: runResult.stdout, errors: `Execution timed out after ${TIME_LIMIT_MS}ms.`, executionTime, exitCode: 124 });
      } else if (runResult.exitCode !== 0) {
        result = createResult({ runtimeError: true, output: runResult.stdout, errors: runResult.stderr || 'The program exited with a runtime error.', executionTime, exitCode: runResult.exitCode ?? 1 });
      } else {
        console.log(`[Interview] Comparing output`);
        const actual = deserializeOutput(splitOutput(runResult.stdout).answer, outputType(metadata));
        const expected = testCase.expected;
        const comparison = compareValues(actual, expected, outputType(metadata));
        result = createResult({
          success: comparison.passed,
          output: normalizeOutput(splitOutput(runResult.stdout).shown),
          errors: comparison.passed ? '' : comparison.reason,
          executionTime,
          exitCode: 0,
        });
      }
      results.push(asTestResult(tc.id, formattedInput, formattedExpected, result));
      // Like LeetCode, stop at the first time limit.
      if (result.timeLimitExceeded) break;
    }

    const passed = results.filter((r) => r.success).length;
    return {
      success: passed === structuredCases.length,
      compileError: false,
      total: structuredCases.length,
      passed,
      executionTime: Date.now() - startedAt,
      errors: '',
      results,
    };
  } catch (error) {
    const errors = error instanceof Error ? error.message : 'An unexpected internal error occurred.';
    return { success: false, compileError: false, total: structuredCases.length, passed: 0, executionTime: Date.now() - startedAt, errors, results: [] };
  } finally {
    console.log(`[Interview] Cleaning temp directory`);
    // Wait until OS/antivirus releases file handles before throwing EBUSY
    await fs.rm(tempDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

export async function runJava(sessionId: number, testCaseId?: number): Promise<TestCaseRunResult | JudgeResult> {
  const startedAt = Date.now();

  try {
    const solution = getSolution(sessionId);

    if (!solution?.code?.trim()) {
      return createResult({
        success: false,
        errors: 'No solution code is available for this session.'
      });
    }

    // Determine the problem mode
    const session = db.select().from(sessions).where(eq(sessions.id, sessionId)).get();
    if (!session) return createResult({ success: false, errors: 'Session not found.' });

    const problem = db.select().from(problems).where(eq(problems.id, session.problemId)).get();
    if (!problem) return createResult({ success: false, errors: 'Problem not found.' });

    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codexa-java-'));

    try {
      const className = problem.mode === 'interview' ? 'Solution' : mainClassName(solution.code);
      await fs.writeFile(path.join(tempDir, `${className}.java`), problem.mode === 'interview' ? withImports(solution.code) : solution.code, 'utf8');

      // ── Interview Mode ──────────────────────────────────────────────────────
      if (problem.mode === 'interview') {
        if (!problem.metadata) {
          return createResult({ success: false, errors: 'This problem is marked as Interview Mode but has no parsed method signature. Please re-import the problem.' });
        }
        console.log(`[Interview] Mode detected`);
        const metadata: ProblemMetadata = JSON.parse(problem.metadata);

        // Determine which structured test case to run
        let testCase: StructuredTestCase | undefined;
        if (testCaseId) {
          const row = getStructuredTestCase(testCaseId);
          if (row) testCase = healTestCase(row.inputJson, row.expectedJson, metadata);
        }
        if (!testCase) {
          // Fall back to the first available structured test case
          const rows = getStructuredTestCases(problem.id);
          if (rows.length > 0) testCase = healTestCase(rows[0].inputJson, rows[0].expectedJson, metadata);
        }
        if (!testCase) {
          return createResult({ success: false, errors: 'No structured test cases found. Re-import the problem to generate them.' });
        }

        // Write driver files (Runner.java + helpers)
        const driver = generateJavaDriver(metadata, testCase);
        await writeDriverFiles(tempDir, driver.files);
        console.log(`[Interview] Runner generated`);

        // Compile all Java files together
        const compileResult = await compileJavaAll(tempDir);
        if (compileResult.timedOut || compileResult.exitCode !== 0) {
          return createResult({
            success: false,
            compileError: true,
            errors: compileResult.stderr || compileResult.stdout || 'Compilation failed.',
            exitCode: compileResult.exitCode ?? 1,
            executionTime: Date.now() - startedAt,
          });
        }
        console.log(`[Interview] Runner compiled`);

        // Run the generated Runner entry point
        // NOTE: We don't use runInterviewTestCase here directly anymore to keep logs consistent,
        // but since runInterviewTestCase also calls generateJavaDriver and writeDriverFiles,
        // we'd be duplicating work just like in runInterviewAll.
        // Let's run java Runner directly here as well:
        const caseStartedAt = Date.now();
        console.log(`[Interview] Launching java Runner`);
        const runResult = await runJavaRunner(tempDir);
        console.log(`[Interview] Runner exited`);
        const executionTime = Date.now() - caseStartedAt;

        // Format input nicely for the UI
        const formattedInput = Object.entries(testCase.input)
          .map(([k, v]) => `${k}\n${JSON.stringify(v)}`)
          .join('\n\n');
        const formattedExpected = JSON.stringify(testCase.expected);

        if (runResult.timedOut) {
          return asTestResult(testCaseId ?? -1, formattedInput, formattedExpected, createResult({ timeLimitExceeded: true, output: runResult.stdout, errors: `Execution timed out after ${TIME_LIMIT_MS}ms.`, executionTime, exitCode: 124 }));
        }
        if (runResult.exitCode !== 0) {
          return asTestResult(testCaseId ?? -1, formattedInput, formattedExpected, createResult({ runtimeError: true, output: runResult.stdout, errors: runResult.stderr || 'The program exited with a runtime error.', executionTime, exitCode: runResult.exitCode ?? 1 }));
        }

        console.log(`[Interview] Comparing output`);
        const actual = deserializeOutput(splitOutput(runResult.stdout).answer, outputType(metadata));
        const expected = testCase.expected;
        const comparison = compareValues(actual, expected, outputType(metadata));

        return asTestResult(testCaseId ?? -1, formattedInput, formattedExpected, createResult({
          success: comparison.passed,
          output: normalizeOutput(splitOutput(runResult.stdout).shown),
          errors: comparison.passed ? '' : comparison.reason,
          executionTime,
          exitCode: 0,
        }));
      }

      // ── Competitive Mode (original stdin/stdout path) ───────────────────────
      const compileResult = await compileJava(tempDir, className);

      if (compileResult.timedOut || compileResult.exitCode !== 0) {
        return createResult({
          success: false,
          compileError: true,
          errors: compileResult.stderr || compileResult.stdout || 'Compilation failed.',
          exitCode: compileResult.exitCode ?? 1,
          executionTime: Date.now() - startedAt
        });
      }

      let stdinData: string | undefined = undefined;
      let expectedOutput: string | undefined = undefined;
      if (testCaseId) {
        const tc = getTestCase(testCaseId);
        if (tc) {
          stdinData = tc.input;
          expectedOutput = tc.expectedOutput;
        }
      }

      const runResult = await runJavaProgram(tempDir, className, stdinData);
      const executionTime = Date.now() - startedAt;

      if (runResult.timedOut) {
        return createResult({
          success: false,
          timeLimitExceeded: true,
          output: runResult.stdout,
          errors: `Execution timed out after ${TIME_LIMIT_MS}ms.`,
          executionTime,
          exitCode: 124
        });
      }

      if (runResult.exitCode !== 0) {
        return createResult({
          success: false,
          runtimeError: true,
          output: runResult.stdout,
          errors: runResult.stderr || 'The program exited with a runtime error.',
          executionTime,
          exitCode: runResult.exitCode ?? 1
        });
      }

      let outputMatches = true;
      let comparisonReason: string | undefined;
      if (expectedOutput !== undefined) {
        const comparison = ComparatorResolver.resolveAndCompare(undefined, expectedOutput, runResult.stdout);
        outputMatches = comparison.passed;
        comparisonReason = comparison.reason;
      }

      return createResult({
        success: outputMatches,
        output: normalizeOutput(runResult.stdout),
        errors: outputMatches
          ? runResult.stderr
          : (comparisonReason ?? `Wrong answer. Expected:\n${expectedOutput || '(empty)'}\n\nReceived:\n${runResult.stdout || '(empty)'}`),
        executionTime,
        exitCode: runResult.exitCode ?? 0
      });
    } finally {
      console.log(`[Interview] Cleaning temp directory`);
      await fs.rm(tempDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'An unexpected internal error occurred.';
    return createResult({
      success: false,
      errors: message,
      executionTime: Date.now() - startedAt
    });
  }
}
