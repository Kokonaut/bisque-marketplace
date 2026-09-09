# Planning policy and evaluation

## Bisque policy decisions

Keep recall, project context, relevant PARA knowledge, design provenance,
self-contained task content, explicit dependency UUIDs, and persisted outcomes.
Replace external brainstorming dispatch with native scoping and design guidance.
Remove automatic phase-by-phase approval requests when the user has already
authorized the work. Keep unresolved consequential choices visible; planning alone
does not authorize deployment or unsolicited implementation.

Replace word-count-based reviewer sizing with failure-impact and uncertainty
assessment. A compact consistency check is default; specialist or multi-persona
review is optional and scoped. Preserve existing PM review when available, with
clear fallback if unavailable.

Do not introduce task-duration quotas, a maximum-seven-task rule, mandatory TDD
for prose edits, automatic model switching, or a backend planner. Planning remains
client-side reasoning using existing Bisque storage and execution contracts.

## Evaluation before performance claims

Compare three conditions: the previous Superpowers wrapper, this native workflow,
and a minimal direct-plan baseline. Use the same repository snapshots, user brief,
model/version, tools, permissions, and resource budget. Include clear fixes,
ambiguous features, multi-package changes, investigation-first work, and resumptions.
Randomize conditions; use fresh sessions and more than one run per case. Do not
let evaluators see condition names or reference implementations during planning.

Score plans against independently specified requirements: outcome coverage,
verified repository fit, unsupported assumptions, dependency correctness,
context completeness, and proportionality. Then execute a subset in disposable
checkouts with acceptance tests withheld from the planner and check integration
and maintainability. An LLM rubric alone cannot establish execution quality.

Record accepted-task rate, human active minutes, elapsed time, cost/tokens,
clarification count, rework, scope violations, and escaped defects. Report per-task
class results and uncertainty, including failures and tool/environment problems.
Treat missing measurements as missing, not zero. Retain the simpler policy when
added ceremony has no demonstrated benefit. Re-evaluate after substantive model,
tool, or instruction changes. This document supplies the protocol, not completed
experimental results. See [Anthropic's evaluation guidance](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents).

## Research method and refresh

Discovery used bounded queries for planning/decomposition, software-agent studies,
context retrieval, self-correction, developer productivity, official OpenAI and
Anthropic guidance, practitioner workflows, and Hacker News/Reddit discussion.
Follow-up opened original sources, checked the current revisions of R16/R17,
examined R20's denominator and uncertainty, checked METR's follow-up, and looked
for counterevidence to blanket planning/context/multi-agent recommendations.

Stop reason: each consequential policy has a source or is explicitly labeled an
inference, and major disagreements are bounded. This is a curated research base,
not a systematic literature review. Most research cards were verified at abstract
level; the ledger distinguishes deeper reads. No experiments were reproduced.
No paywalled-only finding or inaccessible social post is used as technical proof.

Refresh original sources when changing policy, after major model/harness changes,
or when observed failures contradict a recommendation. Record version and access
date; replace superseded claims instead of accumulating contradictory rules.

Read as needed: [synthesis](planning-evidence.md), [findings](planning-findings.md), [evaluation](planning-evaluation.md). Source IDs: [ledger](planning-sources.md).
