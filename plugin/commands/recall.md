---
description: "Retrieve relevant Bisque context for a topic or question. Convenience wrapper around `bisque recall`."
argument-hint: "<topic or question>"
---

# /bisque:recall

You are being invoked to fetch Bisque context for the user.

## What to do

1. Treat `$ARGUMENTS` as the topic/question. If empty, ask the user once for what to recall `[hard-pauses: C5]`.
2. Run `bisque recall "$ARGUMENTS"` and read the top results.
3. Surface a concise summary inline:
   - List up to 5 most relevant docs (title + filepath + 1-line summary).
   - Note if the top result has linked docs worth pulling.
4. If the user wants more depth, run `bisque get <docId>` for specific docs.

## Do NOT

- Run a full `bisque search` unless `bisque recall` returns nothing.
- Mention PARA, BASB, or internal categorization to the user — say "context".
