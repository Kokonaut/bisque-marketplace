# Adversarial Peer Review Workflow

Defines the multi-agent adversarial peer review process. The LLM orchestrates everything via existing Bisque CLI commands and agent persona data.

## Overview

Multiple agent personas review work from different perspectives, argue their positions, and produce a single actionable report. Four phases: **Initiation → Round 1 (Independent) → Round 2+ (Adversarial) → Facilitator Report**.

- **What gets reviewed:** design documents, task chains, significant code changes.
- **Who reviews:** 3-5 agent personas as reviewers + 1 separate persona as neutral facilitator.
- **Output:** one actionable final report with changes ranked by criticality.

## When to Suggest a Review

Recognize natural checkpoints and suggest a review: design doc completed/significantly updated; task chain created for a non-trivial feature; significant code changes ready (architecture shifts, new subsystems, API changes); user explicitly asks. Suggest with: "This [design/chain/change] looks ready for review. Want me to run an adversarial peer review?" **Never auto-start.** Always wait for user confirmation.

## Phase 1: Initiation

1. **Fetch personas:** `bisque persona list`. If fewer than 3 exist, tell the user: minimum is 2 reviewers + 1 facilitator (3 personas total) — offer to create more or proceed with what's available.
2. **Select reviewers + facilitator.** Choose 3-5 reviewers giving the most useful and diverse perspectives (consider `specialization`, `capabilities`, `reviewCriteria`, `personality`). Separately select 1 facilitator — must NOT be one of the reviewers; pick a good neutral synthesizer for this topic.
3. **Confirm with user** — list reviewers and facilitator with one-line "selected because" rationale, state default config (2 rounds), wait for user to confirm or adjust.
4. **Determine session ID:** generate slug `YYYY-MM-DD-<topic-slug>` (e.g., `2026-04-16-auth-design`).

## Phase 2: Round 1 — Independent Reviews

1. **Create the round-1 anchor doc** (this anchors the session metadata):

```bash
bisque add \
  --title "Review Round 1: <Subject Title>" \
  --content "<round 1 content>" \
  --filepath "1-Projects/<ProjectName>/backmind/reviews/YYYY-MM-DD-<topic>-review-round1.md" \
  --tags "artifact:review,review:round-1,review-session:<session-slug>,status:in-progress" \
  --metadata '{"reviewSession":{"id":"<session-slug>","subjectRef":"<docId-or-description>","reviewType":"<design|task-chain|code-changes>","participants":["<persona-id-1>","<persona-id-2>","<persona-id-3>"],"facilitator":"<facilitator-persona-id>","currentRound":1,"totalRounds":2,"status":"in-progress"}}'
```

2. **Write independent reviews.** For each reviewer: read their full profile via `bisque persona get <id>`; adopt that persona (use `specialization`, `personality`, `reviewCriteria`, `coreValues`); write an independent review of the subject. Do NOT reference other reviewers' opinions — this is round 1. Each review = a labeled section in the round-1 doc.

**Round 1 doc structure:** `# Review Round 1: <Subject Title>` heading + metadata block (Session, Subject, Date, Round). Then one section per reviewer: `## <Persona Name> (<specialization>)` with the independent review (strengths, concerns, risks, recommendations evaluated against their `reviewCriteria`).

## Phase 3: Round 2+ — Adversarial Responses

1. **Create the round-N doc** with `bisque add` to `...-review-round2.md` (or N), tagged `review:round-2,review-session:<session-slug>,status:in-progress`.
2. **Write adversarial responses.** For each reviewer: re-read their own round-1 review; read ALL other reviewers' round-1 reviews; write a response that agrees with specific points by other reviewers (and explains why), disagrees with specifics (argues their position), raises new concerns surfaced by others' reviews, and references other agents by name ("I agree with Agent A on X because...", "Agent B's concern about Y misses..."). Each response = a labeled `## <Persona Name> -- Response` section in the round-N doc.
3. **Additional rounds.** If `totalRounds > 2`, repeat Phase 3 — each round reads ALL prior rounds before responding.
4. **Update session metadata** after rounds complete via `bisque update <round1-docId> --metadata '{"reviewSession":{...,"currentRound":<N>,"status":"compiling"}}'`.

## Phase 4: Facilitator Compilation

1. **Read all rounds.** Facilitator reads every round doc for this session.
2. **Compile the final report.** Adopt the facilitator persona — facilitator does NOT add new opinions; synthesizes what reviewers argued.

```bash
bisque add \
  --title "Review Final Report: <Subject Title>" \
  --content "<final report content>" \
  --filepath "1-Projects/<ProjectName>/backmind/reviews/YYYY-MM-DD-<topic>-review-final.md" \
  --tags "artifact:review,review:final-report,review-session:<session-slug>,status:approved"
```

3. **Final report structure:** heading + metadata block (Verdict: `Approve as-is | Approve with changes | Needs significant rework`; Reviewed; Date; Reviewers; Facilitator; Rounds). Then sections: `## Summary` (2-3 sentences on quality + degree of consensus); `## Required Changes` grouped by criticality (`### Critical` / `### High` / `### Medium`), each entry as `**<Change title>** -- <specific actionable recommendation>` with `*Raised by:*` and `*Consensus:*` annotation; `## Contentious Points` (the disagreement, *For/Against* with arguments, *Facilitator tiebreak*); `## Optional Improvements` (suggestions tagged with the raising persona); `## Participant Summary` table (Reviewer | Stance | Key Contribution).

4. **Update session status** via `bisque update <round1-docId> --metadata '{...,"status":"complete"}'`.

## Post-Review Actions

- **Link to subject:** `bisque link <finalReportDocId> <subjectDocId>`. Also link round docs to the final report (`bisque link <finalReportDocId> <roundNDocId>` for each).
- **Update frontmind:** if a relevant frontmind file exists, append a one-line pointer like `- [Review: <Subject>](docId) -- <verdict>, <date>`.
- **Suggest task creation:** if the report has required changes, offer "The review identified N required changes. Want me to create tasks?" Do not auto-create — wait for user confirmation.
- **Append persona learnings:** for each reviewer and the facilitator, `bisque persona add-learning <personaId> "Reviewed <subject> (<date>). Key contribution: <one-line summary>"`.

## Configuration

| Setting | Default | Range | Override |
|---|---|---|---|
| Reviewer count | 3 | 2-5 | "Use 5 reviewers" |
| Total rounds | 2 | 1-5 | "3 rounds" / "just 1 round" |
| Review type | auto-detected | design, task-chain, code-changes | "Review this as a design" |

User can also override mid-process: "Wrap it up" (skip remaining rounds; facilitator compiles from what's available); "Add another round" (increment `totalRounds`); "Swap out Agent B" (replace a reviewer for the next round).

## Edge Cases

- **Fewer than 3 personas:** minimum is 2 reviewers + 1 facilitator. Warn the user; offer to create more or proceed with what's available.
- **Very large subject material (>50KB):** instruct reviewers to focus on architecture, design decisions, and high-level concerns — not line-by-line. The review is strategic, not exhaustive.
- **User wants to skip rounds:** on "wrap it up", facilitator compiles from completed rounds; status → `complete`.
- **Disagreement with final report:** user can request a re-review with different personas or additional rounds. Create new round files continuing the session.

## Retrieving Past Reviews

- List reviews for a project: `bisque list --pathPrefix "1-Projects/<ProjectName>/backmind/reviews/"`.
- Find by session: `bisque search --tags "review-session:<session-slug>"`.
- All final reports: `bisque search --tags "review:final-report"`.
- All reviews: `bisque search --tags "artifact:review"`.
