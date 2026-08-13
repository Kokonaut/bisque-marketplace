# Add-Context Reference

The `/bisque:add-context` slash command is an agent ritual for capturing
context from a conversation into Bisque. It's distinct from the `bisque add`
CLI primitive — `bisque add` writes a single file you already have; this
command surveys the conversation, *proposes* what to capture, and routes it
to the right place using existing primitives.

Companion references:
- `frontmind-backmind.md` — frontmind vs. backmind placement and templates
- `para-classification.md` — PARA decision tree (Project / Area / Resource / Archive / Inbox)
- `cli-reference.md` — `bisque add`, `bisque link`, `bisque tag`, `bisque categorize`

## Purpose

Make it cheap for the user to say "save this" or `/bisque:add-context` mid-conversation
without the user having to think about which file, which path, or which tag.
The agent does the inference; the user confirms.

What the command does:
- Recognizes the invocation shape (bare vs. argument vs. filepath vs. quoted snippet).
- Surveys the recent conversation for capture-worthy material if no argument was given.
- Proposes 1–3 candidate captures with inferred placement and tags.
- Asks for confirmation, applies user redirection, then writes via the existing
  CLI primitives (`bisque add`, `bisque link`, `bisque categorize`).
- Defaults to a recoverable inbox-like backmind placement on ambiguity, so
  `/bisque:distill` can re-classify later.

What the command does NOT do:
- Add new backend endpoints. Everything routes through existing CLI primitives.
- Auto-create Areas. (Areas are user-curated; surface a suggestion and ask.)
- Persist silently — always confirm placement and content shape with the user.
- Replace `bisque add`. If the user already has the content in a file and
  knows where it goes, `bisque add` is the faster path.

## Invocation shapes

The command parses `$ARGUMENTS` to determine the shape:

| Shape | Trigger | Behavior |
|-------|---------|----------|
| Bare | `/bisque:add-context` | Survey recent conversation, propose candidates |
| Quoted snippet | `/bisque:add-context "decided to use Clerk for auth"` | Use the snippet as the seed (verbatim body) |
| Filepath | `/bisque:add-context ./notes/research.md` | Read file, propose placement |
| Topic hint | `/bisque:add-context auth research` | Survey conversation, scope to topic, propose candidates |

Disambiguate by checking if `$ARGUMENTS` looks like a filepath (resolves to a
real file), a quoted phrase (starts with `"`), or a bare topic hint (otherwise).

## Step 1 — Determine the active project

Determine the active project from cwd → AGENTS.md presence in workspace
structure → ask once if ambiguous. Capture-worthy content almost always lands
in a project's backmind. If no active project can be inferred, default to
`5-Inbox/` and let the user (or `/bisque:distill`) classify later.

## Step 2 — Survey or seed

**Bare or topic-hint invocation:** Survey the recent conversation. Look for:
- Decisions made ("we're going with X over Y because Z")
- Architecture rationale ("the reason this is structured this way is…")
- Research findings (library comparisons, vendor evaluations)
- Bug root-cause analysis (the *why*, not the diff)
- Open questions or known unknowns the user wants to track
- Plans or next steps that need durability beyond this conversation

Skip:
- Raw code (it lives in git)
- Build/test output
- Conversational filler
- Things already in Bisque (run `bisque recall` against the candidate to
  confirm before proposing capture)

Generate **1–3 candidate captures**. For each, infer:
- Title (declarative, complete-claim style)
- Body (1–2 paragraphs unless the user wants verbatim conversation excerpts)
- Layer (frontmind vs. backmind — backmind by default)
- Tags (topical, plus `meta:` prefix tags for special types: `meta:decision`,
  `meta:research`, `meta:postmortem`, `meta:open-question`)
- Suggested filepath

**Snippet invocation:** The argument is the seed. Skip the survey; treat the
snippet as the body and infer title + placement.

**Filepath invocation:** Read the file. Treat its content as the body. Infer
title from the filename or the first heading, and infer placement.

## Step 3 — Propose

Render proposals inline with one option marked recommended:

```
I noticed three things worth capturing from this conversation:

1. (recommended) Decision: chose Clerk for auth over Auth0
   → 1-Projects/BisqueCore/backmind/decisions/2026-05-03-auth-library-decision.md
   tags: meta:decision, auth, clerk

2. Research notes: Clerk vs Auth0 vs WorkOS comparison
   → 1-Projects/BisqueCore/backmind/research/auth-library-comparison.md
   tags: meta:research, auth, evaluation

3. Open question: how does Clerk handle multi-tenant in our model?
   → 1-Projects/BisqueCore/backmind/open-questions/clerk-multi-tenant.md
   tags: meta:open-question, auth, clerk

Capture all three, just (1), or specify what?
```

Mark exactly one as `(recommended)`. Use the heuristic: the most concrete
decision wins; otherwise the most generalizable pattern; otherwise the first
candidate.

## Step 4 — User chooses, agent applies redirection

The user can:
- Accept all proposals
- Accept a subset (e.g., "just 1 and 3")
- Redirect placement ("put it under Areas instead of project backmind")
- Redirect content ("merge 1 and 3 into one doc")
- Cancel

Apply redirection inline. If the user redirects to a Resource/Area placement,
verify the destination exists (don't auto-create Areas — see PARA rules in
`para-classification.md`).

## Step 5 — Write via existing primitives

For each accepted proposal:

```bash
bisque add --title "<title>" \
  --content "<body>" \
  --filepath "<inferred filepath>"
```

Then categorize and link:

```bash
bisque categorize <docId> --tags "tag1,tag2" --keywords "keyword1,..."
```

If the capture relates to existing docs (frontmind file, prior decision, related
research), link forward and back:

```bash
bisque link <newDocId> <relatedDocId>
```

If the user invoked `/bisque:add-context` mid-`/bisque:plan-tasks` flow, also
link to the recall hits that informed the conversation.

Confirm completion in one line: "Captured 2 docs to 1-Projects/BisqueCore/backmind/."

## Default placement on ambiguity

When the agent can't confidently infer placement (cross-cutting topic, no
clear project association, content type unclear), default to:

```
1-Projects/<active project>/backmind/notes/<YYYY-MM-DD>-<slug>.md
```

Tag with `meta:unsorted` so `/bisque:distill` picks it up next pass for proper
classification. This is the recoverable default — better to capture in
backmind/notes/ now than to pester the user with three placement questions.

If no active project, fall back to `5-Inbox/<YYYY-MM-DD>-<slug>.md` with
`meta:unsorted`.

## Recommendation-first interaction style

Mirror the `/bisque:distill` style:

- Always present a recommendation when there's a meaningful default
- Explain in one short clause why it's recommended
- Never bulk-prompt for every capture detail (title, path, tags, layer)
  separately — propose the whole shape, let the user redirect what's wrong
- Single-question escalations only on real ambiguity (e.g., new Area
  suggestion, frontmind-vs-backmind for a high-impact decision)

## Frontmind vs. backmind

Default to backmind. Promote to frontmind (or AGENTS.md) **only** if the
capture meets ONE of these criteria:

- Changes the project's direction, status, or current focus
- Is a key decision that all future work in the project depends on
- Invalidates something currently stated in AGENTS.md or frontmind
- Without it, the next agent session would make a wrong assumption

Otherwise capture in backmind with a `bisque link` to the relevant frontmind
file. See `frontmind-backmind.md` for the full criteria and templates.

## Tag conventions

Use `meta:` prefix tags for the capture's *type*:
- `meta:decision` — a decision with rationale
- `meta:research` — research findings or evaluations
- `meta:postmortem` — bug or incident retrospective
- `meta:open-question` — known unknown to revisit
- `meta:learning` — what worked / what didn't for the agent itself
  (also goes to `bisque persona add-learning` for the assigned persona)
- `meta:unsorted` — placement was the default-on-ambiguity fallback;
  `/bisque:distill` should re-classify

Plus topical tags drawn from the conversation (e.g., `auth`, `clerk`, `api-design`).

## Smoke-test path

To validate end-to-end without disrupting real workspace state:

1. In a fresh chat, have a short conversation that contains one decision
   ("we're going with library X"), one research bullet ("looked at Y, doesn't
   fit because Z"), and one open question.
2. Invoke `/bisque:add-context` (bare).
3. Verify the agent surveys the conversation and proposes 1–3 candidates with
   one marked `(recommended)`.
4. Accept all, then check:
   - Each doc lands at the proposed filepath (`bisque get <docId>` resolves)
   - Each doc has the proposed `meta:*` tag plus topical tags
   - Cross-doc links exist where proposed (`bisque get <decisionDocId>` shows
     `linkedDocs` populated)
5. Run `bisque recall "<topic>"` — the captures should appear as hits.
6. Re-invoke `/bisque:add-context` with the same topic — confirm the agent
   detects the existing captures (via recall) and doesn't re-propose them.

Also test:
- Snippet invocation: `/bisque:add-context "decided to skip mobile for v1"` —
  verify it skips the survey, uses the snippet as body, infers placement.
- Filepath invocation: create a temp file with notes, run
  `/bisque:add-context ./notes.md` — verify it reads the file and proposes.

## Hosts without the slash command

Slash commands are Claude-Code-flavored. Hosts that do not ship
`/bisque:add-context` — OpenClaw and Codex today — cannot invoke it directly.
**This is the fallback to use on any such host.** When the user (or an
autonomous loop) wants to capture context, drive the same flow via the
underlying CLI primitives: survey or seed, propose, write with `bisque add`,
categorize, link. The propose-then-confirm interaction style applies
identically; only the slash command wrapper is missing.

Porting the command itself is tracked by Bisque task `086db52f` — it never
entered the target-agnostic `packages/skills/commands/` layer, so the gap is
packaging, not capability.

## Failure modes

- **`bisque recall` deduplication fails** (a candidate matches an existing doc).
  Surface to the user: "Looks like we already captured this in `<existing>` —
  extend that doc, or save anyway?" Default: extend.
- **`bisque add` errors mid-batch.** Capture what succeeded, surface the
  failure with the body so the user can retry or save manually.
- **User redirects to a non-existent Area.** Don't auto-create. Ask:
  "Area `<name>` doesn't exist. Create it, or pick a different placement?"
  See `para-classification.md` for Area opt-in.
- **Filepath invocation, file doesn't exist.** Surface a one-line error
  ("File `<path>` not found"), prompt the user.
- **No content worth capturing** (bare invocation on a thin conversation).
  Say so cleanly: "Nothing concrete enough to capture yet. Want to give me a
  topic hint, or paste a snippet?" Don't fabricate proposals.

## Closing rules

- Always confirm before writing — never persist silently.
- Default to backmind unless the capture meets the frontmind-promotion criteria.
- Default to `backmind/notes/<date>-<slug>.md` with `meta:unsorted` on real ambiguity.
- Never auto-create Areas.
- Never re-capture content already in Bisque without asking the user.
- Never add new backend endpoints — route everything through existing CLI primitives.
