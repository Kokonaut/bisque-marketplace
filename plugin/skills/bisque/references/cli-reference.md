# Bisque CLI Reference

Complete command reference for the `bisque` CLI. All agent interactions with Bisque use these commands.

---

## Document Commands

### `bisque add <file>`

Add a document from a local file. Reads the file content, derives a filepath based on PARA flags, and creates the document.

| Flag | Type | Description |
|------|------|-------------|
| `-p, --project <name>` | string | Place under `1-Projects/<name>/` |
| `-a, --area <name>` | string | Place under `2-Areas/<name>/` |
| `-r, --resource <name>` | string | Place under `3-Resources/<name>/` |
| `-t, --tags <tags>` | string | Comma-separated tags |
| `--filepath <path>` | string | Explicit PARA filepath (overrides --project/--area/--resource) |
| `--content <text>` | string | Inline content (skip file reading) |
| `--title <name>` | string | Document title (required with --content) |
| `--metadata <json>` | string | JSON metadata object for structured data (e.g., review session tracking) |

If no PARA flag is provided, the document goes to `0-Inbox/`.

Maps to: `POST /v1/documents`

```bash
# Add to inbox (default)
bisque add notes.md

# Add to a project
bisque add design-doc.md --project "Payment-Integration" --tags "architecture,backend"

# Add to an area
bisque add runbook.md --area "Infrastructure"

# Add with inline content and metadata
bisque add --title "review-round1.md" --content "..." --filepath "1-Projects/MyProject/backmind/reviews/review-round1.md" --metadata '{"reviewSession":{"id":"2026-04-16-auth","status":"in-progress"}}'
```

---

### `bisque get <docId>`

Retrieve a document by its UUID. Prints title, path, category, tags, and full content.

| Flag | Type | Description |
|------|------|-------------|
| `-o, --output <file>` | string | Save content to a local file instead of stdout |

Maps to: `GET /v1/documents/:documentId`

```bash
# Print to stdout
bisque get abc12345-6789-...

# Save to file
bisque get abc12345-6789-... -o ./local-copy.md
```

---

### `bisque update <docId>`

Update an existing document. At least one flag is required.

| Flag | Type | Description |
|------|------|-------------|
| `--title <title>` | string | New title |
| `--content <content>` | string | New content |
| `--tags <tags>` | string | Replace tags (comma-separated) |
| `--keywords <keywords>` | string | Replace keywords (comma-separated) |
| `--metadata <json>` | string | JSON metadata object for structured data (e.g., review session tracking) |

Maps to: `PUT /v1/documents/:documentId`

```bash
# Update content
bisque update abc12345-... --content "Updated project status..."

# Update title and tags
bisque update abc12345-... --title "New Title" --tags "updated,v2"

# Update metadata (e.g., review session status)
bisque update abc12345-... --metadata '{"reviewSession":{"status":"complete"}}'
```

---

### `bisque delete <docId>`

Delete a document by ID. Prompts for confirmation unless `--force` is used.

| Flag | Type | Description |
|------|------|-------------|
| `-f, --force` | boolean | Skip confirmation prompt |

Maps to: `DELETE /v1/documents/:documentId`

```bash
bisque delete abc12345-... --force
```

---

### `bisque list`

List documents with optional filters. Returns a table of titles, filepaths, and document IDs.

| Flag | Type | Default | Description |
|------|------|---------|-------------|
| `--path-prefix <prefix>` | string | -- | Filter by path prefix |
| `--filepath <path>` | string | -- | Filter by exact filepath |
| `--workspace <id>` | string | -- | Workspace ID |
| `--limit <n>` | string | 20 | Max results |

Maps to: `GET /v1/documents`

```bash
# List all frontmind files for a project
bisque list --path-prefix "1-Projects/Payment-Integration/frontmind"

# Get a document by exact path
bisque list --filepath "1-Projects/MyProject/AGENTS.md"

# List inbox items
bisque list --path-prefix "0-Inbox" --limit 50
```

---

### `bisque bulk-add <directory>`

Recursively add all `.md` and `.txt` files from a local directory. Files are uploaded in batches of 25.

| Flag | Type | Description |
|------|------|-------------|
| `-p, --project <name>` | string | Place all documents under `1-Projects/<name>/` |
| `-t, --tags <tags>` | string | Comma-separated tags applied to all documents |

If no `--project` flag is provided, documents go to `4-Archive/`.

Maps to: `POST /v1/documents/bulk`

```bash
bisque bulk-add ./research-notes --project "API-Redesign" --tags "research,imported"
```

---

### `bisque move <docId>`

Move a document to a new filepath.

| Flag | Type | Required | Description |
|------|------|----------|-------------|
| `--to <path>` | string | Yes | Destination filepath |

Maps to: `PUT /v1/documents/:documentId/move`

```bash
bisque move abc12345-... --to "1-Projects/Payment-Integration/architecture.md"
```

---

### `bisque link <docId> <relatedDocIds...>`

Link a document to one or more related documents. Accepts multiple related IDs.

Maps to: `POST /v1/documents/:documentId/link`

```bash
# Link one document to another
bisque link abc12345-... def67890-...

# Link to multiple documents
bisque link abc12345-... def67890-... ghi11111-...
```

---

### `bisque tag <docId>`

Add tags to a document.

| Flag | Type | Required | Description |
|------|------|----------|-------------|
| `--tags <tags>` | string | Yes | Comma-separated list of tags |

Maps to: `PUT /v1/documents/:documentId/categorize`

```bash
bisque tag abc12345-... --tags "architecture,backend,auth"
```

---

## Search & Retrieval

### `bisque search <query>`

Search documents by keyword. Searches across title, content, tags, and keywords.

| Flag | Type | Default | Description |
|------|------|---------|-------------|
| `-c, --category <category>` | string | -- | Filter by PARA category |
| `-t, --tags <tags>` | string | -- | Comma-separated tags to filter by |
| `-l, --limit <number>` | string | 20 | Maximum results |

Maps to: `GET /v1/search`

```bash
bisque search "authentication" --category project --limit 10
bisque search "database" --tags "architecture"
```

---

### `bisque recall <context>`

Retrieve documents relevant to a topic or question. Uses context-based keyword extraction and scoring. Best for open-ended queries.

| Flag | Type | Default | Description |
|------|------|---------|-------------|
| `-l, --limit <number>` | string | 5 | Max results |

Maps to: `POST /v1/recall`

```bash
bisque recall "What decisions were made about the auth system?"
bisque recall "AGENTS.md for Payment-Integration"
```

---

## Task Commands

### `bisque task create`

Create a task. The `--content` field should be self-contained: everything the executing agent needs.

| Flag | Type | Required | Description |
|------|------|----------|-------------|
| `--title <title>` | string | Yes | Task title |
| `--content <content>` | string | No | Full task context (self-contained) |
| `--project-path <path>` | string | No | PARA project path |
| `--chain-id <id>` | string | No | Parent chain UUID |
| `--chain-order <n>` | string | No | Position in chain (decimals allowed, e.g. `2.5` inserts between `2` and `3`) |
| `--assigned-agent-ids <ids>` | string | No | Comma-separated agent persona UUIDs. Set this for executable tasks: the chain runner loads `[0]` as the executing persona and the backend bumps that persona's `tasksCompleted` + `lastActive` on the queued→done transition. Skip only for scaffolding/utility tasks — leaving it unset disables completion telemetry. Discover candidates with `bisque persona list`. |
| `--reference-docs <docIds>` | string | No | Comma-separated doc UUIDs (metadata only) |
| `--dependency-task-ids <ids>` | string | No | Comma-separated prerequisite task UUIDs |
| `--tags <tags>` | string | No | Comma-separated tags |

Maps to: `POST /v1/tasks`

```bash
bisque task create \
  --title "Add JWT validation to API gateway" \
  --chain-id abc123-... \
  --chain-order 1 \
  --content "## Goal\nValidate JWT tokens on all authenticated routes.\n\n## Acceptance Criteria\n- Middleware validates signature and expiry\n- 401 for invalid/missing tokens"
```

---

### `bisque task list`

List tasks with optional filters.

| Flag | Type | Description |
|------|------|-------------|
| `--status <status>` | string | Filter: queued, in-progress, blocked, done, cancelled |
| `--project-path <path>` | string | Filter by project |
| `--chain-id <id>` | string | Filter by chain |
| `--limit <n>` | string | Max results |

Maps to: `GET /v1/tasks`

```bash
bisque task list --status queued --chain-id abc123-...
bisque task list --project-path "1-Projects/Payment-Integration"
```

---

### `bisque task get <taskId>`

Get a single task by UUID. Prints title, status, ID, metadata, and full content.

Maps to: `GET /v1/tasks/:id`

```bash
bisque task get abc12345-...
```

---

### `bisque task update <taskId>`

Update task fields. At least one flag is required.

| Flag | Type | Description |
|------|------|-------------|
| `--status <status>` | string | New status (queued, in-progress, blocked, done, cancelled) |
| `--title <title>` | string | New title |
| `--content <content>` | string | New content |
| `--project-path <path>` | string | PARA project path |
| `--expected-version <n>` | integer | Guard with the version printed by `task get`; stale writes return `version-conflict` |
| `--chain-order <n>` | string | Position in chain (decimals allowed, e.g. `2.5` inserts between `2` and `3`) |
| `--assigned-agent-ids <ids>` | string | Comma-separated agent IDs |
| `--reference-docs <docIds>` | string | Comma-separated doc UUIDs |
| `--dependency-task-ids <ids>` | string | Comma-separated prerequisite task UUIDs |
| `--tags <tags>` | string | Comma-separated tags |
| `--completed-at <iso>` | string | ISO timestamp for completion |

Maps to: `PUT /v1/tasks/:id`

```bash
bisque task update abc12345-... --status done
bisque task update abc12345-... --status blocked --content "Waiting on API key provisioning"

# Insert a task between order 2 and 3 without renumbering anything
bisque task update abc12345-... --chain-order 2.5
```

---

### `bisque task claim <taskId>`

Claim a task for execution. Sets the task to in-progress and acquires a lease-based lock.

| Flag | Type | Required | Description |
|------|------|----------|-------------|
| `--agent <agentId>` | string | Yes | Agent identifier (e.g., "claude-code-laptop") |

Maps to: `PUT /v1/tasks/:id/claim`

```bash
bisque task claim abc12345-... --agent "claude-code-laptop"
```

---

### `bisque task delete <taskId>`

Delete a task. Prompts for confirmation unless `--force` is used.

| Flag | Type | Description |
|------|------|-------------|
| `-f, --force` | boolean | Skip confirmation prompt |

Maps to: `DELETE /v1/tasks/:id`

```bash
bisque task delete abc12345-... --force
```

---

## Chain Commands

### `bisque chain create`

Create a task chain (workstream). Chains group sequential tasks into parallelizable workstreams.

| Flag | Type | Required | Description |
|------|------|----------|-------------|
| `--name <name>` | string | Yes | Chain name |
| `--content <content>` | string | Yes | Workstream description |
| `--project-path <path>` | string | No | PARA project path |
| `--reference-docs <docIds>` | string | No | Comma-separated doc UUIDs (e.g., plan doc) |
| `--dependency-chain-ids <ids>` | string | No | Comma-separated prerequisite chain UUIDs |

Maps to: `POST /v1/task-chains`

```bash
bisque chain create \
  --name "Backend API" \
  --content "Build REST endpoints for payment processing" \
  --project-path "1-Projects/Payment-Integration" \
  --reference-docs abc123-...
```

---

### `bisque chain list`

List task chains with optional filters.

| Flag | Type | Description |
|------|------|-------------|
| `--status <status>` | string | Filter: active, completed, cancelled |
| `--project-path <path>` | string | Filter by project path |
| `--limit <n>` | string | Max results |

Maps to: `GET /v1/task-chains`

```bash
bisque chain list --status active --project-path "1-Projects/Payment-Integration"
```

---

### `bisque chain get <chainId>`

Get a task chain with its associated tasks. Displays chain details and a task table showing order, title, status, and ID.

Maps to: `GET /v1/task-chains/:id`

```bash
bisque chain get abc12345-...
```

---

### `bisque chain update <chainId>`

Update a task chain. At least one flag is required.

Maps to: `PUT /v1/task-chains/:id`

| Flag | Type | Description |
|------|------|-------------|
| `--status <status>` | string | New status: `active`, `completed`, or `cancelled` |
| `--name <name>` | string | New chain name |
| `--content <content>` | string | New workstream description |
| `--project-path <path>` | string | New PARA project path |
| `--reference-docs <docIds>` | string | Comma-separated doc UUIDs |

```bash
bisque chain update abc12345-... --status completed
bisque chain update abc12345-... --name "Renamed chain"
```

The chain runner uses this command at chain end to flip status to `completed`.

---

## Persona Commands

Personas are named AI reviewer/worker profiles. See `references/personas.md` for concept, lifecycle, and common examples.

### `bisque persona list`

List all personas for the current user. Displays a table of ID prefix, name, specialization, completed task count, and last-active date.

| Flag | Type | Description |
|------|------|-------------|
| `--json` | boolean | Output as JSON |

Maps to: `GET /v1/agent-personas`

```bash
bisque persona list
bisque persona list --json
```

---

### `bisque persona get <id>`

Fetch one persona by UUID. Prints name, specialization, personality, core values, review criteria, tasks completed, last active date, and the full learnings + feedback history.

Maps to: `GET /v1/agent-personas/:id`

```bash
bisque persona get abc12345-...
```

---

### `bisque persona create`

Create a new persona. At minimum `--name` and `--specialization` are required.

| Flag | Type | Required | Description |
|------|------|----------|-------------|
| `--name <name>` | string | Yes | Short identifier |
| `--specialization <text>` | string | Yes | One-sentence domain |
| `--personality <text>` | string | No | Voice / tone |
| `--core-values <text>` | string | No | Tradeoff priorities |
| `--review-criteria <text>` | string | No | Rubric for reviewing work |

Maps to: `POST /v1/agent-personas`

```bash
bisque persona create \
  --name "Security Reviewer" \
  --specialization "OWASP top-10, auth flows, secret handling" \
  --personality "terse, technical, skeptical" \
  --review-criteria "flag any endpoint without explicit authz; reject any secret read from logs"
```

---

### `bisque persona update <id>`

Update a persona. At least one flag is required.

| Flag | Type | Description |
|------|------|-------------|
| `--name <name>` | string | New name |
| `--specialization <text>` | string | New specialization |
| `--personality <text>` | string | New personality |
| `--core-values <text>` | string | New core values |
| `--review-criteria <text>` | string | New review criteria |

Maps to: `PUT /v1/agent-personas/:id`

```bash
bisque persona update abc12345-... --review-criteria "expand auth check to raw-query sites"
```

---

### `bisque persona delete <id>`

Delete a persona. Prompts for confirmation unless `--force` is used.

| Flag | Type | Description |
|------|------|-------------|
| `-f, --force` | boolean | Skip confirmation prompt |

Maps to: `DELETE /v1/agent-personas/:id`

```bash
bisque persona delete abc12345-... --force
```

---

### `bisque persona add-learning <id> <text>`

Append a learning — an insight the persona itself discovered while working. Learnings shape *how* the persona works next time.

Maps to: `POST /v1/agent-personas/:id/learnings`

```bash
bisque persona add-learning abc12345-... "checking IDOR on every /:id route catches ~30% of auth bugs faster than reading middleware first"
```

---

### `bisque persona add-feedback <id> <text>`

Append feedback — external input on the persona's output. Feedback shapes *what the persona pays more attention to* next time.

Maps to: `POST /v1/agent-personas/:id/feedback`

```bash
bisque persona add-feedback abc12345-... "missed SQL injection in /search; cover raw-query sites"
```

---

## Plugin Commands

> **Claude Code only.** On other hosts, install the Bisque skill bundle with `bisque skill install --target <your-host>` instead — `--target openclaw` for OpenClaw (see `packages/plugin-openclaw/README.md`). **Do not pass a target that is not your host**: the bundle it installs carries that host's command dialect and will not resolve on yours.

### `bisque plugin install [--force]`

Registers the Bisque Claude Code plugin so the bisque skill and slash commands (`/bisque:add-context`, `/bisque:plan-tasks`, `/bisque:run-chain`, `/bisque:distill`) become available. Requires the `claude` CLI to be installed and on PATH.

Idempotent — detects existing installs. Use `--force` to reinstall.

```bash
bisque plugin install
bisque plugin install --force
```

---

## Workspace Commands

### `bisque workspace list`

List all workspaces. Displays a table of workspace IDs, names, and dates.

| Flag | Type | Description |
|------|------|-------------|
| `--json` | boolean | Output as JSON |

Maps to: `GET /v1/workspaces`

```bash
bisque workspace list
bisque workspace list --json
```

---

### `bisque workspace get <id>`

Get workspace details by ID.

| Flag | Type | Description |
|------|------|-------------|
| `--json` | boolean | Output as JSON |

Maps to: `GET /v1/workspaces/:id`

```bash
bisque workspace get abc12345-...
```

---

### `bisque workspace default`

Show the default workspace.

| Flag | Type | Description |
|------|------|-------------|
| `--json` | boolean | Output as JSON |

Maps to: `GET /v1/workspaces/default`

```bash
bisque workspace default
```

---

### `bisque workspace structure`

Show the PARA folder hierarchy. Displays folders grouped by category (Projects, Areas, Resources, Archive) with document counts.

Maps to: `GET /v1/workspace/structure`

```bash
bisque workspace structure
```

---

## AGENTS.md Commands

### `bisque agents refresh <path>`

Regenerate the mechanical sections ("Purpose" stub, "What's here", "Subdirectories") of the AGENTS.md file at `<path>`. Preserves any existing "If you're working here" block verbatim.

Flags:
- `--json` — output structured JSON result

Example:

```bash
bisque agents refresh 1-Projects/BisqueCore/frontmind
# → AGENTS.md updated at 1-Projects/BisqueCore/frontmind/
```

Used by the Librarian subagent at structural-op batch boundaries, session end, and during `bisque maintenance`. Safe to run repeatedly; idempotent.

Underlying endpoints: `GET /v1/documents?pathPrefix=<path>` (paginated), `POST /v1/documents` (create), `PUT /v1/documents/:id` (update).

---

## Maintenance

### `bisque maintenance`

Run a workspace health check. Returns a `MaintenanceReport` with mechanical fixes already applied plus recommendations requiring judgment. See `references/maintenance.md` for the full processing order.

| Flag | Type | Description |
|------|------|-------------|
| `--project <path>` | string | Scope to a single project path (e.g., `1-Projects/API-Launch`) |
| `--category <category>` | string | Scope to a PARA category (`projects`, `areas`, `resources`, `archive`, `inbox`) |

No flags = full workspace scope.

Maps to: `POST /v1/maintenance`

**`MaintenanceReport` shape:**

```text
mechanical        (already applied — no action needed)
  taskLocksReleased[]   Expired task leases auto-released
  chainsCompleted[]     Chains whose tasks are all done
  errors[]              Mechanical fixes that failed

recommendations   (require your judgment)
  inboxItems[]              Untriaged docs in 0-Inbox
  staleDocs[]               Not updated in N days
  agentMdRefreshNeeded[]    AGENTS.md drifted from project state
  frontmindStale[]          Frontmind summary older than its backmind sources
  frontmindMissing[]        Workstream has backmind but no frontmind
  archiveDistillation[]     Project should run archive distillation
  readyTasks[]              Queued tasks whose deps are met
  orphanedTasks[]           Deprecated: any chain-less task (legacy semantics)
  brokenLinks[]             Link targets missing or moved
  misplacedDocs[]           Doc in wrong PARA location
  unclassifiedTasks[]?      Task has no known project
  archivedProjectTasks[]?   Non-terminal task belongs to an archived project
  staleChainlessTasks[]?    Chain-less terminal task older than 90 days

summary
  mechanicalFixes           Count
  recommendations           Count
  workspaceHealth           "healthy" | "needs-attention" | "needs-maintenance"
```

```bash
# Full workspace check
bisque maintenance

# Scope to one project before archiving
bisque maintenance --project "1-Projects/API-Launch"

# Just the inbox
bisque maintenance --category inbox
```

---

## Inbox Commands

### `bisque inbox list`

List all items in the Inbox (0-Inbox/). Shows title, ID, date, and tags for each item.

| Flag | Type | Default | Description |
|------|------|---------|-------------|
| `-l, --limit <number>` | string | 20 | Max items to show |

Maps to: `GET /v1/search` (with category=inbox)

```bash
bisque inbox list
bisque inbox list --limit 50
```

---

## Utility Commands

### `bisque manifest`

Get workspace summary data as JSON. Used to generate or update BISQUE.md.

Maps to: `GET /v1/workspace/summary`

```bash
bisque manifest
```

---

## Auth Commands

### `bisque auth login`

Authenticate with Bisque via browser OAuth. Opens a browser window for login, receives a token via localhost callback, and stores it in `~/.bisque/config.json`.

```bash
bisque auth login
```

### `bisque auth logout`

Clear the stored authentication token.

```bash
bisque auth logout
```

### `bisque auth status`

Show current authentication status, masked token, and API endpoint.

```bash
bisque auth status
```

---

## Config Commands

### `bisque config get <key>`

Print a config value. Valid keys: `apiEndpoint`, `authToken`, `environment`.

```bash
bisque config get apiEndpoint
```

### `bisque config set <key> <value>`

Set a config value. Validates URL format for `apiEndpoint` and valid values (`dev`, `staging`, `prod`) for `environment`.

```bash
bisque config set apiEndpoint https://api.bisquelayer.com
bisque config set environment prod
```

---

## Measurement

Opt-in client-side measurement of CLI output sizes. Used to track token-efficiency wins (e.g., MCP trim, SKILL.md trim) before/after a change. No server-side telemetry; nothing leaves the machine.

Set `BISQUE_MEASURE=1` in the environment, then run any of `bisque list`, `bisque recall`, `bisque get`, or `bisque load`. Each invocation appends a JSONL line to `~/.bisque/measurements.jsonl` with the command name, sanitized args, output character count, and a rough token estimate (`Math.ceil(chars / 4)`).

**Redaction policy:** allowlist-based. Structural args (status, filepath, tags, ids, limit, query, title, etc.) pass through with a 200-char cap; unknown keys and any free-form content fields (`content`, `body`, `summary`, `description`, `personality`, `learnings`, `feedback`, `notes`, etc.) are replaced with `"[redacted]"`. See `packages/cli/src/measure.ts` for the full allowlist.

When `BISQUE_MEASURE` is unset (default), `recordMeasurement()` is a no-op — no file written, no overhead.

### `bisque measure summarize`

Roll up `~/.bisque/measurements.jsonl` into a markdown table grouped by command (n calls, avg/p50/p95/total tokens), sorted by total tokens descending.

| Flag | Description |
|------|-------------|
| `--since <iso>` | Only include rows whose `ts >= since` (any `Date.parse`-able ISO date) |
| `--by <command>` | Filter to a single command name (e.g. `recall`) |
| `--references` | Roll up `references` events per reference-doc path (n loads / avg / p50 / p95 / total tokens / last loaded). Used with the chain-runner telemetry below. |

`bisque measure references --task-id <id> --slash-command <name> --references "path1:chars1,path2:chars2" [--preamble-chars N]` records a subagent envelope load — paths and char counts only, never content. Called from `/bisque:run-chain` after envelope construction when `BISQUE_MEASURE=1`.

```bash
BISQUE_MEASURE=1 bisque list
BISQUE_MEASURE=1 bisque recall "auth flow"
bisque measure summarize
bisque measure summarize --since 2026-05-03 --by recall
```

If the file doesn't exist yet, the command prints a hint and exits 0.

---

## Slash Commands

These are not CLI commands. On Claude Code and OpenClaw the user invokes them in chat (e.g., typing `/bisque:distill`) rather than at the shell. **On Codex the invocation model differs** — commands ship as skills, which the model may select on its own rather than waiting to be typed. That difference is why the destructive commands are not emitted there; see the table.

### Platform availability

| Command | Claude Code | OpenClaw | Codex | Why |
|---------|-------------|----------|-------|-----|
| `/bisque:recall` | ✓ | ✓ | ✓ | Single-shot query; read-only, so model-selection carries no risk |
| `/bisque:run-chain` | ✓ | ✓ | — | Orchestration; minimal interactive UX. **Codex-gated:** its gates (preflight confirmation, retry/skip/abort pauses, C1 destructive-merge hard-pause) are prose addressed to a human operator. As a Codex skill it becomes model-selectable, and no platform-level gate replaces the human. |
| `/bisque:distill` | ✓ | ✓ | — | Mostly mechanical; menu-driven. **Codex-gated:** moves and archives documents; same model-selectability reason. |
| `/bisque:save` | ✓ | ✓ | — | Single-shot capture. **Codex-gated:** writes; same reason. |
| `/bisque:plan-tasks` | ✓ | — | — | Depends on Claude Code's `AskUserQuestion` multi-option chooser for every transition (PARA sweep, design iteration, taskification). The recommendation-first dialog model doesn't translate to OpenClaw's interaction surface without a substantive rework. Codex port tracked by Bisque task `086db52f`. |
| `/bisque:add-context` | ✓ | — | — | Never entered the target-agnostic `commands/` layer, so it has no `emit` block to set. Not a capability gap — a packaging one. Tracked by Bisque task `086db52f`. |

Commands authored under `packages/skills/commands/<cmd>/` ship to whichever targets their `command.yaml` `emit` block names — every known target must be declared explicitly, so a gap is always a recorded decision rather than a default. Commands authored under `packages/skills/claude-code/commands/<cmd>.md` ship only to the Claude Code dist tree — see "Why" column above. The `--autonomous` flag works identically on every command that defines it; the per-platform gaps are about command availability, not flag semantics.

### `/bisque:add-context`

Capture context from the current conversation into Bisque. Distinct from `bisque add` (which writes a file you already have): this command surveys recent chat, proposes 1–3 candidate captures, infers placement and tags, then writes via existing CLI primitives. Recommendation-first.

Invocation shapes:

| Argument | Behavior |
|----------|----------|
| _(none)_ | Survey recent conversation; propose candidates |
| `"quoted snippet"` | Use snippet as seed body; skip survey |
| `./path/to/file.md` | Read file; treat content as body |
| `topic hint` | Survey conversation scoped to topic |

Default placement on ambiguity: `1-Projects/<active project>/backmind/notes/<YYYY-MM-DD>-<slug>.md` with tag `meta:unsorted` (recoverable via `/bisque:distill`). Areas are never auto-created.

| Flag | Description |
|------|-------------|
| `--autonomous` | Drive the command without prompting the user. At each pause where an option is labeled `(Recommended)`, take it, document the decision, and report all decisions at the end. Six hard-pause carve-outs (C1–C6) preserve safety: destructive git, data deletion, external side effects, scope expansion, no labeled recommendation, auth/billing. Implies `--yes`-equivalent behavior. See `references/autonomous-mode.md` for the full contract. |

Full runbook: `references/add-context.md`.

### `/bisque:plan-tasks [topic]`

Bisque-native scoping, design and execution planning. Uses relevant recall,
project context, Areas/Resources and inspected repository evidence. Produces a
design with an execution plan and self-contained tasks, with explicit references,
inputs/outputs, acceptance checks and dependency UUIDs. One task needs no chain.

Depth adapts to uncertainty and impact: compact for clear work, fuller design for
consequential choices, investigation first when a blocking assumption is unresolved.
PM scope/task review applies when available; specialist review is optional and
risk-driven. Routine drafting proceeds within the user's authorization. Finish
reviewable artifacts before requesting persistence approval if it is still needed;
prior authorization to create the reviewed tasks is sufficient. Read back saved
artifacts and report partial failures before suggesting execution.

| Flag | Description |
|------|-------------|
| `--autonomous` | Drive the command without prompting the user. At each pause where an option is labeled `(Recommended)`, take it, document the decision, and report all decisions at the end. Six hard-pause carve-outs (C1–C6) preserve safety: destructive git, data deletion, external side effects, scope expansion, no labeled recommendation, auth/billing. Implies `--yes`-equivalent behavior. See `references/autonomous-mode.md` for the full contract. |

Full runbook: `references/plan-tasks.md`.

### `/bisque:distill`

Interactive knowledge GC: refresh project frontmind, promote reusable extracts (decisions, patterns, postmortems, playbooks, references, glossary entries) into Areas/Resources, or archive a completed project verbatim into `4-Archives/`. Recommendation-first — the agent surveys the workspace, presents an operation-choice menu with one option marked as recommended, and only executes after the user picks. The plan is persisted as a Bisque task for audit and `--resume`.

| Flag | Description |
|------|-------------|
| `--workspace` | Cover every project in the workspace (capped at 10 active projects per run) |
| `--full` | Ignore `lastDistilledAt` watermark; re-evaluate everything in scope |
| `--resume` | Resume an in-progress distill task |
| `--dry-run` | Build and persist the plan; skip execution |
| `--autonomous` | Drive the command without prompting the user. At each pause where an option is labeled `(Recommended)`, take it, document the decision, and report all decisions at the end. Six hard-pause carve-outs (C1–C6) preserve safety: destructive git, data deletion, external side effects, scope expansion, no labeled recommendation, auth/billing. Implies `--yes`-equivalent behavior. See `references/autonomous-mode.md` for the full contract. |

The three operations:
- **`refresh`** — rebuild frontmind (AGENTS.md + summary files) from current backmind
- **`promote`** — extract reusable extracts up into Areas/Resources (with mandatory duplicate-detection)
- **`archive`** — close out a project: promote first, then move the entire folder verbatim into `4-Archives/` with backlinks preserved

Areas are never auto-created; the agent surfaces suggestions for explicit user opt-in. Decisions are superseded with link chains, never overwritten in place. Sources stay where they are; distilled outputs are *new* documents that link back via `linkedDocs` and an inline `## Sources` section.

Full runbook: `references/distill-operations.md`. Placement and naming guidance: `references/distill-organization.md`. Reuse-signal heuristics: `references/distill-reuse-signals.md`.

### `/bisque:run-chain [chainId] [--yes] [--swarm] [--parallel <N>] [--no-verify] [--autonomous]`

Execute a Bisque task chain end-to-end. Spawns per-task subagents with bounded context envelopes; handles failures interactively (retry / skip / abort / edit / redirect). Sequential by default; opt into parallel waves with `--swarm`.

| Flag | Description |
|------|-------------|
| `--yes` | Skip the preflight confirmation prompt (plan still prints). |
| `--swarm` | Opt into swarm mode — independent tasks within a wave dispatch concurrently in isolated git worktrees, then merge back via a restricted-class auto-resolver. Requires the chain to be `mechanical` (refused on `prose`). Loads the additional `references/chain-runner-swarm.md` playbook. No auto-suggest — explicit opt-in. |
| `--parallel <N>` | Fan-out cap for `--swarm`. Default `3`. Hard cap `6` — runner refuses if `N > 6`. Ignored without `--swarm`. |
| `--no-verify` | Override for the swarm verification gate when preflight discovery finds no verification command. Required ONLY in that case; the gate runs as designed otherwise. Ignored without `--swarm`. |
| `--autonomous` | Drive the command without prompting the user. At each pause where an option is labeled `(Recommended)`, take it, document the decision, and report all decisions at the end. Six hard-pause carve-outs (C1–C6) preserve safety: destructive git, data deletion, external side effects, scope expansion, no labeled recommendation, auth/billing. Implies `--yes`-equivalent behavior. See `references/autonomous-mode.md` for the full contract. |

Sequential playbook: `references/chain-runner.md`. Swarm extension: `references/chain-runner-swarm.md` (loaded only when `--swarm` is set).

#### Swarm mode

Swarm mode (`--swarm`) opts the runner into wave-based parallel dispatch — independent tasks within a wave run concurrently in isolated git worktrees, then merge back into a single working branch via a restricted-class auto-resolver (whitespace-only and TS/JS import-line conflicts auto-resolve; everything else escalates). Default is sequential — there is no auto-suggest.

| Flag | Default | Hard cap | Notes |
|------|---------|----------|-------|
| `--swarm` | off | -- | Explicit opt-in. Refused if `chain.metadata.contentShape == "prose"`; no override flag. Loads the additional `references/chain-runner-swarm.md` playbook. |
| `--parallel <N>` | `3` | `6` | Fan-out cap per wave. Runner refuses swarm if `N > 6`; user must lower or fall back to sequential. Ignored without `--swarm`. |
| `--no-verify` | off | -- | Skips the verification gate for the entire run. Required ONLY when preflight discovery finds no verification command (`./scripts/ci-check.sh` → `pnpm verify` → `pnpm ci-check` → `pnpm check`); otherwise leave off and let the gate run as designed. Ignored without `--swarm`. |

```bash
# Default cap of 3 — opt into swarm; runner picks K=3 unless overridden
/bisque:run-chain abc12345-... --swarm

# Custom cap of 5 — fan out further on a wide wave (still under the hard cap of 6)
/bisque:run-chain abc12345-... --swarm --parallel 5

# No verification command in repo — explicit override after preflight refuses
/bisque:run-chain abc12345-... --swarm --no-verify
```

Resume is the same invocation with the same `chainId` — the runner sweeps `.worktrees/swarm-<chainId-short>-*`, runs `git worktree prune`, re-reads task statuses, and continues from the next runnable wave. See `references/chain-runner-swarm.md` § Resume semantics for the full flow and the manual cleanup form.

#### Manual smoke: `pnpm smoke:swarm`

End-to-end smoke harness that wires the swarm primitives through real git plumbing on a deterministic 3-task fan-in fixture. Manual / on-demand; **excluded from CI** (PR-time `pnpm test` skips `tests/smoke/**` and `scripts/check-smoke-excluded.sh` enforces the exclusion).

When to run:
- Before a swarm-mode dogfood, to spot-check the SDK helpers + git integration before trusting them on a real chain.
- After touching anything under `packages/sdk/src/swarm/` or `chain-runner-swarm.md`.

What it tests (deterministic stubs, NO LLM calls):
- Preflight gates — content-shape, parallel-cap, verify-cmd discovery, working-tree cleanliness.
- Wave planning over a fan-in chain (smoke-T1 + smoke-T2 → smoke-T3).
- Per-task git worktrees + restricted-class merges into a swarm working branch.
- BRANCH_TIPS pre-merge capture + post-merge attribution + drift kill-switch (synthetic drift case proves the kill-switch fires).
- Negative test that asserts the parallel-cap gate refuses K=7.
- Verification gate runs the pinned `verifyCmd` (stub: `echo verify-ok`, kept fast on purpose).

Runtime budget: ≤30s.

Prerequisites:
- DDB Local container `bisque-dynamodb` running (`docker compose up -d` in `packages/backend/`).
- `bisque` CLI authenticated (`bisque auth login`).

```bash
pnpm smoke:swarm
```

The smoke creates a chain in `1-Projects/SwarmSmokeFixture` per run and cancels it on teardown; transient collisions are tolerable. Scratch state under `tests/smoke/.scratch/<run-id>/` is gitignored and removed in `afterAll`.

## Agent Session Reporting

`bisque session report --id <sessionId> --source <source> --status <status>` sends `PUT /v1/agent-sessions/:sessionId`. Use `--revision <integer>` to override the millisecond timestamp, and `--title`, `--summary`, `--project`, `--parent-id`, or `--blocker` to set metadata. Omit fields to preserve them or use repeatable `--clear <field>` to clear them. The CLI rejects `.` and `..` for `--id` and `--parent-id` and prints whether a valid report was applied or stale. See [session-reporting.md](./session-reporting.md) for lifecycle conventions and field limits.
