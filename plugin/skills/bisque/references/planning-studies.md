# Software-agent and productivity studies

Accessed 2026-09-07. Original summaries; no copied prompt playbooks. “Abstract”
means title, authors, revision metadata and abstract were inspected, not that the
experiments were reproduced or the entire paper audited. “Sections” means relevant
body passages were also inspected. Publication years below identify the research;
arXiv is a preprint repository, not itself peer review. Venue labels are included
only where verified. Confidence in a reported result is distinct from its transfer
to Bisque. Use [planning-evidence.md](planning-evidence.md) for synthesis.

### R11 — SWE-bench: Can Language Models Resolve Real-World GitHub Issues?

Carlos E. Jimenez et al., ICLR 2024; initially 2023.
[Paper](https://arxiv.org/abs/2310.06770). Access: abstract.
Introduces repository issue resolution over 2,294 problems from 12 Python repos.
Useful evaluation model: start from a fixed repository and check resulting behavior.
Historical scores are not current frontier capabilities; issue resolution is not
the full development lifecycle. Transfer: strong for evaluation design.

### R12 — SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering

John Yang et al., 2024.
[Paper](https://arxiv.org/abs/2405.15793). Access: abstract.
Studies interfaces supporting repository navigation, editing and program execution.
Supports treating tool affordances and feedback as part of performance, alongside
the prompt and model. Does not establish a particular planning interview.
Transfer: strong for harness considerations.

### R13 — Agentless: Demystifying LLM-based Software Engineering Agents

Chunqiu Steven Xia et al., 2024; revised October 2024.
[Paper](https://arxiv.org/abs/2407.01489). Access: abstract.
Investigates a simpler structured approach to software issue resolution. Provides
a counterweight to assuming elaborate autonomous orchestration is necessary.
Its repair benchmarks do not settle product-design strategy. Transfer: moderate.

### R14 — PatchPilot: A Cost-Efficient Software Engineering Agent with Early Attempts on Formal Verification

Hongwei Li et al., February 2025; revised June 2025.
[Paper](https://arxiv.org/abs/2502.02747v2). Access: abstract.
Combines reproduction, localization, generation, validation and refinement in a
structured repair workflow, assessing efficacy, stability and cost. Supports
feedback-driven repair plans. Older search results use a different title; this
ledger uses the inspected v2 title. Transfer: moderate.

### R15 — SWE-Debate: Competitive Multi-Agent Debate for Software Issue Resolution

Han Li et al., July 2025. [Paper](https://arxiv.org/abs/2507.23348).
Access: abstract. Proposes competing reasoning paths for better issue localization
and repair planning. Positive evidence for a specialized multi-agent method;
not evidence that arbitrary persona debate improves every design. Transfer: limited.

### R16 — Towards a Science of Scaling Agent Systems

Yubin Kim et al., December 2025; v3 April 2026.
[Paper](https://arxiv.org/abs/2512.08296v3). Access: abstract, version checked.
Controlled comparison of 260 configurations, six benchmarks and five architectures
finds outcomes depend on coordination and task structure. Supports selective
parallelism and centralized verification. Do not generalize benchmark thresholds
or percentages to Bisque. Transfer: moderate; no direct Bisque evaluation.

### R17 — Evaluating AGENTS.md: Are Repository-Level Context Files Helpful for Coding Agents?

Thibaud Gloaguen et al., February 2026; v2 June 2026.
[Paper and sections](https://arxiv.org/html/2602.11988v2).
Access: abstract, results/ablation and limitation passages; v1 and v2 distinguished.
Context files do not generally improve task success and increase cost in the
studied settings. Supports evaluating instruction value. Python/task-resolution
scope limits transfer to organizational conventions or long-term maintainability.
Length alone does not explain the results. Transfer: strong caution, limited prescription.

## Research: developer productivity

### R18 — Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity

Joel Becker and colleagues, METR, July 2025.
[Paper](https://arxiv.org/abs/2507.09089),
[study account](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/).
Access: abstract and study account. Randomized AI access for 16 experienced
developers on 246 tasks produced a 19% increase in completion time despite
perceived gains. Strong evidence in that setting. Consult V09 before applying
this to 2026 tools. Transfer: strong measurement lesson, uncertain current effect.

### R19 — The Impact of AI on Developer Productivity: Evidence from GitHub Copilot

Sida Peng et al., February 2023.
[Paper](https://arxiv.org/abs/2302.06590). Access: abstract.
Controlled JavaScript HTTP-server task reported 55.8% faster completion with
Copilot. Establishes a positive result in a narrower setting than R18; does not
contradict it directly. Transfer: limited to similar tasks/tools.

### R20 — The Effects of Generative AI on High-Skilled Work: Evidence from Three Field Experiments with Software Developers

Zheyuan Cui, Mert Demirer, Sonia Jaffe, Leon Musolff, Sida Peng and Tobias Salz,
2025 working-paper draft. [MIT-hosted paper](https://economics.mit.edu/sites/default/files/inline-files/draft_copilot_experiments.pdf).
Access: abstract and pooled-estimate passages. Three company experiments involve
4,867 developers; pooled completed-task gain is 26.08%, SE 10.3%. The experiments
and company outcomes differ; the usage effect is adoption-adjusted, not a universal
intent-to-treat effect. Transfer: strong field evidence, limited individual prediction.

Ledger sections: [R01–R10](planning-sources.md), [R11–R20](planning-studies.md), [V01–V12, P01–P04, C01–C04](planning-accounts.md).
