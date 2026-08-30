# Distill Operations Runbook

The slash command `/distill` calls into this runbook. Read it end-to-end the first time you run distillation in a session, and re-read the relevant subcommand section whenever you start a new operation.

Companion references:
- `frontmind-backmind.md` — frontmind/backmind structural model, AGENTS.md template, workstream skip-list (authoritative source — do not redefine here)
- `distill-organization.md` — placement, naming, taxonomy decisions for `promote`
- `distill-reuse-signals.md` — when content is promote-worthy and the duplicate-detection rule

## Modes

- **Project (default).** Infer the active project from cwd → project-root `AGENTS.md` frontmatter → workspace structure. If two projects could match, ask once.
- **`--workspace`.** Cover every project in the workspace plus workspace-level Areas/Resources. **Capped at 10 active projects per run** — if the workspace has more, refuse and ask the user to scope down. A 50-project plan is unreviewable; the cap forces an honest interaction model.

The flags `--full`, `--walk-tree`, and `--dry-run` layer on top of any mode. `--resume` picks up an in-progress distill task and is described separately under "Resume."

**`--full` and `--walk-tree` are orthogonal axes — freshness × scope.** Either, neither, or both may be set.

- **`--full` is freshness bypass only.** It ignores the project watermark and re-evaluates every doc the current mode already considers in scope. It does NOT widen scope: a project-mode `--full` run still stays inside the project; a `--workspace --full` run still respects the 10-project cap. The scope is set by the operation mode (project / `--workspace`); `--full` only changes whether the watermark/quality-gate short-circuits fire inside that scope.
- **`--walk-tree` is scope expansion.** See the dedicated subsection below.
- **`--dry-run`** builds and persists the plan, then skips execution.

### `--walk-tree` — full subtree AGENTS.md refresh

`--walk-tree` is a **scope** flag, not a freshness flag. It expands the distill plan with an `agents-refresh-tree` action that walks every directory in the project subtree (or workspace subtree, with `--workspace`) and refreshes its AGENTS.md — regardless of whether distill's own per-doc plan actions touch those directories.

- **Scope.** Every directory under the project root (project mode) or every active project (workspace mode). Workspace-mode `--walk-tree` does **not** cross project boundaries beyond the 10-project cap; the cap is enforced per the normal `--workspace` rules.
- **Implementation.** Wraps `bisque agents refresh-tree <projectRoot>` as a single plan action of type `agents-refresh-tree`. The CLI primitive is a sequential tree-walker — no Librarian subagent dispatch.
- **Output.** Emits `{refreshed, skipped, failed}` JSON to the action's `resultUuid`/log field. The action's exit code is non-zero iff any directory in the walk failed; the run continues per the standard per-action-failure rule.
- **Ordering.** Sequential walk in **alphabetical order** of directory paths, for prompt-cache stability across runs. Do not parallelize.
- **Empty intermediate directories are skipped.** No AGENTS.md is created where no docs live; the walker descends through empty intermediates without writing.
- **Independent of `--full`.** Freshness checks (watermark, quality gate) and scope (which directories the walker visits) are orthogonal. `--walk-tree` alone refreshes every directory's AGENTS.md but leaves the rest of the distill plan governed by the normal watermark/gate logic. `--full --walk-tree` re-evaluates every doc *and* refreshes every directory.
- **Relationship to per-action `agents-refresh`.** Without `--walk-tree`, distill emits one `agents-refresh` action per dirty directory (project root + `frontmind/` + each touched backmind workstream dir). With `--walk-tree`, those targeted actions are subsumed by the single `agents-refresh-tree` action covering the whole subtree.

## Step 1 — Survey and recommend

Before producing a plan, survey workspace state cheaply and present an operation choice with a mandatory recommendation.

### API calls (bounded set, no unfiltered scans)

Issue these calls; pre-filter where the API supports it, otherwise filter client-side:

- `bisque workspace structure` — folder hierarchy, titles + filepaths only
- `bisque list --path-prefix 1-Projects/<project>/` (project mode) or `--path-prefix 1-Projects/` (workspace mode) — project documents
- `bisque task list --status done --project-path <project>` — completed tasks
- `bisque chain list --project-path <project>` — chains
- `bisque persona list` — paginated persona list
- `bisque persona get <librarianId>` — Librarian's full record (learnings, feedback)

For each list, intersect against `lastDistilledAt`. The canonical project watermark lives on `frontmind/status.md` `metadata.lastDistilledAt`. **Legacy fallback:** if `frontmind/status.md` is absent and a singular `AGENT.md` (legacy migration text) still exists at the project root with `metadata.lastDistilledAt`, use that until the migration action runs. Workspace-level watermark lives on the Workspace entity. If both are missing, treat all content as candidate; this is a first-distill situation, expected once per workspace/project.

COST awareness: keep the survey to listing calls plus per-persona detail. Deep reads (full document content) belong in plan generation against narrowed candidate sets — not here.

### Recommendation logic

Present an operation-choice menu. The recommendation is **mandatory** — pick exactly one option as best-fit and give a one-sentence reason. The user picks, edits, or cancels.

Recommendation rules:

- **Recommend `refresh`** if frontmind is stale (status.md or workstream files older than recent backmind activity) or known-thin (missing canonical files, drifted links).
- **Recommend `promote`** if there are ≥3 new backmind documents since `lastDistilledAt` and the recurrence/generalizability heuristics from `distill-reuse-signals.md` suggest extractable content.
- **Recommend `refresh + promote`** if both apply.
- **Recommend `archive`** only if the project shows clear inactivity: no edits in 30+ days *and* `frontmind/status.md` indicates completion. Even then, the user must explicitly accept.
- **Recommend "nothing to do"** only if survey shows no new backmind activity AND existing frontmind passes a coverage spot-check. Report cleanly: "Nothing to distill — frontmind, Areas, and Resources are current as of <date>." Do not generate filler actions.

Menu format:

```
I surveyed the workspace. Project <Name> (<status>, <N> new backmind notes since <date>, <M> completed task chains, status.md last touched <date>).

Recommended: <op> — <one-sentence reason>.

1. refresh — rebuild frontmind from current backmind
2. promote — extract reusable patterns/decisions/learnings into Areas/Resources
3. archive — move this project verbatim into Archives, with extracts promoted first
4. refresh + promote — both, in sequence
5. cancel
```

Mark exactly one option `(recommended)`. Do not execute anything before the user picks.

## Step 2 — Operation choice

The user picks. If the user's choice is `archive` and the project is active, see "Archive re-confirmation" under the archive subcommand below. Otherwise proceed to step 3.

## Step 3 — Mechanical pre-pass

Run `bisque maintenance` for in-scope projects. The tool returns a `MaintenanceReport` with mechanical fixes auto-applied (broken links, filename collisions, missing fields) plus recommendation categories needing human judgment.

Fold the recommendation categories into the upcoming distill plan as proposed actions for user review. Do not auto-apply anything beyond what `bisque maintenance` already auto-applied. If the pre-pass errors out, **abort the distill before plan generation** and surface the error.

## Step 4 — Plan generation

Survey the candidate content deeply now (read full document bodies for the candidates the survey identified). Draft the plan as a Bisque task at `tasks/000NNN-distill-<op>-YYYY-MM-DD/task.md`.

### Persisted task body template

```markdown
---
distillOp: refresh | promote | archive | sequence
mode: project | workspace
target: <project filepath or workspace id>
operationStartedAt: <ISO timestamp>
status: planning | approved | in-progress | completed | cancelled | failed
---

## Plan summary

<one-paragraph summary>

## Actions

| id | op | target | status | resultUuid | error |
|----|----|--------|--------|------------|-------|
| 1  | refresh-frontmind-status | 1-Projects/<project>/frontmind/status.md | pending | — | — |
| 2  | refresh-frontmind-overview | 1-Projects/<project>/frontmind/overview.md | pending | — | — |
| 3  | agents-refresh | 1-Projects/<project>/frontmind/ | pending | — | — |

## Sources surveyed

<list of source doc UUIDs and filepaths>

## Decisions made during execution

<append-only log of escalations and user answers; written as execution proceeds>
```

The action table is the canonical record. `--resume` reads it to know what's been done.

## LLM output quality protections

The user's complaint that motivated this runbook — "frontmind files are practically useless" — is a quality-degradation problem, not a freshness problem. Industrializing regeneration without explicit guardrails *worsens* the problem (summary-of-summary feedback loops, pro-forma coverage, voice drift, hallucinated content). The following are **non-negotiable** for every refresh op.

**Rewrite-from-sources contract.** Every `refresh-frontmind-overview`, `refresh-frontmind-workstream`, and `create-frontmind-workstream` action receives:
- The full bodies of in-scope backmind sources (the primary ground truth).
- The Librarian persona's recent learnings on the project (≤10 most recent).
- Programmatically extracted protected sections from the prior file body (see below).
- The prior file's `linkedDocs` array, for cross-checking.

The action **does NOT receive the prior file body as a draft seed.** The model rewrites from scratch against backmind sources; this prevents the summary-of-summary drift that compounds every run.

**Programmatic preservation.** Before each refresh action runs, the planner extracts these regions from the prior file via deterministic regex and excludes them from the prompt:
- `## Notes for agents` section in `overview.md` (header through next `##`).
- Any block bracketed by `<!-- protected -->` ... `<!-- /protected -->`.

After the model writes, the planner splices the preserved regions back into the new body at the canonical location (`## Notes for agents` after `## Architecture at a glance` in `overview.md`; `<!-- protected -->` blocks in their original sequence). **Preservation is programmatic regex extract-and-splice, not prompt-side.** LLMs paraphrase under "preserve verbatim" instructions ~30% of the time.

**Programmatic candidate sets.** The following are computed by query and supplied to the model as fixed input — not LLM-judged:
- `status.md` "Recently landed" — `bisque list --updated-since <lastDistilledAt> --sort updatedAt:desc --limit 5` for the project subtree.
- Backmind-source list per refresh action — `bisque list --path-prefix <workstream-path>` filtered to non-skip-list paths.
- Link-health check — UUIDs in `linkedDocs` resolved against current document state by the targeted legacy-link preflight below; paths in `## Sources` markdown links resolved against each linked doc's current `filepath`.

**Targeted legacy-link preflight (before every refresh action).** The bounded candidate-content survey is a freshness input, not a link resolver. Before constructing a rewrite prompt, independently resolve every UUID already present in the target's `linkedDocs`, including UUIDs omitted from the candidate survey. Use `bisque get <uuid>` in bounded concurrent groups (or an equivalent authenticated batch-by-ID/query surface when available). Never substitute an unfiltered project/workspace listing or infer that a UUID is stale merely because it was absent from a bounded result.

Record one resolution result per legacy UUID:

| result | classification | required action |
|---|---|---|
| Document resolves at the same filepath | `valid` | Retain UUID and markdown path. |
| Document resolves at a different filepath | `moved` | Retain UUID; rewrite every corresponding `## Sources` link to the returned current filepath. |
| Authoritative lookup returns not-found or access-denied | `deleted-or-inaccessible` | Plan `prune-stale-link`; do not remove anything until that action is approved and executed. |
| Lookup times out, is rate-limited, returns 5xx, or otherwise fails transiently | `transient-lookup-failure` | Fail the refresh action without changing its prior body; never prune on this result. |

Not-found and access-denied intentionally share one externally observable class: tenant-safe APIs may conceal an inaccessible document as not-found. Action errors name the UUID, prior markdown path when known, and classification (for example, `legacy source <uuid> (<path>): transient-lookup-failure`). Do not collapse these into a generic bounded-snapshot or backlink-gate error.

**Rewrite source-set construction.** For a wholesale rewrite, supply the union of (a) current in-scope backmind sources from targeted path-prefix queries and (b) successfully resolved legacy sources required to retain source coverage. Deduplicate by UUID and fetch full bodies only for that fixed set. For delta-mode, construct this union per changed section; unchanged sections are preserved verbatim and contribute their successfully resolved legacy UUID/path pairs to the final link set without requiring their prose to be regenerated. A transient resolution failure in either a changed or preserved section fails the action closed.

**`status.md` ground truth.** Each section has a designated source:
- **Current focus** — derived from: (a) most-recent in-progress task in `bisque task list --status in-progress`, (b) most-recently-updated `frontmind/<workstream>.md`, (c) any `<!-- protected -->` block in the prior `status.md`. If none present, render `**Current focus:** TBD — no in-flight task or recent workstream activity.` **Empty-explicit beats confidently-wrong.**
- **In-flight decisions** — programmatic: backmind docs since watermark with `tag:decision` AND filepath under the project. If empty, render `_None._`.
- **Recently landed** — programmatic candidate set, above.
- **Open questions** — extracted from `## Open Questions` sections of existing frontmind files (regex), deduplicated. If empty, render `_None._`.

**Sources-backlink linter (post-rewrite).** After every wholesale refresh action, a programmatic check rejects the output if:
- More than 40% of body bullets contain zero markdown links (anti-pro-forma rule).
- Any UUID in `linkedDocs` is not referenced anywhere in the body.
- Any markdown link in the body resolves to a doc UUID not in `linkedDocs`.
- Any `## Sources` path differs from the current filepath returned for its linked UUID.

In delta-mode, apply rewrite-from-sources, voice/format, bullet coverage, and length checks only to changed sections. After combining changed and preserved sections, apply only the three link-integrity checks to the complete file: every `linkedDocs` UUID is referenced, every markdown link has a matching UUID, and every source path is current. Verbatim preserved prose never re-enters the bullet-coverage, format, or length gates.

The emitted `linkedDocs` array and markdown `## Sources` section are one synchronized result: moved paths are rewritten while UUIDs remain stable; an approved `prune-stale-link` removes the stale UUID and every corresponding markdown link in the same update. Delta-mode's whole-file link-integrity pass includes verbatim preserved sections even though its prose-quality gates do not.

On rejection, the action retries once with a tightened prompt explicitly citing the failed bullets/UUIDs. On second failure, the action fails (`status: failed`) and the prior body is left in place.

**Hard length cap.** Word-count check after rewrite:
- `frontmind/<workstream>.md` >2200 words → planner appends a `split-frontmind` action automatically.
- `frontmind/overview.md` >700 words → action retries once with a tightened length instruction; second failure leaves prior body in place.

Soft caps are advisory; hard caps are enforced programmatically.

**Voice/format anchor.** Refresh actions are prompted with a short style spec: second-person summary prose; no emoji; bullets for lists ≥3 items, prose for ≤2; canonical section order matches the templates in `frontmind-backmind.md`. Without this anchor, files mutate visual shape across runs even when content is correct.

**Hand-edit protection.** When `frontmind/overview.md` or any `frontmind/<workstream>.md` has `updatedAt > lastDistilledAt` AND modifying-author signals indicate a non-distill writer (no Librarian rollup learning entry citing this file in the matching window), the gate degrades from "rewrite wholesale" to **delta-mode**: distill rewrites *only* sections whose backmind sources have new docs, leaving other sections verbatim. Validate changed sections for rewrite-from-sources, formatting, length, and bullet coverage. Validate preserved sections for legacy-link resolution and `linkedDocs`/markdown synchronization only; unrelated legacy prose does not have to be regenerated or satisfy a changed-section prompt. After combination, the whole-file pass checks link integrity only.

The user can also wrap any block in `<!-- protected -->` ... `<!-- /protected -->` for unconditional verbatim preservation — the simpler escape hatch.

## Action types

| op | description |
|---|---|
| `migrate-agent-md-to-agents-md` | Rename project-root `AGENT.md` (legacy migration) → `AGENTS.md`, carry `metadata.lastDistilledAt` forward into the about-to-be-written `frontmind/status.md` only when status.md absent. One-shot per project. |
| `strip-working-here-block` | Remove the `## If you're working here` block from any AGENTS.md at any depth in the project subtree. One-shot per file. The `bisque agents refresh` CLI primitive *preserves* this block; without an explicit strip action it would survive indefinitely. |
| `refresh-frontmind-status` | Wholesale rewrite of `frontmind/status.md` body. Always present in a refresh plan. Stamps `lastDistilledAt` only on full-success runs. |
| `refresh-frontmind-overview` | Rewrite of `frontmind/overview.md` when quality gate fails or `--full`. Preserves `## Notes for agents` verbatim. |
| `refresh-frontmind-workstream` | Rewrite of `frontmind/<workstream>.md` when quality gate fails or `--full`. |
| `create-frontmind-workstream` | New `frontmind/<workstream>.md` for a workstream that has no file (passes maturity gate ≥3 docs). |
| `archive-frontmind-workstream` | Move user-confirmed orphan `frontmind/<workstream>.md` → `frontmind/_archived/<workstream>.md` (within-project). Only emitted on explicit user redirection during plan review. |
| `suggest-workstream` | Plan note (no execution) — flags a backmind subdir with 1-2 docs (below maturity gate). |
| `suggest-archive-workstream` | Plan note (no execution) — flags an existing frontmind file whose backmind activity is >90 days stale. |
| `prune-stale-link` | After plan approval, atomically remove a `deleted-or-inaccessible` UUID and its markdown source links, then run the backlink linter. Never emit for transient lookup failures. |
| `split-frontmind` | Split an oversized workstream file (>2000 words). |
| `agents-refresh` | Inline `bisque agents refresh <path>` for a dirty directory. |
| `agents-refresh-tree` | Walks every directory in the project subtree via `bisque agents refresh-tree <projectRoot>`. Emitted by `--walk-tree`. Independent of `--full` (which bypasses freshness checks but doesn't change scope). |
| `promote-resource` | Synthesize a new Resource doc with topic-grouped placement and `artifactType` tag. |
| `extend-resource` | Append to an existing Resource (when duplicate-detection finds a fit). |
| `supersede-decision` | Mark an existing decision superseded; write a new one (see `distill-organization.md`). |
| `suggest-area` | Surface an Area suggestion; no auto-creation. |
| `archive-folder` | Move a project folder into `4-Archive/`. |
| `apply-maintenance-rec` | Apply a maintenance recommendation that needs judgment. |

**Removed ops** (do not emit; refuse to resume tasks containing them): `refresh-agentmd`, `refresh-summary`. Replaced respectively by `refresh-frontmind-overview` + `agents-refresh` and `refresh-frontmind-workstream`.

## Step 5 — Plan review

Post a concise inline summary. Example:

> Plan: 3 frontmind files refreshed, 4 patterns promoted (auth, api-design, data-modeling, error-handling), 1 Area suggested (Hiring), 0 archives. Full plan in task `000123`.
>
> Approve, edit, or cancel?

Do not paste the full action table inline unless the plan is small (<~10 actions). The persisted task is the canonical artifact.

User responses:
- **Approve.** Update the task `status: approved` and proceed to execution.
- **Edit.** Take the user's redirection, update the action table, post the updated summary, ask again.
- **Cancel.** Mark the task `status: cancelled`. The task remains in Bisque for audit. No partial cleanup needed.

If the plan would create more than **200 new docs**, flag it explicitly and require a separate re-confirmation. Aligns with the COST-006 bulk-write budget.

## Step 6 — Execution

Work the action table top to bottom. For each action:

1. Mark `status: in-progress`.
2. Execute (CLI primitive: `bisque add`, `bisque move`, `bisque link`, `bisque agents refresh`, etc.).
3. On success, mark `status: completed` and fill in `resultUuid` if a new doc was created.
4. On failure (API error, validation error), mark `status: failed`, record the error, and continue. Do not abort the run on a single failure.
5. On real ambiguity — Area creation, duplicate-Resource extend-vs-create, conflicting source content — pause and escalate. Append the escalation and answer to "Decisions made during execution" before resuming.

Escalations are single targeted questions. Don't batch them.

## Step 7 — Final summary

When the action table is fully consumed, post a closing summary:

> Done. <N> files refreshed, <M> Resources created in <topic-folder list>, <K> Areas created, <X> archives. <Y> failures (see task `000123`).

Watermark stamping rule:
- **Body always rewritten.** `frontmind/status.md` body is regenerated whether or not the run succeeds end-to-end.
- **Frontmatter updated only on full-success.** `frontmind/status.md` `metadata.lastDistilledAt` advances **only if every action in the plan completed successfully**. Any partial-success run leaves the prior watermark in place so the next run picks up the failure tail.
- **Legacy carry-forward.** When `migrate-agent-md-to-agents-md` runs, the legacy `AGENT.md` `metadata.lastDistilledAt` is copied into the new `frontmind/status.md` *only when status.md does not already have one*. If status.md exists from a prior partial run, its watermark wins.
- **Workspace mode.** `Workspace.lastDistilledAt` advances only on full-success of the entire workspace plan.

Mark the persisted task `status: completed` (or `status: failed` if any actions remain failed).

## Subcommand details

### `refresh` — frontmind sync

Owns `frontmind/` end-to-end. The plan-generation phase walks 8 steps:

**Step 1 — Discover legacy artifacts and plan migrations.**
- If `1-Projects/<Project>/AGENT.md` exists (legacy migration text — singular file from the prior architecture), add a `migrate-agent-md-to-agents-md` action.
- If any AGENTS.md at any depth contains an `## If you're working here` block, add a `strip-working-here-block` action for that file.

**Step 2 — Detect workstreams.** Two sources, in priority order:
1. Existing `frontmind/<workstream>.md` files (excluding `overview.md` and `status.md`) — user-asserted workstreams; distill maintains, never auto-archives without explicit signal.
2. `backmind/` direct subdirs, **excluding the type-bucket skip-list** (see `frontmind-backmind.md` for the authoritative list). Maturity gate: ≥3 docs to qualify for `create-frontmind-workstream`; below threshold → `suggest-workstream` plan note.

Flat backmind / all subdirs in skip-list → plan only `status.md` + `overview.md`. Surface a maintenance hint.

**Step 3 — Compare detected workstreams against existing/candidate set.**
- Detected workstream, file already exists → quality gate; if fails, `refresh-frontmind-workstream`.
- Candidate from backmind subdir (passes maturity gate, no file yet) → `create-frontmind-workstream`.
- Existing `frontmind/<workstream>.md` with no backmind subdir match AND watermark older than 90 days → `suggest-archive-workstream` plan note. Distill never auto-archives a user-asserted workstream; archival requires explicit user confirmation.

**Step 4 — Always plan `refresh-frontmind-status`.** Wholesale body rewrite, no gate.

**Step 5 — Quality-gate `frontmind/overview.md`.** Three axes: (a) Coverage — does the file reference every backmind doc touched since `lastDistilledAt`? Programmatic short-circuit: if no doc has `updatedAt > lastDistilledAt`, axis (a) auto-passes (no LLM call). (b) Link health — every linked doc still resolves at the cited path. (c) Canonical shape — required sections present and substantively non-empty (≥1 link or ≥40 chars; `_None._`/`TBD` count as substantive). If any axis fails, plan `refresh-frontmind-overview`. If file missing, plan `refresh-frontmind-overview`. `--full` bypasses the gate entirely.

**Step 6 — Plan `agents-refresh` actions** for every dirty directory in the project subtree (project root + `frontmind/` + each touched `backmind/<workstream>/`). These run inline as plan actions invoking `bisque agents refresh <path>` directly — **no Librarian subagent dispatch.**

**Step 7 — Plan `prune-stale-link` actions** for each legacy link classified `deleted-or-inaccessible` by the targeted preflight. Include the UUID, prior path, and affected frontmind file in the action. The preflight is a target-level barrier: finish every legacy lookup for one frontmind target before planning any mutation to that target. If any lookup is `transient-lookup-failure`, record one failed refresh action and suppress all writes for that target, including moved-path rewrites, prunes, splits, and target-dependent `agents-refresh`; no successful lookup result may partially mutate it. Otherwise, every prune action depends explicitly on the successful preflight and the target's refresh/write action, so later-action continuation cannot bypass the barrier. Pruning is plan-reviewed: before approval, and on any execution or linter failure, retain the prior body and `linkedDocs` unchanged. Never plan pruning solely because a link was absent from the bounded survey or because its lookup failed transiently.

**Step 8 — Plan `split-frontmind` actions** for any workstream file projected to exceed 2000 words after rewrite.

**Action ordering invariants** (planner emits in this order):

1. **Migrations first.** `migrate-agent-md-to-agents-md` runs before any frontmind write. Watermark carry-forward only when status.md absent.
2. **`agents-refresh` precedes `strip-working-here-block` for the same path.** `bisque agents refresh` preserves the working-here block; if order is reversed, refresh re-introduces what we just stripped.
3. **Frontmind writes precede `agents-refresh frontmind/`** for the same project subtree. Writing status.md while frontmind/AGENTS.md is mid-refresh creates a transient inconsistency where nav doesn't list the just-written file.
4. **`split-frontmind` runs after the `refresh-frontmind-workstream` whose output triggered it.** Splits operate on the just-written body.
5. **Legacy-link preflight gates every target mutation.** A transient lookup suppresses the target's refresh, moved-path rewrite, prune, split, and dependent nav refresh actions. With no transient result, prunes depend on the successful target refresh/write and execute atomically against that result.

**Post-execution rollup.** When the run did substantive work (≥1 workstream file refreshed/created/archived OR ≥1 dir nav-refreshed), distill writes one rollup learning to the Librarian persona:

```bash
bisque persona add-learning <librarianId> "Distill refresh on <project>: <N> workstream files refreshed, <M> created, <K> archived, <X> dirs nav-refreshed"
```

Skip the rollup on status-only runs to keep the `learnings` array signal-rich.

### `promote` — cross-project knowledge promotion

**Inputs:** project backmind + frontmind context + agent persona learnings/feedback + completed tasks + chains + existing Areas/Resources (read-only — to inform placement and detect duplicates).

**Actions:** `promote-resource`, `extend-resource`, `supersede-decision`, `suggest-area`.

**Required reading before each promote action:**
- `distill-reuse-signals.md` — is this content actually promote-worthy?
- `distill-organization.md` — where does it go, what's it called, do we extend or fork or supersede?

**Mandatory duplicate-detection escalation:** before writing a new Resource doc, search existing Resources by topic-folder + `artifactType` tag (`bisque search "<core concept>" --category resource --tags artifactType:<type>`). If a candidate match is found, escalate: "I'd like to promote X. Existing Resource Y (`<filepath>`) looks similar — extend Y, or create a new doc?" Default behavior on agreement: extend. Never silently create a near-duplicate.

**Areas are user-curated, never auto-created.** Surface a `suggest-area` action; escalate during execution: "I see recurring <topic> patterns across <N> projects — create `2-Areas/<Name>/`?" Existing Areas can be augmented (e.g., new playbook into `2-Areas/Engineering/playbooks/`) without separate confirmation.

**Sources are mandatory.** Every distilled Resource gets `linkedDocs` populated with source UUIDs and a `## Sources` section with markdown links to source filepaths.

### `archive` — verbatim project preservation

**Requires explicit project argument or unambiguous inference.** If ambiguous, ask once.

**Archive does NOT run `refresh` first.** Archive preserves backmind verbatim, and the project's `frontmind/` is moved into `4-Archive/<project>/frontmind/` along with the rest of the project — its watermark becomes a frozen historical record. Archive runs `promote` first as a sub-step, then moves the project folder. So archive's plan does **not** contain `refresh-frontmind-*` actions.

**Archive re-confirmation:**

> Archiving moves `1-Projects/<project>/` verbatim into `4-Archive/<project>/`. The project folder will no longer be in active Projects. Reusable extracts will be promoted first; original files are preserved unchanged in Archive. Confirm?

The user must say yes. No silent archive on a wrong recommendation.

**No flattening, no dedup, no pruning during archive.** Faithful preservation. Storage is cheap; recovery is search-driven.

**Path-rewrite during archive.** Inline markdown links inside moved files that reference old paths are rewritten to the new paths. `linkedDocs` (UUIDs) survives the move without rewriting. `## Sources` markdown links in distilled Resources are also updated to point at the new archived filepaths.

## Failure modes

- **Persisted task creation fails.** Distill aborts before plan review.
- **User rejects plan.** Persisted task `status: cancelled`; remains for audit.
- **Two operations recommended (sequence) but only one runs.** Watermark stamping is per-operation. If `refresh` succeeds and `promote` fails, the project's `lastDistilledAt` is **not** updated.
- **Per-action failure.** Persisted task row marked `status: failed` with error context. Remaining actions continue. Final summary surfaces failures. User reruns `/distill --resume` after fixing.
- **Wrong recommendation (e.g., archive on active project).** Archive specifically requires the user to actively select option 3 *and* re-confirm at the destructive prompt.
- **Mechanical pre-pass errors.** Abort distill before plan generation.
- **Concurrent distill on same workspace.** Another agent already holds the distill lock (the persisted task's `claimedBy` is set and `releaseAt` is in the future). Refuse and tell the user to wait or `--resume`.

## Resume

If the user invokes `/distill --resume`:

1. Run `bisque task list --status in-progress` filtered to distill tasks (`tasks/000*-distill-*`). Present a picker if more than one matches.
2. **Refuse to resume tasks whose action table contains a removed op** (`refresh-agentmd`, `refresh-summary`). These tasks were planned under the prior schema. Surface:

   > Task `000123` references action ops that no longer exist. Start a fresh `/distill refresh` instead, then delete this task: `bisque task delete 000123`.

3. **Auto-cancel tasks older than 7 days.** If `operationStartedAt` is >7 days old, mark `status: cancelled` rather than resuming; surface the same `bisque task delete` instruction.
4. Otherwise, read the persisted task body. Skip actions with `status: completed`. Pick up from the next `pending` (or `failed` if the user wants retries — ask).
5. For `failed` actions, ask the user whether to retry, skip, or abort the resume.
6. Continue per Step 6.

If `/distill` is invoked while a prior distill task is `in-progress` and the user did not pass `--resume`, offer resume: "An in-progress distill task exists (`000123`). Resume it instead of starting fresh?"

## Idempotency and watermarks

- **Workspace watermark:** `Workspace.lastDistilledAt` (ISO timestamp). Stamped at the end of every full-success workspace-mode run.
- **Project watermark:** stored in `frontmind/status.md` `metadata.lastDistilledAt`. Body is rewritten every run; the watermark frontmatter advances only on full-success.
- **Legacy carry-forward.** Only when `frontmind/status.md` is absent does the migration action carry forward a legacy `AGENT.md` `metadata.lastDistilledAt`.
- **No persona learnings cursor.** `promote` rescans persona learnings each run and relies on duplicate-detection to avoid re-promoting.
- **`--full` override.** Ignores all watermarks; bypasses the quality gate (every frontmind file unconditionally added to the rewrite plan). After a full run, watermarks are stamped to `now`.
- **No-watermark fallback.** First-ever distill on a workspace or project: scan all in-scope content. Heavier; subsequent runs are incremental. **No data migration required** — the absent-watermark path covers existing workspaces seamlessly.
- **Coverage short-circuit.** If no backmind doc has `updatedAt > lastDistilledAt`, the Coverage axis auto-passes (no LLM call). Idempotent across no-change runs.

## Self-exclusion

Distill task documents are excluded from `promote`'s candidate set. Filter by:
- Path: `tasks/000*-distill-*`
- Tag: `meta:distill`

Distill tasks are audit artifacts.

## Concurrent-write coordination

Both distill and `bisque agents refresh` write to AGENTS.md. Distill's project-mode run holds the existing concurrent-run lock on its persisted task; if `bisque agents refresh` is invoked outside distill during a distill run, it sees the active distill task and either waits or returns an error.

**Survey-time snapshot rule.** Distill operates on the survey-step snapshot of backmind. Backmind docs added mid-run are picked up on the next refresh. The watermark stamps survey-time, not execution-end-time, so the next run sees the missed docs as candidates. **Acknowledged drift, bounded by one cycle** — preferable to mid-execution re-survey, which would race indefinitely.

For `refresh + promote` sequences, refresh's frontmind rewrites complete before promote's plan-generation step reads them — promote sees freshly-written files. No mid-sequence inconsistency.

## V1 AGENTS.md content surface

Distill's `agents-refresh` and `agents-refresh-tree` actions both delegate to the same CLI primitive (`bisque agents refresh`), which owns the content surface of every AGENTS.md in the project subtree. This subsection summarizes what distill writes; `frontmind-backmind.md` is the authoritative ownership contract — see T0's rewrite there for the full table.

### V1 canonical section order

```
# <Heading>

**Purpose:** <one-line>
**Parent:** <parent path or "—">

## What's here
(mechanical — titles + full wrapped `summary` paragraph per in-dir doc, derived from `bisque list`)

## Subdirectories
(mechanical — derived from `bisque list`)

## Keywords
<!-- bisque-keywords:mechanical -->
(mechanical — alphabetized, deduped union of authored `keywords` + `tags` across in-dir docs)

## Notes for agents
<!-- bisque-preserve -->
(optional, hand-edited — preserved verbatim across `bisque agents refresh`)
<!-- /bisque-preserve -->
```

### Mechanical-keywords sentinel

The exact bytes `<!-- bisque-keywords:mechanical -->` (single line, no closing tag) on the first content line of a section mark it as mechanical: the section is regenerated wholesale on every refresh. Sections without the sentinel are preserved verbatim — `bisque agents refresh` assumes a user hand-edited them.

### Preserve fence

`<!-- bisque-preserve -->` ... `<!-- /bisque-preserve -->` is a paired fence that wraps any content the user wants to survive `bisque agents refresh`. It mirrors the existing `<!-- protected -->` ... `<!-- /protected -->` convention used by `frontmind/overview.md` rewrites (see "Programmatic preservation" above). The two fences are not interchangeable: `<!-- protected -->` is owned by the frontmind-rewrite path; `<!-- bisque-preserve -->` is owned by the AGENTS.md-refresh path.

### `## Notes for agents` auto-wrap

If a prior AGENTS.md body has a `## Notes for agents` section without the preserve fence (legacy hand-edit), the next `bisque agents refresh` wraps it on output — the section's body is spliced into a new `<!-- bisque-preserve -->` ... `<!-- /bisque-preserve -->` envelope. Existing fence-wrapped sections stay wrapped exactly as-is; the refresh never re-wraps content that's already fenced.

### V2 deferred

The following are explicitly **out of scope in V1** (deferred to V2 behind T8 promptfoo evidence + S4 pilot demand signal — until both fire, the items below are off the table):

- LLM-driven per-file outlines (body-structure outlines that require reading file content).
- Curated `## Glossary` with LLM-generated definitions. V2 reserves the `## Glossary` section label; do NOT introduce it in V1 under any other meaning.
- Sibling `AGENTS.outline.md` file.
- Per-section LLM re-analysis under any flag (including `--full` and `--walk-tree`).
- Workspace `--walk-tree` across project boundaries (the cap stays at the normal `--workspace` 10-project limit).

V2 promotion is gated on: (1) T8 promptfoo evidence demonstrating V1 quality with the mechanical surface, and (2) S4 internal smoke pilot demand signal from real users. Without both, the deferred items remain off the table — no exceptions for "it's just a small LLM call."

See `tests/promptfoo/scenarios/agents-md-context-load.yaml` for the V2 evidence-gating scenario — pass rate from a key-enabled run, paired with S4 pilot demand signal, is the gate.

## Closing rules

- **rewrite-from-sources, never seed from prior body.** Refresh actions reconstitute against backmind ground truth (this is the rewrite-from-sources contract above).
- **Programmatic preservation, not prompt-side.** `## Notes for agents` and `<!-- protected -->` blocks are extracted by regex and spliced back; never trusted to LLM "preserve verbatim" instructions.
- **Resolve legacy links independently of the bounded survey.** Target every prior `linkedDocs` UUID; moved paths keep UUIDs, deleted-or-inaccessible links become reviewed prune actions, and transient lookup failures leave the prior body intact.
- **Sources-backlink linter is mandatory** post-rewrite or prune. >40% pro-forma bullets, dangling `linkedDocs`, stale source paths, or unlinked body markdown → reject + retry once + leave prior on second failure.
- **Hand-edit protection** degrades the gate to delta-mode when a non-distill writer has touched the file. Validate only changed prose plus preserved-section link integrity; `<!-- protected -->` is the wider escape hatch.
- Never edit source documents in place during `refresh` or `promote`. Distillation outputs are *new* documents with link-backs.
- Never auto-create an Area, even after plan approval.
- Never silently create a near-duplicate Resource — always run the duplicate check.
- Never advance the watermark on a partial-success run.
- Never recommend or perform archive on an active project without re-confirmation.
- Never run unfiltered DynamoDB scans during survey.
- Never exceed the 10-project cap on `--workspace` mode.
- Never auto-create `frontmind/<workstream>.md` for backmind subdirs in the type-bucket skip-list (see `frontmind-backmind.md`).
