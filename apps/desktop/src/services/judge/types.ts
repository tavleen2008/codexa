export interface JudgeResult {
  success: boolean;
  compileError: boolean;
  runtimeError: boolean;
  timeLimitExceeded: boolean;
  output: string;
  errors: string;
  executionTime: number;
  exitCode: number;
}

export interface TestCaseRunResult extends JudgeResult {
  testCaseId: number;
  input: string;
  expectedOutput: string;
}

export interface RunAllResult {
  success: boolean;
  compileError: boolean;
  total: number;
  passed: number;
  executionTime: number;
  errors: string;
  results: TestCaseRunResult[];
}
