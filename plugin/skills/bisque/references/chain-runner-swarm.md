# Chain Runner — Swarm Mode Reference

This is the tier-2 reference for `/bisque:run-chain --swarm`. It is **lazy-loaded only when swarm mode is active**. Sequential users (the default) never need to load it. The base `chain-runner.md` is the entry point — load this file in addition only when the user explicitly opts into `--swarm`.

Swarm mode dispatches independent tasks in a wave concurrently, each in its own git worktree, then merges the worktrees back into a single working branch. The orchestrator handles dispatch, conflict-resolution within a restricted class, and a kill-switch on subagent drift. Everything outside the restricted class escalates to the user.

> **Hard prerequisites before invoking swarm:**
>
> - The chain's `chain.metadata.contentShape` is `mechanical` (binary tag — `prose` chains are refused; no override flag).
> - A clean working tree (`git status --porcelain` is empty).
> - `--parallel N` ≤ 6 (hard cap; swarm refuses beyond).
> - A verification command resolves at preflight (or `--no-verify` is explicitly passed).

---

## Preflight

Swarm preflight extends the sequential preflight (`chain-runner.md` § Preflight) with a branch-hygiene gate, worktree cleanup, contentShape and parallelism caps, and verification-command resolution. Run these steps in order and refuse swarm if any gate fails.

**1. Branch-hygiene check.** Read the current branch and working tree; refuse swarm on a dirty tree (no silent stash — design Decision #7).

```sh
git rev-parse --abbrev-ref HEAD
git status --porcelain
```

If `git status --porcelain` returns any output, abort with the dirty paths surfaced.

**2. Working-branch resolution.** If on the repo's default branch (`main`/`master`), create and checkout `swarm/<chainId-short>/working` (the first 8 characters of `chainId`). Otherwise the current branch becomes the working branch.

```sh
git checkout -b swarm/<chainId-short>/working
```

> Canonical implementation: `@bisque/sdk/swarm/branch-names.ts` (documentation-grade; see header for prose anchor).

**3. Cleanup pass.** Sweep any orphaned worktrees from prior runs of this chain, then prune git's internal records.

```sh
rm -rf .worktrees/swarm-<chainId-short>-*
git worktree prune
```

**4. Load chain.** Pull the source-of-truth chain state from Bisque.

```sh
bisque chain get <chainId>
```

**5. ContentShape gate (design Decision #9).** If `chain.metadata.contentShape == "prose"`, refuse swarm. There is no override flag — the user must drop `--swarm` and run sequentially. Surface the specific tag and the rationale (prose chains have semantic conflicts the restricted classifier cannot detect).

> Canonical implementation: `@bisque/sdk/swarm/content-shape.ts` (documentation-grade; see header for prose anchor).

**6. Hard-cap K=6 (design Decision #4).** If `--parallel N` exceeds 6, refuse swarm. Default K=3. Suggest the user re-invoke with `--parallel 6` (or lower) or fall back to sequential.

> Canonical implementation: `@bisque/sdk/swarm/parallel-cap.ts` (documentation-grade; see header for prose anchor).

**7. Verification command resolution (design Decision #8).** If `chain.metadata.verifyCmd` is already pinned, use it. Otherwise discover by trying, in order: `./scripts/ci-check.sh`, then `pnpm verify`, `pnpm ci-check`, `pnpm check`. If a command is found, pin it back so subsequent runs skip discovery:

```sh
bisque chain update <chainId> --metadata-set verifyCmd="./scripts/ci-check.sh"
```

`--metadata-set` splits on the **first** `=` (key on the left, value on the right) — so a cmd that itself contains `=` (e.g. `./scripts/ci-check.sh --flag=x`) round-trips fine; just quote the whole value: `--metadata-set verifyCmd="./scripts/ci-check.sh --flag=x"`.

If nothing is found, refuse swarm with an explicit message naming the candidates checked. The user can re-invoke with `--no-verify` to override (the verification gate then no-ops for the entire run).

> Canonical implementation: `@bisque/sdk/swarm/verify-cmd.ts` (documentation-grade; see header for prose anchor).

**8. Build dispatch plan (design Decisions #1, #5).** Topologically sort tasks by `dependencyTaskIds`. Group tasks with no remaining unmet dependencies into a wave; honor the K cap by queueing the surplus into the next wave. **No runtime parallelism inference. No auto-suggest.** The dispatch plan is exactly what the author's `dependencyTaskIds` edges produce — if two independent tasks should not run in parallel, the author sets a dependency.

> Canonical implementation: `@bisque/sdk/swarm/wave-planner.ts` (documentation-grade; see header for prose anchor).

**9. Plan presentation.** Print the full wave plan with `[parallel: K]` markers per wave, the working branch, the resolved verification command, and the contentShape tag. Wait for user confirmation (`y/n`) unless `--yes` is set.

---

## Per-wave execution

Each wave is an isolated dispatch-and-drain cycle. The merge phase (covered in the Restricted-class merger section below) runs only after the wave drains and all failures are resolved. The runner never starts the next wave until the current wave is fully merged into the working branch.

**1. Record `pre-wave` ref.** Capture the working branch's HEAD before any worktree is created. This is the rollback target if the verification gate fails for the wave.

```sh
git rev-parse HEAD
```

**2. Spawn the wave.** For each task in the wave (up to K, default 3 — queue the rest for the next wave):

- **Create the worktree.** One per task, using the chain-id-short and task-id-short prefixes (first 8 chars of each). The branch name follows the same convention. Worktree path: `.worktrees/swarm-<cid>-<tid>/`. Branch: `swarm/<cid>/task-<tid>`.

  ```sh
  git worktree add .worktrees/swarm-<cid>-<tid>/ -b swarm/<cid>/task-<tid> <workingBranch>
  ```

- **Claim the task** via the existing `PUT /v1/tasks/:id/claim` endpoint. Same lease semantics as sequential — the main agent holds the lock.

- **Spawn the subagent** with the U-shape envelope (see `task-workflow.md` § "Subagent Context Envelope — U-shape pinning"). The envelope's per-task suffix carries `WORKTREE_PATH`, `WORKTREE_BRANCH`, `BASE_COMMIT` (the `pre-wave` ref), and `SIBLING_TASKS_OUT_OF_SCOPE` (the other task IDs and titles in this wave). Do not re-author the template inline — copy it verbatim from `task-workflow.md`.

- **Background lease renewal.** As in sequential mode, renew every ~20 minutes via re-claim until the subagent reports back. The main agent holds the lock; the subagent is ephemeral.

> Canonical implementation: `@bisque/sdk/swarm/branch-names.ts` (documentation-grade; see header for prose anchor).

**3. Drain naturally (design Decision #6).** Drain-then-decide is the single supported failure posture — there is no `--on-failure` flag. If one subagent in the wave returns `failure` mid-wave, the still-in-flight siblings complete normally; the runner waits for the wave to fully drain before prompting.

**4. Classify outcomes on drain.** Bucket each task's structured result into `success`, `failure`, or `needs-input`.

**5. Per-failure menu.** If any task is non-success, present the per-failure menu (retry / skip / edit / abort) — same five-choice prompt as sequential mode (`chain-runner.md` § "Failure Handling"), one prompt per failed task. **No merges happen until every failure is resolved or skipped.** Skipping marks the task `cancelled` (its worktree is cleaned up unmerged); downstream tasks with `dependencyTaskIds` referencing it hit the existing `blocked` handling on their wave.

---

## Restricted-class merger

After the wave drains and every failure is resolved or skipped, merge each succeeded sibling into the working branch in stable `chainOrder` (design Decision #5). Always merge sibling INTO working branch — never sibling-to-sibling, never pairwise.

```sh
git merge --no-ff swarm/<cid>/task-<tid>
```

Clean merge → next task. Conflict → orchestrator runs **hunk-by-hunk classification** on the actual diff hunks (ground-truth, never subagent self-reports). Process hunks one at a time so each classifier turn has bounded context — never dump multi-file diffs into a single turn.

```sh
git diff --diff-filter=U                     # list unmerged paths + hunks
git diff --diff-filter=U -- <path>           # inspect a single conflicted file
```

Only **two** classes auto-resolve. Everything else escalates.

**WHITESPACE_ONLY** — collapse both sides via `tr` and compare. Identical → resolve in favor of either side. Covers CRLF/LF normalization and trailing-whitespace natively.

```sh
diff <(printf '%s' "$OURS"   | tr -d '[:space:]') \
     <(printf '%s' "$THEIRS" | tr -d '[:space:]')   # empty diff → whitespace-only
```

> Canonical implementation: `@bisque/sdk/swarm/classifier.ts` (documentation-grade; see header for prose anchor).

**IMPORT_LINE** (TS/JS only — other languages escalate). Both OURS and THEIRS blocks must match the line allowlist `^\s*(import\s|//|\s*$)` AND at least one side must contain an actual `import` statement (the "real import on at least one side" guard avoids the empty-vs-empty false positive). Resolve by union-deduplicating import lines and reordering.

> Allowlist landmine: do **not** add `\*` (legacy JSDoc continuation) to the regex. It matches markdown `**bold**` and silently mis-classifies prose hunks. TS/JS imports have no asterisk syntax — drop it on sight.

> Canonical implementation: `@bisque/sdk/swarm/classifier.ts` (documentation-grade; see header for prose anchor).

**Anything else** — including non-overlapping additions to the same file (the textual-≠-semantic trapdoor) — escalates:

```sh
git merge --abort
```

Surface the diff to the user with three options: accept-as-staged-resolution / edit-resolution / abort-chain. After a clean auto-resolve, `git add <path> && git commit --no-edit`. Verdicts are **block-level, not file-level**: a single file may have one whitespace-only hunk (auto-resolve) and one substantive hunk (escalate).

---

## Prohibition-leak kill-switch

**1. Pre-merge attribution capture.** Before any merge in this wave, snapshot each per-task branch's commit list. This MUST happen before cleanup — once `git branch -D swarm/<cid>/task-<tid>` runs (§ Verification gate), the per-task SHAs are unreachable and attribution goes blind.

```sh
BRANCH_TIPS = {}
for tid in wave_task_ids:
  BRANCH_TIPS[tid] = $(git rev-list <pre-wave>..swarm/<cid>/task-<tid>)
```

> Canonical implementation: `@bisque/sdk/swarm/attribution.ts` (documentation-grade; see header for prose anchor).

**2. Post-merge ground-truth attribution.** After all merges in the wave land, run attribution on the changed hunks (design Decision #11). Use `git blame --line-porcelain` to pull author/committer-date metadata, then look up each hunk's authoring commit in `BRANCH_TIPS`.

```sh
git diff <pre-wave> HEAD --name-only         # changed files this wave
git blame --line-porcelain HEAD -- <path>    # blame at HEAD; traverses --no-ff merges
                                             # to authoring commits. Do NOT use ranged
                                             # blame (<pre-wave>..HEAD) — it attributes
                                             # to the merge commit instead of the SHA
                                             # in BRANCH_TIPS.
```

> Canonical implementation: `@bisque/sdk/swarm/attribution.ts` (documentation-grade; see header for prose anchor).

A hunk whose authoring SHA is in `BRANCH_TIPS[A]` but appears inside file changes from task B's diff window → drift. If **more than 10%** of changed hunks are claimed by a task other than their authoring subagent → abort the chain. Surface the leak with explicit file + hunk-range + (claimed-by, expected-by) attribution so the user can audit. Pass the threshold → continue to cleanup.

> Canonical implementation: `@bisque/sdk/swarm/kill-switch.ts` (documentation-grade; see header for prose anchor).

---

## Verification gate

Run the gate (design Decision #8) when **either** the wave had any conflict resolutions **or** this is the final wave. Use the `chain.metadata.verifyCmd` already pinned at preflight — never re-discover here.

`bisque chain get <chainId>` prints a `Metadata:` line whose value is the chain's metadata as JSON. Read that line and execute `metadata.verifyCmd`. A shell extraction (used only as the gate's executor — not as user-facing prose):

```sh
$(bisque chain get <chainId> | sed -n 's/^Metadata:[[:space:]]*//p' | jq -r .verifyCmd)
```

Pass → wave complete; cleanup worktrees and advance:

```sh
git worktree remove .worktrees/swarm-<cid>-<tid>/
git branch -D swarm/<cid>/task-<tid>
```

Fail → wave marked failed. User options: **retry whole wave** or **abort chain**. Retry resets the working branch to the `pre-wave` ref captured per-wave (see § Per-wave execution step 1) and redispatches every task from scratch — no partial reuse.

```sh
git reset --hard <pre-wave>
```

If `--no-verify` was passed at preflight, this gate no-ops for the entire run.

---

## Resume semantics

Re-invoking `/bisque:run-chain <chainId> --swarm` IS the resume mechanism — same pattern as sequential mode (`chain-runner.md` § Resume Behavior). State lives in Bisque plus the working branch and worktrees on disk; resume is just a fresh swarm run that inspects current state and continues from the next runnable wave. The five substeps run in order; any failure aborts before the dispatch plan prints.

**1. Branch-hygiene preflight runs first** (§ Preflight step 1). Same dirty-tree refusal — no silent stash on resume either (design Decision #7).

**2. Detect existing working branch.** If `swarm/<chainId-short>/working` already exists, that becomes the working branch — checkout in place; do NOT recreate. Otherwise fall through to the fresh-run rule (§ Preflight step 2).

**3. Sweep orphaned worktrees + prune.** Match the `swarm-<chainId-short>-*` prefix and remove; `git worktree prune` clears git's internal records for any whose directories were deleted out-of-band.

```sh
rm -rf .worktrees/swarm-<chainId-short>-*
git worktree prune
```

**4. Re-read task statuses from Bisque** — same status rules as sequential resume (`chain-runner.md` § Resume Behavior step 2): `done`/`cancelled` skipped, `queued` planned, `in-progress` with stale lock reclaimable, live lock blocked, `blocked` is a pause point.

```sh
bisque chain get <chainId>
```

**5. Continue normally** from the first wave with runnable tasks. The `chain.metadata.verifyCmd` pinned in the prior run is reused — no rediscovery (design Decision #8). The `pre-wave` ref is recaptured per-wave (§ Per-wave execution step 1), so the rollback target is always rebuilt from the current working-branch HEAD.

**Manual cleanup.** To reset state without re-invoking the runner, the same two commands work standalone (`<chainId-short>` is the first 8 chars of the chain UUID, visible from `bisque chain list`):

```sh
rm -rf .worktrees/swarm-<chainId-short>-*
git worktree prune
```

No dedicated `bisque chain swarm-clean` wrapper — the manual form is the supported interface.
