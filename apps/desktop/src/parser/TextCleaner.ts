/**
 * Cleans pasted plain text for parsing. Only whole lines are ever removed:
 * the input is not HTML, and <, >, {} are part of the problem.
 */
const UI_LINE_RE = /^(sign ?in|sign ?up|log ?in|register|cookie policy|privacy policy|dark mode|light mode)$/i;
const FOOTER_RE = /^(related problems|discussion( \(\d+\))?|editorial|comments( \(\d+\))?|solutions|accepted|submissions|seen this question in a real interview before\?.*)$/i;

export function cleanProblemText(rawText: string): string {
  const kept: string[] = [];
  let seenExample = false;
  for (const line of rawText.replace(/\r\n?/g, '\n').split('\n')) {
    const t = line.trim();
    if (seenExample && FOOTER_RE.test(t)) break;
    if (UI_LINE_RE.test(t)) continue;
    if (/^(sample )?(example|input)\b/i.test(t)) seenExample = true;
    kept.push(line);
  }
  return kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
