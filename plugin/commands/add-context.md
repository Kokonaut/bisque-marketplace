---
description: Capture conversation context into Bisque — survey recent chat, propose 1–3 captures, route to the right place. Recommendation-first.
argument-hint: "[snippet | filepath | topic-hint]"
---

# /bisque:add-context

You are being invoked to capture context from this conversation into Bisque.

## What to do

1. Parse `$ARGUMENTS`:
   - Empty → bare invocation. Survey the recent conversation for capture-worthy material.
   - Quoted snippet (starts with `"`) → use the snippet as the seed body verbatim, skip the survey.
   - Looks like a filepath (resolves to a real file) → read the file, treat its content as the body.
   - Otherwise → topic-hint. Survey the conversation, scope to the topic.
2. Determine the active project from cwd → AGENTS.md presence in workspace structure → ask once if ambiguous `[hard-pauses: C5]`. If no active project, default placement is `5-Inbox/`.
3. Read the full runbook at `references/add-context.md`. Follow it step by step.
4. **Survey or seed** — produce 1–3 candidate captures with inferred title, body, layer (frontmind vs. backmind), tags, and filepath. Skip raw code, build/test output, conversational filler, and content already in Bisque (`bisque recall` against each candidate first).
5. **Propose** — render proposals inline with exactly one option marked `(recommended)` and a one-clause reason. Do not write anything before the user picks. Capture-route proposals (which path/category to capture into) `[auto-proceeds]`.
6. **Apply redirection** — accept the user's choices, redirections, merges, or cancellation. Don't auto-create Areas; if the user redirects to a missing Area, ask once `[hard-pauses: C5]`. Accept/edit prompt before write `[auto-proceeds]`.
7. **Write via existing primitives** — `bisque add`, then `bisque categorize` for tags/keywords, then `bisque link` for cross-doc links to relevant frontmind, prior decisions, or recall hits.
8. **Confirm** in one line: "Captured N docs to <path-prefix>." No paragraphs.

## Flag semantics

- `--autonomous` — drive the command without prompting the user. At each pause where an option is labeled `(Recommended)`, take it, document the decision, and report all decisions at the end. Six hard-pause carve-outs (C1–C6) preserve safety: destructive git, data deletion, external side effects, scope expansion, no labeled recommendation, auth/billing. Implies `--yes`-equivalent behavior. Loads `references/autonomous-mode.md` when set; see that file for the full contract.

## When in doubt

- Frontmind vs. backmind, default placement, recoverable fallback → `references/add-context.md`
- PARA placement decisions, Area opt-in → `references/para-classification.md`
- Frontmind/backmind templates and split rules → `references/frontmind-backmind.md`

## Default placement on ambiguity

- Active project, content type unclear → `1-Projects/<project>/backmind/notes/<YYYY-MM-DD>-<slug>.md` with tag `meta:unsorted` (recoverable via `/bisque:distill`).
- No active project → `5-Inbox/<YYYY-MM-DD>-<slug>.md` with tag `meta:unsorted`.

## Do NOT

- Add new backend endpoints — route everything through existing CLI primitives
- Auto-create Areas — surface a suggestion and ask
- Persist silently — always confirm placement and content shape with the user
- Promote to frontmind without meeting the criteria in `references/add-context.md` (changes direction, key decision all future work depends on, invalidates frontmind, would mislead next session)
- Re-capture content already in Bisque — run `bisque recall` against each candidate first; if a match is found, ask extend-vs-create
- Bulk-prompt the user for title/path/tags/layer separately — propose the whole shape, let the user redirect what's wrong
