# Codexa UI/UX Specification (v1)

## Design Philosophy

Codexa is **not** a flashy dashboard or another CRUD application.

The design should feel like a professional desktop IDE inspired by:

* Cursor
* ChatGPT Desktop
* VS Code
* GitHub Desktop
* Linear

### Design Principles

* Developer First
* Minimal
* Functional
* Keyboard Friendly
* Information Dense
* No unnecessary gradients
* No oversized cards
* Dark theme by default

---

# Color Palette

## Theme

**Black & Gray (Cursor / ChatGPT Inspired)**

| Element          | Color   |
| ---------------- | ------- |
| Background       | #0B0B0C |
| Sidebar          | #111214 |
| Surface          | #17181A |
| Elevated Surface | #1F2023 |
| Border           | #2A2C31 |
| Primary Text     | #F2F2F2 |
| Secondary Text   | #A1A1AA |
| Muted Text       | #71717A |

Status Colors

* Success → Green
* Warning → Orange
* Error → Red

Accent colors should be minimal and only used for primary actions.

---

# Typography

UI Font

Inter

Code Font

JetBrains Mono

---

# Sidebar

Collapsible.

Expanded

* Codexa Logo
* Tagline
* Start Offline Session
* Library
* Favorites
* Recent
* Notes
* Preferences

Bottom Section

Recent Sessions

Example

* Two Sum
* Merge Intervals
* LRU Cache
* Binary Tree Inorder Traversal

Collapsed mode shows icons only.

---

# Screen 1 — Library

This is the application's landing page.

The app opens directly into Library.

No splash dashboard.

## Header

Search Bar

```
Search Problems...
```

Right side

```
+ Start Offline Session
```

---

## Filters

Difficulty

* All
* Easy
* Medium
* Hard

Source

* All
* LeetCode
* GFG
* Codeforces
* AtCoder

Language

* Java
* Python
* C++
* Go

---

## Problem List

Developer-style list instead of large cards.

Each row contains

* Problem Name
* Difficulty
* Language
* Status
* Last Opened
* Source

Example

```
Two Sum

Easy

Java

Solved

Yesterday

LeetCode
```

Clicking a row opens the workspace.

---

## Empty State

```
No Offline Sessions Yet

Practice anywhere by creating your first offline session.

[ Start Offline Session ]
```

---

# Screen 2 — Start Offline Session

Purpose

Create a new offline coding session.

Large paste area.

Placeholder

```
Paste the entire problem page here.

(LeetCode, GFG, Codeforces, AtCoder...)
```

Below

Source URL (Optional)

```
https://leetcode.com/problems/two-sum/
```

Helper Text

```
Tip:
Open the problem page,
Ctrl + A
Ctrl + C
Paste here.
```

Buttons

Secondary

```
Save for Later
```

Primary

```
Start Offline Session
```

Behavior

Save for Later

* Parse
* Save
* Return to Library

Start Offline Session

* Parse
* Save
* Open Workspace

---

# Screen 3 — Problem Workspace

This is the core screen of Codexa.

Users spend most of their time here.

Layout

```
Problem Statement

↓

Monaco Editor

↓

Bottom Panel
```

Bottom Panel contains tabs.

* Test Cases
* Output
* AI Review
* Notes

---

## Top Navigation

Back

Problem Name

Difficulty Badge

Source Platform

Actions

* Run
* AI Review
* Copy Solution
* Open Original

---

## Problem Statement

Collapsible.

Contains

* Description
* Constraints
* Examples

Can be collapsed to maximize editor space.

---

## Monaco Editor

Features

* Syntax Highlighting
* Auto Save
* Multiple Languages
* Keyboard Shortcuts
* Line Numbers
* Dark Theme

---

## Bottom Panel

### Test Cases

* Sample Test Cases
* Custom Test Cases
* Add New Test Case

---

### Output

Displays

* User Output
* Expected Output
* Runtime
* Memory
* Pass/Fail

---

### AI Review

Available only when internet is available.

Displays

* Correctness
* Complexity
* Suggestions
* Better Approach
* Related Problems

Future Feature

Generate Interview Notes

---

### Notes

Markdown editor.

Users can maintain their own notes.

---

# Screen 4 — Preferences

Minimal.

No unnecessary settings.

## Appearance

* Theme
* Font Size
* Editor Font

## Editor

* Auto Save
* Word Wrap
* Line Numbers
* Minimap
* Tab Size

## Offline Judge

Java Path

Future

* Python
* C++
* Go

## AI

Gemini API Key

## Storage

* Export Backup
* Import Backup
* Database Location

## About

* Version
* GitHub
* License

---

# Navigation Flow

```
Library

↓

Start Offline Session

↓

Problem Workspace

↓

AI Review

↓

Copy Solution

↓

Open Original

↓

Submit
```

---

# Keyboard Shortcuts (Future)

Ctrl + Enter

Run Code

Ctrl + Shift + Enter

AI Review

Ctrl + K

Command Palette

Ctrl + S

Manual Save

---

# UI Rules

* No colorful gradients
* Black and gray theme
* Minimal animations
* Sidebar always accessible
* Dense information layout
* Primary button used only once per screen
* Secondary actions use outlined buttons
* No unnecessary popups
* Use resizable panels where possible

---

# Version 1 Scope

Included

* Library
* Start Offline Session
* Workspace
* Preferences
* Offline Judge
* AI Review
* AI Summary
* Copy Solution

Excluded

* Authentication
* Cloud Sync
* Browser Extension
* Mobile App
* Analytics
* Team Collaboration

---

# Design Goal

When a developer opens Codexa for the first time, it should feel familiar—like a lightweight IDE built specifically for coding interview practice, rather than a coding platform or a generic dashboard.

The interface should prioritize focus, speed, and usability over visual effects, enabling developers to practice offline with minimal distractions.
