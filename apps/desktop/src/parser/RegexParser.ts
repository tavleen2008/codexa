import { detectPlatform } from './index.js';
import type { Difficulty } from './types.js';

export interface RegexParsedData {
  title: string | null;
  difficulty: Difficulty | null;
  constraints: string[];
  examples: Array<{ input: string; output: string; explanation: string }>;
  source: string;
}

export function parseWithRegex(rawText: string, sourceHint = ''): RegexParsedData {
  return {
    title: extractTitle(rawText),
    difficulty: extractDifficulty(rawText),
    constraints: extractConstraints(rawText),
    examples: extractExamples(rawText),
    source: detectPlatform(rawText, sourceHint),
  };
}

function extractTitle(text: string): string | null {
  // Common LeetCode pattern: "1. Two Sum"
  const leetcodeMatch = text.match(/^\s*\d+\.\s+(.+)$/m);
  if (leetcodeMatch) return leetcodeMatch[1].trim();

  // Try to find the first non-empty line before "Easy", "Medium", "Hard"
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length > 0) {
    // If the first line is very short or looks like a typical title, grab it
    if (lines[0].length < 100 && !/^(easy|medium|hard)$/i.test(lines[0])) {
      return lines[0];
    }
  }

  return null;
}

function extractDifficulty(text: string): Difficulty | null {
  // Match difficulty usually near the top of the problem statement
  const topText = text.slice(0, 2000);
  const match = topText.match(/\b(easy|medium|hard)\b/i);
  if (match) {
    return match[1].toLowerCase() as Difficulty;
  }
  return null;
}

function extractConstraints(text: string): string[] {
  // Look for "Constraints:" and extract bullet points after it
  const match = text.match(/Constraints:\s*([\s\S]*?)(?:(?:\n\s*\n)|$)/i);
  if (!match) return [];

  const block = match[1];
  // Split by common list markers (- or *) or newlines
  const constraints = block
    .split(/\n+/)
    .map(line => line.replace(/^[\s\-\*•]+/, '').trim())
    .filter(line => line.length > 0);

  return constraints;
}

function extractExamples(text: string): Array<{ input: string; output: string; explanation: string }> {
  const examples: Array<{ input: string; output: string; explanation: string }> = [];
  
  // A generic matcher for "Input: ... Output: ... Explanation: ..."
  // This is a naive regex and serves primarily as a fallback or for simple validation.
  const exampleRegex = /Input:\s*(.*?)\s*Output:\s*(.*?)\s*(?:Explanation:\s*(.*?))?(?=(?:\n\s*Example \d+:|\n\s*Constraints:|$))/gis;

  let match;
  while ((match = exampleRegex.exec(text)) !== null) {
    examples.push({
      input: match[1]?.trim() || '',
      output: match[2]?.trim() || '',
      explanation: match[3]?.trim() || '',
    });
  }

  return examples;
}
