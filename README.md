# Codexa

An offline-first desktop workspace for practising coding interview problems. Paste a problem, solve it in Java, run it against test cases on your own machine, and submit on the original platform later.

[![CI](https://github.com/tavleen2008/codexa/actions/workflows/ci.yml/badge.svg)](https://github.com/tavleen2008/codexa/actions/workflows/ci.yml)

> **Status:** early version (v0.1.0). Java only.
<img width="1426" height="893" alt="image" src="https://github.com/user-attachments/assets/cf1947e5-24b6-4d0f-9e30-3433574f4a5e" />


## Features

- **Problem import:** paste a statement; title, difficulty, constraints and examples are extracted without AI in most cases
- **Function mode** (LeetCode/GFG style): paste the Java starter code and Codexa generates the driver
- **Stdin mode** (Codeforces/AtCoder style): write a full program such as `public class Main`
- **Local Java judge:** arrays, lists, strings, trees, linked lists, `ListNode[]`, `void` methods and LCA-style `root, p, q`; 5-second time limit
- **Library:** saved problems, favorites and notes in SQLite, with a Monaco editor and auto-save
- **Optional local AI:** short code review and revision notes from your own model

## How it works

1. The pasted text is parsed with regular expressions. The method signature comes from the starter code. A local LLM is only a fallback for examples that cannot be converted.
2. In Function mode, Codexa generates a `Runner.java` that builds the arguments and calls your `Solution`.
3. `javac` and `java` run in a temporary folder.
4. The result is printed as JSON and compared with the expected value by type. Your own debug prints are kept separate.

## System architecture

```mermaid
flowchart TB
    subgraph Renderer["Renderer process (React)"]
        UI["Pages and Monaco editor"]
        Parser["Problem parser"]
        Review["AI review service"]
    end

    Bridge["Preload bridge (window.codexa)"]

    subgraph Main["Electron main process"]
        IPC["IPC handlers"]
        Services["Problem, session, notes and test case services"]
        Judge["Java judge"]
    end

    DB[("SQLite via Drizzle")]
    JDK["javac / java child processes"]
    LLM["Local LLM server (optional)"]

    UI --> Parser
    UI --> Review
    UI --> Bridge
    Parser --> Bridge
    Parser -- HTTP --> LLM
    Review -- HTTP --> LLM
    Bridge -- IPC --> IPC
    IPC --> Services
    IPC --> Judge
    Services --> DB
    Judge --> DB
    Judge --> JDK
```

The UI, parser and AI review run in the renderer. Database access and code execution stay in the main process and are reached only through the preload bridge. Context isolation is on and Node integration is off.

## Tech stack

Electron, React, TypeScript, Vite, Tailwind CSS, Monaco, SQLite (better-sqlite3) and Drizzle ORM.

## Getting started

### Requirements

- Node.js 22
- pnpm 9
- JDK 21 (the version used in CI), with `java` and `javac` on your `PATH`

### Run in development

```bash
git clone https://github.com/tavleen2008/codexa.git
cd codexa
pnpm install
cd apps/desktop
npx @electron/rebuild -f -w better-sqlite3
cd ../..
pnpm dev
```

The @electron/rebuild step is required: it builds better-sqlite3 for Electron's Node version. Without it the app fails on start.

### Try it

1. Start a new session, keep **Function** mode selected and paste:

   ```text
   Valid Parentheses
   Example 1:
   Input: s = "()[]{}"
   Output: true
   ```

2. In **Starter Code**, paste `public boolean isValid(String s) {}`.
3. Write a solution and press **Run**.

### AI setup (optional)

AI is off by default. Start an OpenAI-compatible server (llama-server, Ollama or LM Studio), then open **Preferences → AI Features**, enable it and press **Test Connection**. No cloud API key is needed. On a CPU-only laptop a review can take a minute or more.

### Tests

```bash
cd apps/desktop
npm test
```

The tests cover parsing, judge output and the AI client; some compile and run real Java. GitHub Actions runs tests, type checks and the renderer build on every push.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl/Cmd + S` | Save |
| `Ctrl/Cmd + Enter` | Run code |

## Project structure

```text
apps/desktop/
├── electron/       # main process, IPC, preload
└── src/
    ├── database/   # schema and migrations
    ├── parser/     # problem parsing
    ├── review/     # AI review pipeline
    ├── services/   # storage and Java judge
    ├── pages/
    └── components/
```

## Known limitations

- Only Java is supported.
- Code runs directly on your machine without a sandbox or memory limit. Run only code you trust.
- Custom node types (Clone Graph, random pointer lists) are not supported.
- For in-place problems that return a count, only the returned value is checked, not the array.
- Very large `long` values inside arrays can lose precision.
- Sample tables with multi-line input and output may need manual editing.

## Planned

- Output and memory limits
- Packaged releases
- More languages

## License

MIT. See [LICENSE](LICENSE).
