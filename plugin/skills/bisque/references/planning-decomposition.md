# Turn a design into executable Bisque tasks

Use after scoping/design in [plan-tasks.md](plan-tasks.md). This supplements the
required [task-workflow.md](task-workflow.md) contract; it does not change the task
schema or runner behavior.

## Choose task boundaries by outcomes

A task should deliver one coherent, independently verifiable increment and fit a
fresh executor's context. Prefer end-to-end slices when that exposes integration
early. Separate shared contracts or infrastructure when downstream work truly
depends on them. Neither one task per file nor one task per engineering discipline
is a good automatic rule.

Split when outcomes can be verified separately, ownership must differ, context is
unrelated, or an uncertainty must resolve first. Merge steps when they always need
the same context, touch the same contract, or produce no useful independent result.
Keep tests with behavior unless independent validation has a specific purpose.
There is no fixed minute count or maximum task count supported by this research.

Name tasks after the outcome: “Reject expired sessions with the existing error
contract” is more useful than “Backend work.” Include integration and verification
in the plan. Do not queue speculative implementation whose prerequisites are
unknown; record future milestones in the design until they can be authored properly.

## Represent dependencies and ownership

Give drafts local keys such as T1/T2, then replace edges with actual task UUIDs at
persistence. An edge means the consumer needs a concrete producer output. State
the output and required state, not just “depends on T1.” Check for cycles, missing
producers, duplicate work, and unsatisfied inputs.

`chainOrder` orders tasks; it is not a substitute for `dependencyTaskIds`.
The runner forwards dependency results along explicit edges. `referenceDocs`
must name every required stored document, using returned document IDs, rather than
hoping the executor will recall it. Put essential scope and acceptance in the
task body; references supply supporting detail.

Two tasks are candidates for concurrency only if their prerequisites are satisfied
and changes can be integrated safely. Record shared files, interfaces and integration
ownership. Parallel work is optional and depends on host capabilities and user
authorization. Prose chains remain sequential under the existing swarm contract;
read its content-shape rules before authoring for `--swarm`. Do not introduce new
schema fields for planned file touches; put this information in task content.

## Task content template

```markdown
## Goal
<One observable outcome; requirement(s) this implements.>

## Context and scope
<Current behavior, chosen design, constraints, relevant verified paths.
Identify proposed new paths and explicitly excluded neighboring work.>

## Expected inputs
<Required reference docs and relevant sections; producer tasks and exact outputs.
For no dependencies, say so. No reliance on the original conversation.>

## Work
<Enough direction to start; interfaces/invariants that must hold.
Leave internal implementation choices flexible where they are not contractual.>

## Acceptance and verification
<Observable checks; relevant commands, expected behavior, failure/edge cases.
Mark commands unverified if not actually inspected or run.>

## Expected outputs
<Files/artifacts/interfaces and evidence to return; downstream consumer if any.>

## Stop or replan when
<Specific assumption invalidated, prerequisite unavailable, or scope decision needed.>
```

The task's entity fields also need a correct `projectPath`, `referenceDocs`,
`dependencyTaskIds` and persona assignment per the existing authoring contract.
Do not manufacture personas to complete a template. Use interactive pickup only
when the task actually needs a human decision; default tasks stay unrestricted.

## Illustrative decomposition

For a hypothetical CSV-export feature in a repo already inspected by the planner:

| Key | Outcome | Required input | Acceptance/output |
|---|---|---|---|
| T1 | Export serializer honors agreed column and escaping contract | Design and inspected data model | Fixtures cover comma, quote, newline, and empty values; serializer exported. |
| T2 | Existing authenticated endpoint serves the export | T1 serializer and its contract | Authorized response has expected content/headers; unauthorized request rejected; regression checks pass. |
| T3 | Existing UI downloads export and reports failures | T2 endpoint contract | Success and error flows demonstrated; integration check recorded. |

T2 has an explicit dependency on T1; T3 on T2. The design must provide actual repo
paths, commands and references before these become real tasks. The example is not
a claim that CSV always needs three tasks. A small implementation may belong in
one task; large data volume or privacy uncertainty may require an investigation first.

If storage feasibility is unresolved, create an investigation task whose output
is measurements and a recommended decision. Keep implementation milestones
provisional. A dependency on an investigation does not automatically make a
speculative implementation task ready: its contract may change with the result.

## Readiness and handoff check

For every executable task, confirm:

1. Its outcome traces to the user's goal; unnecessary work is excluded.
2. An executor with only this body, wired references and dependency outputs can start.
3. Repository facts and commands have provenance; new interfaces are labeled proposals.
4. Acceptance can distinguish success from plausible-looking output.
5. Inputs are produced or available, edges are explicit, and shared work has an owner.
6. No blocking design assumption is disguised as an implementation instruction.

Fix gaps before queueing. This check is judgment, not a numerical quality score.

At execution handoff, request a concise result: what changed, verification performed
and results, deviations, artifacts/interfaces for consumers, and remaining issues.
If the underlying contract changed, update the design and affected unstarted tasks
before continuing under the revised plan. Preserve completed-task evidence.

Read [planning-evidence.md](planning-evidence.md) for rationale: R02–R03, R11–R16,
V07 and P01–P04. These principles are a synthesis to evaluate, not a proven optimum.
