import { aiService } from '../services/ai.service.js';
import { buildMethodSignaturePrompt, buildSemanticExamplePrompt, buildRepairPrompt } from './PromptBuilder.js';
import { cleanProblemText } from './TextCleaner.js';
import { parseWithRegex, RegexParsedData } from './RegexParser.js';
import { parseSignature } from './signature.js';
import { structureExample, matchesType } from './structureExample.js';
import { getCachedParse, setCachedParse, PARSER_VERSION } from './ParserCache.js';
import type { ParsedProblem, ParsedExample, ProblemMetadata } from './types.js';
import { normalizeByJavaType } from '../services/judge/TypeNormalizer.js';

export async function parseWithAI(
  rawText: string,
  sourceHint = '',
  onProgress?: (msg: string) => void,
  starterCode = '',
): Promise<ParsedProblem> {
  const cleanedText = cleanProblemText(rawText);
  const { url, model } = aiService.getSettings();
  const cacheKey = JSON.stringify([rawText, starterCode, sourceHint, url, model]);

  onProgress?.('✓ Checking cache...');
  const cached = await getCachedParse(cacheKey);
  if (cached) return cached;

  const regexData = parseWithRegex(cleanedText, sourceHint);
  const warnings: string[] = [];
  let failed = false;

  // Signature: starter code, then the paste itself, then AI.
  let metadata = parseSignature(starterCode) ?? parseSignature(cleanedText);
  if (!metadata) {
    onProgress?.('⏳ Parsing method signature (AI)...');
    try {
      const { system, user } = buildMethodSignaturePrompt(
        starterCode ? `${cleanedText}\n\n${starterCode}` : cleanedText,
      );
      const sig = JSON.parse(await aiService.generateJson(system, user));
      if (sig?.methodName) {
        metadata = {
          className: sig.className || 'Solution',
          methodName: sig.methodName,
          returnType: sig.returnType || 'void',
          parameters: Array.isArray(sig.parameters) ? sig.parameters : [],
          isStatic: false,
        };
      }
    } catch (err: any) {
      failed = true;
      warnings.push(`Method signature AI parsing failed: ${err.message}`);
    }
  }

  const examples: ParsedExample[] = [];
  for (const [i, ex] of regexData.examples.entries()) {
    const example: ParsedExample = { input: ex.input, expectedOutput: ex.output, explanation: ex.explanation };
    if (metadata) {
      let structured: { input: Record<string, unknown>; expected: unknown } | undefined =
        structureExample(ex.input, ex.output, metadata);
      if (!structured) {
        onProgress?.(`⏳ Parsing example ${i + 1} (AI)...`);
        try {
          structured = await structureWithAI(metadata, `Input:\n${ex.input}\nOutput:\n${ex.output}`);
        } catch (err: any) {
          failed = true;
          warnings.push(`Example ${i + 1} parsing failed: ${err.message}`);
        }
      }
      if (structured) {
        example.structuredInput = structured.input;
        example.structuredExpected = structured.expected;
      }
    }
    examples.push(example);
  }

  const result: ParsedProblem = {
    title: regexData.title || 'Untitled Problem',
    difficulty: regexData.difficulty || 'unknown',
    source: regexData.source || 'Custom',
    statement: rawText.trim(),
    constraints: regexData.constraints,
    examples,
    mode: metadata ? 'interview' : 'competitive',
    metadata,
    confidence: calculateConfidence(regexData, examples, metadata),
    parserVersion: PARSER_VERSION,
    warnings,
  };

  // Never cache a failed or example-less parse.
  if (!failed && examples.length > 0) await setCachedParse(cacheKey, result);
  onProgress?.('✓ Ready');
  return result;
}

async function structureWithAI(metadata: ProblemMetadata, rawExample: string) {
  const attempt = (raw: string) => {
    const json = JSON.parse(raw);
    validateSemanticExample(json);
    const input: Record<string, unknown> = {};
    for (const p of metadata.parameters) {
      input[p.name] = normalizeByJavaType(json.inputs[p.name], p.type);
      if (input[p.name] === undefined) throw new Error(`Missing parameter "${p.name}"`);
    }
    const expected = normalizeByJavaType(json.expectedOutput, metadata.returnType);
    // Custom types cannot be checked, known ones must match.
    if (/^(int|long|double|boolean|char|String)(\[\])*$/.test(metadata.returnType) && !matchesType(expected, metadata.returnType)) {
      throw new Error('expectedOutput has the wrong type');
    }
    return { input, expected };
  };

  const { system, user } = buildSemanticExamplePrompt(metadata, rawExample);
  const raw = await aiService.generateJson(system, user);
  try {
    return attempt(raw);
  } catch (err: any) {
    const repair = buildRepairPrompt(raw, err.message, 'semanticExample');
    return attempt(await aiService.generateJson(repair.system, repair.user));
  }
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
