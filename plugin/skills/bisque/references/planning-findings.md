# Review, agents, and practitioner findings

### Review, reasoning effort, and model choice

[Self-Refine](https://arxiv.org/abs/2303.17651) reports improvements with iterative
self-feedback; [Huang et al.](https://arxiv.org/abs/2310.01798) identify failures of
intrinsic reasoning correction. Different evaluations prevent treating either as
a universal rule. A review should identify a concrete failure case, violated
constraint, or missing evidence. Prefer tests, reproduction, static analysis,
official documentation, and domain feedback over additional rounds of agreement.

[Tree of Thoughts](https://arxiv.org/abs/2305.10601) and
[Self-Consistency](https://arxiv.org/abs/2203.11171) motivate selective exploration
of alternatives. They do not show that majority voting selects the best architecture.
For a consequential fork, compare genuinely different options against the same
requirements. For a settled local fix, skip the comparison.

[OpenAI's reasoning guidance](https://developers.openai.com/api/docs/guides/reasoning-best-practices)
recommends direct instructions and says explicit chain-of-thought requests are
unnecessary for reasoning models. Ask for decisions, assumptions, concise
rationales, and verifiable outputs. Do not prescribe hidden reasoning traces or
carry old prompt incantations into every frontier model.

Use the session's selected capable model by default. More reasoning effort is a
candidate intervention for unresolved design tradeoffs, not a substitute for
missing facts. Compare model/effort choices on representative tasks with equal
resource limits. No source here establishes today's universal “best planning model.”

### Multi-agent systems

[SWE-Debate](https://arxiv.org/abs/2507.23348) provides a positive specialized
example. The April 2026 revision of
[Scaling Agent Systems](https://arxiv.org/abs/2512.08296v3) evaluates 260
configurations across six benchmarks and finds substantial dependence on task
structure, including degradation on sequential planning. Do not reuse the older
abstract's 180-configuration count or its thresholds as universal constants.

[Cognition's later account](https://cognition.com/blog/multi-agents-working)
describes useful managed decomposition while criticizing unstructured swarms.
Bisque should model data dependencies and shared-file conflicts explicitly. A
persona is an expertise lens, not proof of independent evidence. More agents and
more review rounds are not quality metrics. The sequential workflow must remain
fully functional without subagents.

### Productivity results that appear to conflict

| Source | Setting and reported result | Limit on interpretation |
|---|---|---|
| R19, Peng et al., 2023 | Controlled HTTP-server coding task; Copilot group completed it 55.8% faster. | Narrow task and older completion tool; not production lifecycle throughput. |
| R20, Cui et al., 2025 draft | Three field experiments, 4,867 developers; pooled estimate of 26.08% more completed tasks, SE 10.3%. | Noisy company-specific outcomes and adoption-adjusted estimate; not a guaranteed individual speedup. |
| R18, METR, 2025 | 16 experienced open-source developers, 246 tasks; AI access increased completion time by 19%. | Familiar mature repositories and early-2025 tools; not a timeless verdict. |
| V09, METR, February 2026 | Follow-up redesign; authors believe gains likely increased but selection effects obscure magnitude. | Does not replace the original experiment with a reliable current speedup estimate. |

These studies measure different things. Their signs should not be averaged into
one productivity number. For Bisque, include time spent planning, prompting,
reviewing, waiting, integrating, and repairing. Record human active time separately
from wall time when work runs concurrently. Sources:
[Copilot experiment](https://arxiv.org/abs/2302.06590),
[field experiments](https://economics.mit.edu/sites/default/files/inline-files/draft_copilot_experiments.pdf),
[METR experiment](https://arxiv.org/abs/2507.09089),
[METR update](https://metr.org/blog/2026-02-24-uplift-update/).

## Practitioner recommendations and community sentiment

These are a purposive sample, not a representative survey or follower ranking.
Selection favors original, inspectable workflows and public discussion. Popularity
helps identify practices worth testing; it does not establish effectiveness.

| Voice to follow | Original recommendation | How Bisque should use it |
|---|---|---|
| Simon Willison, P01 | Start from executable tests; build confidence through verification. | Put a concrete validation method in each execution task; adapt the check to the change. |
| Addy Osmani, P02 | Develop specifications, implement in increments, provide relevant context, retain engineering accountability. | Translate intent into observable outcomes and small integrated changes. Avoid automatic whole-repo context packing. |
| Boris Tane, P03 | Inspect the code, write a plan, let the human annotate it, then execute. | Make decisions and assumptions easy to correct. His preference for one long session is experience, not a universal context policy. |
| Harper Reed, P04 | Separate specification, prompt planning, and execution; distinguish greenfield from existing code. | Preserve portable artifacts and handoffs; avoid enforcing a multi-stage interview for every fix. |

Primary practitioner links: [Willison](https://simonwillison.net/guides/agentic-engineering-patterns/first-run-the-tests/),
[Osmani](https://addyosmani.com/blog/ai-coding-workflow/),
[Tane](https://boristane.com/blog/how-i-use-claude-code/),
[Reed](https://harper.blog/2025/02/16/my-llm-codegen-workflow-atm/).

The [Hacker News discussion of Tane's workflow](https://news.ycombinator.com/item?id=47106686)
had 976 points and 591 comments in the retrieved snapshot. It contains both support
for reviewing written plans and criticism of ritualistic wording and duplicated
plan-mode ceremony. The much smaller
[Osmani discussion](https://news.ycombinator.com/item?id=46489061) questions whether
the preparation and review overhead leaves a net time saving. Neither thread
establishes a consensus.

A [ClaudeAI discussion of conflicting best practices](https://www.reddit.com/r/ClaudeAI/comments/1lvi94t/i_love_claude_code_but_seeing_so_many_conflicting/)
shows demand for simpler guidance. A
[community recommendation of Osmani](https://www.reddit.com/r/VibingwithAI/comments/1pttmf7/a_google_engineering_leaders_llm_coding_workflow/)
is a discoverability signal only. These self-selected discussions overrepresent
engaged tool users, cannot establish prevalence, and may include promotion.

Research voices worth tracking through their original work include the
SWE-bench/SWE-agent authors (repository evaluation), Gloaguen and colleagues
(context-file evaluation), METR (productivity measurement), and Zhou/Yao and
colleagues (decomposition and tool-grounded reasoning). This is a topical reading
list, not a claim about follower counts or current job titles.

Read as needed: [synthesis](planning-evidence.md), [findings](planning-findings.md), [evaluation](planning-evaluation.md). Source IDs: [ledger](planning-sources.md).
