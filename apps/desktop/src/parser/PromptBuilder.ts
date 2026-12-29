import type { ProblemMetadata } from './types.js';

export function buildMethodSignaturePrompt(rawProblem: string): { system: string; user: string } {
const system = `You are a highly capable competitive programming problem parser.
Your ONLY task is to extract the method signature into a strictly formatted JSON object.
Do not extract examples. Do not explain the algorithm.

CRITICAL RULES:
1. You MUST preserve the EXACT Java types from the problem description's official Java snippet.
2. DO NOT convert Java arrays into Collections.
   - e.g., int[][] MUST remain int[][] (never convert to List<List<Integer>>)
   - e.g., char[][] MUST remain char[][]
   - e.g., int[] MUST remain int[]
   - e.g., String[] MUST remain String[]
3. Only output List<T> if the original Java signature explicitly uses List.

If the problem does not provide a method signature (e.g. Codeforces competitive programming), return null.

Extract the following fields into JSON:
{
  "className": "Solution",
  "methodName": "",
  "returnType": "",
  "parameters": [
    {
      "name": "",
      "type": ""
    }
  ]
}

Output ONLY valid JSON. Do not include markdown formatting like \`\`\`json.`;

  const user = `Extract the method signature from this problem:\n\n${rawProblem}`;

  return { system, user };
}

export function buildSemanticExamplePrompt(metadata: ProblemMetadata, rawExample: string): { system: string; user: string } {
  const system = `You are a highly capable competitive programming problem parser.
Your task is to convert a raw example into a structured JSON object.

You are given a Java method signature and ONE example.
You must return ONLY semantic JSON. Never format stdin. Never flatten arrays.

CRITICAL: For arrays, lists, and trees (e.g. [1, 2, 3]), output actual JSON arrays, NOT strings. Do NOT wrap arrays in quotes.

Example Output format:
{
  "inputs": {
    "parameterName1": value1,
    "parameterName2": value2
  },
  "expectedOutput": value
}

Output ONLY valid JSON. Do not include markdown formatting like \`\`\`json.`;

  let user = `Method Signature:\n`;
  user += `${metadata.returnType} ${metadata.methodName}(${metadata.parameters.map(p => `${p.type} ${p.name}`).join(', ')})\n\n`;
  user += `Example:\n${rawExample}`;

  return { system, user };
}

export function buildRepairPrompt(failedJson: string, errorMessage: string, target: 'methodSignature' | 'semanticExample'): { system: string; user: string } {
  const system = `You are an expert JSON repair tool. You must fix the malformed JSON to be strictly valid. 
Do not explain the fix. Output ONLY valid JSON matching the provided schema.`;

  let user = `The following JSON is malformed or failed validation:
${errorMessage}

JSON:
${failedJson}
`;

  if (target === 'methodSignature') {
    user += `\nExtract ONLY the methodSignature object matching the schema:
{
  "className": "Solution",
  "methodName": "",
  "returnType": "",
  "parameters": [ { "name": "", "type": "" } ]
}
Return the repaired JSON object without any markdown formatting.`;
  } else {
    user += `\nExtract ONLY the example matching the schema:
{
  "inputs": { "paramName": value },
  "expectedOutput": value
}
Return the repaired JSON object without any markdown formatting.`;
  }

  return { system, user };
}
