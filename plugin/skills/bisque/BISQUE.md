# Bisque - Agent Memory Layer

**What:** Persistent context management for AI agents using PARA methodology
**How:** You classify and organize. Bisque stores the data.

---

## Workspace Structure

```
0-Inbox/          -> New captures (unorganized)
1-Projects/       -> Active work with deadlines
2-Areas/          -> Ongoing responsibilities
3-Resources/      -> Reference material
4-Archive/        -> Completed/inactive items
```

## Knowledge Hierarchy

The workspace and each project should maintain navigation files in both markdown and machine-readable form.

### Workspace-level

```
BISQUE.md                 <- Workspace rules and Bisque operating model
WORKSPACE_CONTEXT_MAP.md  <- Human-readable workspace map + glossary
WORKSPACE_CONTEXT_MAP.json<- Machine-readable workspace map
```

### Project-level

```
AGENTS.md                  <- Load first (project summary, status, pointers)
CONTEXT_MAP.md            <- Human-readable project map + glossary
CONTEXT_MAP.json          <- Machine-readable project map
├── frontmind/            <- Lean summaries per workstream (~500 words each)
└── backmind/             <- Full context, research, meeting notes
```

- **WORKSPACE_CONTEXT_MAP.md/json** describe the PARA structure, major context files, and where project context lives.
- **AGENTS.md** is the project entry point. Load it when starting work on a project.
- **CONTEXT_MAP.md/json** explain where project context files live and provide a running glossary of the project structure.
- **Frontmind** files provide deeper summaries per workstream. Pull for the current topic.
- **Backmind** files store full context. Pull on demand when deeper detail is needed.

See `references/frontmind-backmind.md` for templates and lifecycle operations.

## PARA Quick Reference

**Project:** Time-bound goal with clear completion. Has a deadline or milestone. Active work happening now. Example: `1-Projects/Q2-Product-Launch/`

**Area:** Ongoing responsibility without an end date. Recurring work or maintenance. No clear "done" state. Example: `2-Areas/Team-Management/`

**Resource:** Reference material for future use. Not currently actionable. Topic-based organization. Example: `3-Resources/Design-Patterns/`

**Archive:** Completed or no longer relevant. Past projects, outdated information. Example: `4-Archive/2026/Projects/Q1-Launch/`

See `references/para-classification.md` for the full decision tree and edge cases.

## Key Rules

1. **Never auto-create projects** -- use existing folders or ask the user first
2. **Fetch structure first** -- run `bisque workspace structure` before organizing
3. **One document, one location** -- use `bisque link` for cross-references, not duplicates
4. **Inbox for uncertain** -- when classification is unclear, leave in Inbox
5. **Self-contained tasks** -- task content includes everything needed to execute

## Current Workspace State

Fetch dynamically at session start -- never hardcode:

```bash
bisque workspace structure
bisque manifest
```
