# Session lifecycle reporting

Use `bisque session report` only when the operator has authorized lifecycle reporting to the configured Bisque endpoint. Keep one stable, namespaced opaque ID and one source for each session. Use an explicit runtime-provided ID or an opaque UUID assigned once at launch. Keep the ID across turns and retries.

| Event | Status and fields |
| --- | --- |
| Launch | Report `queued` when the orchestrator queues the session, `idle` when the runtime is ready, and `running` when work begins. Add a short approved title, project label, or parent ID when useful. |
| Heartbeat | When an authorized heartbeat already runs, report the current status. Omit unchanged metadata. |
| Milestone | Report the new status with an optional short, approved summary. Use `review` while awaiting review. |
| Blocker | Report `blocked` with the smallest safe description of what is needed. When work resumes, send `--status running --clear blocker`. |
| Stop | Report `completed` for successful completion, `failed` for a terminal failure, or `stopped` for cancellation or an intentional halt. Report before teardown when the runtime gives you the opportunity. |

Each logical update needs a greater revision than the last update for that ID. The CLI defaults to `Date.now()`. A launcher that may report twice in a millisecond or after clock rollback should retain the last revision and pass `--revision` with the greater of the current timestamp and the last revision plus one. Coordinate writers that share an ID. Retry an uncertain delivery with the same revision and fields. A stale result means Bisque already has an equal or newer revision. Omitted metadata preserves existing fields. Use repeatable `--clear <field>` for title, summary, project, parent-id, or blocker.

Use short, explicitly supplied labels and summaries. Keep prompts, transcripts, raw task text, file paths, command output, credentials, and environment contents out of reports. IDs accept 1–128 ASCII letters, digits, dots, underscores, colons, or hyphens. A session or parent ID cannot be exactly `.` or `..`. The source uses the same characters with a 48-character limit. Titles are limited to 120 characters, project labels to 80, and summaries and blockers to 280.

## Runtime and parent IDs

- **Claude Code** uses `claude-code:<session UUID>` with source `claude-code` when no valid Agent Deck ID is available. The optional Bisque Claude plugin hook requires a valid SessionStart payload, `BISQUE_SESSION_REPORTING=1`, an explicit HTTPS `BISQUE_API_ENDPOINT`, and `bisque` on PATH with its normal authentication. For local fixtures, HTTP is allowed only at `127.0.0.1`, `localhost`, or `[::1]`. Use an endpoint URL free of userinfo, query, and fragment components.
- **Hermes and Agent Deck** use `agent-deck:<deck session ID>` with source `agent-deck` for a managed worker. In managed Claude Code, the hook uses the same identity as the worker's later reports when the launcher provides a valid `AGENTDECK_SESSION_ID`. The raw ID follows the session ID grammar above and has a 117-character maximum to leave room for the prefix. A parent represented by Agent Deck uses `--parent-id agent-deck:<parent deck session ID>`. If the parent reports its own standalone Hermes run as `hermes:<run ID>` with source `hermes`, pass that exact ID instead. The launcher supplies these opaque IDs explicitly. Omit the parent field when the relationship is unknown.
- **Other runtimes** use a stable source namespace, such as `openclaw:<opaque UUID>` with source `openclaw` or `codex:<opaque UUID>` with source `codex`. Link to the exact ID the parent reporter uses, including its namespace.

The Claude hook registers an `idle` session at startup, resume, or clear using `--revision 1` and no optional metadata. Bisque treats revision 1 as stale if the session already exists, preserving its current status and metadata. Use revisions greater than 1 for work reports. The CLI's default timestamp already satisfies that requirement.

Markdown skill guidance can run only once the runtime loads the skill and an agent calls the CLI. Installation and process start alone cannot fire a skill report. A native runtime hook or launcher can report earlier. Use existing authorized lifecycle events and heartbeat callbacks.

These are fixture command examples. Run a report only with an authorized target and the correct runtime IDs.

```sh
bisque session report --id 'agent-deck:fixture-worker' --source 'agent-deck' \
  --status running --parent-id 'hermes:fixture-parent' --revision 2
bisque session report --id 'agent-deck:fixture-worker' --source 'agent-deck' \
  --status blocked --blocker 'Awaiting review access' --revision 3
bisque session report --id 'agent-deck:fixture-worker' --source 'agent-deck' \
  --status running --clear blocker --revision 4
```
