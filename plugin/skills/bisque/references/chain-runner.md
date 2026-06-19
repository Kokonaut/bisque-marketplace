# Chain Runner Reference

The chain runner is the playbook behind `/bisque:run-chain`. It picks up a Bisque task chain, drives it to completion one task at a time, spawns a fresh subagent per task, writes results + learnings back to Bisque, and hands off to the PM and Librarian at the right pause points. This reference is the answer sheet the orchestrator reads while running — keep it open for the duration of a run.

---

## Purpose

What the runner does:

- Loads a task chain from Bisque (source of truth — DynamoDB) and inspects its current state.
- Plans a sequential execution order from `chainOrder`, skipping `done` / `cancelled` tasks and reclaiming stale-locked `in-progress` tasks.
- For each task: claims the lock, builds a context envelope, spawns a per-task subagent, captures a structured result, writes `result-<ts>.md` and `learnings-<ts>.md` into the task folder, appends a one-line learning to the assigned persona, and marks the task `done`.
- Handles `failure` and `needs-input` interactively (retry / skip / abort / edit / redirect).
- Invokes the PM at chain start (scope check), at failure pivots, and at chain completion (retrospective).
- Dispatches the Librarian at pause points and at chain end with a deduplicated list of dirty directories so AGENTS.md nav stays accurate.

What the runner does NOT do:

- **Parallelism.** MVP is strictly sequential. DAG execution from `dependencyTaskIds` is TODO-1 (see section 12).
- **Multi-persona loading.** MVP loads only `assignedAgentIds[0]`. Multi-persona is TODO-2.
- **Orchestration state persistence.** The runner does not write a separate "run log" doc. State lives in the task/chain entities themselves plus the per-task `result-<ts>.md` files. Resume recomputes from these — TODO-4 covers the richer state model.
- **Runtime task discovery.** Tasks must be self-sufficient at authoring time (see `references/task-workflow.md` — authoring contract). The runner never searches for context mid-run.

---

## Command Shape

```
/bisque:run-chain [chainId] [--yes]
```

**Argument semantics:**

- `chainId` present → load that chain via `bisque chain get <chainId>` and go straight to preflight.
- `chainId` omitted → run `bisque chain list --status active` and present the results as a picker. If the list is empty, report that and stop.
- `--yes` → skip the preflight confirmation prompt. Still prints the plan for the audit trail; just doesn't wait on a y/n.

No other flags for MVP. Resuming is not a separate subcommand — see section 10.

---

## Preflight

Before any task runs, print the full chain state and the plan, then wait for confirmation (unless `--yes`). The format:

```
Chain: Build auth system
Status: active
Project: 1-Projects/BisqueCore
Tasks (5):
  1. [done]         Add Clerk JWT validation
  2. [queued]       Build auth middleware          (assigned: backend-engineer)
  3. [queued]       Add API key fallback
  4. [in-progress]  Write auth tests               (claimed by agent abc, stale lock ✓)
  5. [blocked]      Deploy to staging              (will require user input to unblock)

Plan:
  - Skip task 1 (done)
  - Run tasks 2 → 3 → 4 sequentially
  - Pause at task 5 (blocked)

Start? (y/n)
```

**Smart handling rules:**

| Task status | Handling |
|-------------|----------|
| `done` | Auto-skip. Show in list for context but not in the plan. |
| `queued` | Include in plan. |
| `in-progress`, stale lock (`releaseAt` in the past) | Flag `stale lock ✓`. Will reclaim on execution. |
| `in-progress`, live lock (`releaseAt` in the future) | Refuse to run. Report `claimedBy` + human-readable expiry. Offer "wait and retry" vs. "abort". |
| `blocked` | Pause at this task in the plan. Surface the block reason (from task content) to the user and ask for direction (see section 6 — same options as `needs-input`). |
| `cancelled` | Auto-skip. Show in list for context but not in the plan. |

If the chain itself is `completed` or `cancelled`, print that and stop — there's nothing to run.

---

## Execution Loop

The main agent is the orchestrator. It does not do the task work itself — it spawns a subagent per task. Pseudocode:

```
for task in chain.tasks (in chainOrder, skipping done/cancelled):
  claim task (PUT /v1/tasks/:id/claim)
  start lease renewal timer (every ~20 min, release on completion)
  load context envelope (see section 5)
  spawn subagent with the envelope
  await structured result
  case success:
    write result-<ts>.md to task folder
    write learnings-<ts>.md to task folder
    bisque persona add-learning <assignedAgentId> "<one-line digest>"
    mark task done (PUT /v1/tasks/:id { status: "done", ... })
    release lock
  case failure | needs-input:
    present retry/skip/abort/edit/redirect choice to user
  accumulate dirtyDirectories from result
on chain end:
  dispatch Librarian subagent with dirtyDirectories
  invoke PM for retrospective
  mark chain status "completed" if all tasks done
    (e.g. `bisque chain update <chainId> --status completed`)
```

**Implementation notes:**

- Claim is conditional — if it fails because someone else holds the lock, re-read the task, re-apply the preflight rules, and continue (the state may have changed since preflight).
- At the dispatch step, follow `references/chain-runner-platform.md` for the
  platform-specific verbs (Claude Code uses the `Agent` tool; OpenClaw uses
  Isolated session subagent dispatch). The context envelope is the same on
  both platforms.
- Pass the persona UUID (`task.assignedAgentIds[0]`) as the `agentId` argument to the claim endpoint, so `claimedBy` resolves to the persona that's actually doing the work. The backend's completion-telemetry cascade keys off this — non-UUID `claimedBy` values silently disable telemetry.
- Lease renewal runs in the background while the subagent executes. The runner holds the lock — not the subagent (see section 9).
- `result-<ts>.md` and `learnings-<ts>.md` use a compact timestamp like `YYYYMMDD-HHMMSS` so task folders stay sortable.
- Persona learnings are **one line per task, written by the main agent**, not by the subagent. This keeps the learning concise and outcome-focused. The qualitative learning append (`add-learning`) and the quantitative counter bump (`tasksCompleted` / `lastActive`) come from two different sources — the runner writes the learning explicitly; the backend bumps the counter automatically on the queued→done transition.
- "Mark done" = `PUT /v1/tasks/:id` with `status: "done"`, `completedAt: <iso>`, claim fields cleared. Use OCC via the `version` field. The status flip also triggers the persona-completion cascade backend-side; no extra runner action required.

---

## Claimant Class Assertion

`/bisque:run-chain` is an **interactive** surface and **omits `claimantClass` on every claim call**. The CLI flag stays unset; the SDK does not send the field on the wire; the backend defaults the claim to the `interactive` class. This is deliberate — chain runs are human-supervised by definition (preflight confirmation, failure prompts, PM pivots, Librarian dispatch), so the runner is exactly the interactive claimant the restriction model is designed around.

**What this means in practice:**

- Tasks with `pickupMode: "interactive"` claim normally — the runner is interactive, the assertion passes.
- Tasks with `pickupMode: "autonomous"` are refused with HTTP 403 `pickup-mode-denied` (envelope `{ error: "pickup-mode-denied", code: "PICKUP_MODE_DENIED", expected, actual }`). These tasks were authored for unattended pollers; a chain runner is the wrong consumer for them.
- Tasks with no `pickupMode` are unrestricted — the runner claims them without issue. This is the common case; most chain tasks should leave `pickupMode` unset.

**Handling `pickup-mode-denied` mid-run:**

When the runner gets a `pickup-mode-denied` envelope on claim, **surface it to the user with the three options below — no automatic retries.** The denial is non-recoverable by retry (the class assertion is enforced pre-OCC backend-side, so the wire is consistent; retrying with the same flags produces the same denial).

```
Task N is pinned to autonomous pickup and refused this interactive claim.
This task was authored for an unattended poller, not a chain run.

  [s] skip   — mark task `blocked` (not `done`), advance to next task in chain
  [r] re-tag — clear or change the task's pickupMode via `bisque task update <id>`,
               then retry the claim
  [a] abort  — halt the chain, release held locks, preserve state for later
```

**Why no automatic retries:**

- The denial is deterministic — the same claim shape will be denied again.
- Re-tagging requires a human judgment about whether the task was mis-classified at authoring time vs. genuinely authored for a poller.
- A silent skip would hide a real authoring miss; surfacing the choice forces the user to either correct the tag or acknowledge the skip.

If the user picks **skip**, treat the task the same as the standard skip path in Failure Handling (mark `blocked`, release lock, advance). If the user picks **re-tag**, run `bisque task update <id> --pickup-mode <new>` (or clear it) and retry the claim. If the user picks **abort**, release held locks and halt — preserve state so a future re-invocation resumes cleanly.

This handling is the only failure mode that does NOT route through the five standard choices in Failure Handling — it's a pre-execution authorization denial, not a subagent return state.

---

## Subagent Context Envelope

Each per-task subagent gets spawned with this prompt template. The envelope is assembled fresh per task — never reused — and deliberately excludes the parent chain doc (noisy; if a subagent needs it, it can pull it explicitly via `bisque chain get`).

```
You are executing task N of chain "<chainName>".

## Project context
<AGENTS.md content for task.projectPath>

## Task
Title: <task.title>
Content: <task.content>

## Reference docs
<for each task.referenceDocs id: title + content or summary>

## Prior task results (dependencies)
<for each completed dependency: title + 1-paragraph result summary from its latest result-<ts>.md>

## Assigned persona
<if task.assignedAgentIds[0] is set: persona charter summary from `bisque persona get`>

## Your job
Execute the task. When complete, return structured output:
- status: success | failure | needs-input
- summary: 1-3 sentences
- artifacts: list of bisque doc IDs created/modified
- dirtyDirectories: list of paths whose parent dirs had docs created/moved/deleted
- next-task-hint: optional — info for the next task in the chain
```

**What goes where:**

- **Project context** — resolved via `bisque agents get <task.projectPath>` (or the nearest AGENTS.md in the PARA tree above the task).
- **Reference docs** — each id in `task.referenceDocs` is fetched with `bisque get <id>`. Keep the per-doc payload short — titles + bodies for small docs, title + summary for large ones.
- **Prior task results** — only tasks listed in `task.dependencyTaskIds` that are in state `done`. Pull the **latest** `result-<ts>.md` from each dependency's task folder.
- **Assigned persona** — load only `task.assignedAgentIds[0]` for MVP. Multi-persona composition is TODO-2.
- **Next-task-hint** — optional. If the subagent discovers something material for the next task in the chain, it surfaces it here; the runner merges it into the next envelope.

**Deliberately excluded:**

- The parent chain doc (chains accumulate context over many tasks — mostly noise for the per-task subagent).
- Sibling task content (dependencies are the contract — siblings aren't).
- Workspace-wide context beyond the project's AGENTS.md.

---

## Failure Handling

When a subagent returns `status: failure` or `status: needs-input`, the runner pauses and prompts the user with five choices. The claimed lock stays held during this prompt so a crashed runner still auto-releases via `releaseAt`.

**The five choices:**

1. **Retry** — re-spawn the subagent on the same task. Include the previous failure context ("you previously returned: <summary>") in the envelope. Useful for transient errors.
2. **Skip** — mark the task as `blocked` (not `done`), release the lock, advance to the next task. The chain continues without this task's output. If a downstream task depends on this one, it will likely also fail.
3. **Abort** — halt the chain. Release all locks cleanly. Preserve state — chain stays `active`, tasks stay in whatever state they're in. The user can resume later.
4. **Edit** — user edits the task content via `bisque update <taskId>` (the runner surfaces the current content and opens whatever editor flow the user chooses). After the edit, retry with the fresh content.
5. **Redirect** — user types a directive (e.g., "use the v2 auth library instead of v1"). The runner merges this directive into the subagent prompt on retry **without mutating the stored task content**. Redirect is for one-shot course corrections; persistent changes belong in Edit.

**`needs-input` specifics:**

When `status: needs-input`, the subagent's `summary` contains the specific question. The runner prompts:

```
Task N needs input: <question>
Your response will be fed back as a redirect.
```

The user's response is merged into the retry envelope as a directive (same mechanism as Redirect). This keeps the conversation loop tight — the user answers, the task retries with the answer, no stored-content mutation.

**PM pivots:** if the user is about to choose Abort or Redirect, invoke the PM first (see section 7). The PM may notice that the failure reveals a charter misalignment — worth catching before committing to the course correction.

---

## PM Integration

The Project Manager persona is invoked as a subagent at three specific points in a chain run. See `references/pm-review.md` for the full PM charter and invocation pattern.

**When to invoke:**

- **Chain start (pre-flight scope check)** — after the preflight but before the first task claim. Prompt the PM with the chain's name, project, authoring date, and task list. PM answers: "This chain was authored X days ago — still in scope? Anything drift?" Output is advisory; runner surfaces concerns but does not block.
- **Failure pivots** — when the user is about to choose Abort or Redirect on a failure. PM reviews the failure summary + original chain goal. PM answers: "Does this failure reveal a scope problem, or a tactical problem?" Helps the user distinguish "chain is wrong" from "this task is stuck."
- **Chain completion** — after the last task finishes successfully. PM reviews the full run (task outcomes + accumulated `next-task-hint` notes + final AGENTS.md diff). PM answers: "Did we meet the charter? What did we learn?" The retrospective feeds the PM's learnings array via `bisque persona add-learning`.

**Explicitly NOT called:**

- **Per-task.** The PM is a strategic checkpoint, not a tactical one. Per-task oversight is the subagent's own `reviewCriteria` (via the assigned persona).
- **On Retry or Skip.** These are tactical — no scope pivot implied.

If no PM exists for the project, skip all three invocations silently. Don't offer to create one mid-run — PM creation is a project-setup ritual, not a chain-run ritual.

---

## Librarian Integration

The Librarian persona keeps AGENTS.md nav accurate across the PARA tree. See `references/librarian.md` for the full charter and invocation pattern.

**When to dispatch:**

- **End of chain** — always. Refresh AGENTS.md for every directory touched across the whole run. This is the primary dispatch point.
- **Pause points** — failure, `needs-input`, Abort. The user may walk away from a partially-run chain; ensure the workspace is consistent even if the chain doesn't finish. Skip this dispatch for transient pauses (e.g., preflight confirmation).

**Mechanism:**

Each task subagent reports `dirtyDirectories` in its structured result — every path whose directory contents changed (doc created, moved out, or deleted in that directory). The main agent accumulates a deduplicated `Set<path>` across tasks.

At dispatch, hand the full set to the Librarian. The Librarian runs `bisque agents refresh <path>` on each and returns a structured log. The runner records the log but does not block on Librarian output (see `references/librarian.md` section "Incorporate Response").

If no Librarian exists for the workspace, skip the dispatch silently.

---

## Lock Mechanics

Task locks coordinate multi-agent execution. They are **lease-based**, not reservation-based.

**Lease parameters:**

- **Duration:** 30 minutes from claim. `releaseAt` = `claimedAt + 30min`.
- **Renewal:** The main agent runs a background renewal timer every ~20 minutes while the subagent is executing. Renewal is a `PUT /v1/tasks/:id/claim` with the same `claimedBy` — the backend extends `releaseAt` to `now + 30min`.
- **Holder:** The **main agent** holds the lock (via its own `claimedBy` agent ID), not the subagent. The subagent is ephemeral — it comes and goes, often mid-task.

**Release triggers:**

| Situation | Lock behavior |
|-----------|--------------|
| Subagent returns `success` | Release explicitly after writing result + marking done. |
| User chooses Skip | Release explicitly after marking task `blocked`. |
| User chooses Abort | Release all held locks in the chain explicitly. |
| Pause (failure / needs-input) | Lock stays held during the user prompt. Renewal continues. |
| Main agent crashes | Lock expires naturally at `releaseAt` — max 30-minute hang until another runner can reclaim. |

**Reclaim semantics:**

A runner may reclaim an `in-progress` task if `releaseAt` is in the past (`Date.now() > releaseAt`). This happens naturally through the preflight's stale-lock rule — no special code path. The reclaim is a normal `claim` call; the backend allows it because the old lease has expired.

If a runner encounters a fresh lock mid-run (i.e., claim fails because someone else just claimed), treat it the same as preflight's "live lock" case — prompt the user with wait/abort.

---

## Resume Behavior

**Re-invoking `/bisque:run-chain <chainId>` IS the resume mechanism.** There is no separate resume subcommand. The design is deliberate: state lives in Bisque (DynamoDB + per-task result files), so resume is just a fresh run that inspects current state.

**Resume flow:**

1. Runner re-reads the chain from DynamoDB. This is the source of truth — whatever the chain looked like when the previous run stopped is exactly what comes back.
2. Preflight shows state using the same rules as a fresh run:
   - `done` tasks → skipped
   - `cancelled` tasks → skipped
   - `queued` tasks → planned
   - `in-progress` with stale lock → reclaimable (flagged `stale lock ✓`)
   - `in-progress` with live lock → blocked (someone else is running)
   - `blocked` tasks → pause point (same as fresh run)
3. Dependency results are reconstructed on demand. When the runner builds the envelope for task N, it reads the latest `result-<ts>.md` from each dependency's task folder. No separate "run log" is consulted.
4. User confirms the preflight. Execution continues from the first runnable task.

**What is NOT preserved across resumes (TODO-4):**

- The in-memory `dirtyDirectories` set from the interrupted run. A new run only accumulates dirty dirs from tasks it runs itself. If the previous run completed tasks but crashed before Librarian dispatch, those dirs won't be refreshed until something else dirties them.
- `next-task-hint` threading across runs. If a task produced a hint but the next task didn't execute in the same run, the hint is gone on resume.

Both are acceptable trade-offs for MVP. TODO-4 covers the richer orchestration-state model.

---

## Swarm Mode

Sequential execution (the playbook above) is the default and only posture loaded by this reference. **Swarm mode** is a separate, opt-in flow activated by `/bisque:run-chain --swarm [--parallel N]`: independent tasks within a wave dispatch concurrently, each in its own ephemeral git worktree, then merge back into a single working branch with a restricted-class auto-resolver and a prohibition-leak kill-switch.

Swarm mode is **mechanical-only** (refused on chains tagged `chain.metadata.contentShape: "prose"`), single-machine, and capped at K=6 parallel subagents.

The full swarm playbook — preflight, per-wave execution, restricted-class merger, prohibition-leak kill-switch, verification gate, and resume semantics — lives in **`chain-runner-swarm.md`** as a tier-2 reference. **Load it only when `--swarm` is present in the slash-command invocation** (the slash command instructs the runner to do so). Sequential users never load it.

---

## Edge Cases

**Fresh lock held by another agent (preflight or mid-run):**

```
Task N is actively claimed by agent X (lease expires in Y min). Wait, or abort?
```

Offer two options: wait (poll `bisque task get` every 30s for up to 2 × `Y min`, then re-prompt) or abort. Don't auto-steal — lease expiry is the only non-interactive reclaim path.

**Broken or corrupted task folder:**

A task is "corrupted" if its folder can't be resolved (e.g., the task entity exists but `bisque get <taskId>` 404s, or the filepath doesn't parse). In this case:

- Log the error with the task ID and filepath.
- Skip the task — treat it the same as `blocked`.
- Surface to the user: "Task N looks corrupted — skipped. Investigate via `bisque task get <id>`."
- Continue the chain.

**Chain with no tasks:**

If `chain.tasks` is empty, preflight says so and stops. Do not invoke the PM or Librarian — there's nothing to review.

**Chain where every task is `done` already:**

Preflight shows "nothing to run." Offer to mark the chain `completed` if it isn't already (use `bisque chain update <chainId> --status completed`). If the user accepts, do that, invoke the PM for retrospective, dispatch the Librarian on any dirty directories from the end-state (typically none — but check). If declined, exit cleanly.

**Task with no assigned persona:**

The subagent runs without a persona section in the envelope — just the project context + task content. Skip the `bisque persona add-learning` call on success. The backend's automatic completion telemetry (the `claimedBy → tasksCompleted/lastActive` cascade on the queued→done transition) also no-ops in this case because the claim ID isn't a persona UUID.

This path is reserved for genuinely persona-less tasks (scaffolding, ad-hoc utility, throwaway probes). Real work should be authored with `assignedAgentIds` set — the planner skill (`/bisque:plan-tasks`) elicits it during decomposition. If you arrive at this branch for an executable task, treat it as an authoring miss, surface it to the user, and offer to claim a persona before continuing.

**Subagent returns malformed structured output:**

Treat as `failure` with a synthesized summary ("subagent returned non-conforming output"). Present the standard five choices.

---

## Telemetry (opt-in)

When `BISQUE_MEASURE=1` is set, after building each per-task envelope (section 5) call `bisque measure references --task-id <id> --slash-command run-chain --references "path1:chars1,path2:chars2" [--preamble-chars N]` to log what was loaded. Paths and char counts only — never content. Skip silently when unset; never block the run on telemetry. Roll up offline with `bisque measure summarize --references`.

---

## TODOs (Post-MVP)

These are known gaps in the MVP runner. All four are flagged in the design doc (`docs/plans/2026-04-24-distributed-agents-md-and-chain-runner-design.md` — "Open questions / post-MVP TODOs" section).

- **TODO-1: Parallelism.** MVP is strictly sequential. Post-MVP: derive a DAG from `dependencyTaskIds`, execute in waves, fall back to `chainOrder` waves when dependencies aren't declared. Requires careful thought about lock contention, Librarian dispatch batching, and how `next-task-hint` threads through a DAG rather than a line.

- **TODO-2: Multi-persona.** MVP loads only `task.assignedAgentIds[0]`. Post-MVP: compose multiple persona charters into the envelope (e.g., a backend-engineer + a security-reviewer pair). Needs a policy for how charters combine when they conflict, and whether `persona add-learning` writes to all or only the primary.

- **TODO-3: Chain-level claim endpoint.** MVP locks tasks individually. Post-MVP: `PUT /v1/task-chains/:id/claim` to lock the chain itself so two runners can't start the same chain concurrently. Today that's prevented probabilistically by per-task locks (whoever claims task 1 first "wins"), but not atomically.

- **TODO-4: Orchestration state persistence.** MVP recomputes dirty directories and next-task hints on resume (lossily). Post-MVP: a chain-run document stores the accumulated state so a crash-and-resume doesn't silently lose in-flight context. Likely a new entity type (`CHAIN_RUN#<ts>`) or a field on the chain itself.

None of these block the MVP runner — sequential-with-loss-on-resume is a reasonable v1. They are tracked here so the runner's behavior is self-documenting about what's missing.
