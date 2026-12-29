import type { CreateProblemInput, UpdateProblemInput } from '../services/problem.service.js';
import type { Problem, Session, Solution, Note, TestCase, StructuredTestCaseRow, NewStructuredTestCase, ParserCacheRow, NewParserCache } from '../database/schema.js';
import type { JudgeResult, RunAllResult } from '../services/judge/types.js';
import type { CreateTestCaseInput, UpdateTestCaseInput } from '../services/testCase.service.js';
import type { RecentSession } from '../services/session.service.js';
import type { CreateStructuredTestCaseInput, UpdateStructuredTestCaseInput } from '../services/structuredTestCase.service.js';

declare global {
  interface WorkspaceData {
    session: Session;
    problem: Problem;
    solution: Solution | null;
    notes: Note | null;
    testCases: TestCase[];
    /** Populated for interview mode problems; empty array otherwise. */
    structuredTestCases: StructuredTestCaseRow[];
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
        getFavorites: () => Promise<Problem[]>;
        setFavorite: (id: number, isFavorite: boolean) => Promise<Problem | undefined>;
        getRecent: (limit: number) => Promise<Problem[]>;
      };
      session: {
        create: (problemId: number, language: string) => Promise<Session>;
        getRecent: (limit: number) => Promise<RecentSession[]>;
        getOrCreate: (problemId: number, language: string) => Promise<Session>;
        /** Returns Java starter code for an interview mode session, or null for competitive mode. */
        getStarterCode: (sessionId: number) => Promise<string | null>;
      };
      workspace: {
        open: (sessionId: number) => Promise<WorkspaceData | undefined>;
      };
      solution: {
        get: (sessionId: number) => Promise<Solution | undefined>;
        save: (sessionId: number, code: string) => Promise<Solution>;
      };
      notes: {
        get: (problemId: number) => Promise<Note | undefined>;
        save: (problemId: number, title: string, content: string) => Promise<Note>;
        getAll: () => Promise<{ note: Note; problem: Problem }[]>;
      };
      judge: {
        run: (sessionId: number, testCaseId?: number) => Promise<JudgeResult>;
        runAll: (sessionId: number) => Promise<RunAllResult>;
      };
      testCase: {
        create: (input: CreateTestCaseInput) => Promise<TestCase>;
        getAll: (problemId: number) => Promise<TestCase[]>;
        update: (id: number, input: UpdateTestCaseInput) => Promise<TestCase | undefined>;
        delete: (id: number) => Promise<boolean>;
      };
      structuredTestCase: {
        create: (input: CreateStructuredTestCaseInput) => Promise<StructuredTestCaseRow>;
        getAll: (problemId: number) => Promise<StructuredTestCaseRow[]>;
        get: (id: number) => Promise<StructuredTestCaseRow | undefined>;
        update: (id: number, input: UpdateStructuredTestCaseInput) => Promise<StructuredTestCaseRow | undefined>;
        delete: (id: number) => Promise<boolean>;
      };
      parserCache: {
        get: (hash: string) => Promise<ParserCacheRow | null>;
        set: (input: NewParserCache) => Promise<NewParserCache>;
      };
      system: {
        openExternal: (url: string) => Promise<void>;
      };
    };
  }
}

export { };
