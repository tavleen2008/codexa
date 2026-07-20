import { aiService } from '../services/ai.service.js';
import { buildMethodSignaturePrompt, buildSemanticExamplePrompt, buildRepairPrompt } from './PromptBuilder.js';
import { cleanProblemText } from './TextCleaner.js';
import { parseWithRegex, RegexParsedData } from './RegexParser.js';
import { parseLeetCode } from './platforms/leetcode.parser.js';
import { getCachedParse, setCachedParse, PARSER_VERSION } from './ParserCache.js';
import type { ParsedProblem, ParsedExample, ExecutionMode, ProblemMetadata } from './types.js';
import { normalizeByJavaType } from '../services/judge/TypeNormalizer.js';

function isLikelyLeetCode(rawText: string, sourceHint = ''): boolean {
  const haystack = `${sourceHint}\n${rawText}`.toLowerCase();
  // Check URL hint first (most reliable)
  if (haystack.includes('leetcode')) return true;
  // Heuristic: presence of a Java Solution class stub strongly suggests LeetCode-style
  return /class\s+Solution\s*\{/i.test(rawText);
}

function buildStructuredExampleFromRaw(
  rawInput: string,
  rawOutput: string,
  metadata: ProblemMetadata,
): { input: Record<string, unknown>; expected: unknown } | undefined {
  const oneLine = rawInput
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join(' ');

  const assignmentRe = /([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*/g;
  const positions: Array<{ start: number; nameEnd: number; name: string }> = [];
  let match: RegExpExecArray | null;
  while ((match = assignmentRe.exec(oneLine)) !== null) {
    positions.push({ start: match.index, nameEnd: match.index + match[0].length, name: match[1] });
  }

  if (positions.length === 0) return undefined;

  const valueMap: Record<string, string> = {};
  for (let i = 0; i < positions.length; i++) {
    const { nameEnd, name } = positions[i];
    const end = i + 1 < positions.length ? positions[i + 1].start : oneLine.length;
    let j = end - 1;
    while (j >= nameEnd && (oneLine[j] === ',' || oneLine[j] === ' ')) j--;
    valueMap[name] = oneLine.slice(nameEnd, j + 1).trim();
  }

  const inputObj: Record<string, unknown> = {};
  for (const param of metadata.parameters) {
    if (!(param.name in valueMap)) return undefined;
    const parsed = normalizeByJavaType(valueMap[param.name], param.type);
    inputObj[param.name] = parsed;
  }

  const expected = normalizeByJavaType(rawOutput.trim(), metadata.returnType);

  return { input: inputObj, expected };
}

function makeExampleWithFallback(
  example: { input: string; output: string; explanation?: string },
  metadata?: ProblemMetadata,
): ParsedExample {
  const base: ParsedExample = {
    input: example.input,
    expectedOutput: example.output,
    explanation: example.explanation,
  };

  if (metadata) {
    const structured = buildStructuredExampleFromRaw(example.input, example.output, metadata);
    if (structured) {
      base.structuredInput = structured.input;
      base.structuredExpected = structured.expected;
    }
  }

  return base;
}

export async function parseWithAI(rawText: string, sourceHint = '', onProgress?: (msg: string) => void): Promise<ParsedProblem> {
  const cleanedText = cleanProblemText(rawText);

  // 1. Check Cache
  onProgress?.('✓ Checking cache...');
  const cached = await getCachedParse(cleanedText);
  if (cached) {
    onProgress?.('✓ Cache hit!');
    return cached;
  }

  // 2. Stage 1: Deterministic Extraction
  onProgress?.('✓ Cleaning text');
  const regexData = parseWithRegex(cleanedText, sourceHint);
  
  // 3. Stage 2: Phase 1 AI - Method Signature
  onProgress?.('⏳ Parsing method signature (AI)...');
  const { system: sigSystem, user: sigUser } = buildMethodSignaturePrompt(cleanedText);
  
  let metadata: ProblemMetadata | undefined = undefined;
  let mode: ExecutionMode = 'competitive';
  let warnings: string[] = [];
  // Always run the deterministic parser first — pure regex, no network cost.
  // This gives us a baseline and ensures mode='interview' is set even if AI fails.
  const deterministicResult = parseLeetCode(cleanedText);

  // AI: Method Signature (overrides deterministic if successful)
  try {
    const rawSig = await aiService.generateJson(sigSystem, sigUser);
    const parsedSig = JSON.parse(rawSig);

    // Some models return null string 'null' or empty object
    if (parsedSig && typeof parsedSig === 'object' && parsedSig.methodName) {
      mode = 'interview';
      metadata = {
        className: parsedSig.className || 'Solution',
        methodName: parsedSig.methodName,
        returnType: parsedSig.returnType || 'void',
        parameters: Array.isArray(parsedSig.parameters) ? parsedSig.parameters : [],
        isStatic: false,
      };
    }
  } catch (err: any) {
    warnings.push(`Method signature AI parsing failed: ${err.message}`);
  }

  // Fallback: use deterministic result when AI returned nothing usable.
  // This handles pastes that don't contain 'leetcode' in the text.
  if (!metadata && deterministicResult?.metadata) {
    mode = deterministicResult.mode;
    metadata = deterministicResult.metadata;
    warnings.push('Used deterministic parser fallback for interview metadata.');
  }

  // 4. Stage 3: Phase 2 AI - Semantic Examples
  const parsedExamples: ParsedExample[] = [];

  if (mode === 'interview' && metadata && regexData.examples && regexData.examples.length > 0) {
    onProgress?.(`⏳ Parsing ${regexData.examples.length} examples (AI)...`);
    
    for (let i = 0; i < regexData.examples.length; i++) {
      const ex = regexData.examples[i];
      // Construct a single raw example string to feed the AI
      const rawExampleStr = `Input:\n${ex.input}\nOutput:\n${ex.output}`;
      const { system: exSystem, user: exUser } = buildSemanticExamplePrompt(metadata, rawExampleStr);
      
      try {
        let rawEx = await aiService.generateJson(exSystem, exUser);
        let parsedEx;
        try {
          parsedEx = JSON.parse(rawEx);
          validateSemanticExample(parsedEx);
        } catch (err: any) {
          onProgress?.(`⚠️ Repairing example ${i + 1}...`);
          const { system: repairSys, user: repairUser } = buildRepairPrompt(rawEx, err.message, 'semanticExample');
          rawEx = await aiService.generateJson(repairSys, repairUser);
          parsedEx = JSON.parse(rawEx);
          validateSemanticExample(parsedEx);
        }
        
        const enrichedExample = makeExampleWithFallback(
          {
            input: ex.input,
            output: ex.output,
            explanation: ex.explanation,
          },
          metadata,
        );
        if (parsedEx?.inputs && parsedEx?.expectedOutput !== undefined) {
          const normInputs: Record<string, unknown> = {};
          for (const param of metadata.parameters) {
            if (param.name in parsedEx.inputs) {
              normInputs[param.name] = normalizeByJavaType(parsedEx.inputs[param.name], param.type);
            }
          }
          enrichedExample.structuredInput = normInputs;
          enrichedExample.structuredExpected = normalizeByJavaType(parsedEx.expectedOutput, metadata.returnType);
        }
        parsedExamples.push(enrichedExample);
      } catch (err: any) {
        warnings.push(`Example ${i + 1} parsing failed: ${err.message}`);
        // Fallback to raw text if AI fails
        parsedExamples.push(makeExampleWithFallback({
          input: ex.input,
          output: ex.output,
          explanation: ex.explanation,
        }, metadata));
      }
    }
  } else {
    // Competitive mode or failed signature
    for (const ex of regexData.examples) {
      parsedExamples.push(makeExampleWithFallback({
        input: ex.input,
        output: ex.output,
        explanation: ex.explanation,
      }, metadata));
    }
  }

  const confidence = calculateConfidence(regexData, parsedExamples, metadata);

  const result: ParsedProblem = {
    title: regexData.title || 'Untitled Problem',
    difficulty: regexData.difficulty || 'unknown',
    source: regexData.source || 'Custom', 
    statement: cleanedText,
    constraints: regexData.constraints,
    examples: parsedExamples,
    mode,
    metadata,
    confidence,
    parserVersion: PARSER_VERSION,
    warnings,
  };

  // Save to Cache
  await setCachedParse(cleanedText, result);
  onProgress?.('✓ Ready');
  
  return result;
}

function validateSemanticExample(json: any) {
  if (!json || typeof json !== 'object') {
    throw new Error('Example is not a JSON object');
  }
  if (!json.inputs || typeof json.inputs !== 'object') {
    throw new Error('Example is missing "inputs" object');
  }
  if (json.expectedOutput === undefined) {
    throw new Error('Example is missing "expectedOutput"');
  }
}

function calculateConfidence(regexData: RegexParsedData, examples: ParsedExample[], metadata?: ProblemMetadata): number {
  let score = 100;
  if (!regexData.title) score -= 20;
  if (!regexData.difficulty) score -= 10;
  if (regexData.constraints.length === 0) score -= 10;
  if (examples.length === 0) score -= 30;
  if (!metadata) score -= 10;
  return Math.max(0, score / 100);
}
