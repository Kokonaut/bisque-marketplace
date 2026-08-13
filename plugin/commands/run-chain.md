---
description: "Run a Bisque task chain — orchestrates tasks, spawns per-task subagents, handles failures interactively"
argument-hint: "[chainId] [--yes] [--swarm] [--parallel <N>] [--no-verify]"
---

# /bisque:run-chain

You are being invoked to pick up a Bisque task chain and execute it.

## What to do

1. If `$ARGUMENTS` contains a chain ID, load that chain via `bisque chain get <chainId>`. Otherwise call `bisque chain list --status active` and present a picker to the user.
2. Read the full chain-runner playbook at `references/chain-runner.md` in the `bisque` skill. Follow it step by step.
3. **If `--swarm` is set, also load `references/chain-runner-swarm.md` from the `bisque` skill. Do not load it otherwise — sequential users (the default) never need that prose in context.**
4. Show the preflight (chain state + plan), wait for user confirmation unless `--yes` was passed. `[auto-proceeds]`
5. Execute sequentially by default. For each task: claim, spawn per-task subagent with the context envelope (see `references/chain-runner.md` in the `bisque` skill), capture structured result, write `result-<ts>.md` and `learnings-<ts>.md` in the task folder, append one-line learning to the assigned persona, mark done, release.
6. On failure or needs-input: present retry/skip/abort/edit/redirect. Needs-input pauses `[auto-proceeds if (Recommended) label present, else hard-pauses: C5]`. Failure pivots (retry/skip/abort/edit/redirect) `[auto-proceeds if (Recommended) label present, else hard-pauses: C5]`. PM-recommended pivot `[auto-proceeds]`. Any destructive merge operation (force-push, branch delete, reset --hard) `[hard-pauses: C1]`. Any chain that would spawn a new chain `[hard-pauses: C4]`.
7. Invoke the PM at chain start, failure pivots, and chain completion (see `references/pm-review.md`).
8. At pause points and chain end, dispatch the Librarian with accumulated dirty directories (see `references/librarian.md`). `[auto-proceeds]`

## Flag semantics

- `--yes` — skip the preflight confirmation prompt. The plan still prints for the audit trail.
- `--swarm` — opt into swarm mode (parallel execution within waves, isolated git worktrees, restricted-class auto-merger). Absent → sequential (today's default behavior). **No auto-suggest** — the user must explicitly opt in. When set, follow `references/chain-runner-swarm.md` for preflight, per-wave execution, merger, kill-switch, verification gate, and resume.
- `--parallel <N>` — fan-out cap for `--swarm`. **Default 3. Hard cap 6** — refuse the run if `N > 6` and tell the user to re-invoke with `--parallel 6` (or lower) or drop `--swarm`. Ignored without `--swarm`.
- `--no-verify` — override for the swarm verification gate when discovery finds no verification command at preflight. Surface a loud warning at preflight; the gate then no-ops for the entire run (see `references/chain-runner-swarm.md` § "Verification gate" — last sentence). Required ONLY in that no-discovery case; the gate runs as designed otherwise. Ignored without `--swarm`.
- `--autonomous` — drive the command without prompting the user. At each pause where an option is labeled `(Recommended)`, take it, document the decision, and report all decisions at the end. Six hard-pause carve-outs (C1–C6) preserve safety: destructive git, data deletion, external side effects, scope expansion, no labeled recommendation, auth/billing. Implies `--yes`-equivalent behavior. Loads `references/autonomous-mode.md` when set; see that file for the full contract.

Do NOT:
- Parallelize tasks without `--swarm` (sequential is the explicit default; see TODO-1 in `references/chain-runner.md`)
- Load `references/chain-runner-swarm.md` unless `--swarm` was passed (it adds substantial prose; sequential users never need it)
- Load more than `assignedAgentIds[0]` as persona (MVP; TODO-2)
- Persist orchestration state yourself (TODO-4 — rely on Bisque as source of truth for resume)
