# Vendor, practitioner, and community sources

Accessed 2026-09-07. Original summaries; no copied prompt playbooks. “Abstract”
means title, authors, revision metadata and abstract were inspected, not that the
experiments were reproduced or the entire paper audited. “Sections” means relevant
body passages were also inspected. Publication years below identify the research;
arXiv is a preprint repository, not itself peer review. Venue labels are included
only where verified. Confidence in a reported result is distinct from its transfer
to Bisque. Use [planning-evidence.md](planning-evidence.md) for synthesis.

## Vendor documentation and engineering accounts

These are first-party recommendations or case studies, not independent causal
evidence. Web pages are mutable; dates identify publication where visible.

| ID | Source, publisher, date | Access and contribution | Limitation |
|---|---|---|---|
| V01 | [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), Anthropic, 2024-12-19 | Body; simple composable patterns, tools, evaluation, selective complexity. | Page now notes tooling changes; not a controlled study. |
| V02 | [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), Anthropic, 2025-09-29 | Body/compaction passages; selective context and durable notes. | Summaries can lose essential detail. |
| V03 | [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents), Anthropic, 2025-11-26 | Article; incremental progress and continuity across sessions. | Example harness, not a universal task-size prescription. |
| V04 | [Harness engineering](https://openai.com/index/harness-engineering/), OpenAI, 2026 | Article/context passages; indexed repository knowledge and engineering constraints. | Company case study; no controlled comparison with Bisque. |
| V05 | [Best practices for Claude Code](https://code.claude.com/docs/en/best-practices), Anthropic, living docs | Planning and verification sections; explore/plan/code with a direct path for small fixes. | Model and host dependent; refresh when behavior changes. |
| V06 | [Reasoning best practices](https://developers.openai.com/api/docs/guides/reasoning-best-practices), OpenAI, living docs | Prompting section; direct goals, delimiters, no need to elicit CoT. | Applies to reasoning models, not all historical prompting experiments. |
| V07 | [Using PLANS.md for multi-hour problem solving](https://developers.openai.com/cookbook/articles/codex_exec_plans), OpenAI, living cookbook | Living-plan and milestone sections; restartable plans with decisions and progress. | Example format, not a requirement to copy its full template. |
| V08 | [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), Anthropic, 2026-01-09 | Article; outcome/trace evaluation and appropriate graders. | A model judge alone is insufficient for execution correctness. |
| V09 | [Changing our Developer Productivity Experiment Design](https://metr.org/blog/2026-02-24-uplift-update/), METR, 2026-02-24 | Body/selection-bias discussion; gains likely changed, magnitude uncertain. | Research-organization update, grouped here as an account; not a new definitive RCT estimate. |
| V10 | [Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps), Anthropic, 2026-03-24 | Planner sections; constrain deliverables and avoid speculative implementation details. | Demo prioritizes ambitious apps; Bisque must preserve the user's scope instead. |
| V11 | [The AI-Native SDLC playbook](https://claude.com/blog/the-ai-native-sdlc-playbook), Anthropic, 2026 | Intent/design/build sections; persistent intent, spec and plan artifacts. | Organizational playbook with its own approval assumptions, not universal mandates. |
| V12 | [Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working), Cognition, 2026 | Body; manager-led decomposition and synthesis over unstructured swarms. | Vendor experience; stronger-model observations are not portable effect estimates. |

## Original practitioner accounts

| ID | Author, source, date | Contribution | Caveat |
|---|---|---|---|
| P01 | Simon Willison, [First run the tests](https://simonwillison.net/guides/agentic-engineering-patterns/first-run-the-tests/), 2026-02-24, modified 02-28 | Tests provide orientation and observable verification. Body inspected. | Strong testing language should not force new tests for low-impact prose. |
| P02 | Addy Osmani, [My LLM coding workflow going into 2026](https://addyosmani.com/blog/ai-coding-workflow/), 2026-01-04 | Specs, incremental changes, context and human accountability. Body inspected. | Personal synthesis; context packing and overhead need local evaluation. |
| P03 | Boris Tane, [How I Use Claude Code](https://boristane.com/blog/how-i-use-claude-code/), 2026; linked comment issue opened 02-12 | Research, annotated plan, then implementation. Body inspected. | Personal workflow, including a preference for long sessions. Not Boris Cherny. |
| P04 | Harper Reed, [My LLM codegen workflow atm](https://harper.blog/2025/02/16/my-llm-codegen-workflow-atm/), 2025-02-16 | Portable specification and prompt plan; smaller loops for existing code. Body inspected. | Older model/tool choices; no measured speedup comparison. |

## Community evidence and discovery signals

| ID | Discussion | Observed signal and access | Limits |
|---|---|---|---|
| C01 | [HN: Tane's separation of planning and execution](https://news.ycombinator.com/item?id=47106686) | Search extract and page; 976 points/591 comments at retrieval. Praise for written plans alongside objections to ceremony and prompt wording. | Engagement changes; not an approval rate or representative sample. |
| C02 | [HN: Osmani's 2026 workflow](https://news.ycombinator.com/item?id=46489061) | Search extract; 6 points/1 comment questioning net time savings. | Very small sample; counterpoint, not prevalence. |
| C03 | [Reddit: conflicting Claude Code best practices](https://www.reddit.com/r/ClaudeAI/comments/1lvi94t/i_love_claude_code_but_seeing_so_many_conflicting/) | Page; question about conflicting context and workflow advice. | Anecdotal confusion signal; no sentiment tally performed. |
| C04 | [Reddit: recommendation of Osmani's workflow](https://www.reddit.com/r/VibingwithAI/comments/1pttmf7/a_google_engineering_leaders_llm_coding_workflow/) | Search extract explicitly recommends following Osmani. | Discovery only; promotion and selection bias possible. |

20 research records, 12 documentation/accounts, 4 original practitioner accounts,
4 community records. Research carries the most weight in policy inference, not
just a majority of links. V09's organization is independent, not a model vendor.
Search-only records are used only for the stated community observations.

Ledger sections: [R01–R10](planning-sources.md), [R11–R20](planning-studies.md), [V01–V12, P01–P04, C01–C04](planning-accounts.md).
