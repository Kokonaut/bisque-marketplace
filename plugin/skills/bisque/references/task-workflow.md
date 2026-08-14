# Task Workflow Reference

This document defines the plan-to-execution workflow for multi-step work. Tasks are coordinated through chains, which represent parallelizable workstreams.

---

## Overview

The workflow has four phases:

```
Plan -> Organize into Chains -> Create Tasks -> Execute
```

1. **Plan** -- Write a plan document capturing the full scope
2. **Organize into Chains** -- Group work into parallelizable workstreams
3. **Create Tasks** -- Within each chain, create ordered, self-contained tasks
4. **Execute** -- Any agent picks up and executes tasks

---

## Task-Authoring Contract (Required for Chain Runner)

Tasks that will be executed by `/bisque:run-chain` must be self-sufficient at authoring time. The runner is a dumb executor -- it does not discover context at runtime. Planning must wire everything.

When creating tasks (especially via a chain), ensure each task has:

1. **Self-sufficient content.** `task.content` is actionable on its own. Never "figure it out from context."
2. **Complete `referenceDocs`.** Every backmind doc the executor should read is wired explicitly. Do not rely on `bisque recall`.
3. **Explicit `dependencyTaskIds`.** If task N consumes task M's output, set the edge. The runner only forwards dependency results along set edges.
4. **Expected inputs section.** If the task has dependencies, `task.content` should state: *"You will receive: <summary> from task M."*
5. **Expected outputs section.** `task.content` should state: *"You should produce: X (will be consumed by task N+1)."* Downstream tasks get predictable hand-offs.
6. **Persona assignment.** Set `assignedAgentIds` to the persona that should execute the task. The runner loads only `[0]` for MVP (multi-persona is TODO-2), and the backend bumps that persona's `tasksCompleted` + `lastActive` when the task transitions to `done`. Without an assigned persona, telemetry silently no-ops — only skip when the task is genuinely persona-less (scaffolding, throwaway utility). Discover persona UUIDs via `bisque persona list`; if no fitting persona exists, surface the gap to the user before authoring the chain.
7. **AGENTS.md awareness.** Set `projectPath` correctly. The runner auto-loads that project's AGENTS.md into the subagent envelope. For cross-project tasks, call that out in `task.content`.

---

## Pickup mode

Tasks can optionally pin themselves to a **claimant class** so the wrong kind of agent can't pick them up.

- **`pickupMode: "autonomous"`** — for unattended pollers where a human grab would be incorrect. Examples: overnight cleanup, scheduled distill refresh, throughput-bound batch jobs. An interactive agent that claims one of these would either waste cycles or silently complete a task whose value depended on the unattended cadence.
- **`pickupMode: "interactive"`** — for human-in-the-loop decisions an autonomous runner would silently bypass. Examples: compliance gate (S1/S2/S3 founder drafts), design review, charter pivot, anything that calls for judgment, conversation, or a hand-edit.
- **Default = omit.** The restriction is opt-in. Tasks without `pickupMode` are unrestricted — any claimant class can pick them up. **Most chain-runner-authored tasks should remain unrestricted** — the chain runner is an interactive surface that defaults to the interactive claimant class.

On claim, the backend enforces a class assertion. A `pickupMode: "interactive"` task only accepts `claimantClass: "interactive"`; same for autonomous. Mismatches return HTTP 403 with envelope `{ error: "pickup-mode-denied", code: "PICKUP_MODE_DENIED", expected, actual }`. The CLI renders this as `Task requires claimant class <expected> but claim asserted <actual>.` and exits with `ExitCode.POLICY_DENIED = 4` (non-recoverable — no retry loop). Class assertion is enforced **pre-OCC** backend-side, so `pickup-mode-denied` wins over `lock-held` when both would fire.

The only surface that should ever assert `claimantClass: "autonomous"` is an unattended poller. Every other surface (Claude Code, OpenClaw heartbeat, MCP, `/bisque:run-chain`, ad-hoc CLI) leaves the flag unset and defaults to interactive. See `references/autonomous-poller.md` for the minimal poller loop.

---

## Swarm-Mode Authoring Additions

These extra rules apply when authoring chains intended to run under `/bisque:run-chain --swarm`. They are *additive* to the contract above — sequential chains do not need any of this. See `references/chain-runner-swarm.md` for the runtime playbook.

### `chain.metadata.contentShape` (required for swarm)

Every chain must tag its `chain.metadata.contentShape` with one of two values:

- **`mechanical`** — code, schemas, configs, fixtures, generated artifacts. Conflicts are usually structural and the restricted-class merger can handle whitespace/import-line cases without semantic judgment. **Required for swarm.**
- **`prose`** — anything an agent would write as natural language. Skill prose, AGENTS.md nav, design docs, project memory. **Swarm refuses prose chains** because non-overlapping textual additions to the same prose doc are usually semantic conflicts (two paragraphs about the same idea) that the restricted classifier cannot detect.

The tag is **binary** — there is no `mixed`. If a chain straddles both, split it: one mechanical chain for the code, one prose chain (sequential) for the docs.

**File-glob validation rule (planner-enforced).** Refuse to author a chain as `mechanical` if any task's planned file-touches match these globs:

- `packages/skills/**/*.md`
- `**/AGENTS.md`
- `docs/**/*.md`
- `*/CLAUDE.md`

Any of these forces `contentShape: "prose"`. The validation is symmetric — refuse to tag a chain `prose` if no task touches any of the listed prose-shaped paths AND every task's file-touches are clearly in code/config territory (the planner should re-prompt for `mechanical`).

> **Note:** This validation is documented as a planner-level skill rule. Runtime CI enforcement (a script that scans tasks at chain-author time and rejects misclassifications) is a separate follow-up — the rule is binding on the authoring agent regardless.

### Subagent Context Envelope — U-shape pinning (swarm only)

In sequential mode the envelope template lives in `chain-runner.md` § "Subagent Context Envelope" and is assembled fresh per task. **In swarm mode the envelope is pinned in a U-shape**: positive scope statement at the start, static refs (cacheable across waves) in the middle, per-task suffix and prohibition stack at the end. This is the verbatim template — copy it exactly when authoring the swarm dispatch flow:

```
[ENVELOPE START — positive scope]
You are working on task <ID>: <Title>.
Goal: <one sentence>
Acceptance: <bullets>
Your scope is exactly what this task describes. Anything outside is forbidden.

[STATIC SKILL + CHAIN-RUNNER + TASK-WORKFLOW REFS]
[CACHE BREAKPOINT]

[PER-TASK SUFFIX]
WORKTREE_PATH: <abs path>
WORKTREE_BRANCH: swarm/<cid>/task-<tid>
BASE_COMMIT: <ref>

SIBLING_TASKS_OUT_OF_SCOPE (running concurrently — DO NOT do their work):
- <id> "<title>"
- <id> "<title>"

[ENVELOPE END — prohibitions immediately before dispatch]
Hard rules:
- Work entirely inside WORKTREE_PATH.
- Make commits on WORKTREE_BRANCH only.
- Do NOT push, switch branches, or touch other worktrees.
- Do NOT do work claimed by sibling tasks listed above.
Your final branch state is what gets merged.
```

**Why the U-shape:** long-context attention degrades in the middle of a prompt (Liu et al. *Lost in the Middle*; Adobe NoLiMa). Recall is strongest at the very start and at the very end. The positive scope opener and the prohibition stack are the two pieces the subagent must internalize — both go where attention is highest. The static reference content sits in the middle where recall is weakest, but it is also the cacheable section, which trades raw recall for cost and TTFT.

**The cache breakpoint is load-bearing.** Everything above the `[CACHE BREAKPOINT]` marker is identical across every subagent in every wave — that prefix gets a cache hit. Per-task variables (`WORKTREE_PATH`, `WORKTREE_BRANCH`, `BASE_COMMIT`, `SIBLING_TASKS_OUT_OF_SCOPE`) MUST sit after the breakpoint. Putting them anywhere in the cacheable prefix invalidates the cache for every subagent.

---

## Phase 1: Plan

Write a plan document that captures the full feature scope. Store it in the project's backmind.

```bash
bisque add /tmp/feature-plan.md --project "ProjectName"
bisque move <docId> --to "1-Projects/ProjectName/backmind/plans/feature-name-plan.md"
```

The plan contains:
- **Goal** -- what this work delivers
- **Scope** -- what's included and excluded
- **Workstreams** -- logical groupings of work
- **Dependencies** -- ordering constraints between workstreams
- **Acceptance criteria** -- how to know the work is done

This is the "why and what." The chains and tasks are the "how."

**PM Review:** After drafting the plan, invoke the PM subagent (see `references/pm-review.md`). Pass the plan document as review material. The PM checks: Does this plan move toward the stated goals? Is anything missing? Is anything here a non-goal? Incorporate PM feedback before proceeding to chains.

---

## Phase 2: Organize into Chains

Analyze the plan and group work into parallelizable workstreams. Each workstream becomes a chain.

```bash
# Create independent chains
bisque chain create \
  --name "Backend API" \
  --content "Build REST endpoints for payment processing" \
  --project-path "1-Projects/ProjectName" \
  --reference-docs <planDocId>

bisque chain create \
  --name "Frontend Components" \
  --content "Build React components for checkout flow" \
  --project-path "1-Projects/ProjectName" \
  --reference-docs <planDocId>

# Create a dependent chain (waits for both above to complete)
bisque chain create \
  --name "Integration Tests" \
  --content "End-to-end tests for payment flow" \
  --project-path "1-Projects/ProjectName" \
  --reference-docs <planDocId> \
  --dependency-chain-ids <backendChainId>,<frontendChainId>
```

### Chain Dependency Patterns

Chains without `--dependency-chain-ids` can run concurrently by different agents. Chains with dependencies wait until all prerequisite chains are complete.

**Fan-out:** One chain completes, unblocking two or more parallel chains.

```
Chain A (setup)
  -> Chain B (backend)    [depends on A]
  -> Chain C (frontend)   [depends on A]
```

**Fan-in:** A chain waits for multiple workstreams to complete.

```
Chain B (backend)   \
                     -> Chain D (integration)  [depends on B and C]
Chain C (frontend)  /
```

**Diamond:** Combines fan-out and fan-in.

```
Chain A (setup)
  -> Chain B (backend)   [depends on A]
  -> Chain C (frontend)  [depends on A]
       -> Chain D (integration)  [depends on B and C]
```

**Sequential:** A simple linear chain of workstreams.

```
Chain A -> Chain B -> Chain C
```

### Chain Status

| Status | Meaning |
|--------|---------|
| `active` | Chain is in progress or ready for work |
| `completed` | All tasks in the chain are done |
| `cancelled` | Chain was abandoned |

---

## Phase 3: Create Tasks

Within each chain, create ordered, self-contained tasks.

```bash
bisque task create \
  --title "Add JWT validation middleware" \
  --chain-id <chainId> \
  --chain-order 1 \
  --project-path "1-Projects/ProjectName" \
  --pickup-mode interactive \
  --content "## Goal
Validate JWT tokens on all authenticated routes.

## Context
We use Clerk for auth. Tokens are RS256, issued by clerk.example.com.
The gateway currently has no auth -- all routes are open.
Expected header format: Authorization: Bearer <token>

## Acceptance Criteria
- Middleware validates signature and expiry
- 401 returned for invalid/missing tokens
- Health endpoint excluded from auth

## Dependencies
- Read src/middleware/ for existing middleware patterns before starting"
```

The `--pickup-mode` flag is **optional** — omit it for unrestricted tasks (the common case). Set it to `interactive` or `autonomous` only when you want to restrict which claimant class can pick the task up; see the "Pickup mode" section above for the decision criteria.

### The Self-Contained Task Rule

A task's `content` field contains everything an agent needs to execute it. No extra context lookups required.

**The rule:** If a task's content is too large, the task itself is too large -- split it into smaller tasks.

**The escape hatch:** If deep research or a specific file is critical, the task content includes an explicit dependency resolution instruction:
- "Read `src/middleware/auth.ts` before starting"
- "Retrieve Bisque doc <docId> for the full API spec"

These are deliberate instructions written by the planning agent, not implicit context fetching. The executing agent follows them as part of task execution.

### Task Content Structure

Good task content follows this pattern:

```markdown
<!-- task metadata (set via CLI flags, not embedded in content):
     --chain-id, --chain-order, --project-path, --reference-docs,
     --pickup-mode (optional: "interactive" | "autonomous") -->

## Goal
[One sentence -- what this task produces]

## Context
[Everything the executing agent needs to know. Background, current state,
technical details, constraints. Include code snippets, config values,
API signatures -- anything that would otherwise require a lookup.]

## Acceptance Criteria
[Bullet list of conditions that define "done"]

## Dependencies (optional)
[Explicit instructions to read specific files or fetch specific docs.
Only when the context is too large to inline.]
```

### Task Ordering

Tasks within a chain execute sequentially via `--chain-order`. Use sequential integers starting from 1 when authoring a fresh chain.

```bash
bisque task create --title "Step 1: Schema" --chain-id <id> --chain-order 1 --content "..."
bisque task create --title "Step 2: Service" --chain-id <id> --chain-order 2 --content "..."
bisque task create --title "Step 3: Route" --chain-id <id> --chain-order 3 --content "..."
```

`chainOrder` accepts decimals — use a fractional value to insert between two existing tasks without renumbering. To slot a new critical task between order `2` and `3`, create or update it with `--chain-order 2.5`. The chain runner sorts numerically. Re-canonicalize to integers later if the ordering becomes hard to read.

```bash
bisque task update <taskId> --chain-order 2.5
```

### Standalone Tasks

Tasks without a `--chain-id` are standalone. Use these for one-off work items that don't belong to a workstream.

```bash
bisque task create --title "Fix typo in README" --content "..." --project-path "1-Projects/ProjectName"
```

### PM Review of Tasks

After drafting all tasks for a chain (or batch of chains), invoke the PM subagent before creating them. Pass the task list (titles and content summaries) as review material. The PM checks: Are these tasks necessary for the project goals? Is anything out of scope? Are priorities right? See `references/pm-review.md` for the full invocation pattern.

---

## Phase 4: Execute

Any agent picks up work by claiming tasks.

### Execution Workflow

```bash
# 1. Find available work
bisque task list --status queued --chain-id <chainId>

# 2. Claim a task (acquires a lease-based lock)
bisque task claim <taskId> --agent "claude-code-laptop"

# 3. Read the task content
bisque task get <taskId>

# 4. Execute the work
# Agent reads content -> resolves any dependency instructions -> does the work

# 5. Mark as done
bisque task update <taskId> --status done

# Or mark as blocked if stuck
bisque task update <taskId> --status blocked --content "Updated content with blocker details"
```

### Task Lifecycle

```
queued -> in-progress -> done
                      -> blocked -> queued (after unblock)
                      -> cancelled
```

| Status | Meaning |
|--------|---------|
| `queued` | Ready for an agent to pick up |
| `in-progress` | Claimed by an agent, work underway |
| `blocked` | Cannot proceed, waiting on something |
| `done` | Work completed successfully |
| `cancelled` | Task abandoned |

### Reassigning unfiled tasks

Reassignment is suggestion-first and always confirmed one task at a time. Fetch the workspace
structure and the full task, then propose one existing live project with a short rationale. If the
evidence is weak or points to multiple projects, show the evidence and ask which project owns the
task. Do not present a bare project dropdown and do not guess.

After the user confirms this specific task, carry the version returned by `task get` into the
read-modify-write. Change only `projectPath`:

```bash
bisque task get <taskId> # note Version
bisque task update <taskId> --project-path "1-Projects/Auth" --expected-version <version>
```

On `version-conflict`, fetch the task again and re-present the refreshed suggestion for confirmation.
Do not silently retry. Reassignment has no bulk mode and never uses a delete path.

### Lease-Based Locking

When an agent claims a task:
1. The agent sets `claimedBy`, `claimedAt`, and `releaseAt` (lock expiry)
2. Other agents see the lock is held and skip the task
3. If the agent crashes, the lock auto-expires at `releaseAt`
4. The agent clears the lock when work is done

This prevents two agents from working on the same task simultaneously.

### Cross-Agent Execution

The task system enables a "plan on one agent, execute on another" workflow:

1. **Planning agent** (e.g., Claude Code on a laptop) creates the plan, chains, and tasks
2. **Executing agent** (e.g., Codex on a server) claims and executes tasks
3. Both agents read/write to the same Bisque workspace
4. Task content is self-contained, so the executing agent needs no prior context

```bash
# Planning agent creates work
bisque chain create --name "Backend API" --content "..." --project-path "1-Projects/MyProject"
bisque task create --title "Add auth middleware" --chain-id <chainId> --chain-order 1 --content "..."
bisque task create --title "Add payment routes" --chain-id <chainId> --chain-order 2 --content "..."

# Executing agent picks up work (possibly a different machine, different AI provider)
bisque task list --status queued
bisque task claim <taskId> --agent "codex-server-1"
bisque task get <taskId>
# ... executes the work ...
bisque task update <taskId> --status done
```

---

## Checking Progress

### List tasks by status

```bash
bisque task list --status done --project-path "1-Projects/ProjectName"
bisque task list --status queued --project-path "1-Projects/ProjectName"
bisque task list --status blocked
```

### View chain progress

```bash
bisque chain get <chainId>
# Shows chain details + table of all tasks with their statuses
```

### List all chains for a project

```bash
bisque chain list --project-path "1-Projects/ProjectName"
```

---

## Result Capture

Each task folder accumulates a complete execution history across runs:

```
tasks/000012-build-auth-system/
├── task.md              # instructions (immutable — written at chain authoring time)
├── result-<ts>.md       # what the subagent did — one per execution attempt
├── learnings-<ts>.md    # lessons from this execution
└── (artifacts linked out — live where they naturally belong in PARA)
```

- **Timestamped, never overwrite.** Failed-then-retry runs leave a full audit trail.
- **Dual learning write.** `learnings-<ts>.md` holds the detailed story; a distilled one-liner is also appended to the assigned persona via `bisque persona add-learning`.
- **Artifacts linked, not co-located.** Docs created during execution live where they naturally belong in PARA (frontmind/backmind/resources) and are linked to the task via `bisque link`.

---

## After Task Completion

When you complete a task or mark one done, follow this routine:

1. **Check the task itself first** — read the task content for self-review instructions, learning destinations, evaluation criteria, or feedback-loop steps. Follow any task-specific completion steps before the general flow below.

2. **Self-evaluate** — before closing the task, reflect:
   - Did the output meet the task's goals? If not, note what fell short.
   - Were there learnings about the process, tools, or approach?

3. **PM alignment check** — if the project has a PM persona, invoke it (see `references/pm-review.md`). Pass a summary of what was completed and any deviations from the plan. Keep this lightweight — charter + completion summary only.

4. **Always capture raw learnings in backmind** — every task that produced learnings, decisions, or non-obvious outcomes gets a backmind doc:
   ```bash
   bisque add --title "learnings-<task-summary>.md" \
     --content "..." \
     --filepath "1-Projects/Name/backmind/learnings/..."
   ```
   Include: what worked, what didn't, surprises, decisions made, context that future tasks need. Link from relevant frontmind file: `bisque link <frontmindDocId> <backmindDocId>`. This is cheap storage — err on the side of capturing too much here.

5. **Be very selective about updating frontmind / AGENTS.md.** Promote a learning up only if it meets ONE of these criteria:
   - It changes the project's direction, status, or current focus
   - It's a key decision that all future work in the project depends on
   - It invalidates something currently stated in AGENTS.md or frontmind
   - Without it, the next agent session would make a wrong assumption

   If it's just useful context, it belongs in backmind with a link. Frontmind files that grow past ~2000 words are failing at their job of being lean summaries.

6. **Route learnings to the right layer:**
   - **Project backmind** (default) — raw learnings, process notes, analysis
   - **Project frontmind / AGENTS.md** — only if it meets criteria above
   - **Agent persona context** — if it changes how you should work across all projects (`bisque persona add-learning`)
   - **BISQUE.md** — only if it's cross-project knowledge that affects workspace-level decisions

7. **Check chain status** — if all tasks in a chain are done, evaluate whether the chain's goal changes the project status, and consider marking the chain `completed`.
