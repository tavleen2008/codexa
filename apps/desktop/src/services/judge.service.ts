import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { db } from '../database/db.js';
import { sessions } from '../database/schema.js';
import { getSolution } from './solution.service.js';
import { getTestCase, getTestCases } from './testCase.service.js';
import type { JudgeResult, RunAllResult, TestCaseRunResult } from './judge/types.js';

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

function normalizeOutput(value: string): string {
  return value.replace(/\r\n/g, '\n').trim();
}

function runProcess(command: 'javac' | 'java', args: string[], cwd: string, timeoutMs: number, stdinData?: string): Promise<ProcessResult> {
  return new Promise((resolve) => {
    const child = spawn(getExecutableName(command), args, {
      cwd,
      shell: process.platform === 'win32',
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
        child.kill('SIGTERM');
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

async function compileJava(tempDir: string): Promise<ProcessResult> {
  return runProcess('javac', ['Solution.java'], tempDir, TIME_LIMIT_MS);
}

async function runJavaProgram(tempDir: string, stdinData?: string): Promise<ProcessResult> {
  return runProcess('java', ['Solution'], tempDir, TIME_LIMIT_MS, stdinData);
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
    await fs.writeFile(path.join(tempDir, 'Solution.java'), solution.code, 'utf8');
    const compileResult = await compileJava(tempDir);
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
      const runResult = await runJavaProgram(tempDir, testCase.input);
      const executionTime = Date.now() - caseStartedAt;
      let result: JudgeResult;

      if (runResult.timedOut) {
        result = createResult({ timeLimitExceeded: true, output: runResult.stdout, errors: `Execution timed out after ${TIME_LIMIT_MS}ms.`, executionTime, exitCode: 124 });
      } else if (runResult.exitCode !== 0) {
        result = createResult({ runtimeError: true, output: runResult.stdout, errors: runResult.stderr || 'The program exited with a runtime error.', executionTime, exitCode: runResult.exitCode ?? 1 });
      } else {
        const passed = normalizeOutput(runResult.stdout) === normalizeOutput(testCase.expectedOutput);
        result = createResult({
          success: passed,
          output: runResult.stdout,
          errors: passed ? runResult.stderr : `Wrong answer. Expected:\n${testCase.expectedOutput || '(empty)'}\n\nReceived:\n${runResult.stdout || '(empty)'}`,
          executionTime,
          exitCode: runResult.exitCode ?? 0,
        });
      }
      results.push(asTestResult(testCase.id, testCase.input, testCase.expectedOutput, result));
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

export async function runJava(sessionId: number, testCaseId?: number): Promise<JudgeResult> {
  const startedAt = Date.now();

  try {
    const solution = getSolution(sessionId);

    if (!solution?.code?.trim()) {
      return createResult({
        success: false,
        errors: 'No solution code is available for this session.'
      });
    }

    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codexa-java-'));

    try {
      const sourcePath = path.join(tempDir, 'Solution.java');
      await fs.writeFile(sourcePath, solution.code, 'utf8');

      const compileResult = await compileJava(tempDir);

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

      const runResult = await runJavaProgram(tempDir, stdinData);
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

      const outputMatches = expectedOutput === undefined
        || normalizeOutput(runResult.stdout) === normalizeOutput(expectedOutput);

      return createResult({
        success: outputMatches,
        output: normalizeOutput(runResult.stdout),
        errors: outputMatches
          ? runResult.stderr
          : `Wrong answer. Expected:\n${expectedOutput || '(empty)'}\n\nReceived:\n${runResult.stdout || '(empty)'}`,
        executionTime,
        exitCode: runResult.exitCode ?? 0
      });
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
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
