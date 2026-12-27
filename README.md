# Codexa

An offline-first desktop workspace for practising coding interview problems. Paste a problem, solve it in Java, run it against test cases on your own machine, and submit on the original platform later.

> **Status:** early development (v0.1.0). Parsing has known bugs and there are no automated tests yet.

## Features

- **Problem import:** paste a problem statement; title, difficulty, constraints, examples and method signature are extracted
- **Two run modes:** method-based (LeetCode style, with a generated Java driver) and stdin/stdout
- **Local Java judge:** run one test case or all of them, with a 5-second time limit
- **Editor:** Monaco editor with auto-save
- **Library:** saved problems and favorites, stored in SQLite
- **Notes** for each session
- **AI review:** feedback on your code from a local LLM server
- Copy your solution and open the original problem link

## How it works

1. The pasted text is cleaned and parsed with regular expressions and, when available, a local LLM.
2. For method-based problems, Codexa generates a `Runner.java` that calls your `Solution` class.
3. `javac` and `java` run in a temporary folder.
4. The output is compared with the expected value according to its type.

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

- Node.js
- pnpm 9
- A JDK, with `java` and `javac` on your `PATH`
- Optional: a local OpenAI-compatible LLM server, such as `llama-server`

### Run in development

```bash
git clone https://github.com/tavleen2008/codexa.git
cd codexa
pnpm install
pnpm dev
```

If `better-sqlite3` fails with a Node module version error, rebuild it for Electron with `@electron/rebuild`.

### AI setup (optional)

Codexa sends requests to `http://127.0.0.1:8080/v1/chat/completions` using the model name `qwen`. Start a compatible server there to use AI parsing and review. No cloud API key is needed.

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
- The Preferences screen (Java path, API key) is not connected yet.
- Some pasted text, especially with `<`, `>` or `{}`, can be damaged during cleanup.

## Planned

- Parser fixes and judge tests
- Output and memory limits
- Packaged releases
- Browser extension for one-click import
- More languages

## License

Not decided yet.
