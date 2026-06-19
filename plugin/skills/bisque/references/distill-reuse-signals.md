# Distill — When to Promote

Read this every time you're about to promote a candidate from project backmind into a Resource or Area. Companion to `distill-organization.md` (placement) and `distill-operations.md` (runbook).

## TL;DR

Promote on a qualitative reuse signal — concept recurrence, generalizability, or persona convergence. **When in doubt, do not promote.** A missed promotion costs nothing (search still finds it in backmind); a bad promotion creates a junk drawer.

## The three signals

Grade each candidate against these signals in order. Higher-priority overrides lower.

### 1. Concept recurrence (strongest)

Same concept — same name, same intent, or near-identical claim — appears in **2+ projects'** frontmind (overview.md, status.md, deeper frontmind notes), backmind, completed tasks, or persona learnings. Strongest signal because it proves the concept already crossed project boundaries; you're not predicting reuse, you're observing it.

**Test:** can you point to ≥2 distinct project paths where this concept is referenced or reified? If yes, promote.

### 2. Generalizability

The candidate states something true regardless of the originating project. The reasoning, pattern, or rationale doesn't depend on this specific team, stack, or moment.

**Test:** strip the project context (project name, customer name, deadline-driven trade-offs, vendor-of-the-week constraints). If the remaining content still makes sense and is actionable, promote. If it collapses into nothing, leave in backmind.

- **Pass:** "Cursor pagination beats offset for high-cardinality lists" (true everywhere); "Use UUID v7 for time-orderable IDs"; "Rotate the Clerk webhook secret quarterly" (operational, reusable across Clerk-using projects).
- **Fail:** "We chose Fastify over Express for the API-launch project" (project-specific reasoning); "Onboarding launches 2026-Q3" (deadline-bound); "Customer XYZ requires SSO via SAML" (customer-specific).

### 3. Persona convergence

The agent's own learnings field has accumulated multiple notes about this concept. Softer signal — the AI's accumulated wisdom about how to work in this user's workspace.

**Test:** scan the Librarian persona's `learnings` array. If 2+ entries point at the same underlying concept (even if phrased differently), promote.

## Mandatory duplicate check

Before writing a new Resource doc, **always** check for existing related Resources:

```
bisque search "<core concept>" --category resource --tags artifactType:<type>
```

If the search returns a candidate match (a Resource doc with overlapping topic and the same `artifactType`), **do not silently create a near-duplicate**. Escalate:

> I'd like to promote `<concept>`. Existing Resource `<filepath>` looks similar — extend it, or create a new doc?

Default behavior on user agreement: **extend.** See `distill-organization.md` for the full extend-vs-fork-vs-supersede decision tree. Quick rule:
- **Extend** when the existing title still holds for the new content.
- **Fork (new doc)** when the title would have to change to absorb the new content.
- **Supersede** for `decision`-typed content where the new project doc replaces an old decision. Never overwrite a decision in place — always supersede with a link chain.

Failure mode: skipping the duplicate check fragments the Resource. The next agent looking up `<concept>` finds two docs that disagree, has no way to know which is current, and the user loses trust in the second brain. Highest-cost mistake `/distill promote` can make.

## Areas are special

Areas imply ongoing maintenance commitment. They're personal, user-curated, and the canonical PARA failure mode is auto-creating Areas nobody maintains ("ghost Areas").

**Rule:** the agent never auto-creates an Area, even after plan approval.

When you see a recurring pattern that suggests a new Area:
1. Add a `suggest-area` action to the plan, marked as a suggestion (not a mutation).
2. During execution, escalate with a targeted question: "I see recurring `<topic>` patterns across `<N>` projects. This looks like an ongoing responsibility — create `2-Areas/<Name>/`?"
3. The user must explicitly say yes before you create the Area folder or any Area document.

Existing Areas can be **augmented** without separate confirmation — if `2-Areas/Engineering/` already exists and you have a new playbook to file, write it to `2-Areas/Engineering/playbooks/<name>.md` as a regular plan action.

## What does NOT promote

Things that *look* promotable but should stay in backmind (or get archived with the project):

- **One-off project decisions.** "We chose vendor X because they had the best price *this quarter*." Stays in backmind.
- **Configuration specifics.** "API key for service Y is in env var Z." Belongs in deployment docs.
- **In-flight decisions.** Still being shaped, conditional on uncommitted external factors. Wait for stability.
- **Project narratives.** "How the API launch unfolded over 6 weeks." Story material; archive-worthy when the project closes; not a Resource.
- **Postmortem incident details (the narrative part).** The incident itself stays in the project. Promote only the *generalized lesson* — the failure pattern or the runbook step that prevents recurrence.
- **Personal opinions without operational consequence.** "I think GraphQL is overrated." Not a Resource.
- **Distill task documents themselves.** Filtered by path `tasks/000*-distill-*` and tag `meta:distill`. Don't promote audit artifacts.
- **Content that fails the title test.** If you can't write a complete-claim title, you don't have a Resource — you have backmind. (See `distill-organization.md` "Naming conventions".)
- **Content that fails the atomicity test.** If the candidate would have to share its title with substantively unrelated material, it's not atomic.

## Worked examples

- **Clear yes (concept recurrence).** New cursor-pagination notes in `api-launch/backmind/`. Onboarding also has notes mentioning cursor pagination → promote. Run the duplicate check; if `3-Resources/api-design/api-design-pattern-cursor-pagination.md` exists, escalate (extend); else create new.
- **Clear no (project-specific).** `api-launch/backmind/why-fastify.md` reasoning about choosing Fastify (team familiarity, TS ergonomics) → do not promote. Generalizability fails.
- **Ambiguous, escalate.** `checkout-redesign/backmind/locking-strategy.md` describes TTL-based pessimistic locks, references a similar approach in API-launch. Both signals 1 and 2 met, but existing `concurrency-pattern-optimistic-version-numbers.md` is a *different* pattern (OCC). Escalate: "Pessimistic-TTL vs. existing OCC Resource — fork (new doc), or document them together?" Default on user-yes: fork. Cross-link both.
- **Clear yes (supersede).** `auth-rebuild/backmind/clerk-decision.md` — switching from self-hosted Passport to Clerk. Existing: `auth-decision-self-hosted-with-passport.md` (`Status: current`). Decision artifact; new replaces old → supersede. Create `auth-decision-clerk-managed-auth.md` with `Status: current`; mark old `Status: superseded by <new path>` plus a one-line top note. Never delete the old.
- **Promote with rewrite.** `onboarding/backmind/email-verification-flow.md` describes a flow embedded in project-specific code paths and copy. Promote the *pattern* (double-opt-in with single-use signed URL, 24h expiry); strip Onboarding-specific UI/route names → `3-Resources/auth/auth-pattern-double-opt-in-email-verification.md`. Link back via `linkedDocs` + `## Sources`.

## Closing rule

When in doubt, do not promote. Run with the user's explicit approval on ambiguous calls. The user's clarification on a single ambiguous case is cheaper than a Resource that nobody will read because it's wrong, fragmented, or hidden behind the wrong title.
