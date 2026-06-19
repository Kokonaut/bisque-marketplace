# Autonomous Poller

A minimal loop for unattended agents that pick up and execute Bisque tasks without a human in the seat. This reference is the **only surface where a claim should assert `--claimant-class autonomous`** — every other agent surface (Claude Code, OpenClaw heartbeat, MCP, the chain runner, ad-hoc CLI use) leaves the flag unset.

---

## Why claimant class matters

A task author can pin a task to one of two pickup modes:

- `interactive` — the task contains a human-in-the-loop decision (e.g. compliance gate, design review, charter pivot). An autonomous poller would silently bypass the decision and produce a wrong-but-confident result.
- `autonomous` — the task is genuinely unattended work (e.g. scheduled distill refresh, overnight cleanup, throughput-bound batch job). A human grabbing it interactively would be wasteful or actively incorrect (e.g. would surface "completed silently" as if it were noteworthy).

When a task has `pickupMode` set, the backend enforces a class assertion on claim. The two enums match: a `pickupMode: "interactive"` task only accepts `claimantClass: "interactive"`; same for autonomous. Omitting `pickupMode` leaves the task unrestricted — anyone can claim it.

The default for any claim is `interactive` (the backend defaults `claimantClass` to `'interactive'` when the field is absent on the wire). **An autonomous poller is the only caller that should send `'autonomous'`.**

---

## The loop

```
while true:
  # 1. Find autonomous-eligible queued work
  bisque task list --pickup-mode autonomous --status queued

  # 2. Claim one with the autonomous assertion
  bisque task claim <taskId> --claimant-class autonomous

  # 3. Execute the work (no human prompts, no input pauses)

  # 4. Mark done
  bisque task update <taskId> --status done

  # 5. Repeat
```

A poller that follows this loop only ever sees tasks the author opted into autonomous pickup for. Interactive tasks remain queued — invisible to the filter, and refused if claimed directly (the `--pickup-mode autonomous` filter is the primary defense; the backend's class assertion is the backstop).

---

## What the poller does NOT do

- **Never claim without `--claimant-class autonomous`.** Omitting the flag puts you on the `interactive` default, and you will be denied (403 `pickup-mode-denied`) on any task pinned to `autonomous`. The filter would also have returned the wrong rows.
- **Never claim `interactive` tasks.** Even if a poller could pattern-match its way past the filter, the backend will deny the claim. Don't retry on `pickup-mode-denied` — it's non-recoverable. The task is for a human.
- **Never claim tasks with no `pickupMode`.** Unrestricted tasks are typically authored before the restriction model existed or for ad-hoc work. Pollers should restrict themselves to the explicit-autonomous set; leave the rest for interactive agents.

---

## Failure handling

| Condition | Response |
|---|---|
| `pickup-mode-denied` (403) on claim | Skip this task. Do not retry — it's a class mismatch, not a transient error. Log the task ID for audit. |
| `lock-held` (409) on claim | Another claimant won the race. Skip to the next queued task. |
| Empty queue | Sleep, then re-poll. The poll interval is poller-specific (e.g. 60s for cleanup; 5min for distill). |
| Execution failure | Mark the task `blocked` with a failure summary in the task content. Do NOT mark `done`. A human will triage later. |

The class assertion is enforced pre-OCC backend-side, so a `pickup-mode-denied` envelope always wins over a `lock-held` envelope when both would fire — that ordering is deliberate and means a poller never has to disambiguate them.

---

## Authoring tasks for autonomous pickup

Set `--pickup-mode autonomous` on tasks you want unattended pollers to consume:

```bash
bisque task create \
  --title "Nightly distill refresh — frontmind sweep" \
  --content "..." \
  --pickup-mode autonomous
```

Set `--pickup-mode interactive` on tasks that require a human decision the poller would silently bypass:

```bash
bisque task create \
  --title "Compliance gate — Pilot Agreement draft" \
  --content "..." \
  --pickup-mode interactive
```

Omit `--pickup-mode` for unrestricted tasks. The restriction is opt-in — most chain-runner-authored tasks should remain unrestricted (the chain runner is an interactive surface).

---

## Where else to assert `autonomous`?

Nowhere else, today. The chain runner (`/bisque:run-chain`) deliberately omits `claimantClass`, defaulting to interactive. Claude Code, OpenClaw heartbeat, MCP, and direct CLI use all default to interactive. If you find yourself wanting to assert `autonomous` from a non-poller surface, that's a design smell — surface the use case to the user before adding it.
