# Distill — Resource Organization Playbook

Playbook for `/distill promote`: what to promote, where it goes, what to call it, and when to extend vs. create. Read before each `promote`. Promotion is judgment-driven (no `usageWeight` yet). When rules are silent, **default to leaving content in backmind** — a missed promotion costs nothing; a bad one creates a junk drawer.

## Source rules (canon)

- **Topic is folder; type is tag** (PARA / BASB). Shape Resources by topic (`3-Resources/auth/`, `3-Resources/api-design/`); use `artifactType:` tags for type. Never nest both axes as folders.
- **Titles are like APIs** (Matuschak). Title = contract: present-tense imperative or claim form, free of project context. If it must change to absorb new content → fork threshold.
- **Supersede, never overwrite** (ADR — Henderson, Fowler). Applies to `artifactType:decision`.

## Promotion signals (priority order)

Higher priority overrides lower:

1. **Cross-project recurrence — must promote.** Same concept appears in 2+ projects' frontmind (overview.md, status.md, deeper frontmind notes), backmind, or persona learnings.
2. **Contradicts an existing Resource — must promote.** The contradiction is the new knowledge.
3. **Standalone reusable artifact — promote.** Checklist, diagram, glossary entry, runbook, pattern. "Would I copy-paste into the next project?" test.
4. **Generalizable pattern with project-specific evidence — promote.** Strip noise; link back via `linkedDocs` + `## Sources`.
5. **Project-specific narrative — do not promote.** Vendor/deadline/customer-bound stays in backmind; archive preserves on close.

When in doubt, do not promote.

## Placement decision tree

For each candidate that clears the signals:

1. **Topic folder.** Reuse an existing one if it fits — no siblings. Scan one level deeper before creating new (`3-Resources/auth/oauth/`); prefer shallower. New folders: lowercase-hyphen, single-word-when-possible. No project names. **Never pre-create empty folders** — folder + first file in the same write.
2. **Artifact type tag.** Exactly one of `decision | pattern | postmortem | playbook | reference | glossary`. Tag prefixed `artifactType:`.
3. **Search for an existing Resource that this content might extend:** `bisque search "<core concept>" --category resource --tags artifactType:<type>`. On a match, apply the extend-vs-fork test. If unsure, escalate.
4. **Filename:** topic + artifact type + claim, hyphenated, lowercase, discriminator front-loaded. E.g., `auth-decision-jwt-vs-session.md`, `api-design-pattern-cursor-pagination.md`.
5. **Body.** Title (`#`) is a complete claim. First paragraph: claim in 1–2 sentences (actionable alone). Body: rationale, evidence, when it applies / doesn't. Final section: `## Sources` with markdown links back; populate `linkedDocs` with source UUIDs.
6. **Mandatory duplicate-detection escalation if step 3 matched.** Ask: "I'd like to promote X. Existing Resource Y (`<filepath>`) looks similar — extend, or create new?" Default on user-approves-extend: see Extend. Default on user-approves-create: write new.

## Extend vs. fork vs. supersede

**Extend (default for non-decision types) when** the existing title still holds — adding a section preserves the claim. *Test:* does the addition feel like another bullet under the same claim? *How:* add a section heading the new context (e.g., `## In the Onboarding project (2026-04)`). Don't rewrite the title; don't delete prior content. Append to `linkedDocs` and `## Sources`. Bump `version` via OCC.

**Fork (new Resource) when** the title would have to change; or new content contradicts the existing claim (and isn't a `decision`); or combined would fail Matuschak's atomicity test. *How:* create the new doc as if no related one existed. Cross-link via `## Related`.

**Supersede (only for `decision`) when** a new decision replaces an old one. *How:* create new with `Status: current`. Edit the old doc's frontmatter to add `Status: superseded by <new path>` plus a one-line note at the top of the body. Do not delete — ADR chain. **Never overwrite a decision in place.**

## Naming conventions

Title is a complete claim, not a topic.

- **Present-tense imperative for `decision`, `playbook`, `runbook`:** "Use UUID v7 for time-orderable IDs".
- **Complete-phrase claims for `pattern`, `reference`:** "Cursor pagination beats offset for high-cardinality lists".
- **Single-noun-with-definition for `glossary`:** title is the term; first paragraph defines it.
- **Strip project names** ("API-launch retry strategy" → "Retry with exponential backoff and jitter"). Provenance lives in `## Sources`.
- **Front-load discriminating keywords** — titles are search hits.
- **Populate `keywords[]` with synonyms** (e.g., "OCC", "version field"). Tags + keywords are the search backbone.

## Artifact types — operational definitions

- **`decision`** — Point-in-time choice with rationale. Immutable; supersede if it changes. Format: Decision, Context, Consequences, Alternatives.
- **`pattern`** — Reusable approach to a recurring problem. Concept-oriented; extend with new evidence. Format: Pattern statement, When to apply, When not to apply, Example.
- **`postmortem`** — Retrospective on a single incident. Promote only the *generalized* lesson; the incident narrative stays in-project.
- **`playbook`** — Strategic procedure: *how to approach* a recurring activity. Multi-step, branching allowed.
- **`runbook`** — Tactical: *exactly what to do* when X happens. Linear, each step verifiable. **MVP note:** if rolled into `playbook`, mark the runbook portion with a `## Procedure` heading.
- **`reference`** — *External* factual material (APIs, specs, vendor docs distilled). Never a catch-all — if nothing else fits, usually don't promote.
- **`glossary`** — Single term + definition. Anchored subfolder: `3-Resources/glossary/`.

## Anti-patterns to avoid

1. **Project/Resource collapse.** Promoting >~30% of a project's backmind = reuse signal too lax.
2. **Reference as junk drawer.** Don't default to `reference` — pick a specific type or skip.
3. **Pre-creating empty subfolders.** Folder + first file together.
4. **Project-name leakage.** Strip names; provenance lives in `linkedDocs` + `## Sources`.
5. **Type-folder + topic-folder double nesting.** Pick topic-folder + type-tag; never both as folders.
6. **Editing a `decision` in place.** Always supersede.
7. **Silent near-duplicate creation.** Always escalate on a duplicate-detection match.
8. **Auto-creating an Area.** Always ask, even after plan approval.
9. **Promoting in-flight content.** Wait until the pattern has been used at least once successfully (referenced from somewhere besides where it was born).
10. **Bypassing `## Sources`.** Every distilled Resource lists sources — both `linkedDocs` and inline markdown. No exceptions.

## Worked examples

- **Extend (pattern).** Source: cursor-pagination notes from API-launch. Existing Resource from Onboarding still holds → add `## In the API-launch project (2026-04)` with new evidence; append `linkedDocs` + `## Sources`.
- **Fork (pattern).** TTL pessimistic locks vs. existing OCC Resource — different patterns → create separate doc; cross-link.
- **Supersede (decision).** Switching from self-hosted to Clerk: create new `auth-decision-clerk-managed-auth.md` with `Status: current`; mark old doc `Status: superseded by <new path>` + one-line top note. Don't delete.
- **Don't promote.** "Why we chose Fastify" — project-specific; stays in backmind, archive preserves on close.
- **Promote with rewrite.** Project-specific email-verification flow — promote only the *pattern* (double-opt-in, single-use signed URL, 24h expiry) stripped of project specifics; link back via `linkedDocs` + `## Sources`.

## Closing rule

When uncertain, escalate. End-of-execution review per new Resource: (a) cross-project applicability, (b) complete-claim title, (c) topic-folder placement, (d) clean `## Sources`, (e) no project-name leakage. Any "no" → roll back and re-escalate.
