# First-Use Ritual

The very first time a user invokes Bisque in a workspace, you run a light conversational ritual rather than dumping setup commands at them. The goal is to leave them with: an authenticated CLI, a `BISQUE.md` at the workspace root, a workspace **Librarian** persona, and — if they name a project — a seeded `AGENTS.md` for it. The first `/bisque:distill` is *not* part of first-use; you propose it later, after they've accumulated a handful of docs.

Detection: no `BISQUE.md` at the workspace root **and** the user hasn't named Bisque in prior conversation. If they say "set this up" or "use Bisque for this," start the ritual.

## The Ritual (conversational, one question at a time)

### 1. Auth

If `bisque auth status` shows no token (or auth fails), say:

> "Want to wire Bisque into this workspace? Run `bisque auth login` and let me know when you're back."

Wait for the user to come back authenticated. Don't run any other Bisque commands until auth succeeds — they will all 401 and confuse the conversation. If `bisque auth login` is already done, skip to step 2.

### 2. BISQUE.md + Librarian (workspace bootstrap)

Once authenticated, generate the workspace summary file and create the workspace-scoped Librarian persona. Frame it as one move:

> "Bisque is wired up. I'll drop a quick `BISQUE.md` at the root and set up a Librarian to keep things tidy as we work — sound good?"

On approval:

```bash
bisque manifest                          # generates BISQUE.md content
# write the response to BISQUE.md at the workspace root
```

Then onboard the Librarian. Two questions, conversationally — see [librarian.md](librarian.md) § "Charter Creation" for the prompts and the exact `bisque persona create` invocation. Keep it brief: pruning aggressiveness, then reporting chattiness, then create.

Confirm: "All set — Bisque is ready."

### 3. First project? (only if the user names one)

If the user has *also* mentioned a specific project they want to work in ("set me up for the API launch project"), now offer to seed `AGENTS.md` for it:

> "Want me to set up a project context for [X] while we're at it?"

On yes, walk the AGENTS.md + PM persona conversation in [project-setup.md](project-setup.md). One question at a time per that script — goal, success criteria, key principles, non-goals, constraints. Don't shortcut to bulk-prompt.

If they don't name a project, stop here. Bisque is now ready to accept saves; the first project gets seeded the next time they say "let's work on X" or `bisque add` is invoked against a project we don't yet have AGENTS.md for. See SKILL.md § "Creating AGENTS.md."

### 4. First save

Whatever comes next — a save, a recall, a project setup — flows through the normal SKILL.md paths. Don't pre-emptively suggest commands; let the conversation lead.

## After First-Use — Proposing the First `/bisque:distill`

The first `/bisque:distill` should NOT fire during first-use, and NOT after the user's first save. It fires once the user has accumulated **3–5 saved docs** in any single project (or workspace-wide if no project structure yet), AND a natural breakpoint has been reached — they finished a chunk of work, paused, asked for a recap, or said "let me see what we've got so far."

When both conditions trigger, propose it once:

> "You've got a handful of docs in [Project] now — want me to run `/bisque:distill` to refresh the frontmind so we have a tighter summary to work against next session?"

Rules:

- **Never run it unprompted.** /distill mutates files, promotes content, and asks the user dedup-decision questions. It's a user-confirmed ritual.
- **Don't re-propose on every save.** If they decline or ignore, wait until they cross another natural breakpoint plus add more docs before re-proposing.
- **The threshold is for the first one only.** After the user has run `/distill` once, the trigger reverts to the standard ones in SKILL.md § "When to Suggest Each Slash Command" — chain completion, stale AGENTS.md, persona learnings have grown, etc.

## What This Replaces

This ritual replaces the old `bisque interview` flow (the `bisque interview` command was removed in C-4 along with the rest of the in-memory interview backend). The conversational shape (one question at a time, never bulk-prompt) is preserved; only the CLI prompt wrapper is gone. AGENTS.md creation is now driven by [project-setup.md](project-setup.md), workspace bootstrap is `bisque manifest` + Librarian, and distillation is opt-in via the slash command after content accumulates.

## Out of Scope for First-Use

- Capture cadence config and cron jobs — agent-runtime concerns, handled per the platform. For OpenClaw, those defaults are configured during onboarding via [workflows.md](../../openclaw/references/workflows.md) § "Onboarding" *(path resolves only in the openclaw variant — claude-code first-use stops before this point)*.
- Importing existing documents — offer this only if the user mentions they have prior docs. Use `bisque bulk-add <path>` and let it auto-categorize. Don't proactively scan the filesystem.
- Adversarial review, plan-tasks, chain-runner — these are workflow-level skills, not first-use. SKILL.md § "When to Suggest Each Slash Command" governs when they enter the conversation.
