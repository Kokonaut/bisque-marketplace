---
description: "Capture a snippet, decision, or note into Bisque. Convenience wrapper around `bisque add`."
argument-hint: "<text or path>"
---

# /bisque:save

You are being invoked to capture content into Bisque.

Before saving a design or decision doc, recall the topic to check for predecessors that should be linked. If a predecessor exists, note it now — the v1.5 build adds `bisque doc supersede` for the explicit link.

## What to do

1. Inspect `$ARGUMENTS`. If it's a filepath that exists, that's the content; otherwise treat the args as inline text and write to a temp file first.
2. Determine destination:
   - User specified `--project NAME` / `--area NAME` / `--resource NAME` → use that flag.
   - Mentions an active project by name → file under that project (confirm once) `[auto-proceeds]`.
   - Otherwise → Inbox (no flag).
3. Run `bisque add <file> [--project|--area|--resource "Name"]` with a generated title (≤60 chars), 3-5 lowercase-hyphenated tags.
4. Confirm in one line: "Saved to <location>." `[auto-proceeds]`
5. If a related doc is plausible, run `bisque recall "<topic>"` and offer `bisque link <newDocId> <relatedDocId>`.

## Do NOT

- Auto-create new projects without asking.
- Write a paragraph confirmation — one line is enough.
