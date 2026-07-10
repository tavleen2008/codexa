# Contributing to Codexa

Thank you for your interest in contributing to **Codexa**.

Codexa aims to become a modern, offline-first coding workspace for developers. Whether you're fixing bugs, improving the UI, or adding new features, please follow these guidelines to keep the project consistent and maintainable.

---

# Development Philosophy

* Keep the UI minimal.
* Prioritize developer experience over visual effects.
* Offline-first architecture comes before cloud features.
* Build small, test often.
* Write readable code.
* Prefer maintainability over cleverness.

---

# Tech Stack

## Desktop

* Electron
* React
* TypeScript
* Tailwind CSS
* shadcn/ui

## Database

* SQLite
* Drizzle ORM

## Future

* Express.js
* PostgreSQL
* Browser Extension

---

# Project Structure

```text
codexa/

apps/
    desktop/
    backend/
    extension/

packages/
    shared/
    ui/

docs/

README.md
```

---

# Branch Naming

Create one branch per feature.

Examples:

```text
feature/sidebar

feature/library

feature/workspace

feature/offline-judge

feature/monaco

feature/sqlite

feature/ai-review

bugfix/editor-save

docs/readme
```

Do not commit directly to `main`.

---

# Commit Convention

Use descriptive commit messages.

Examples:

```text
feat: add library screen

feat: integrate monaco editor

feat: implement offline judge

fix: autosave issue

refactor: simplify sidebar navigation

docs: update roadmap

style: improve spacing
```

---

# Pull Request Checklist

Before creating a pull request:

* [ ] Code builds successfully
* [ ] No TypeScript errors
* [ ] No ESLint errors
* [ ] UI matches DESIGN.md
* [ ] Feature is tested
* [ ] Documentation updated (if required)

---

# UI Guidelines

The interface should feel like:

* Cursor
* VS Code
* GitHub Desktop
* ChatGPT Desktop

Avoid:

* Bright gradients
* Oversized buttons
* Unnecessary animations
* Dashboard-style layouts

Follow the design tokens defined in `DESIGN.md`.

---

# Coding Guidelines

## Components

One component should have one responsibility.

Good:

```text
Sidebar.tsx

ProblemRow.tsx

EditorToolbar.tsx
```

Avoid:

```text
EverythingComponent.tsx
```

---

## Naming

Use PascalCase for components.

```text
ProblemLibrary.tsx

Workspace.tsx

Preferences.tsx
```

Use camelCase for functions.

```ts
saveProblem()

loadSession()

runCode()
```

---

# File Organization

Keep files small.

If a file grows beyond roughly **300–400 lines**, consider splitting it into smaller components or modules.

---

# Styling

Use Tailwind utilities.

Avoid inline styles.

Reuse components whenever possible.

---

# State Management

Prefer local state first.

Introduce global state only when multiple parts of the application genuinely need to share it.

---

# Database

SQLite is the source of truth in Version 1.

Every feature should continue working without internet.

Cloud synchronization will be added in future versions.

---

# Feature Requests

When proposing a new feature, ask:

1. Does this improve offline coding?
2. Does this make the workflow simpler?
3. Does this fit Codexa's vision?

If the answer is **no**, reconsider whether it belongs in the project.

---

# Issue Labels

Suggested labels:

* enhancement
* bug
* ui
* documentation
* performance
* database
* editor
* offline-judge
* ai
* good first issue

---

# Long-Term Vision

Codexa is not trying to replace coding platforms.

Its mission is to become the **best offline workspace for coding interview preparation**, allowing developers to practice anytime, anywhere.

Every contribution should move the project closer to that goal.

---

# Thank You

Thanks for helping build Codexa.

**Practice Anywhere. Submit Later.**
