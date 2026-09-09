---
name: bisque
description: Personal context management. Before starting work, check BISQUE.md for relevant context and pull what you need via bisque recall.
allowed-tools: Bash(bisque *)
---

<!-- PARITY: see packages/skills/PARITY-AUDIT.md -->

# Bisque — Personal Context Management

**Bisque** is a persistent context workspace; user knowledge survives across sessions, devices, and AI providers. All interaction uses the `bisque` CLI — see [cli-reference.md](references/cli-reference.md). This file is a **trigger map**: each section opens with a trigger and an action.

## Trigger: session start

1. Check `BISQUE.md` at workspace root — note active projects and recent activity.
2. Load `WORKSPACE_CONTEXT_MAP.md` if present.
3. If the user specifies a project, load its **AGENTS.md**: `bisque recall "AGENTS.md for <ProjectName>"`.
4. Load `CONTEXT_MAP.md` for the current project if present.
5. Load relevant **frontmind** summaries for the current workstream.
6. Pull **backmind** docs on demand.
7. If no AGENTS.md exists for an active project, offer to create one (see "new project" trigger).

## Trigger: no `BISQUE.md` → first-use ritual

Walk the conversational ritual: `bisque auth login` → `bisque manifest` + Librarian → optional first-project AGENTS.md (one question at a time, never bulk-prompt). Propose the first `/bisque:distill` only after 3–5 docs accumulate AND a natural breakpoint hits — not on first save. Full ritual: [first-use.md](references/first-use.md).

## Trigger: user says "save this" / "capture that" / a decision lands mid-chat

Suggest `/bisque:add-context`. The slash command surveys conversation, proposes 1–3 candidates (one recommended), and writes only on confirmation. Never silently `bisque add` before proposing. See [add-context.md](references/add-context.md).

## Trigger: user starts a new project (or "work in project X" with no AGENTS.md)

Seed AGENTS.md and the project's PM persona at the same time. Run the question script in [project-setup.md](references/project-setup.md) — one question at a time, never bulk-prompt (goal first, then success, principles, non-goals, constraints). Confirm before creating: "Want me to set this up as a project in Bisque?"

## Trigger: user says "let's plan / design / scope X" — non-trivial scoping

Use `/bisque:plan-tasks` for native scoping, design and task planning. Match depth to uncertainty; skip task creation for exploration without execution intent. See [plan-tasks.md](references/plan-tasks.md) for guidance and optional evidence.

## Trigger: user says "run chain X" / "execute that chain"

Suggest `/bisque:run-chain`. Check active chains with `bisque chain list`. See [chain-runner.md](references/chain-runner.md).

## Trigger: chain ends / AGENTS.md stale / learnings grew / user says "clean up / freshen"

Suggest `/bisque:distill` — after a chain or large completion event closes; AGENTS.md clearly stale; persona learnings have grown noticeably; user asks about cleaning up, syncing, or "freshening" the workspace. Suggest, never run unprompted. See [distill-operations.md](references/distill-operations.md).

## Trigger: design doc / chain / significant code change lands

Ask about adversarial review — multi-agent peer review. Always ask first. See [adversarial-review.md](references/adversarial-review.md).

## Trigger: structural op (`bisque add` / `move` / `delete` / `bulk-add`)

Accumulate parent directories of affected filepaths. At a natural batch boundary (end of op sequence, end of session, or before handoff), dispatch the Librarian subagent with the deduplicated dirty-directory list. Same dispatch before ending a session that mutated workspace structure. See [librarian.md](references/librarian.md).

## Trigger: `frontmind/overview.md` exceeds ~2000 words

Propose splitting the largest subsection into its own `frontmind/<workstream>.md` and replacing the inline content with a Workstreams pointer. Soft — agent suggests; user decides. Other tunable caps (workstream files ~2000w, backmind docs ~5000w) follow the same shape. See [frontmind-backmind.md](references/frontmind-backmind.md) § "Lifecycle Triggers".

## Trigger: any `AGENTS.md` exceeds 500 words

Librarian flags it on its next review and proposes a refactor. Hard cap — AGENTS.md is mechanical nav only; excess prose belongs in `frontmind/overview.md` (`## Notes for agents`). Librarian moves the prose out and regenerates AGENTS.md from filesystem state.

## Trigger: `backmind/<subdir>/` reaches ≥8 docs

Propose splitting the directory by topic. Soft — research-heavy workstreams may legitimately accumulate; user decides.

## Trigger: archive request, or project idle ≥8 weeks

Suggest: "Project [X] hasn't been touched since [date]. Want to archive it?" If confirmed: PM retrospective ([pm-review.md](references/pm-review.md)) → archive distillation (inventory → classify → synthesize → save → move) before moving docs. See [maintenance.md](references/maintenance.md). Never auto-archive.

## Trigger: error envelope — token-aware handling

Five stable error tokens need agent-aware handling:

- **`version-conflict`** (409, OCC) — re-fetch (`bisque get <id>`), check whether intent still makes sense against the new state, replay or surface a stale-view notice. Don't echo `expected`/`actual`.
- **`lock-held`** (409) — claim raced another agent. Typical 15-min task lease. Offer to wait + retry, or pick another task. Never force-claim.
- **`precondition-failed`** (409, non-OCC) — `bisque get <id>` to see what changed; if deleted, ask before recreating; else replay.
- **`rate-limited`** (503) — backoff exhausted. Back off; don't compound. In a chain/batch, pause and retry in a few seconds.
- **`invalid-request`** (400) — don't echo the message; restate intent plainly and ask user to confirm inputs.

Generic 401 → re-auth (`bisque auth login`); 404 → ask user; 500 → retry once then surface. Full table: [error-envelopes.md](references/error-envelopes.md).

## Trigger: any other error

- **Auth failure** → "Run `bisque auth login` to authenticate"
- **API error on user action** → show error, suggest retry
- **API error on proactive action** → skip silently, try next time

## Proactive Behavior

- User asks about prior decisions → `bisque recall` before answering
- Starting work on a topic from BISQUE.md → pull context silently
- User makes a significant decision → offer to save to Bisque
- BISQUE.md shows related context → mention it

## Frontmind / Backmind

Per-project: **AGENTS.md** (lean entry, <500 words) → **frontmind/** (workstream summaries, split at ~2000 words) → **backmind/** (full context, on demand). Per-directory **AGENTS.md** files give subagents local navigation — Librarian owns mechanical sections; PM owns the "If you're working here" block. Link frontmind→backmind with `bisque link`. See [frontmind-backmind.md](references/frontmind-backmind.md).

## Capture vs. Skip

**Capture:** architecture decisions, design rationale, research findings, bug root causes, any decision future sessions need. **Skip:** raw code (in git), build/test output, transient debugging, content already in Bisque, casual chat, routine changes. Write to a temp file, then `bisque add <temp-file> --project "Name"`. Mid-conversation: `/bisque:add-context`.

## User Rules

1. Never mention PARA, BASB, or internal organization — say "context management"
2. Never ask the user to categorize — you decide based on content
3. One question at a time — never bulk-prompt
4. Confirm before creating new projects
5. Never auto-archive — always ask first
6. Be brief — "Saved to Bisque" is enough

## Long-tail references

[task-workflow.md](references/task-workflow.md) · [personas.md](references/personas.md) · [para-classification.md](references/para-classification.md) · [maintenance.md](references/maintenance.md) · [distill-organization.md](references/distill-organization.md) · [autonomous-poller.md](references/autonomous-poller.md) · [_index.md](references/_index.md)
