import type { CreateProblemInput, UpdateProblemInput } from '../services/problem.service.js';
import type { Problem, Session, Solution, Note, TestCase } from '../database/schema.js';
import type { JudgeResult } from '../services/judge/types.js';
import type { CreateTestCaseInput, UpdateTestCaseInput } from '../services/testCase.service.js';

declare global {
  interface WorkspaceData {
    session: Session;
    problem: Problem;
    solution: Solution | null;
    notes: Note | null;
    testCases: TestCase[];
  }

  interface Window {
    codexa: {
      version: string;
      problem: {
        create: (input: CreateProblemInput) => Promise<Problem>;
        getAll: () => Promise<Problem[]>;
        getById: (id: number) => Promise<Problem | undefined>;
        update: (id: number, input: UpdateProblemInput) => Promise<Problem | undefined>;
        delete: (id: number) => Promise<boolean>;
      };
      session: {
        create: (problemId: number, language: string) => Promise<Session>;
      };
      workspace: {
        open: (sessionId: number) => Promise<WorkspaceData | undefined>;
      };
      solution: {
        get:  (sessionId: number)               => Promise<Solution | undefined>;
        save: (sessionId: number, code: string) => Promise<Solution>;
      };
      judge: {
        run: (sessionId: number, testCaseId?: number) => Promise<JudgeResult>;
      };
      testCase: {
        create: (input: CreateTestCaseInput) => Promise<TestCase>;
        getAll: (problemId: number) => Promise<TestCase[]>;
        update: (id: number, input: UpdateTestCaseInput) => Promise<TestCase | undefined>;
        delete: (id: number) => Promise<boolean>;
      };
    };
  }
}

export {};
