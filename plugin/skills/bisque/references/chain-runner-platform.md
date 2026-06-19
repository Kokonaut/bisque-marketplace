# Chain Runner — Claude Code Dispatch

This file is loaded by `chain-runner.md` at the dispatch step. It documents the
verbs to use on Claude Code.

## Spawning a task subagent

Use the **`Agent`** tool with `subagent_type: "general-purpose"`. Pass the
context envelope (project AGENTS.md + task content + referenceDocs +
dependency results + assigned persona) as the prompt. Block until the agent
returns; treat the final tool result as the task output.

## Capturing structured result

The subagent's return text is the task output. Persist as
`tasks/000NNN-<slug>/result-<ts>.md`. Per chain-runner.md, also write
`learnings-<ts>.md` and append the one-line learning to the persona.

## Interrupt / cancellation

If the user interrupts mid-task, the subagent run is cancelled by Claude Code.
The orchestrator should treat this as `needs-input` status and prompt
retry/skip/abort/edit/redirect.
