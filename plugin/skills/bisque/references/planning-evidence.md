# Evidence base for AI-assisted engineering

Research snapshot: 2026-09-07. Audience: Bisque planning-skill maintainers and engineers.

Read this when choosing or revising planning policy, not at the start of every task.
Use [planning-sources.md](planning-sources.md) for the source ledger, dates, access
depth, and limitations. Source IDs below identify that ledger. The operational
entry point is [plan-tasks.md](plan-tasks.md).

## Recommendation

Use a short, adaptive workflow: establish the intended outcome, inspect relevant
evidence, resolve consequential uncertainty, record a design, create verifiable
increments with explicit handoffs, and revise the plan when execution supplies new
facts. Preserve human control over product intent and consequential tradeoffs.
Treat the plan as a testable proposal, not a prediction that execution must obey.

This is Bisque's synthesis of the sources, **not a scientifically established
optimal workflow**. No reviewed study compares this complete workflow with
Superpowers on Bisque tasks. Model, harness, repository, task, and human expertise
all affect outcomes. The [evaluation protocol](planning-evaluation.md) is necessary before making
performance claims.

## What the evidence supports, and what it does not

| Decision | Evidence and confidence in transfer to Bisque | Operational consequence |
|---|---|---|
| Explicit intermediate plans | R01–R02 show decomposition gains on older reasoning benchmarks; R13–R14 support structured repair workflows. Moderate transfer; no proof that longer plans improve engineering. | Specify milestones and dependencies; let task uncertainty determine detail. |
| Ground decisions in observations | R03 interleaves tool use with reasoning; R12 studies agent interfaces. Strong rationale, moderate evidence for this precise workflow. | Inspect source, tests, commands, and current documentation before asserting implementation facts. |
| Keep external feedback in the loop | R06–R08 disagree about how much self-feedback helps, across different tasks and setups. | Critique is useful, but a model's agreement with itself is not validation. Require an observable acceptance check. |
| Curate context | R09–R10 demonstrate retrieval weaknesses; R17 questions generic repository context files. V02/V04 recommend selective retrieval. | Retrieve by decision, retain provenance, and reread originals for subtle constraints. Do not preload this library. |
| Use parallel agents selectively | R15 reports benefits for a specialized debate system; R16 finds architecture/task dependence. | Delegate independent bounded work only when supported and authorized, with integration owned explicitly. |
| Measure engineering outcomes | R18–R20 have different populations and outcome measures, with different results. | Measure accepted work, human effort, rework, and defects; neither token throughput nor enthusiasm is productivity. |
| Match process to uncertainty | V05 and P01–P04 offer practical support, not controlled comparisons. | Allow a compact path, a design path, and an investigation path. |

### Planning versus overplanning

[Plan-and-Solve](https://arxiv.org/abs/2305.04091) and
[Least-to-Most](https://arxiv.org/abs/2205.10625) support decomposing difficult
reasoning into manageable subproblems. They studied older models on reasoning
datasets. They do not validate an obligatory brainstorming interview, a fixed
ticket duration, or writing every implementation detail before touching a repo.

[Agentless](https://arxiv.org/abs/2407.01489) and
[PatchPilot](https://arxiv.org/abs/2502.02747) make structured software-repair
workflows credible alternatives to unrestricted agent orchestration. Their scope
is issue repair; greenfield product design and requirements elicitation remain
different problems. Bisque should use structure for artifacts and handoffs while
leaving search, inspection, and local implementation choices adaptive.

For uncertain work, define the next experiment and the decision it will settle.
Do not turn an untested design assumption into ten apparently ready tickets.
Detailed plans belong near the executable frontier; downstream milestones can
remain provisional until the necessary evidence exists. This is a design inference,
not a benchmarked superiority claim.

### Context quality versus context quantity

[Lost in the Middle](https://arxiv.org/abs/2307.03172) studied position sensitivity
in older models. [NoLiMa](https://arxiv.org/abs/2502.05167) tests retrieval with
little literal overlap. Neither gives a universal safe percentage of the context
window. Avoid claims such as “all models fail above 50%” or a guaranteed optimal
prompt order.

The June 2026 revision of
[Evaluating AGENTS.md](https://arxiv.org/html/2602.11988v2) reports no general
task-success benefit from context files and increased inference cost. Its
limitations include Python-focused tasks and evaluation of task resolution rather
than all maintainability or organizational goals. It also finds no strong effect
from length alone. “Shorter is always better” is therefore too strong. Preserve
non-obvious constraints, verified tooling instructions, and decision-relevant
evidence; remove redundant overviews only when they add no value.

OpenAI's [harness engineering account](https://openai.com/index/harness-engineering/)
and Anthropic's [context engineering guidance](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
recommend navigable knowledge and selective retrieval. These are practical
accounts, not controlled confirmation that Bisque's memory system improves success.
Store a large library; assemble a small task-specific working set. A summary needs
a source pointer and must not erase contradictions or scope limitations.

Read as needed: [synthesis](planning-evidence.md), [findings](planning-findings.md), [evaluation](planning-evaluation.md). Source IDs: [ledger](planning-sources.md).
