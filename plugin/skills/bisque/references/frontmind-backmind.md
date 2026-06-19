# Frontmind / Backmind System

Bisque organizes knowledge with a two-tier split inside each project (frontmind / backmind) wrapped in a **distributed AGENTS.md navigation layer** that covers every directory in the PARA workspace. This document defines how you manage both.

## Overview

```
WORKSPACE_CONTEXT_MAP.md / .json       (global project index, retained)
1-Projects/AGENTS.md                    (thin nav)
1-Projects/BisqueCore/AGENTS.md         (rich entry point — mechanical only)
1-Projects/BisqueCore/frontmind/AGENTS.md
1-Projects/BisqueCore/frontmind/overview.md
1-Projects/BisqueCore/frontmind/status.md
1-Projects/BisqueCore/backmind/AGENTS.md
1-Projects/BisqueCore/backmind/research/AGENTS.md
2-Areas/AGENTS.md
2-Areas/Operations/AGENTS.md
3-Resources/AGENTS.md
4-Archive/AGENTS.md
tasks/AGENTS.md
```

**Frontmind** = what the AI needs right now to work in this project.
**Backmind** = everything else. Full context pulled on demand.

### Mental model

> AGENTS.md tells you *where* things are. `frontmind/` tells you *what's going on*. `backmind/` has the *full story*.

AGENTS.md is **mechanically generated** by `bisque agents refresh` from list-response metadata (titles, paths, summaries, keywords, tags). The CLI is dumb infrastructure — it never calls an LLM. **V1 keeps every section mechanical.** A future **V2** may add LLM-enriched sections (e.g. a curated `## Glossary`) under **preserved-block anchors** using the `<!-- bisque-preserve -->` … `<!-- /bisque-preserve -->` fence convention, matching the existing `<!-- protected -->` precedent in `distill-operations.md`. Hand-edits inside preserved-block anchors survive refreshes; everything outside the fences is regenerated each run. Living state and stable orientation still live in dedicated files under `frontmind/` so dynamic content never sits in entry-point files (see "Frontmind canonical files" below).

---

## AGENTS.md Shape

Every AGENTS.md serves two readers:

1. **Main agent scanning top-down** — walking the PARA tree, deciding where to dive deeper. Wants terse, scannable nav.
2. **Subagent parachuted in cold** — spawned at `1-Projects/BisqueCore/backmind/research/` with no loaded context. Wants a Purpose line, a parent pointer, and enough local signal to know whether this is the right place to work.

A single template serves both:

```markdown
# [Directory Name]

**Purpose:** [one line — what this directory is for]
**Parent:** [pointer up — lineage for a cold subagent]

## What's here
- doc-name.md — one-line description
- other-doc.md — one-line description

## Subdirectories
- frontmind/ — one-line description
- backmind/ — one-line description
```

### V1 section ordering — outline shape

The canonical V1 AGENTS.md is an **outline** of the directory: each file and each subdirectory gets its own `###` heading plus a body block. A loading agent can answer "what's in `<file>`?" or "what's in `<subdir>`?" from the AGENTS.md alone, without descending. Canonical shape:

```markdown
# [Directory Name]

**Purpose:** ...
**Parent:** ...

## What's here

### file-a.md
<body — doc's `summary` field if non-empty; else first-paragraph
extract from doc's `content` (truncated at sentence boundary near
~280 chars with `…`); else `_(no description)_` placeholder>

### file-b.md
<body…>

## Subdirectories

### subdir/
<Purpose line pulled from `subdir/AGENTS.md`'s `**Purpose:**` line;
`_(no purpose set)_` if absent or still the renderer placeholder>

Contents:
- file-1.md
- file-2.md

## Keywords
<!-- bisque-keywords:mechanical -->
- term-a — file-a.md, file-b.md
- term-b — file-b.md

## Notes for agents
<!-- bisque-preserve -->
(hand-edited; preserved verbatim across `bisque agents refresh`)
<!-- /bisque-preserve -->
```

Body source priority for `### file.md` blocks: **`summary` field (curated, wins)** → **first-paragraph extract from `content`** (fallback for un-curated docs — strips YAML frontmatter, skips fenced code blocks, truncates at sentence boundary near 280 chars with `…`) → **`_(no description)_` placeholder** (last resort).

`### subdir/` blocks pull their description from the child `<subdir>/AGENTS.md`'s `**Purpose:**` line. `Contents:` lists only direct children of the subdir (one level), not nested-deeper docs; AGENTS.md itself is excluded.

`## Keywords` is a mechanical alphabetized, deduped union of authored `keywords` + `tags` across in-dir docs, prefixed with the literal sentinel `<!-- bisque-keywords:mechanical -->`. **Each bullet carries file provenance** (`- term — file1.md, file2.md`) so an agent can navigate from keyword back to source. Sub-dir keywords don't leak into parent.

`## Notes for agents` is the optional hand-edit slot — wrap any content inside a `<!-- bisque-preserve -->` … `<!-- /bisque-preserve -->` fence to survive refreshes. Refresh merge logic is symmetric: sections without the sentinel/fence are regenerated wholesale; sections with them are preserved.

### Hand-edit slot template

The `## Notes for agents` block mirrors the same-named section in `frontmind/overview.md` (see line ~138 of this file for the overview-side description). Example:

```markdown
## Notes for agents
<!-- bisque-preserve -->
- Gotchas specific to this directory (naming conventions, scope warnings).
- Domain terms that aren't obvious from filenames.
- Pointers to nearby docs that subagents miss when parachuted in cold.
<!-- /bisque-preserve -->
```

The section is optional; if absent, it's simply not rendered.

### Examples

A thin PARA-root AGENTS.md (`1-Projects/AGENTS.md`):

```markdown
# Projects

**Purpose:** Active projects with a goal and deadline.
**Parent:** workspace root (see WORKSPACE_CONTEXT_MAP.md)

## What's here
(no documents at this level)

## Subdirectories
- BisqueCore/ — AI agent memory layer (primary project)
- API-Launch/ — Public API v1 launch
```

A project-root AGENTS.md (`1-Projects/BisqueCore/AGENTS.md`):

```markdown
# BisqueCore

**Purpose:** Primary project — the AI agent memory layer and shared brain.
**Parent:** 1-Projects/ (see 1-Projects/AGENTS.md)

## What's here
(no documents at this level)

## Subdirectories
- frontmind/ — orientation (overview.md), living state (status.md), workstream summaries
- backmind/ — full research, meetings, architecture
```

A backmind subdirectory AGENTS.md (`1-Projects/BisqueCore/backmind/research/AGENTS.md`):

```markdown
# Research

**Purpose:** Library comparisons, vendor evaluations, and prior-art for BisqueCore.
**Parent:** 1-Projects/BisqueCore/backmind/ (see ../AGENTS.md)

## What's here

### dynamodb-vs-rds.md
Why we picked DynamoDB: cost predictability under low single-tenant
load, single-table data-model fit, and pay-per-request pricing that
keeps idle costs near zero.

### clerk-auth-evaluation.md
Survey of auth providers (Clerk, Auth0, Supabase Auth, NextAuth) across
JWT shape, OAuth coverage, SDK ergonomics, and pricing. Clerk picked
for the Next.js-native middleware + per-org session model.

## Subdirectories
_(none)_

## Keywords
<!-- bisque-keywords:mechanical -->
- auth — clerk-auth-evaluation.md
- dynamodb — dynamodb-vs-rds.md
- pricing — clerk-auth-evaluation.md, dynamodb-vs-rds.md
```

---

## Content Ownership Split

Every AGENTS.md is fully mechanical in V1 — sections are regenerated from the filesystem by the **Librarian** subagent (via `bisque agents refresh`). There is no scope/PM block embedded in nav files; project-scoped orientation lives in `frontmind/overview.md` (see below).

| Section | V1 Owner | V2 (deferred) |
|---|---|---|
| `Purpose`, `Parent` | Mechanical — derived from paths | Same |
| `## What's here` | Mechanical outline — `### filename` heading per in-dir doc + body block. Body is `summary` if non-empty; else first-paragraph extract from `content` (truncated at sentence boundary near 280 chars); else `_(no description)_` placeholder | Optional LLM-enriched per-file outline under a `<!-- bisque-preserve -->` anchor |
| `## Subdirectories` | Mechanical outline — `### subdir/` heading per subdir + Purpose line from child `<subdir>/AGENTS.md` + one-level `Contents:` list of direct children | Same |
| `## Keywords` | Mechanical — alphabetized, deduped union of `keywords` + `tags` across in-dir docs, sentinel-marked `<!-- bisque-keywords:mechanical -->`. Each bullet carries file provenance: `- term — file1.md, file2.md` | Curated `## Glossary` with LLM-generated definitions under a preserved-block anchor (label reserved; not delivered in V1) |
| `## Notes for agents` | Hand-edited — preserved verbatim across refreshes via the `<!-- bisque-preserve -->` fence | Same |

In V1, the Librarian / `bisque agents refresh` owns every mechanical section; `## Notes for agents` is the canonical hand-edit slot, preserved by programmatic regex extract-and-splice (matching the `## Notes for agents` precedent in `frontmind/overview.md`). No persona authors free-form scope content into AGENTS.md — if you find yourself wanting to, that content belongs in `## Notes for agents` (inside the fence), in `frontmind/overview.md`, or in `frontmind/status.md` (current focus).

---

## Frontmind canonical files

Every active project has two canonical frontmind files plus zero or more emergent workstream files. Distill (`/bisque:distill refresh`) is the canonical owner of everything under `frontmind/` except the mechanical `AGENTS.md`.

### `frontmind/overview.md` — stable orientation

Soft cap **~2000 words** (TUNABLE: `overview-soft-cap-words` — see Lifecycle Triggers below). Rewritten only when distill's quality gate fails. Sections:

- **Purpose** — one paragraph: what the project is, who it serves.
- **Goal** — one paragraph: what "done" looks like.
- **Architecture at a glance** — 3-5 bullets: key components and how they relate.
- **Key decisions** — bulleted, with backlinks to backmind decision docs.
- **Workstreams** — 1-line each pointing to `frontmind/<workstream>.md`.
- **Sources** — `linkedDocs` + markdown links into backmind.
- **Notes for agents** — *optional, user-authored*. Distill preserves this section verbatim across rewrites; it is the spiritual successor to scope notes that used to live in nav files. Hand-edited gotchas, scope warnings, domain terms.

What `overview.md` is *not*: current focus, in-flight work, status. Those go in `status.md`.

### `frontmind/status.md` — living state + watermark

Body content is **always rewritten wholesale** on every refresh — no quality gate. The frontmatter `metadata.lastDistilledAt` is updated **only on full-success runs**; partial-success runs leave the prior watermark in place. Sections:

- **Frontmatter** — `lastDistilledAt: <ISO>` (the project watermark; this is the canonical home for `lastDistilledAt`, replacing any prior project-root slot).
- **Current focus** — 1 paragraph.
- **In-flight decisions** — bulleted with backlinks; promoted into `overview.md` Key decisions once landed.
- **Recently landed** — last ~5 backmind docs added/updated since prior `lastDistilledAt`, one-line each.
- **Open questions** — bulleted, with backlinks.
- **Sources** — `linkedDocs` + markdown links.

`status.md` is loaded eagerly at session start alongside the project-root `AGENTS.md` and `frontmind/overview.md` — that's what users expect when they say "work in project X — what's going on right now". Splitting status off its own file (rather than embedding it in AGENTS.md) protects the entry-point file from dynamic-content drift.

### `frontmind/<workstream>.md` — emergent per-workstream depth

Soft cap **~2000 words**; if exceeded, distill plans a `split-frontmind` action. Sections:

- **Status** — 1 line: active / stable / paused.
- **Summary** — 2-3 paragraphs.
- **Key context** — bulleted pointers into backmind (filename + 1 line each).
- **Open questions** — bulleted.
- **Sources** — `linkedDocs` + markdown links.

Workstream files are created/maintained by distill (see "Workstream detection" below); they're never hand-authored as the primary path, though hand-edits inside `<!-- protected -->` markers are honored.

### Operational protections

Distill enforces these on every refresh, and you should understand them at a high level when reasoning about frontmind churn (full detail in `distill-operations.md`):

- **Rewrite-from-sources contract.** Distill rewrites frontmind files from backmind ground truth, not from the prior file body. This prevents summary-of-summary drift across runs.
- **`<!-- protected -->` marker.** Any block bracketed by `<!-- protected -->` ... `<!-- /protected -->` in a frontmind file is preserved verbatim across rewrites. The `## Notes for agents` section in `overview.md` gets the same treatment by default. Preservation is programmatic regex extract-and-splice, not prompt-side "please preserve" — LLMs paraphrase those instructions ~30% of the time.
- **Sources-backlink linter.** Post-rewrite check rejects outputs where >40% of bullets lack source links, or where `linkedDocs` and inline markdown links have drifted apart.

---

## Workstream detection

Distill's `refresh` op derives the project's workstream-set from two sources, in priority order:

1. **Existing `frontmind/<workstream>.md` files** (excluding the canonical `overview.md` and `status.md`). Each existing file is treated as a user-asserted workstream. Distill maintains it; never auto-archives it without explicit signal.
2. **`backmind/` direct subdirs**, excluding the type-bucket **skip-list**: `architecture`, `designs`, `features`, `research`, `reviews`, `notes`, `meetings`, `decisions`, `plans`. These names denote document *types*, not workstreams; treating them as workstreams produces misleading frontmind shape. Subdirs *not* in the skip-list (e.g., `auth/`, `api-design/`, `deployment/`) are candidate workstreams.

**Maturity gate.** A candidate backmind subdir produces a `create-frontmind-workstream` action only if it contains **≥3 backmind docs**. Below that threshold, distill surfaces a `suggest-workstream` plan note rather than auto-creating a thin file.

**Flat backmind / all subdirs in skip-list.** Plan only `status.md` + `overview.md`. The plan summary surfaces a maintenance hint — add topic subdirs (e.g., `backmind/auth/`) to grow workstream coverage. Content-clustering for flat-backmind detection is deferred post-MVP.

This rule set was empirically validated against BisqueLayer's own backmind, where naive "subdir = workstream" would have destroyed an existing curated frontmind shape.

---

## Enforcement Triggers

AGENTS.md drift is the most common failure mode. Bisque uses a four-trigger pattern, all of which eventually call `bisque agents refresh <path>`:

1. **Structural ops — main agent tracks dirty dirs.** When the agent runs `bisque add`, `bisque move`, or `bisque delete`, it accumulates the parent directories of affected filepaths. At a natural batch boundary (end of the op sequence, end of session, or before a handoff), it dispatches a Librarian subagent with the deduplicated list of dirty directories. The Librarian runs `bisque agents refresh <path>` per directory.

2. **Session end — Librarian refresh sweep.** Before closing a session that mutated workspace structure, the main agent dispatches the Librarian with the session's dirty-directory list. Catches anything missed mid-session and ensures a clean hand-off.

3. **`bisque maintenance` — Librarian sweep + cross-directory consistency.** During routine maintenance, the Librarian runs across a representative sample (or all) directories. On top of per-directory refresh, it flags cross-directory drift: broken links between AGENTS.md files, orphaned subdirectories with no parent mention, and stale entries that survived local refreshes.

4. **`/distill refresh` — distill-driven nav refresh.** Distill calls `bisque agents refresh <path>` *inline* as plan actions for every dirty directory in the project subtree (project root, `frontmind/`, each touched `backmind/<workstream>/`). No Librarian subagent dispatch is needed — the plan executes the CLI primitive directly. Distill's coordination with the Librarian persona is limited to a post-run rollup learning when the run did substantive work.

In all four cases, the Librarian's output is **logs, not gates** — it never blocks the calling skill. See `references/librarian.md` for the full invocation pattern.

---

## Lifecycle Triggers

Five tunable thresholds tell agents when frontmind/backmind shape has drifted enough to warrant a split or refactor. **These are advisory** — the skills layer surfaces a proposal; the user decides. Backend never enforces them.

To find or change thresholds: `grep TUNABLE packages/skills/shared/references/frontmind-backmind.md`. All five markers live in this section so a single grep returns the full set.

<!-- TUNABLE: overview-soft-cap-words = 2000 -->
<!-- TUNABLE: agents-md-hard-cap-words = 1200 -->
<!-- TUNABLE: backmind-split-doc-count = 8 -->
<!-- TUNABLE: frontmind-workstream-soft-cap-words = 2000 -->
<!-- TUNABLE: backmind-doc-soft-cap-words = 5000 -->

### `overview-soft-cap-words = 2000` — **soft**, agent-driven

When `frontmind/overview.md` exceeds 2000 words, the agent proposes splitting a workstream out into its own `frontmind/<workstream>.md`. Soft because growth is often legitimate — a long-running project accumulates real key decisions and architecture context. The agent suggests; the user decides whether the file is dense-but-correct or genuinely bloated.

Example: `overview.md` has grown to 2400 words across "Auth", "Indexing", and "Plan execution" subsections. Agent proposes splitting the largest one (e.g., "Auth") into `frontmind/auth.md` and replacing the inline content with a Workstreams pointer.

### `agents-md-hard-cap-words = 1200` — **hard**, Librarian-driven

When any `AGENTS.md` exceeds 1200 words, the Librarian persona flags it on its next review and proposes a refactor. Hard because AGENTS.md is mechanical nav (V1) — the cap is set high enough to accommodate the V1 richer content surface (full per-file summaries under `## What's here`, the alphabetized `## Keywords` block, and an optional `## Notes for agents` hand-edit slot) while staying tight enough to stay in the U-shape head zone for a loading agent.

Excess content above 1200w almost always means scope/orientation prose has leaked into AGENTS.md and belongs in `frontmind/overview.md` (`## Notes for agents` there) or `frontmind/status.md` (current focus). The `## Notes for agents` slot inside AGENTS.md itself is for *directory-local* gotchas — broader project orientation belongs one level up in `frontmind/overview.md`.

Example: `1-Projects/BisqueCore/AGENTS.md` has grown to 1500 words because a previous agent embedded a "Recent decisions" recap into it. Librarian's next refresh proposes moving the recap into `frontmind/overview.md` Key decisions (or `status.md` In-flight decisions, depending on freshness), then regenerating AGENTS.md from filesystem state — leaving any directory-local gotchas behind in `## Notes for agents`.

### `backmind-split-doc-count = 8` — **soft**, agent-driven

When any `backmind/<subdir>/` accumulates 8 or more docs, the agent proposes splitting the directory by topic. Soft because a research-heavy workstream may legitimately have 8+ comparison docs; a meetings directory may have 8+ weekly standups. The agent surfaces the count and suggests candidate splits; the user decides.

Example: `backmind/research/` reaches 9 docs spanning auth libraries, caching strategies, and vendor comparisons. Agent proposes splitting into `backmind/research/auth/`, `backmind/research/caching/`, and `backmind/research/vendors/`.

### `frontmind-workstream-soft-cap-words = 2000` — **soft**, agent-driven

Same trigger logic as `overview-soft-cap-words` but applied to any `frontmind/<workstream>.md` file. When a workstream file exceeds 2000 words, the agent proposes splitting it into multiple workstream files (e.g., `frontmind/auth.md` splits into `frontmind/auth-flow.md` + `frontmind/auth-providers.md`) or moving some content into backmind.

Example: `frontmind/auth.md` has grown to 2300 words because it covers OAuth flow, provider comparison, and rate-limit policy. Agent proposes splitting OAuth flow into its own `frontmind/auth-flow.md` and demoting the provider comparison to `backmind/research/auth-providers.md` with a Workstream-file pointer.

### `backmind-doc-soft-cap-words = 5000` — **soft**, agent-driven

When any single `backmind/**/*.md` exceeds 5000 words, the agent proposes splitting it into multiple docs. Soft and conservative on purpose — research-heavy docs are intentionally large, and a single 6000-word architecture document may be exactly right. Cap is set high enough to avoid early nag but low enough to flag truly bloated outliers whose token-cost on every agent read becomes a friction point.

Example: `backmind/architecture/database-design-v2.md` reaches 6500 words covering schema, indexing strategy, migration plan, and operational concerns. Agent proposes splitting into `database-schema.md`, `database-indexes.md`, `database-migration.md`, and `database-operations.md`, with the original retained as an Archive entry pointing at the four new docs.

---

## Backmind Files

Everything that isn't a summary lives in backmind. Full meeting notes, research dumps, detailed architecture docs, decision logs with full context.

### Organization

```
backmind/
├── research/
│   ├── auth-library-comparison.md
│   └── caching-strategies.md
├── meetings/
│   ├── 2026-03-15-kickoff.md
│   └── 2026-03-22-review.md
├── architecture/
│   └── database-design-v2.md
├── plans/
│   └── feature-name-plan.md
└── decisions/
    └── why-we-chose-dynamodb.md
```

Each subdirectory gets its own AGENTS.md — thin, mechanical nav. A subagent parachuted into `backmind/research/` reads the local AGENTS.md and knows the directory's purpose, siblings, and how it fits under the project.

These directory names — `research/`, `meetings/`, `architecture/`, `decisions/`, `plans/` — are document-*type* buckets, and they are on distill's workstream-detection skip-list (see "Workstream detection" above). Workstream subdirs (e.g., `auth/`, `api-design/`) live alongside them.

### When to Store in Backmind

- Full meeting notes (frontmind gets a 3-line summary)
- Research with multiple options/comparisons
- Detailed architecture documents
- Decision records with full context and alternatives considered
- Historical notes that might be useful later
- Plan documents for task workflow

### Creating a Backmind File

```bash
bisque add /tmp/meeting-notes.md --project "ProjectName"
bisque move <docId> --to "1-Projects/ProjectName/backmind/meetings/2026-04-07-standup.md"
```

### Linking Frontmind to Backmind

Always use `bisque link` to create relationships:

```bash
bisque link <frontmind-docId> <backmind-docId>
```

And include text pointers in the frontmind file:

```markdown
For full architecture details, see backmind/architecture/database-design-v2.md
```

---

## Creating / Maintaining AGENTS.md

### Creating a new AGENTS.md

Two paths:

1. **Via `bisque add`.** Most direct — write a minimal stub and add it at the target path:
   ```bash
   bisque add --title "AGENTS.md" --filepath "1-Projects/NewProject/AGENTS.md" --content "# NewProject\n\n**Purpose:** TBD\n**Parent:** 1-Projects/"
   ```

2. **Via first Librarian refresh.** Dispatch the Librarian at a directory that has documents but no AGENTS.md. The first `bisque agents refresh <path>` generates the mechanical sections and a derived Purpose line.

### Ongoing maintenance

Do **not** hand-edit AGENTS.md. Instead run:

```bash
bisque agents refresh <path>
```

This regenerates "Purpose", "What's here", and "Subdirectories" idempotently. The main agent rarely runs this directly; the Librarian does (via the enforcement triggers above), and distill does (inline as `agents-refresh` plan actions during `/distill refresh`).

Hand-edits to AGENTS.md will be overwritten on the next refresh — stash domain context in `frontmind/overview.md` (`## Notes for agents`) or in workstream files instead.

---

## Workspace Context Map

Retained, workspace-level only.

- `WORKSPACE_CONTEXT_MAP.md` — human-readable workspace navigation and glossary
- `WORKSPACE_CONTEXT_MAP.json` — machine-readable companion

Explain:
- PARA root folders and their purpose
- which projects exist
- where each project's `AGENTS.md` lives
- workspace-wide glossary terms (domain vocabulary, naming conventions, infrastructure names)

Update whenever the workspace structure materially changes — new project created, project archived, area renamed. Per-project navigation lives in each project's `AGENTS.md`, so this file stays lean.

---

## Lifecycle Operations

### Loading a Project (Session Start)

```bash
# 1. Project-root AGENTS.md — mechanical orientation
bisque list --filepath "1-Projects/ProjectName/AGENTS.md"
bisque get <agentsMdDocId>

# 2. Stable orientation
bisque list --filepath "1-Projects/ProjectName/frontmind/overview.md"
bisque get <overviewDocId>

# 3. Living state + watermark
bisque list --filepath "1-Projects/ProjectName/frontmind/status.md"
bisque get <statusDocId>

# 4. Workstream files as needed for the current focus
bisque list --path-prefix "1-Projects/ProjectName/frontmind"

# 5. Pull specific backmind docs ad-hoc during work
bisque get <backmind-docId>
```

The trio — project-root `AGENTS.md` (where), `frontmind/overview.md` (orientation), `frontmind/status.md` (right now) — is loaded eagerly at session start. Workstream files load on demand as the agent figures out what the user actually wants.

Alternative semantic load:

```bash
bisque recall "AGENTS.md for ProjectName"
```

### Saving Context (During/After Work)

```bash
# Save detailed notes to backmind
bisque add /tmp/notes.md --project "ProjectName"
bisque move <docId> --to "1-Projects/ProjectName/backmind/topic-notes.md"
```

Don't hand-update frontmind summary files mid-session — that's distill's job. Run `/bisque:distill refresh` at session end (or whenever frontmind feels stale) and let it rewrite from backmind sources. After a batch of moves/creates, the next distill run will refresh nav for the dirty directories inline.

### Promoting Backmind to Frontmind

When a backmind topic becomes a workstream worth tracking — three or more docs, recurring relevance — distill auto-detects it on the next refresh and proposes a `create-frontmind-workstream` action. You can accept or veto in plan review.

If you want to seed a workstream file by hand:

```bash
bisque add /tmp/auth-summary.md --project "ProjectName"
bisque move <docId> --to "1-Projects/ProjectName/frontmind/auth.md"
bisque link <frontmind-docId> <backmind-docId>
```

The next distill refresh treats it as a user-asserted workstream and maintains it.

### Pruning Stale References

During project maintenance:
1. Check `frontmind/overview.md` and workstream files — are pointers still relevant?
2. Archive completed workstream summaries (distill flags candidates as `suggest-archive-workstream` plan notes; user redirects during plan review to convert to an archive action).
3. Remove broken links (distill's quality gate flags these and emits `prune-stale-link` actions).

```bash
bisque list --path-prefix "1-Projects/ProjectName/frontmind"
bisque move <docId> --to "4-Archive/2026/Projects/ProjectName/old-summary.md"
```

After pruning, the next `/distill refresh` (or a Librarian sweep) refreshes nav across the dirty directories.
