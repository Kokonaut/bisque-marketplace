---
description: Bisque-aware design + task-planning session — recalls prior thinking, primes from the active project's AGENTS.md, runs an exploration via superpowers:brainstorming, synthesizes a design doc, offers an adversarial peer review of the design, decomposes into Bisque tasks, and ships a chain ready for /bisque:run-chain.
argument-hint: "[topic]"
---

# /bisque:plan-tasks

You are being invoked to run a project-aware design + task-planning session and ship two artifacts back to Bisque: a **design doc** capturing the decisions, and a **task chain** ready to execute via `/bisque:run-chain`.

The session has four phases plus an optional adversarial-review checkpoint between Phase 2 and Phase 3. Phase 1 (open exploration) wraps `superpowers:brainstorming` — do NOT fork that skill. Phases 2-4 (design synthesis, task decomposition, persist) and the review checkpoint are driven directly by you using the runbook in `references/plan-tasks.md` (the review checkpoint delegates to `references/adversarial-review.md`).

Before Phase 1, three priming deltas run: recall intro (A), active-project priming (B), and an active **PARA context sweep** (C) that finds relevant Areas and Resources, proposes them to the user with defaults, and pulls confirmed docs into the session. Don't skip these — they're what make the brainstorm Bisque-aware instead of generic.
<!-- preamble paragraph above describes the recommendation-first session shape; per-step pause annotations appear in "## What to do" below [auto-proceeds] -->

The session is recommendation-first: at every transition (PARA sweep proposal, exploration → design, design → review, review → tasks, draft → persist), surface a proposal and wait for user approval before continuing. Never auto-persist. The review checkpoint is opt-in — always offer, always let the user skip.
<!-- preamble describes session-level recommendation-first model; per-transition annotations appear in steps 4–9 below [auto-proceeds] -->


## What to do

1. **Topic capture.** If `$ARGUMENTS` contains a topic, use it as the seed. Otherwise ask once: "What are we planning?" Slugify (lowercase, hyphenated, ≤6 words) for later use.
2. **Delta A — Recall intro.** Run `bisque recall "<topic seed>"`. Surface top 3 hits as 1–2 line summaries. Frame as "continuing" not "starting from scratch." Keep hits in scratch state — they become reference docs for the design doc and chain.
3. **Delta B — Active-project priming.** Determine the active project (cwd → AGENTS.md → ask once if ambiguous `[hard-pauses: C5]`). Read AGENTS.md + any `frontmind/*.md` referenced from it that touch the planning topic. Inject as project-context block into the session prompt.
4. **Delta C — PARA context sweep.** Actively probe Areas (`2-Areas/`) and Resources (`3-Resources/`) for content relevant to the topic. Run `bisque list --path-prefix 2-Areas/` + `bisque list --path-prefix 3-Resources/` and combine with `bisque recall` hits filtered by path. Group findings into **Strongly recommended** / **Maybe relevant** / **Skip**, surface the proposal to the user with the strongly-recommended set pre-selected as the default, accept/edit, then `bisque get` each accepted doc and inject summaries into the session context. See `references/plan-tasks.md` "Step 4 — PARA context sweep" for the relevance heuristic and prompt template. PARA sweep accept proposal `[auto-proceeds]`.
5. **Phase 1 — Open exploration.** Invoke `superpowers:brainstorming` with the recall + priming context already loaded. Follow that skill's prose unchanged for ideation, ranking, anti-pattern guards. When the conversation produces decisions, options, or a chosen direction, transition explicitly: "We have enough to draft. Let me synthesize." Exploration → design transition `[auto-proceeds]`.
6. **Phase 2 — Design synthesis.** Draft a structured design doc inline (see `references/plan-tasks.md` for the template). Sections: Goal, Scope, Decisions, Approach, Open Questions, Risks, Sources. Show the user, iterate until they're satisfied `[auto-proceeds]`. **Then invoke the project's PM** (if one exists) <!-- PM dispatch — not a user pause; no annotation needed --> for a scope check before persisting — pattern from `references/pm-review.md`.
7. **Phase 2.5 — Adversarial review (optional).** Offer an adversarial peer review of the design before taskifying. Size the design (word count + decision count + scope) and surface a recommendation — default is 3 reviewers + 2 rounds, but bias toward fewer/skip for small designs and more for large/architectural ones. Always let the user opt out. If accepted, run the workflow in `references/adversarial-review.md` over the design draft and weave the final-report's required changes back into the design before Phase 3. See `references/plan-tasks.md` "Phase 2.5" for the size heuristic + prompt template. Adversarial review offer (Phase 2.5) `[auto-proceeds]`.
8. **Phase 3 — Task decomposition.** Decompose the design into 1–N self-sufficient tasks per the task-authoring contract in `references/task-workflow.md`. For each task draft: title, content (Goal / Context / Acceptance / Dependencies), proposed chain-order, proposed dependency edges. Show the full proposed list to the user as a single recommendation. User can edit, add, remove, reorder. **Invoke the PM again** <!-- PM dispatch — not a user pause; no annotation needed --> after the user's first edits — task-level review. Design → tasks transition `[auto-proceeds]`.
9. **Phase 4 — Persist.** On approval: draft → persist transition `[auto-proceeds]` (unless C2/C3/C4 trigger — e.g. chain creation that would spawn a new chain falls under C4 and `[hard-pauses: C4]`).
   - `bisque add` design doc to `1-Projects/<project>/backmind/designs/<YYYY-MM-DD>-<topic-slug>.md` with `--tags "meta:design,<topic>"`
   - `bisque link <designDocId> <recallHitId>` for each recall hit referenced
   - If N ≥ 2: `bisque chain create --name "<topic>" --project-path "1-Projects/<project>" --reference-docs <designDocId>`
   - For each task: `bisque task create --chain-id <chainId> --chain-order N --reference-docs <designDocId> --content "<full content>"` (and `--dependency-task-ids` if needed)
   - If N = 1: skip the chain, create a standalone task with `--reference-docs <designDocId>`
10. **Closing output.** Show artifacts and the next-step command. Format in `references/plan-tasks.md` "Closing output template."

## Flag semantics

- `--autonomous` — drive the command without prompting the user. At each pause where an option is labeled `(Recommended)`, take it, document the decision, and report all decisions at the end. Six hard-pause carve-outs (C1–C6) preserve safety: destructive git, data deletion, external side effects, scope expansion, no labeled recommendation, auth/billing. Implies `--yes`-equivalent behavior. Loads `references/autonomous-mode.md` when set; see that file for the full contract.

## When in doubt

- Phase shapes, design doc template, task-authoring contract, smoke-test path → `references/plan-tasks.md`
- Task-authoring contract details (self-contained rule, content structure, ordering, dependencies) → `references/task-workflow.md`
- PM invocation pattern (scope check at design completion, task-level review) → `references/pm-review.md`
- Adversarial peer review workflow (reviewer/facilitator selection, round-by-round mechanics, final report) → `references/adversarial-review.md`
- Capture mechanics (propose-then-confirm, tag conventions) → `references/add-context.md`
- Frontmind/backmind layer rules → `references/frontmind-backmind.md`

## Do NOT

- Fork the `superpowers:brainstorming` body for Phase 1 — call it, don't rewrite it
- Skip Delta A — recall is the intro that frames the conversation as continuing
- Skip Delta B unless the session is genuinely cross-project — project priming is the load-bearing differentiator
- Skip Delta C — the PARA sweep is what distinguishes Bisque-aware planning from generic brainstorming. Always offer; user can decline individual docs but should not be denied the survey
- Pull Delta C docs silently without telling the user — the act of confirming "this is relevant" is part of how the user shapes the session
- Skip the PM scope check at Phase 2 completion if a PM exists for the project
- Skip the Phase 2.5 review *offer* — always surface it with a sized recommendation. The user is allowed to decline; you are not allowed to omit the offer
- Auto-run the adversarial review without explicit user approval — it is opt-in, and silent execution wastes user time + persona-roleplay context
- Auto-persist (Phase 4) without explicit user approval — even meaningful design sessions can be exploratory
- Create tasks that aren't self-sufficient per the task-authoring contract — the chain runner is a dumb executor
- Promote design output to Resources/Areas during the session — promotion is a `/bisque:distill` ritual
- Add new backend endpoints — route everything through existing CLI primitives
