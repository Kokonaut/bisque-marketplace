# Autonomous Mode Reference

This is the tier-2 reference for the `--autonomous` flag on `/bisque:*` commands (`run-chain`, `plan-tasks`, `distill`, `add-context`). It is **lazy-loaded only when `--autonomous` is set** — sequential / interactive runs never load this prose. Mirrors the load pattern of `chain-runner-swarm.md`.

When `--autonomous` is set, at every pause point in the command body the LLM auto-proceeds by taking the recommended option, captures the decision, and reports at the end — unless a hard-pause carve-out fires.

---

## Hard-pause carve-outs (C1–C6)

The LLM never bypasses these regardless of any `(Recommended)` label. Each fires a normal interactive pause and prints which carve-out triggered.

- **C1 — Destructive git ops.** `git push --force`, branch delete, `reset --hard`, `clean -f`, discarding uncommitted work.
- **C2 — Data deletion.** `bisque workspace delete`, `bisque delete`, anything that drops persisted Bisque state.
- **C3 — External side effects with cost or visibility.** `gh pr create`, deploys, Slack/email posts, anything visible outside the local repo.
- **C4 — Scope expansion.** Spawning new chains or new top-level work beyond the current command's charter.
- **C5 — No clearly-recommended option.** No option label contains the literal token `(Recommended)`.
- **C6 — Auth / billing / API quota.** Anything that authenticates, costs money, or consumes external quota beyond the command itself.

---

## Recommendation-exists rule

A recommendation **exists iff at least one option's label literally contains the token `(Recommended)`**. No prose fallback. No "first-option-by-convention" fallback. If no option carries the literal token, C5 fires and the run hard-pauses.

---

## Decision-entry shape

Each auto-proceed appends one entry:

```yaml
- timestamp: 2026-05-23T14:32:11Z
  command: /bisque:run-chain
  pausePoint: "Task T3 failed — retry/skip/abort?"
  chosenOption: "Retry once (Recommended)"
  optionsPresented: ["Retry once (Recommended)", "Skip", "Abort"]
  rationale: "Recommended option taken under --autonomous"
```

---

## Decision-report rules

Always print the full decision list inline at command end. Persist to Bisque **iff ≥1 decisions taken**:

- **Chain runs:** `1-Projects/<project>/backmind/chain-runs/<chainId>/decisions-<YYYY-MM-DD-HHmmss>.md`
- **Other commands:** `0-Inbox/autonomous-decisions/<command>-<YYYY-MM-DD-HHmmss>.md`

Persistence is **additive-only**: timestamp-keyed filenames; never mutate or overwrite existing docs. **0 decisions:** print `No decisions taken` inline; write no file.

**Implementation note:** `bisque add` requires `--title` when content is passed inline. When persisting a decision log, synthesize the title from the timestamp — e.g. `Decision log <YYYY-MM-DD HH:mm:ss>` — so the flag is satisfied without inventing a semantic title.

---

## Disambiguation vs `references/autonomous-poller.md`

The word "autonomous" names two distinct vocabularies in this codebase:

- **This file (`autonomous-mode.md`)** — the `--autonomous` flag on `/bisque:*` command bodies. A runtime behavior: auto-proceed at labeled pauses. LLM-side concern.
- **`autonomous-poller.md`** — the `claimantClass: autonomous` / `pickupMode: autonomous` enum on task claims. A backend authorization concern. Only an unattended poller asserts it.

They never interact. A chain run under `--autonomous` still claims tasks with the default `interactive` claimant class. Do not conflate.

---

## Resume after hard-pause

When a carve-out fires, the run pauses interactively just like a non-autonomous run. The user resolves the prompt; on resume, `--autonomous` re-engages for subsequent pauses. The decision log accumulates across the pause — one report at command end covers all auto-proceeds in the session.

---

## Interaction with `--swarm`

Swarm's drain-then-decide pivots and the prohibition-leak kill-switch **always hard-pause under `--autonomous`** — they fall under C4 (scope) and C1/C2 (destructive) respectively. `--autonomous --swarm` is supported, but the swarm's safety gates are not bypassable.

---

## Contributor guard

When adding a new `AskUserQuestion` or pause point to any `/bisque:*` command body, annotate it with `[auto-proceeds]` or `[hard-pauses: <Cn>]`. The CI guard at `scripts/check-bisque-pause-annotations.sh` enforces this — un-annotated pauses fail the build.
