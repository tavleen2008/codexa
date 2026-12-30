/** Name of the class to compile and run in Stdin mode. */
export function mainClassName(code: string): string {
  const bare = code.replace(/\/\/.*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])+'/g, ' ');
  const publicClass = /\bpublic\s+(?:(?:final|abstract)\s+)?class\s+(\w+)/.exec(bare);
  if (publicClass) return publicClass[1];
  // Otherwise the last class declared before main().
  const main = bare.search(/\bstatic\s+(?:public\s+)?void\s+main\b/);
  const classes = [...bare.slice(0, main === -1 ? 0 : main).matchAll(/\bclass\s+(\w+)/g)];
  return classes.at(-1)?.[1] ?? 'Solution';
}
