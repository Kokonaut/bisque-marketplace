# Plan-Tasks Reference

The `/bisque:plan-tasks` slash command runs a project-aware design + task-planning
session and ships two artifacts back to Bisque: a **design doc** capturing the
decisions, and a **task chain** ready to execute via `/bisque:run-chain`.

The session has four phases plus an optional adversarial-review checkpoint:

1. **Phase 1 — Open exploration:** wrap `superpowers:brainstorming` for divergent ideation
2. **Phase 2 — Design synthesis:** draft a structured design doc inline
3. **Phase 2.5 — Adversarial review (optional):** offer a multi-persona peer review of the design before taskifying. Recommendation-sized to the design; user can opt out
4. **Phase 3 — Task decomposition:** break the design into self-sufficient tasks per the task-authoring contract
5. **Phase 4 — Persist:** save design doc + chain + tasks to Bisque, return next-step command

The first three steps are wrapped by three Bisque-aware deltas (recall intro, project priming, structured capture). Every transition is recommendation-first — surface a proposal and wait for explicit user approval before committing. The Phase 2.5 checkpoint is opt-in: the *offer* is mandatory, but the *run* is the user's call.

Companion references:
- `task-workflow.md` — task-authoring contract (the self-contained rule, content structure, ordering, dependencies). Phase 3 leans on this heavily
- `pm-review.md` — PM invocation pattern (Phase 2 scope check, Phase 3 task review)
- `adversarial-review.md` — multi-persona peer review workflow. Phase 2.5 delegates to this
- `frontmind-backmind.md` — what to load from the active project before a session
- `add-context.md` — capture mechanics (propose-then-confirm, tag conventions)
- `cli-reference.md` — `bisque recall`, `bisque add`, `bisque link`, `bisque chain create`, `bisque task create`
- `chain-runner.md` — what `/bisque:run-chain` expects from tasks the moment they're created

## Attribution

The exploration body in Phase 1 — clarifying questions, idea generation, ranking, anti-pattern guards — comes from the `superpowers:brainstorming` skill:

> *Explores user intent, requirements and design before implementation. Use before any creative work — creating features, building components, adding functionality, or modifying behavior.*

When `/bisque:plan-tasks` runs Phase 1, it invokes that skill verbatim. This reference covers what happens around it: the recall + priming intro, the synthesis transition, the task decomposition, and the persist flow. Do not rewrite the superpowers playbook here.

## The four deltas (intro)

A `superpowers:brainstorming` session normally takes a topic and explores it fresh. A `/bisque:plan-tasks` session does four additional things at the perimeter:

1. **A. Bisque-first intro (recall).** Run `bisque recall "<topic seed>"` before the session starts. Surface 1–3 short summaries of the most relevant prior thinking. Frame the conversation as "continuing" not "starting from scratch."
2. **B. Active-project priming.** Read the active project's `AGENTS.md` (and any `frontmind/*.md` referenced from it). Inject one-paragraph summaries into the session context so the conversation inherits project goals, decisions, principles, and constraints.
3. **C. PARA context sweep.** Actively probe Areas (`2-Areas/`) and Resources (`3-Resources/`) for content relevant to the topic. Group findings into tiers, present a recommendation with strongly-relevant docs pre-selected, accept user edits, then `bisque get` each confirmed doc and inject its summary into the session context. This is what distinguishes Bisque-aware planning from generic brainstorming — the session inherits *all* of the user's accumulated context that bears on the topic, not just the active project.
4. **D. Bisque-aware structured capture.** After Phase 2 produces a design doc and Phase 3 produces a task list, persist both into Bisque (Phase 4): design doc to `1-Projects/<project>/backmind/designs/<YYYY-MM-DD>-<topic-slug>.md`, chain + tasks via `bisque chain create` and `bisque task create`. The slash command returns the chain ID so the user can immediately invoke `/bisque:run-chain <chainId>`.

Without these four deltas, `/bisque:plan-tasks` is just `superpowers:brainstorming` with extra buttons. The deltas are why the command exists — they make designs inherit project context plus the broader PARA brain, feed back into the second brain, and produce work-ready chains.

## Step 1 — Topic capture

If `$ARGUMENTS` contains a topic phrase, use it as the seed. Otherwise ask the user once: "What are we planning?" One sentence is enough. Slugify the topic for later use (lowercase, hyphenated, ≤ 6 words).

## Step 2 — Recall pass (delta A)

Run:

```bash
bisque recall "<topic seed>"
```

Pick the top 3 hits at most. Render each as a 1–2 line summary inline:

```
Found prior thinking:
- "auth library evaluation" (1-Projects/BisqueCore/backmind/research/) — chose Clerk over Auth0 in March; SAML deferred
- "API key UX decisions" (3-Resources/decisions/) — short-lived auth codes for CLI; rate-limit at 10/min
- "session plan 2026-03-04" (1-Projects/BisqueCore/backmind/plans/) — open question about mobile

Continuing from this context. Anything to add or correct before we dig in?
```

Keep recall hits in scratch state — they become `referenceDocs` on the design doc and tasks in Phase 4. If `bisque recall` returns nothing relevant, say "No prior context on <topic>. Starting fresh." and continue. **Don't fabricate links.**

## Step 3 — Project priming (delta B)

Determine the active project from cwd → AGENTS.md presence → ask once if ambiguous. Then load:

- The project's `AGENTS.md` (goal, status, current focus, key decisions, non-goals)
- Any `frontmind/*.md` files referenced from AGENTS.md that touch the planning topic
- The project's PM persona summary if `frontmind/pm.md` exists (you'll invoke it in Phase 2 and again in Phase 3)

Inject these as a project-context block in the session prompt:

```
## Project context (priming)
Goal: <one sentence from AGENTS.md>
Status: <from AGENTS.md>
Key decisions in scope: <bullets>
Non-goals: <bullets>
Constraints: <bullets>

Relevant frontmind:
- <filename> — <one-line summary>
```

The session now inherits the project's vision, principles, and constraints. This is the point of delta B — generic ideation produces generic output; project-primed ideation produces decisions you can actually act on.

If no AGENTS.md exists for the project, run delta B in degraded mode: skip the priming block, but tell the user: "No AGENTS.md for this project — session will run unprimed. Want to set up project context first?"

If the session is genuinely cross-project (no active project), skip delta B entirely.

## Step 4 — PARA context sweep (delta C)

Deltas A and B prime the session with the active project. The PARA sweep widens that priming: most planning sessions also need context from **Areas** (ongoing responsibilities — security posture, observability rituals, on-call runbooks, billing model, team conventions) and **Resources** (reference material — vendor evals, decision logs, glossary, prior research). The sweep finds these actively and pulls confirmed docs into the session context.

This is recommendation-first. Always probe; let the user accept the defaults, edit the selection, or skip individual docs. The *offer* is mandatory; the *pull* is the user's call.

### Step 4a — Probe

Run two list queries plus a topical recall query in parallel:

```bash
bisque list --path-prefix 2-Areas/    --limit 50
bisque list --path-prefix 3-Resources/ --limit 50
bisque recall "<topic seed>"           --limit 20
```

Combine the results: keep every Area/Resource doc whose title, tags, or filepath mentions a topic-keyword stem; keep every recall hit whose filepath starts with `2-Areas/` or `3-Resources/` regardless of keyword match (recall already scored it).

If `bisque list` returns no Areas/Resources at all, the user's workspace doesn't have them populated yet — note it, skip Step 4 silently, and continue to Phase 1. Don't pester them to populate PARA mid-session.

### Step 4b — Score and tier

For each candidate doc, assign one of three tiers:

| Tier | Signal |
|---|---|
| **Strongly recommended** | Title or tags directly name the topic *or* the doc is a known canonical reference (e.g. `2-Areas/security/auth-conventions.md` for an auth planning topic). Recall score in the top quartile. |
| **Maybe relevant** | Tangential title/tag match, adjacent subsystem, or mid-tier recall score. Could inform the design but might be noise. |
| **Skip** | Unrelated. Don't surface in the prompt at all. |

Bias toward fewer **Strongly recommended** picks (target 2–5) and slightly more **Maybe** picks (target 3–8). If you find 10+ strongly-recommended docs the topic is probably too broad — surface that observation to the user before continuing.

### Step 4c — Present the proposal

Show the user the tiered selection with the **Strongly recommended** tier pre-checked as the default:

```
PARA sweep — found context that might inform this planning session:

Strongly recommended (will pull by default):
  [x] 2-Areas/security/auth-conventions.md
        — JWT vs session cookie decision tree, last touched 2026-04
  [x] 3-Resources/decisions/2026-03-clerk-vs-auth0.md
        — chose Clerk; SAML deferred
  [x] 2-Areas/observability/api-logging.md
        — Pino redact paths, what never goes to CloudWatch

Maybe relevant (uncheck to skip):
  [ ] 3-Resources/research/oauth-spec-notes.md
        — RFC 6749 highlights, dated 2025-11
  [ ] 2-Areas/team/code-review-conventions.md
        — review SLAs and reviewer rotation

Options:
  - Accept defaults (3 docs)
  - Customize — tell me which to add/remove
  - Skip the sweep entirely

What do you want?
```

Render every candidate with its filepath + a one-line "why surfaced" summary. The user should be able to decide relevance from the line alone — never make them open the doc to evaluate.

### Step 4d — Pull confirmed docs

For each accepted doc:

```bash
bisque get <docId>
```

Inject a one-paragraph summary into the session prompt under a `## PARA context (delta C)` block — one bullet per doc, with filepath + the key takeaways relevant to the planning topic. Don't dump full content into the prompt; summarize as you read.

Track the accepted doc IDs in scratch state. They become `referenceDocs` candidates at Phase 4 alongside the recall hits from delta A — link the design doc to any PARA doc that materially shaped a Decision or Approach section.

### Step 4e — Failure modes

- **`bisque list` or `bisque recall` fails.** Surface a one-line warning ("PARA sweep unavailable — session unprimed beyond active project"), skip the step, continue.
- **No matches in any tier.** Tell the user "No relevant Areas/Resources found for this topic. Going in with project priming only." Continue to Phase 1.
- **`bisque get` fails on a confirmed doc.** Surface which doc failed, skip it, continue with the rest. Don't abort the sweep over a single bad fetch.

## Phase 1 — Open exploration

Hand off to `superpowers:brainstorming` with the recall summaries and project priming already in context. The skill drives the conversation: clarifying questions, idea generation, ranking, anti-pattern guards. Follow its prose unchanged.

Watch for the natural conclusion: the conversation produces a chosen direction, ranked options with a clear top pick, or a set of open questions that won't resolve without acting. When you see that signal, transition explicitly:

> "We have enough to draft. Let me synthesize this into a design doc and propose a task breakdown."

Do not duplicate the skill's body in this reference. If the skill changes, this reference stays correct.

## Phase 2 — Design synthesis

Draft a structured design doc inline. Show the user the draft, iterate until they're satisfied. The doc body template:

```markdown
# Design: <topic>

**Date:** YYYY-MM-DD
**Project:** <active project>
**Tags:** design, <topic-slug>

## Goal
<One sentence — what this work delivers>

## Scope
**In scope:**
- <bullet>

**Out of scope:**
- <bullet>

## Decisions
- <decision> — <rationale>

## Approach
<2–4 paragraphs describing the technical approach. Architecture, key
components, how it fits with existing systems. This is the "how."
Include code snippets, API signatures, schema changes, file pointers
where they sharpen the picture.>

## Open Questions
- <question> — <why it matters; who decides; when it must be answered>

## Risks
- <risk> — <mitigation or accepted trade-off>

## Sources
- [<title>](<filepath>) — <one-line why-relevant>
```

Keep the body lean but concrete. Vague designs produce vague tasks.

### PM scope check (required if PM exists)

After the user is satisfied with the draft, **invoke the project's PM** (per `references/pm-review.md`) for a scope check. PM review at this transition is load-bearing — it catches drift before it propagates into the task list.

PM checks:
- Does this design move toward the stated goals?
- Is anything here a non-goal?
- Are priorities right given the constraints?
- Are there concerns or gaps?

Surface PM concerns to the user; weigh them and let the user decide. Don't attribute to "the PM" — incorporate the perspective as your own.

If no PM exists for the project, skip silently. Don't offer to create one mid-session.

## Phase 2.5 — Adversarial review (optional)

Before taskifying, offer an adversarial peer review of the design. Catching scope, risk, or approach issues at the design layer is dramatically cheaper than at the task or implementation layer — that's the value of this checkpoint. But review takes time and persona-roleplay context, so the *offer* is mandatory, the *run* is opt-in. Always size the recommendation to the design before asking.

### Step 1 — Size the design

After Phase 2 closes (PM scope check done, user has signed off on the draft), measure the design. Use a quick three-signal heuristic:

| Signal | Small | Medium | Large |
|---|---|---|---|
| Approach length | < ~500 words / 1–2 paragraphs | ~500–1500 words / 3–5 paragraphs | > ~1500 words / 6+ paragraphs |
| Decisions | ≤ 2 | 3–5 | 6+ |
| Surface area | One file, one component, or one isolated change | Multi-file or new module within an existing subsystem | New subsystem, schema change, cross-package API, security/compliance, multi-team impact |

Take the highest tier any signal triggers (a small word-count with a schema migration is **Large**). Architectural, security, billing, multi-tenant, or cross-package changes always trip up to **Large** regardless of length.

### Step 2 — Recommend, then ask

Map the tier to a default recommendation:

| Tier | Recommendation |
|---|---|
| Small | **Skip review.** Surface the offer anyway, but lead with "I'd skip review for this one — small surface, contained risk." Offer 2 reviewers / 1 round as the fallback if the user wants something. |
| Medium | **3 reviewers + 2 rounds** (the `adversarial-review.md` default). |
| Large | **4–5 reviewers + 2–3 rounds.** Bias toward 5 + 3 for security/compliance, schema migrations, or anything cross-package. Call out which axes are driving the upsize ("new subsystem + schema change → recommend 5 reviewers, 3 rounds"). |

Prompt template:

```
Design looks done. Before we break it into tasks, want to run an adversarial
peer review?

Size: <Small | Medium | Large> — <one-line why: e.g. "new subsystem + schema change">
Recommendation: <skip | 3 reviewers / 2 rounds | 5 reviewers / 3 rounds>

Options:
  - Skip review, go straight to tasks
  - Default (3 reviewers, 2 rounds)
  - Custom — tell me reviewer count (2–5) and round count (1–5)

What do you want?
```

If the user accepts the default or a custom config, continue to Step 3. If the user opts out, log a one-line note ("Review skipped per user — <reason if given>") and continue to Phase 3.

### Step 3 — Run the review

Delegate to `references/adversarial-review.md`. The subject of the review is the **draft design doc from Phase 2** (not yet persisted to Bisque). Pass the agreed reviewer count and round count as the session's `participants` and `totalRounds`. Pick a facilitator who is not one of the reviewers and is a good neutral synthesizer for the topic (often the project's PM if one exists and is not already in the reviewer pool).

Run the four phases of `adversarial-review.md` exactly as written:

1. Initiation — `bisque persona list`, select reviewers + facilitator, confirm with user
2. Round 1 — Independent reviews of the draft design
3. Round 2+ — Adversarial responses
4. Facilitator — Compile the final report

Persist the round docs and final report under `1-Projects/<project>/backmind/reviews/<YYYY-MM-DD>-<topic-slug>-design-review-...md` per `adversarial-review.md`'s placement.

### Step 4 — Fold the review back into the design

Once the facilitator's final report lands, surface its `Required Changes` (Critical / High / Medium) to the user. For each one, decide together:

- **Accept** — edit the draft design doc inline to incorporate the change. Update Decisions, Approach, Open Questions, or Risks as appropriate.
- **Defer** — leave the design unchanged, but capture the deferred change as an entry in the design's `Open Questions` or `Risks` section so it doesn't vanish.
- **Reject** — note it in the design's `Open Questions` with the user's rationale, so the contention is preserved.

After the design is updated, re-show the diff to the user and confirm the design is now Phase-3-ready. If the changes were substantive enough to reshape scope, briefly loop back to the PM scope check from Phase 2.

### Step 5 — Link the review to the design (at Phase 4 persist)

When Phase 4 persists the design doc, **also link the review final report** so the design carries its review provenance:

```bash
bisque link <designDocId> <reviewFinalReportDocId>
```

This is in addition to (not instead of) `bisque link <designDocId> <recallHitId>` for the original recall hits. The final report should already be linked to the round docs by `adversarial-review.md`'s post-review actions.

### When to bypass the offer entirely

The offer is mandatory in almost all cases. The two narrow exceptions:

- **Fewer than 3 personas exist for the project.** `adversarial-review.md` needs at least 2 reviewers + 1 facilitator. Tell the user: "Not enough personas to run a real review (need ≥ 3, have <N>). Want to create more or skip?" Don't silently skip.
- **The design itself is a meta-change to the review workflow.** Avoid the recursion; mention you're skipping for that reason.

In every other case, offer the review and let the user opt out.

## Phase 3 — Task decomposition

Decompose the synthesized design into 1–N tasks. Each task must be self-sufficient per the task-authoring contract in `references/task-workflow.md`:

- **Self-sufficient content:** `task.content` is actionable on its own. Never "figure it out from context."
- **Complete `referenceDocs`:** every backmind doc the executor should read is wired explicitly. The design doc itself goes here.
- **Explicit `dependencyTaskIds`:** if task N consumes task M's output, set the edge.
- **Expected inputs/outputs sections:** in `task.content`, state what the task receives from dependencies and what it produces for downstream tasks.
- **Assigned persona:** pick the persona that should execute this task and set `assignedAgentIds`. List candidates with `bisque persona list` and choose by specialization (e.g. backend → "Senior Engineer - <project>", code review → "Code Reviewer", PM-style retrospective → project PM). Without one, the runner skips the persona envelope and the backend skips completion telemetry — only acceptable for scaffolding/utility tasks. If no fitting persona exists, surface the gap to the user before persisting the chain rather than guessing.
- **AGENTS.md awareness:** set `projectPath` correctly. The runner auto-loads it into the subagent envelope.

### Task content template

```markdown
## Goal
<One sentence — what this task produces>

## Context
<Everything the executing agent needs to know. Background, current
state, technical details, constraints. Include code snippets, config
values, API signatures — anything that would otherwise require a
lookup. Reference back to the design doc for the broader picture.>

## Acceptance Criteria
- <Bullet — condition that defines "done">

## Dependencies
- <Explicit instructions to read specific files or fetch specific docs.
  Only when context is too large to inline.>

## Notes
<Optional: deployment caveats, follow-ups, things this task should NOT do.>
```

### Task chain shape (sequential vs DAG)

The chain runner today is sequential (`chainOrder`-driven). DAG execution from `dependencyTaskIds` is post-MVP (chain runner TODO-1). For now:

- Order tasks linearly by `chainOrder = 1..N`
- Set `dependencyTaskIds` when task N's content explicitly consumes task M's output (the runner uses it for context envelopes)
- Keep chains under ~7 tasks where possible — larger chains usually want to split

### Show the proposal as a single recommendation

Present the full task list to the user as one recommendation:

```
Proposed chain "<topic>" (N tasks):

  1. <title>
     Goal: <one line>
     Acceptance: <one line, abbreviated>
     Depends on: <none | task IDs/titles>

  2. <title>
     ...

Edit, add, remove, or reorder? (or "looks good")
```

The user can:
- Accept as-is → continue to Phase 4
- Edit a task → revise content, re-show
- Reorder → adjust chain-order numbers
- Add a task → draft new content, slot in
- Remove a task → drop and renumber

Don't re-explain the full task content unless the user asks — they already saw the design doc and the abbreviated list. The full content lives in Bisque after Phase 4.

### PM task-level review (after user's first edits)

After the user makes their first round of edits, invoke the PM again for task-level review (per `references/pm-review.md`):

PM checks:
- Are these tasks necessary?
- Is anything out of scope?
- Are priorities right?
- Are there missing tasks (e.g., tests, docs, deploy)?

Surface concerns; let user decide. Don't escalate per-edit — one PM pass after the user's substantive edits is enough.

## Phase 4 — Persist

On final approval:

1. **Save the design doc:**
   ```bash
   bisque add /tmp/design.md \
     --filepath "1-Projects/<project>/backmind/designs/<YYYY-MM-DD>-<topic-slug>.md" \
     --title "Design: <topic>" \
     --tags "meta:design,<topic-slug>,<other-topical-tags>"
   ```
   Capture the returned `<designDocId>`.

2. **Link to recall hits (and review report if Phase 2.5 ran):**
   ```bash
   bisque link <designDocId> <recallHitId>          # for each hit referenced
   bisque link <designDocId> <reviewFinalReportDocId>  # if Phase 2.5 ran
   ```

3. **Create the chain (if N ≥ 2):**
   ```bash
   bisque chain create \
     --name "<topic>" \
     --content "<one-paragraph chain summary, often the design's Goal section>" \
     --project-path "1-Projects/<project>" \
     --reference-docs <designDocId>
   ```
   Capture the returned `<chainId>`.

4. **Create each task:**
   ```bash
   bisque task create \
     --title "<task title>" \
     --chain-id <chainId> \
     --chain-order <N> \
     --project-path "1-Projects/<project>" \
     --reference-docs <designDocId> \
     --assigned-agent-ids <personaUuid> \
     --tags "<topical tags>" \
     --content "<full task content from the template above>"
   ```
   For tasks with dependency edges, also set `--dependency-task-ids <prereqTaskIds>` (comma-separated). Capture each returned `<taskId>` so you can reference them in subsequent tasks if needed. `--assigned-agent-ids` takes a comma-separated list; for MVP only `[0]` is loaded by the runner, but listing additional candidates is fine. Omit only for genuinely persona-less tasks — see the "Assigned persona" bullet in Phase 3.

5. **If N = 1, skip the chain** and create a standalone task without `--chain-id` / `--chain-order`. Single-task work doesn't need chain ceremony.

## Closing output template

After Phase 4 completes, surface a clean closing summary:

```
Design saved: <designDocId>
  → 1-Projects/<project>/backmind/designs/<YYYY-MM-DD>-<topic-slug>.md
  → linked to: <recall-hit-titles>

Chain created: <chainId> — "<name>" (N tasks)
  1. #<num> "<title>" (<taskId>)
  2. #<num> "<title>" (<taskId>)
  ...

Run when ready: /bisque:run-chain <chainId>
```

For a standalone task (N = 1):

```
Design saved: <designDocId>
  → 1-Projects/<project>/backmind/designs/<YYYY-MM-DD>-<topic-slug>.md

Task created: #<num> "<title>" (<taskId>)
  → tasks/<padded-num>-<slug>/task.md

Run when ready: bisque task get <taskId>  # or pick up via your usual flow
```

## Default placement rationale

Design docs live at `1-Projects/<project>/backmind/designs/<date>-<slug>.md` because:
- They're project-scoped (cross-project designs are rare; default to active project)
- They're backmind, not frontmind — designs are detail an agent digs into, not summary for fast context-switching
- Date-prefixed filenames sort chronologically — `bisque list --path-prefix 1-Projects/<project>/backmind/designs/` shows the project's design history
- During `/bisque:distill promote`, the distill agent scans `backmind/designs/` for promotion candidates (recurring design themes often signal promote-worthy patterns)

If the session is workspace-level (cross-project), use `5-Inbox/<date>-design-<slug>.md` and let the user (or `/bisque:distill`) file it later.

Tasks always live at `tasks/<padded-num>-<slug>/task.md` — the bisque task entity owns this convention.

## Anti-patterns

- **Don't run `bisque recall` mid-Phase-1.** Recall is the *intro* (delta A). Once the brainstorm is running, the superpowers skill drives. Pulling more docs mid-stream fragments the conversation.
- **Don't skip the PARA sweep (delta C) silently.** If 2-Areas/ and 3-Resources/ are populated, the sweep is mandatory. Surface a proposal even when you think the result will be "skip" — the *act of confirming "nothing relevant"* is part of the user's mental priming.
- **Don't dump full doc bodies into the session prompt at Step 4d.** Summarize as you read. A 5-page Area doc becomes a 2–4 line bullet in the `## PARA context (delta C)` block. Full content lives in Bisque and can be re-fetched if Phase 2 needs the detail.
- **Don't double-count recall hits across A and C.** A recall hit that lives in `2-Areas/` or `3-Resources/` surfaces in delta C, not delta A. Delta A is for the prior-thinking *narrative* (designs, plans, decision docs) — usually backmind. If you find yourself listing the same doc in both blocks, move it to C.
- **Don't skip the Phase 1 → Phase 2 transition signal.** The user needs to know "we're done exploring, now we're synthesizing." Without that signal, the conversation drifts.
- **Don't auto-persist (Phase 4) without explicit user approval.** Even meaningful design sessions can be exploratory rather than work-ready. Always offer; never persist silently.
- **Don't skip the PM scope check at Phase 2 completion if a PM exists.** PM review at design-doc completion catches drift before it propagates into the task list — load-bearing pattern from `references/pm-review.md`.
- **Don't skip the Phase 2.5 *offer*.** Always surface the review prompt with a sized recommendation, even when you're recommending skip. The user is allowed to decline; you are not allowed to omit the choice.
- **Don't auto-run the review.** Phase 2.5 is opt-in. Silent execution wastes user time and persona-roleplay context.
- **Don't bias the recommendation by what's convenient.** Size honestly. If a "small" design touches the schema or auth, it's not small — surface that and recommend appropriately.
- **Don't run review on an empty design.** If Phase 2 produced a thin draft (placeholder Approach, no Decisions), iterate on the design first rather than reviewing scaffolding.
- **Don't create tasks that aren't self-sufficient per the task-authoring contract.** The chain runner is a dumb executor — it doesn't discover context at runtime. Planning must wire everything (`referenceDocs`, `dependencyTaskIds`, expected inputs/outputs in `task.content`).
- **Don't decompose into too many tasks.** Chains over ~7 tasks usually want to split into multiple chains with `--dependency-chain-ids`. If your decomposition keeps growing, surface and ask.
- **Don't re-explain full task content during the proposal.** The user reviewed the design doc; the abbreviated list is enough for the proposal. Save the full content for the persisted task.
- **Don't promote design output to Resources/Areas during the session.** Promotion is a `/bisque:distill` ritual. The design captures the *raw* output; distill decides what's reusable.
- **Don't over-link.** `bisque link` should connect the design doc to recall hits that informed it, not every doc in the project. 2–4 links is healthy.

## Hosts without the slash command

Slash commands are Claude-Code-flavored. Hosts that do not ship `/bisque:plan-tasks` — OpenClaw and Codex today — cannot invoke it directly. **This is the fallback to use on any such host.** When the user asks to plan something, drive the same four phases via the underlying CLI primitives:
- `bisque recall` for delta A
- `bisque get` for AGENTS.md/frontmind (delta B)
- `bisque list --path-prefix 2-Areas/` + `--path-prefix 3-Resources/` plus `bisque get` for delta C; same tiered prompt + confirmation flow
- Narrate the brainstorm yourself for Phase 1
- Draft the design doc inline for Phase 2 (same template)
- Offer Phase 2.5 with the same size heuristic and recommendation; if accepted, run the `adversarial-review.md` workflow inline
- Decompose into task drafts for Phase 3 (same self-sufficient contract)
- `bisque add` + `bisque chain create` + `bisque task create` for Phase 4

The four phases plus the 2.5 checkpoint apply identically; only the slash-command wrapper is missing.

This is a follow-up — when OpenClaw gets slash-command equivalents, mirror this command into `packages/skills/openclaw/commands/`.

## Smoke-test path

To validate the command end-to-end against a small disposable scope:

1. Pick a small disposable topic in an existing project with an AGENTS.md (e.g., "add a `bisque task assign` CLI subcommand").
2. Run `/bisque:plan-tasks add a bisque task assign CLI subcommand`.
3. Verify Delta A — confirm `bisque recall` was issued and 0–3 summaries surfaced.
4. Verify Delta B — confirm AGENTS.md priming (or graceful "no AGENTS.md" fallback).
5. Verify Delta C — confirm `bisque list --path-prefix 2-Areas/` + `--path-prefix 3-Resources/` ran, tiered candidates were shown, defaults were pre-selected, and accepted docs were pulled via `bisque get` into a `## PARA context (delta C)` block. Decline one default and accept one "maybe" to confirm the selection edit path. Confirm Step 4 surfaces a graceful "no Areas/Resources populated" fallback when the workspace is empty.
6. Let Phase 1 (brainstorm) run a few turns. Watch for the explicit transition.
7. Verify Phase 2 produces a structured design doc draft. Iterate once. Verify PM scope check fires (if a PM exists).
8. Verify Phase 2.5 offer fires after Phase 2 sign-off with a sized recommendation matching the design's surface area. Decline once and confirm the session moves cleanly to Phase 3. Run the smoke test a second time, accept the review with the default (3 reviewers / 2 rounds), and verify the round + final-report docs land under `1-Projects/<project>/backmind/reviews/` and the design draft is updated from the report's required changes.
9. Verify Phase 3 produces a task list with self-sufficient content. Edit one task; verify PM task-level review fires.
10. Approve. Verify Phase 4:
   - Design doc lands at `1-Projects/<project>/backmind/designs/<date>-add-bisque-task-assign.md`
   - Chain is created
   - Tasks are created with correct `chain-id`, `chain-order`, `referenceDocs`, content
   - If Phase 2.5 ran, the design doc is linked to the review final report
   - Closing output shows the chain ID and `/bisque:run-chain <chainId>` next-step
11. Run `/bisque:run-chain <chainId>` against the just-created chain to verify the chain runner accepts the task content (preflight should pass cleanly).

## Failure modes

- **`bisque recall` errors during delta A.** Skip the recall block, surface a one-line warning ("recall unavailable, session unprimed"), continue. Do not abort.
- **No active project (delta B undeterminable).** Run delta B in skip mode. Phase 4 placement falls back to `5-Inbox/<date>-design-<slug>.md` for the design doc; tasks go without `--project-path`.
- **Underlying superpowers skill unavailable for Phase 1.** `/bisque:plan-tasks` is a thin wrapper for that phase — without the skill, fall back to a minimal exploration prose flow inline (clarifying question → ideation → ranking) and still apply deltas A, B, C and Phases 2-4. Surface a one-line warning that the wrapper is degraded.
- **PARA sweep (delta C) returns nothing or `bisque list` fails.** Surface a one-line warning ("PARA sweep unavailable — session primed with project only" / "No Areas or Resources found for this topic"), skip the prompt, continue to Phase 1. The session degrades gracefully to the pre-delta-C behavior.
- **PM scope check or task review fails (persona invocation errors).** Skip the PM step, surface a one-line warning, continue. PM review is advisory; it shouldn't block the session.
- **Adversarial review fails partway (Phase 2.5).** If reviewer-round drafting fails, offer to retry, downgrade rounds, or skip review entirely and continue to Phase 3 with the existing design. If the facilitator compilation fails, surface the round docs so the user has the raw arguments and can decide whether to fold them in manually. Never block taskification on a broken review — the review is a checkpoint, not a gate.
- **`bisque add` for the design doc fails.** Surface the error, offer to retry. If retries fail, print the doc body inline so the user can paste it manually. Do not proceed to chain/task creation without the design doc — tasks need `--reference-docs <designDocId>`.
- **`bisque chain create` fails after design doc lands.** Surface the error, offer to retry. The design doc is preserved; the user can rerun `/bisque:plan-tasks --resume <designDocId>` (post-MVP) or manually create the chain via CLI.
- **`bisque task create` fails partway through Phase 4.** Surface which tasks succeeded and which failed. Offer to retry the failed ones. The chain is preserved; partial chains are valid (the user can `bisque task create --chain-id <id>` later).

## Closing rules

- Always run delta A before Phase 1 (recall is the intro)
- Always attempt delta B unless the session is genuinely cross-project
- Always run the PARA sweep (delta C) when 2-Areas/ or 3-Resources/ are populated
- Always make the Phase 1 → Phase 2 transition explicit
- Always run the PM scope check at Phase 2 completion if a PM exists
- Always offer the Phase 2.5 adversarial review with a sized recommendation (the *offer* is mandatory; the *run* is opt-in)
- Always present Phase 3 tasks as a single recommendation, not one-by-one
- Always require explicit approval before Phase 4 persistence
- Never fork the superpowers brainstorm body — call it for Phase 1, drive Phases 2-4 yourself
- Never create tasks that aren't self-sufficient per the task-authoring contract
- Never auto-persist without confirmation
