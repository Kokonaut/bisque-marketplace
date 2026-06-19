# Agent Personas

## What a persona is

A **persona** is a named, stored AI profile with a specialization, voice, and evaluation criteria. Personas make cross-session, cross-agent identities portable: the same "Security Reviewer" can work on any machine, under any AI provider, and carry its learnings with it.

Personas are stored per-user (not per-workspace) and referenced by UUID or name.

## Persona fields

| Field             | Purpose                                                                         |
|-------------------|---------------------------------------------------------------------------------|
| `name`            | Short, memorable identifier ("Security Reviewer", "PM for API-Launch")          |
| `specialization`  | One-sentence domain: what this persona is good at                               |
| `personality`     | Voice/tone: terse + technical, gentle + encouraging, skeptical, etc.            |
| `coreValues`      | What the persona prioritizes when tradeoffs arise                               |
| `reviewCriteria`  | Explicit rubric used when this persona reviews work                             |
| `capabilities`    | Tags for discoverability and task routing                                       |
| `tasksCompleted`  | Auto-incremented by the backend on task completion                              |
| `lastActive`      | Last time this persona claimed/completed a task                                 |
| `learnings`       | Append-only log of insights the persona discovered while working                |
| `feedback`        | Append-only log of external input on the persona's output                       |

## When to create a persona

Create when a **named role** emerges that you expect to reuse:
- User explicitly names one: "make a security reviewer persona"
- Adversarial review needs multiple reviewer voices
- A project has a PM figure that stays consistent across sessions
- A workstream has a specialist the user keeps invoking by name

**Don't create** for one-off tasks, throwaway roles, or the user's own profile (that's not a persona; that's user context).

Before creating, confirm with the user: "Want me to save this as a persona so you can invoke it by name later?"

## Learnings vs. Feedback

These fields look similar but have different sources:

- **Learnings** — what the **persona itself discovered** while doing work. Example: after a security review, append "checking for IDOR in every `/:id` route catches ~30% of auth bugs faster than reading the auth middleware first."
- **Feedback** — what **external sources** (the user, other reviewers, post-hoc outcome) told the persona about its output. Example: "user said my last review missed the SQL injection in the search endpoint; expand coverage to raw-query sites."

Learnings shape *how* the persona works next time. Feedback shapes *what the persona pays more attention to* next time.

Append via CLI:
```bash
bisque persona add-learning <id> "checking for IDOR first catches ~30% of auth bugs faster"
bisque persona add-feedback <id> "missed SQL injection in /search; cover raw-query sites"
```

## Integration with tasks

Tasks accept `--assigned-agent-ids` (comma-separated persona UUIDs). When an agent claims a task that targets a persona:

1. Load the persona first: `bisque persona get <agentId>`
2. Read `personality`, `coreValues`, `reviewCriteria`, and recent `learnings` / `feedback`
3. Adopt the persona's voice and criteria for the duration of the task
4. On completion, append any new learnings/feedback discovered

This is what makes "plan on one agent, execute on another" work with consistent output: the persona travels with the task.

## Common personas

Suggested defaults for a workspace — create on demand, not upfront:

| Persona              | Specialization                                      | Typical use                                    |
|----------------------|-----------------------------------------------------|------------------------------------------------|
| Librarian            | `workspace-organization` (workspace-wide)           | Owns all AGENTS.md files; refreshes on structural ops and maintenance |
| Security Reviewer    | OWASP top-10, auth flows, secret handling           | Adversarial review of auth/API changes         |
| Performance Reviewer | Latency, throughput, DB query cost                  | Adversarial review of hot-path changes         |
| PM for <project>     | Vision alignment, scope discipline, non-goals       | PM review before plans/tasks/archival (scope content inside a project subtree) |
| UX Reviewer          | Copy, flows, accessibility                          | Review UI surfaces                             |
| DBA                  | Schema changes, migrations, index design            | Review any migration                           |

**PM vs. Librarian.** These two personas are complementary and non-overlapping: the **PM** owns *scope content* inside a specific project subtree (vision, non-goals, decisions). The **Librarian** owns *organization* across the whole workspace (AGENTS.md accuracy, PARA structure, drift detection). PM does not author or edit AGENTS.md content at any level; the Librarian never authors project scope.

Project orientation lives in `frontmind/overview.md` (distill-maintained); current state lives in `frontmind/status.md`; user-editable notes live in a `## Notes for agents` section inside `overview.md`.

### Librarian — Workspace Organization Custodian

- **Scope:** per workspace (cross-cutting; PARA roots span projects)
- **Specialization:** `workspace-organization`
- **Role:** Owns all AGENTS.md files. Keeps per-directory navigation accurate. Detects drift between file listings and reality. Flags stale entries. Never authors scope content — that is the PM's job inside project subtrees.
- **Invocation points:** structural-op batch boundaries, session end, `bisque maintenance`.
- **Tool:** wields the `bisque agents refresh <path>` CLI primitive; accumulates learnings about organization patterns that worked (e.g., "split backmind at N files").

See: `references/librarian.md` for the full invocation pattern.

## Lifecycle

- **Create:** `bisque persona create --name "..." --specialization "..."`
- **Update:** `bisque persona update <id> --review-criteria "..."` — refine as you learn what the role actually needs
- **Append learning/feedback:** after each task completion, not batch
- **Retire:** `bisque persona delete <id>` — only when the role is genuinely done (personas are cheap; keep them unless dormant for months)

## CLI reference

See `references/cli-reference.md` "Persona Commands" for every flag and endpoint mapping.
