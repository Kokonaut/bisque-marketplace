---
description: "Sync your second brain — refresh frontmind, promote reusable extracts to Areas/Resources, or archive a completed project. Interactive and recommendation-first."
argument-hint: "[--workspace] [--full] [--walk-tree] [--resume] [--dry-run]"
---

# /bisque:distill

You are being invoked to run a distillation pass over the user's Bisque workspace.

## Operations

- Before promoting a backmind doc to Areas/Resources, recall the topic to check for predecessors that should be linked.

## What to do

1. Parse `$ARGUMENTS` for `--workspace`, `--full`, `--walk-tree`, `--resume`, `--dry-run`. Default mode is project (inferred from cwd → project-root AGENTS.md → workspace structure). If no project can be inferred unambiguously, ask once `[hard-pauses: C5]`.

   **Flag axes (`--full` and `--walk-tree` are orthogonal — freshness × scope):**
   - `--full` — **freshness/quality-gate bypass.** Ignores the project watermark and re-evaluates every doc in scope, regardless of `lastDistilledAt`. Does NOT change scope.
   - `--walk-tree` — **scope expansion.** Walks every directory in the project subtree and refreshes its AGENTS.md, regardless of distill's own per-doc plan actions. Independent of `--full`. Wraps `bisque agents refresh-tree <projectRoot>` as a plan action.
   - `--full --walk-tree` (both) — re-evaluate every doc AND refresh every directory's AGENTS.md. The literal "section by section, fresh throughout" mode.
   - `--dry-run` — build and persist the plan, skip execution. Unchanged.

   Either, neither, or both of `--full`/`--walk-tree` may be set.
2. If `--resume`: list in-progress distill tasks via `bisque task list --status in-progress` filtered to `tasks/000*-distill-*`. Present a picker if more than one matches. Re-read the persisted task body and continue from the next pending action. See `references/distill-operations.md` "Resume" section.
3. Otherwise read the full operations runbook at `references/distill-operations.md` and the reuse-signals reference at `references/distill-reuse-signals.md`. Follow the runbook step by step.
4. **Survey + legacy-link preflight** — issue the bounded API calls listed in the runbook, then independently resolve every existing target `linkedDocs` UUID with targeted lookups before building a refresh source set. Do not run unfiltered scans or treat bounded-survey omission as a stale link.
5. **Operation choice** — present the menu with a mandatory recommendation marked `(recommended)` and a one-sentence reason. Do not execute anything before the user picks. Per-operation pause annotations: refresh-frontmind confirm `[auto-proceeds]`; promote-to-Areas/Resources `[auto-proceeds]`; archive-project (drops/moves persisted state) `[hard-pauses: C2]`; inbox triage decisions `[auto-proceeds]`.
6. **Mechanical pre-pass** — run `bisque maintenance` for in-scope projects. Fold its recommendation categories into the upcoming distill plan. Abort if it errors.
7. **Plan generation** — draft the plan as a Bisque task at `tasks/000NNN-distill-<op>-YYYY-MM-DD/task.md` using the template in the runbook. The action table is the canonical record `--resume` reads.
8. **Plan review** — post a concise summary inline, ask for approval. If the plan would create more than 200 new docs, flag it explicitly and require a separate re-confirmation `[hard-pauses: C2]`. `[auto-proceeds]` (operation-specific carve-outs from step 5 still apply).
9. **Execution** — work the action table top to bottom, updating the persisted task with per-action status. Escalate only on real ambiguity (Area creation, duplicate-Resource extend-vs-create, conflicting source content) `[hard-pauses: C5]`. Apply the user's answer, continue.
10. **Final summary** — post a closing summary inline. Stamp `lastDistilledAt` only for fully-successful operations (project-mode → `frontmind/status.md` frontmatter `lastDistilledAt`; workspace-mode → Workspace `lastDistilledAt`).

## Flag semantics

- `--workspace`, `--full`, `--walk-tree`, `--resume`, `--dry-run` — see step 1 above for axis-by-axis semantics.
- `--autonomous` — drive the command without prompting the user. At each pause where an option is labeled `(Recommended)`, take it, document the decision, and report all decisions at the end. Six hard-pause carve-outs (C1–C6) preserve safety: destructive git, data deletion, external side effects, scope expansion, no labeled recommendation, auth/billing. Implies `--yes`-equivalent behavior. Loads `references/autonomous-mode.md` when set; see that file for the full contract.

## When in doubt

- Placement, naming, taxonomy → `references/distill-organization.md`
- Whether content is promote-worthy → `references/distill-reuse-signals.md`
- Procedure, plan template, failure modes, watermarks → `references/distill-operations.md`
- Frontmind/backmind structural model, AGENTS.md template, workstream skip-list → `references/frontmind-backmind.md`

## Do NOT

- Auto-create Areas — they require explicit user opt-in via dialog
- Create near-duplicate Resources — always run the mandatory duplicate check; escalate to extend vs. create
- Edit source documents in place during `refresh` or `promote`
- Move project folders during `refresh` or `promote` — only `archive` moves files
- Overwrite a `decision`-typed Resource — supersede with a link chain
- Run unfiltered DynamoDB scans during the survey step
- Stamp `lastDistilledAt` on partial-success runs
- Recommend or perform `archive` on an active project without explicit re-confirmation
- Exceed the 10-project cap on `--workspace` mode (refuse and ask the user to scope down)
- Promote distill task documents themselves (filter by path `tasks/000*-distill-*` and tag `meta:distill`)
- Seed refresh actions with the prior file body — frontmind rewrites are rewrite-from-sources only
- Silently overwrite a `## Notes for agents` section or any `<!-- protected -->` block — these are programmatic preservation regions
- Auto-create `frontmind/<workstream>.md` files for backmind subdirs in the type-bucket skip-list (see `references/frontmind-backmind.md` for the authoritative list)
