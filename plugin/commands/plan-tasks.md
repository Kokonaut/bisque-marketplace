---
description: Scope and design engineering work with Bisque-native planning, then create verifiable tasks with explicit context and dependencies.
argument-hint: "[topic] [--autonomous]"
---

# /bisque:plan-tasks

Follow [references/plan-tasks.md](references/plan-tasks.md). Produce a grounded
design with an execution plan and self-contained Bisque tasks. This command uses
native Bisque guidance for the entire planning workflow.

## What to do

1. Capture the supplied topic. If none is available, ask once what is being planned
   `[hard-pauses: C5]`. Preserve the user's goal and previously settled decisions.
2. Recall relevant prior work, load active-project context, inspect affected code
   and checks, and probe relevant Areas/Resources. Summarize the sources that
   matter; retrieve more when a new uncertainty appears. Routine reads and phase
   transitions `[auto-proceeds]` within the authorized task.
3. Apply `references/planning-design.md`. Choose compact, design, or investigation
   depth. Resolve material unknowns, specify observable success and contracts, and
   compare alternatives only where the choice is consequential. Missing essential
   information with no defensible default `[hard-pauses: C5]`.
4. Draft the design and its verification strategy. Apply project PM scope review
   when available. Perform a focused consistency check. Specialist/adversarial
   review is optional when it addresses a concrete risk; use
   `references/adversarial-review.md` if selected. Routine review recommendation
   `[auto-proceeds]`; it does not authorize launching additional agents.
5. Apply `references/planning-decomposition.md` and `references/task-workflow.md`.
   Draft complete task bodies with expected inputs/outputs, acceptance checks,
   reference docs, persona assignments, explicit dependency edges and ordering.
   Keep uncertain future implementation as provisional milestones. Present the
   design and task drafts together; make the full content available for review.
6. Persist the requested scope when already authorized. If saving was not
   authorized, ask for that final decision only after completing the reviewable
   drafts `[hard-pauses: C3]`. Prior explicit approval of that scope is sufficient;
   do not repeat it. Creating the chain requested by this command is not scope
   expansion; adding unrelated work is `[hard-pauses: C4]`.
7. Save the design first, then the chain (unless one task), then tasks in
   topological order. Preserve returned UUIDs and wire complete references and
   dependency UUIDs. Read artifacts back before reporting readiness. On partial
   failure, report saved IDs and missing records; inspect before retrying.
8. Return real artifact IDs and the appropriate next-step execution command.
   Planning completion does not imply the implementation has been executed.

## Flag semantics

- `--autonomous` — load `references/autonomous-mode.md`, take labeled recommended options where appropriate, and record decisions. Its carve-outs apply to unresolved choices; prior session authorization remains valid. The requested task chain is within this command's charter. This flag does not authorize implementation, deployment, or unrelated work.

## Reference routing

- Runtime orchestration and persistence: `references/plan-tasks.md`.
- Scoping, uncertainty and design: `references/planning-design.md`.
- Execution planning and task boundaries: `references/planning-decomposition.md`.
- Storage and runner contract: `references/task-workflow.md`, `references/cli-reference.md`.
- Research rationale only when needed: `references/planning-evidence.md` and
  `references/planning-sources.md`. Do not load the research library for every plan.

## Do NOT

- Require an external planning or brainstorming plugin.
- Invent repository facts, source IDs, task UUIDs, personas, or a missing user goal.
- Force elaborate planning or multiple review rounds onto a contained change.
- Treat a model's agreement, plan length, or task count as proof of quality.
- Rely on the executor remembering this conversation or discovering unwired context.
- Present a partially persisted chain or speculative implementation as ready to run.
- Launch implementation merely because the plan is ready.
