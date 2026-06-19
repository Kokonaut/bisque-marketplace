# Error Envelopes

Bisque's API surfaces six stable client error tokens. Each is a structured JSON envelope with an `error` field you can branch on without parsing message text. Recognize them so you can react usefully instead of relaying a raw 4xx/5xx to the user.

Envelope shape (all six):

```json
{ "error": "<token>", "code": "<INTERNAL_CODE>", "message": "<text>" }
```

`version-conflict` additionally carries `expected` (the version the server saw) and optional `actual` (the live version if the server re-read after the conflict). `pickup-mode-denied` carries `expected` (the task's pinned `pickupMode`) and `actual` (the claimant class on the wire).

## The six tokens

| Token | HTTP | Code | When it fires |
|---|---|---|---|
| `version-conflict` | 409 | `VERSION_CONFLICT` | OCC failure on `bisque update`, `bisque task update`, `bisque chain update` — the row changed between your read and write. |
| `lock-held` | 409 | (claim-caller-translated) | `bisque task claim` (and chain claim) raced another agent. Another agent holds an unexpired lease. |
| `precondition-failed` | 409 | `DYNAMODB_CONDITIONAL_CHECK_FAILED` | A conditional write failed for a reason other than OCC — the row was deleted, a transaction conflict, or a lifecycle precondition broke. Rarer than `version-conflict`. |
| `rate-limited` | 503 | `DYNAMODB_THROTTLE` | DynamoDB throttled the write/read. The backend already retries with backoff; if this still surfaces, the system is hot. |
| `invalid-request` | 400 | `DYNAMODB_VALIDATION_ERROR` | DynamoDB rejected the request shape. Almost always an internal bug, not a user input problem. Message is constant — do NOT echo schema details back to the user. |
| `pickup-mode-denied` | 403 | `PICKUP_MODE_DENIED` | `bisque task claim` against a task whose `pickupMode` does not match the asserted `claimantClass`. Enforced pre-OCC backend-side (`services/task.ts` claim path). Non-recoverable by retry. |

(Zod input-validation errors are a separate envelope: HTTP 400 with `error: "Validation failed"`, `code: "VALIDATION_ERROR"`, and a `details[]` array of `{path, message}` issues. Those are normal user-input corrections — read `details[]` and fix the inputs.)

## Recommended agent actions

### `version-conflict` — your view was stale

Someone (you in another window, another agent, a cron) updated the resource after you read it. Don't blindly retry — your write was based on out-of-date content.

1. Re-fetch the resource (`bisque get <id>`).
2. Look at the new state. Did your intended change still make sense? Is it already done? Was it partially applied?
3. Replay the user's intent against the new version, or surface to the user: "Your view of this was stale — here's the current state. What do you want me to do?"

Do NOT echo `expected`/`actual` to the user; those are debugging numbers. The user wants the resolved content, not a version diff.

### `lock-held` — another agent owns the lease

The task or chain is currently being executed by another agent. Default task lease is 15 minutes (configurable via `leaseDurationMinutes` on claim).

1. Tell the user: "Task is being worked on by another agent. The lock expires in ~N minutes."
2. Offer to wait and retry, or pick a different task.
3. Do NOT force-claim. The locking protocol exists to prevent double-work — bypassing it corrupts task state.

If you suspect the holding agent crashed, lease expiry is the right answer — wait it out rather than building a force-unlock workflow.

### `precondition-failed` — fix the precondition

Similar feel to `version-conflict` but rarer. Possible causes:

- The row was deleted between your read and write (`bisque get <id>` will 404).
- A `TransactWriteItems` leg's precondition broke (e.g. workspace default flip raced).
- A lifecycle precondition is now wrong (e.g. trying to claim a task that just moved to `done`).

1. Re-fetch (`bisque get <id>`) to see what changed.
2. If the resource is gone: tell the user it was deleted; don't recreate without asking.
3. Otherwise: replay the operation with the new state, just like `version-conflict`.

### `rate-limited` — slow down

The SDK already retries throttle errors with exponential backoff. If a `rate-limited` envelope still reaches you, the backoff window was exhausted.

1. Back off. Don't immediately retry — you'll just compound the pressure.
2. If you're inside a chain runner / batch op, pause the batch and retry the failed item in a few seconds.
3. If this is persistent (several `rate-limited`s across requests), surface to the user: "Bisque is busy right now — I'll wait and retry."

### `invalid-request` — don't echo the raw message

This is a DDB `ValidationException` — the backend built a malformed request. The message is a constant `"Invalid request"` and the raw DDB text is NOT in the envelope (L-4 hygiene — DDB messages can leak schema details).

1. Do NOT echo the message verbatim to the user (it's constant anyway).
2. Restate what you tried to do in plain language: "I tried to save the document but Bisque rejected the request. Could you double-check the title / filepath / tags?"
3. Ask the user to confirm the inputs. If the inputs look fine, this is an internal bug — flag it as "I'll skip this for now; this looks like a Bisque bug to file."

### `pickup-mode-denied` — class denial, non-recoverable

The task's `pickupMode` does not match the `claimantClass` you asserted. Enforced pre-OCC backend-side; retrying with the same flags produces the same denial. Payload: `expected` (task's pinned mode), `actual` (your class).

**Do NOT auto-retry — this is deterministic, not transient.** Two recoveries:

1. **Skip.** In a chain run, mark `blocked` (not `done`) so a human can triage. In an autonomous poller, log the task ID and continue polling.
2. **Change `claimantClass` or the task's `pickupMode`.** If you're the right consumer, re-claim with the matching class. If mis-tagged, `bisque task update <id>` then retry.

Surface posture: "Task is pinned to `<expected>` pickup; skipping." Don't dump `expected`/`actual` jargon on the user. See `chain-runner.md` (Claimant Class Assertion) and `autonomous-poller.md` for surface-specific playbooks.

## What a non-tokenized 4xx/5xx looks like

Generic errors (404, 401, 500 not in the table above) come back as `{ error: "<message>", code: "<CODE>" }` without a token from the table. Treat those normally:

- `401` → re-auth (`bisque auth login`).
- `404` → the resource doesn't exist; ask the user.
- `500` → unexpected; retry once, then surface.

The six tokens above are the ones that need *agent-aware* handling — the rest are routine.

## Decoding envelopes from MCP tool responses

MCP tool responses are NOT typed JSON objects — every tool returns a `content[]` array of `{type, text}` blocks. When an MCP tool surfaces an error envelope, the envelope is JSON-serialized into the FIRST text block. To branch on `.error` you have to parse first.

Three load-bearing primitives, in order:

1. **`JSON.parse(content[0].text)` is mandatory.** MCP tool responses are text-content; there is no structured-error channel. Trying to read `.error` off the raw response is a type error — the field is inside the stringified envelope.

2. **Branch on `.error` presence before `.data` access.** Use a truthy check (`if (envelope.error) { ... }`), not `try/catch` around `JSON.parse`. A parse failure is a separate bug class (malformed tool response, version skew between SDK and backend) — don't conflate the two.

3. **Treat unknown error tokens defensively.** If `.error` exists but doesn't match any token in the table above, surface to the user as a generic "Bisque returned an error: <message>" rather than guessing at the recovery path.

### Worked example — `role-denied` decode path

A user asks the agent to invite someone to a shared workspace, but the agent is only a `member` (not `admin`). The backend returns 403 `role-denied` with `{ expected: "admin", actual: "member" }` in the payload.

The MCP tool result looks like this (one text-content block, JSON-serialized):

```json
{
  "content": [
    { "type": "text", "text": "{\"error\":\"role-denied\",\"code\":\"ROLE_DENIED\",\"message\":\"Role 'member' below required 'admin'\",\"expected\":\"admin\",\"actual\":\"member\"}" }
  ],
  "isError": true
}
```

The agent's decode path:

```typescript
const toolResult = await callBisqueTool("bisque_workspace_invite", { ... });
if (toolResult.isError) {
  // Step 1: JSON.parse the first text-content block (mandatory).
  const envelope = JSON.parse(toolResult.content[0].text);

  // Step 2: branch on .error presence before reading .data or other fields.
  if (envelope.error === "role-denied") {
    // Step 3: surface to the user using the structured fields, not the raw message.
    // `expected` and `actual` are the load-bearing fields; `.message` is for
    // operator readability, not user-facing copy.
    return `You're a ${envelope.actual} in this workspace, but only ${envelope.expected}s and the owner can invite members. Ask one of them to do it.`;
  }
  // Other tokens — fall through to the table above for token-specific handling.
}
```

The same pattern applies to every typed envelope: `workspace-context-required`, `workspace-scope-denied`, `invite-redeem-failed`, `pickup-mode-denied`, `version-conflict`, `lock-held`, etc. Read the first text block, JSON.parse, branch on `.error`, then use the payload's structured fields (never the raw message) to render to the user.

## OpenClaw addendum — background vs. user-initiated

OpenClaw runs heartbeat/cron loops that fire bisque calls without user input; claude-code agents (the rest of this reference) only run on user prompts and can skip-scan past this section. OpenClaw's SKILL.md "Error Handling" section splits the six tokens above on top by trigger source:

- **User-initiated** (user typed a command, you ran `bisque ...` on their behalf) — surface a clear error + the recommended action above.
- **Background** (capture buffer, context pre-load, inbox poll) — silent retry once, then queue locally. Never surface a `version-conflict` or `lock-held` from a background poll to the user; they didn't ask for it. `pickup-mode-denied` is never retried (deterministic); log it for audit per the autonomous-poller playbook.
