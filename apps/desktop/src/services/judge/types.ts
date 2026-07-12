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
