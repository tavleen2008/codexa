# Codexa Architecture

## High-Level Architecture

Codexa follows an **offline-first architecture** where all core functionality works without an internet connection. Cloud services and AI features are optional enhancements that become available once connectivity is restored.

```text
                    ┌──────────────────────────────┐
                    │      Coding Platforms        │
                    │ LeetCode • GFG • Codeforces │
                    └──────────────┬───────────────┘
                                   │
                         Import Problem (Manual / Extension)
                                   │
                                   ▼
                    ┌──────────────────────────────┐
                    │           Codexa             │
                    │    Electron Desktop App      │
                    └──────────────────────────────┘
                     │            │              │
                     ▼            ▼              ▼
               Monaco Editor   SQLite DB   Offline Judge
                     │            │              │
                     └──────┬─────┴──────────────┘
                            │
                     Auto Save & Local Storage
                            │
                     Internet Available?
                     ┌─────────┴─────────┐
                     │                   │
                    No                  Yes
                     │                   │
              Continue Offline     AI Review
                                  AI Summary
                                  Open Original
                                  Copy Solution
```

---

# System Components

## 1. Desktop Application

Technology

* Electron
* React
* TypeScript

Responsibilities

* Render UI
* Open problems
* Code editor
* Notes
* Test case management
* Auto-save
* AI integration
* Problem management

---

## 2. Monaco Editor

Responsibilities

* Code editing
* Syntax highlighting
* Auto-complete
* Multiple language support
* Auto-save
* Keyboard shortcuts

---

## 3. SQLite Database

Acts as the local source of truth.

Stores:

* Problems
* Code
* Notes
* Test cases
* AI summaries
* Application settings

The application should continue functioning even when there is no internet connection.

---

## 4. Offline Judge

Responsible for:

* Compiling code
* Executing solutions
* Running sample test cases
* Running custom test cases
* Comparing expected and actual outputs
* Returning runtime information
* Displaying pass/fail results

Initially supports:

* Java

Future versions:

* C++
* Python
* JavaScript
* Go

---

## 5. AI Service

Available only when internet connectivity exists.

Responsibilities

* Review code
* Explain approach
* Suggest optimizations
* Analyze complexity
* Generate interview notes
* Generate solution summaries

AI responses are cached locally for future offline access.

---

## 6. Problem Import

### MVP

Manual import.

Users provide:

* Problem title
* Statement
* Constraints
* Examples
* Starter code
* Original URL

### Future

Browser extension.

The extension captures problem information from supported websites and sends it directly to Codexa.

---

# Data Flow

## Import

```text
User

↓

Import Problem

↓

SQLite

↓

Problem Library
```

---

## Offline Practice

```text
Problem

↓

Monaco Editor

↓

Auto Save

↓

SQLite

↓

Offline Judge

↓

Result
```

---

## AI Review

```text
Internet Available

↓

Review Request

↓

LLM API

↓

Feedback

↓

SQLite
```

---

## Submission Workflow

```text
Problem Solved

↓

Copy Solution

↓

Open Original Problem

↓

Paste

↓

Submit
```

Codexa does not submit solutions directly. The original coding platform remains responsible for evaluation and official submission.

---

# Database Overview

## Problems

* id
* title
* statement
* constraints
* difficulty
* tags
* source
* sourceUrl
* createdAt

---

## Solutions

* id
* problemId
* language
* code
* updatedAt

---

## Test Cases

* id
* problemId
* input
* expectedOutput
* isCustom

---

## Notes

* id
* problemId
* markdown

---

## AI Reviews

* id
* problemId
* review
* summary
* createdAt

---

# Folder Structure

```text
codexa/

apps/
│
├── desktop/
│   ├── electron/
│   ├── src/
│   ├── components/
│   ├── pages/
│   ├── hooks/
│   ├── services/
│   └── database/
│
├── backend/          (Future)
│
└── extension/        (Future)

packages/
│
├── shared-types/
└── ui/

docs/
│
├── PRD.md
├── ARCHITECTURE.md
├── ROADMAP.md
└── TASKS.md
```

---

# Design Principles

* Offline-first by default.
* Local data is the primary source of truth.
* AI enhances learning but is never required to use the application.
* Platform-independent architecture that can support multiple coding platforms.
* Modular design so new import methods, programming languages, and AI providers can be added without major architectural changes.

---

# Future Architecture

Future releases may introduce:

* Browser extension for one-click imports.
* Cloud synchronization across devices.
* User authentication.
* Multi-language offline execution.
* Plugin architecture.
* Mobile companion application.
* Official platform integrations where supported.

The MVP intentionally avoids unnecessary backend complexity and focuses on delivering a reliable offline coding experience.
