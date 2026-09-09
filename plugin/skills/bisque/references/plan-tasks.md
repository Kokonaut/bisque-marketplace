# Plan tasks with Bisque

Turn a request into a grounded design and self-contained execution tasks using
Bisque's native workflow. No external planning skill is required. This runbook
applies to the slash command and to hosts using Bisque CLI/MCP primitives.
Planning is client-side reasoning; Bisque stores artifacts and dependencies.

Read [planning-design.md](planning-design.md) for scoping, investigation and design.
Then read [planning-decomposition.md](planning-decomposition.md) to author tasks.
The existing [task-workflow.md](task-workflow.md) defines the runner contract.
Read [planning-evidence.md](planning-evidence.md) and
[planning-sources.md](planning-sources.md) only for rationale or policy research.

## Session contract

Produce a design with an execution-plan section, plus a chain and its tasks
(or one standalone task). If the user only wants exploration, return the design
or options without creating execution work. If they explicitly request a local
plan only, keep it local. Do not execute the implementation merely because you
planned it.

Proceed through authorized investigation and drafting without approval at every
phase. Ask only about missing information that materially affects the result,
consequential unresolved choices, or actions not already authorized. Preserve
prior answers and approvals. Before requesting persistence approval, finish the
concrete design and full task drafts so the user can review them. A request to
create tasks, or “ship it” referring to the reviewed drafts, authorizes saving
that scope; do not ask again. Merely brainstorming does not.

When `--autonomous` is set, also read [autonomous-mode.md](autonomous-mode.md).
Use its decision log and carve-outs for unresolved choices. Creating the requested
chain is within this command's charter; creating additional top-level work is not.
Existing session authorization takes precedence over generic confirmation prose
in companion references. Do not invent a recommendation for a missing user goal.

## 1. Establish intent and retrieve context

If no topic is supplied or inferable, ask once what is being planned. Otherwise
use the supplied intent. Determine the project from the session and repository;
if ambiguous, ask before project-scoped persistence. Do not invent a project.

1. Run `bisque recall "<topic>"`. Summarize the most relevant prior decisions with
   their actual source IDs. Say when there are no relevant hits; do not pretend
   the session is continuing prior work when none was found.
2. Load the active project's AGENTS.md and relevant frontmind, using
   `bisque load "<project>"` or equivalent tools. Inspect current repository
   instructions, affected code, tests and package scripts. Project memory explains
   intent; current source establishes implementation facts. Record discrepancies.
3. Probe related Areas and Resources with topical recall/search and, where useful,
   `bisque list --path-prefix 2-Areas/ --limit 50` and the corresponding Resources
   query. These listings are a discovery sample, not proof of an exhaustive search.
   Retrieve documents that can affect the decision, deduplicate hits, and summarize
   why each matters. Tell the user which context informed the plan and accept
   corrections. Routine relevant reads do not require a document-selection vote.
4. Fetch more context when a new question arises. Keep a compact evidence record:
   observed fact, source/path, freshness, assumption or uncertainty. Do not dump
   all project documents or this research library into working context.

If a connector or document is unavailable, report the specific missing context,
continue with local evidence, and mark affected assumptions. Never fabricate
retrieval results. Missing AGENTS.md is not a reason to launch project setup.
No fitting remote project means local drafting can continue without guessing a
remote destination.

## 2. Scope and design

Apply [planning-design.md](planning-design.md). Choose compact, design, or
investigation-first depth based on uncertainty and impact. Reuse a supplied design
unless evidence or the user's changes require revision. Capture observable success,
constraints, decisions and their rationale, verified interfaces, failure cases,
and a verification strategy. Explicitly distinguish observed facts from proposed
new files/APIs and unresolved assumptions.

If a project PM exists, perform the scope check described in
[pm-review.md](pm-review.md). Use available supported review mechanisms; if unavailable,
apply the recorded project goals locally and disclose the fallback. Do not invent
an independent review or create a persona mid-session. PM advice does not override
the user's direction.

Perform a short consistency check against the stated requirements and inspected
code. Offer specialist/adversarial review when the design has consequential
unresolved risks, or run it when already requested. Size it by the risks to inspect,
not document length or a default reviewer count. Follow
[adversarial-review.md](adversarial-review.md) only when that workflow is selected.
Do not spawn reviewers solely because a template offers them. Capture findings as
accepted changes, deferred risks, or rejected findings with reasons; preserve review
provenance if a review artifact exists.

State when there is enough evidence to move from design to task drafts. Unresolved
implementation-blocking questions produce investigation tasks, not fabricated
implementation certainty.

## 3. Build the execution plan and task drafts

Apply [planning-decomposition.md](planning-decomposition.md) and the task-authoring
contract. Keep all task bodies reviewable before persistence. Present an overview:
local task key, outcome, dependencies, intended owner/persona, and acceptance check.
Provide the full drafts in an accessible local artifact or inline, not only titles.
If the user changes scope, update the design and affected tasks together.

When a PM exists, review task necessity, scope and missing work after substantive
task edits. Don't repeat the same review after every wording correction.

The readiness check must pass: each executable task has a clear outcome, enough
context, valid inputs, a verification method, and no unresolved blocking assumption.
Check the dependency graph for cycles and missing producers. Separate provisional
future milestones from work ready to enter the execution queue.

## 4. Persist within the authorized scope

If persistence is not authorized, present the finished artifacts and request that
final decision. Otherwise save them using current CLI/MCP schemas. Verify flags
against [cli-reference.md](cli-reference.md) or CLI help when uncertain. Do not
invent schema fields for acceptance criteria or plan status; those belong in content.

1. Save the design and execution plan as one document at
   `1-Projects/<project>/backmind/designs/<YYYY-MM-DD>-<topic-slug>.md` with title
   `Design: <topic>` and tags `meta:design,<topic-slug>`. Use `bisque add <file>`.
   For explicitly workspace-level work, use the existing Inbox convention
   `5-Inbox/<date>-design-<slug>.md`; omit `projectPath` on tasks.
2. Capture the returned design document UUID. Link only actual source documents
   that informed the design and the final review report if one exists.
3. For two or more tasks, create a chain with a name, required content summary,
   project path and design reference:

   ```bash
   bisque chain create --name '<topic>' --content '<goal and milestones>' \
     --project-path '1-Projects/<project>' --reference-docs '<designDocId>'
   ```

4. Create tasks in topological order. Replace local draft keys with the UUIDs
   returned by successful creates. Preserve all required references, not just
   the design reference:

   ```bash
   bisque task create --title '<outcome>' --content '<complete task body>' \
     --chain-id '<chainId>' --chain-order 1 \
     --project-path '1-Projects/<project>' \
     --reference-docs '<designDocId>,<otherRequiredDocId>' \
     --assigned-agent-ids '<existingPersonaUuid>'
   ```

   Add `--dependency-task-ids '<prerequisiteUuid>,<anotherUuid>'` when needed.
   Single tasks omit chain ID/order. Omit persona assignment only according to
   the existing task-authoring contract; surface missing suitable personas rather
   than inventing UUIDs. Leave pickup mode unrestricted unless the task requires
   human interaction or unattended execution specifically.
5. Read back the design, chain and tasks with `bisque get`, `bisque chain get`,
   and `bisque task get` (or equivalent tools). Verify bodies, references, project,
   assignments, ordering and dependency edges against the approved drafts.

Prefer structured tool arguments for multiline content. If using CLI, pass content
as a single safely quoted argument (or a subprocess argument array); never interpolate
untrusted Markdown into executable shell code. The task CLI does not have an
assumed `--content-file` flag. A local artifact is not a persisted Bisque document
until a successful create returns its ID.

## Recovery and resumption

Maintain a local-key-to-UUID save ledger as writes succeed. If design creation
fails, preserve the draft and stop dependent writes. If chain/task creation fails,
report completed and missing records, retain returned IDs, and inspect existing
state before retrying an ambiguous timeout. Resume only missing writes; never
recreate the whole chain blindly. A partial chain must be clearly marked incomplete
in the report and must not be presented as ready to run. Do not launch it.

On resumption, retrieve saved artifacts and current task state, compare the repo
with the plan's recorded baseline, and continue from evidence. The command does
not assume an implemented `--resume` flag. When a discovery invalidates a contract,
revise affected unstarted tasks and references within authorization before they
are executed; preserve completed results and record the reason for replanning.

## Closing output

Report actual saved design/chain/task IDs and a compact list of outcomes. Show
/bisque:run-chain with the returned chain ID only for a complete ready chain on a supporting host;
other hosts use the applicable [chain-runner.md](chain-runner.md) flow. For one task,
show `bisque task get <taskId>`. State any unresolved decisions, provisional
milestones, failed writes, or unavailable checks. Do not claim implementation or
execution validation from planning alone.
