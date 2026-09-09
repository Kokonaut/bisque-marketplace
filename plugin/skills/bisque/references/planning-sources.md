# Planning research source ledger

Accessed 2026-09-07. Original summaries; no copied prompt playbooks. “Abstract”
means title, authors, revision metadata and abstract were inspected, not that the
experiments were reproduced or the entire paper audited. “Sections” means relevant
body passages were also inspected. Publication years below identify the research;
arXiv is a preprint repository, not itself peer review. Venue labels are included
only where verified. Confidence in a reported result is distinct from its transfer
to Bisque. Use [planning-evidence.md](planning-evidence.md) for synthesis.

## Research: planning and feedback

### R01 — Plan-and-Solve Prompting

Lei Wang et al., ACL 2023. [Paper](https://arxiv.org/abs/2305.04091).
Access: abstract. Plans followed by subproblem solving improved GPT-3 performance
across ten reasoning datasets relative to zero-shot CoT. Supports explicit
decomposition as a candidate technique. Does not establish effectiveness for
frontier engineering agents or prescribe plan length. Transfer: moderate/indirect.

### R02 — Least-to-Most Prompting Enables Complex Reasoning in Large Language Models

Denny Zhou et al., ICLR 2023; initially 2022.
[Paper](https://arxiv.org/abs/2205.10625). Access: abstract.
Solves simpler subproblems sequentially, passing their answers into later ones;
evaluated on symbolic, compositional and mathematical tasks. Supports dependency
aware decomposition, not a universal software-ticket size. Transfer: indirect.

### R03 — ReAct: Synergizing Reasoning and Acting in Language Models

Shunyu Yao et al., ICLR 2023; initially 2022.
[Paper](https://arxiv.org/abs/2210.03629). Access: abstract.
Interleaves reasoning with environmental actions in QA and interactive tasks.
Supports investigating and updating a plan from observations. It is not a
comparison of Bisque-style design processes. Transfer: moderate.

### R04 — Tree of Thoughts: Deliberate Problem Solving with Large Language Models

Shunyu Yao et al., NeurIPS 2023.
[Paper](https://arxiv.org/abs/2305.10601). Access: abstract.
Explores alternatives with evaluation and backtracking on Game of 24, creative
writing and mini crosswords. Motivates alternatives at difficult forks; does not
justify running search trees for routine coding. Transfer: indirect.

### R05 — Self-Consistency Improves Chain of Thought Reasoning in Language Models

Xuezhi Wang et al., 2022; revised 2023.
[Paper](https://arxiv.org/abs/2203.11171). Access: abstract.
Samples multiple reasoning paths and aggregates answers. Useful background for
candidate comparison. Software designs lack a simple shared final-answer key;
agreement is not an independent correctness oracle. Transfer: indirect.

### R06 — Reflexion: Language Agents with Verbal Reinforcement Learning

Noah Shinn et al., 2023. [Paper](https://arxiv.org/abs/2303.11366).
Access: abstract. Stores textual reflections on feedback for subsequent trials,
including coding evaluations. Supports durable lessons tied to observed outcomes.
Feedback sources differ across experiments; this is not proof that self-written
memory always helps. Transfer: moderate.

### R07 — Self-Refine: Iterative Refinement with Self-Feedback

Aman Madaan et al., 2023. [Paper](https://arxiv.org/abs/2303.17651).
Access: abstract. Uses the same model to generate, critique and revise outputs.
Motivates a bounded revision pass. Contrast R08 before turning self-review into a
correctness guarantee. Transfer: task dependent.

### R08 — Large Language Models Cannot Self-Correct Reasoning Yet

Jie Huang et al., 2023; revised March 2024.
[Paper](https://arxiv.org/abs/2310.01798). Access: abstract.
Finds intrinsic reasoning correction without external feedback unreliable in the
studied settings, sometimes degrading performance. Supports external validation.
The title must not be generalized to all later models or all forms of review.
Transfer: moderate as a caution, not an impossibility theorem.

## Research: context and software agents

### R09 — Lost in the Middle: How Language Models Use Long Contexts

Nelson F. Liu et al., 2023.
[Paper](https://arxiv.org/abs/2307.03172). Access: abstract.
Position changes affected multi-document QA and key-value retrieval performance.
Supports testing retrieval quality rather than assuming a large context window
implies reliable use. No current universal position rule follows. Transfer: moderate.

### R10 — NoLiMa: Long-Context Evaluation Beyond Literal Matching

Ali Modarressi et al., 2025; revised July 2025.
[Paper](https://arxiv.org/abs/2502.05167). Access: abstract.
Evaluates long-context retrieval requiring latent associations rather than literal
matches, across 13 models. Supports checking semantic relevance and not relying
only on keyword overlap. Not a task-planning evaluation. Transfer: moderate.

Ledger sections: [R01–R10](planning-sources.md), [R11–R20](planning-studies.md), [V01–V12, P01–P04, C01–C04](planning-accounts.md).
