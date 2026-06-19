# Workspace Maintenance

## Overview

Full workspace maintenance — run periodically to keep the workspace healthy, organized, and current.

## How to Run

Call `bisque maintenance` (CLI), `bisque_maintenance` (MCP), or `POST /v1/maintenance` (API).

**Scope options:**
- Full workspace: `bisque maintenance`
- Single project: `bisque maintenance --project "1-Projects/API-Launch"`
- PARA category: `bisque maintenance --category projects`

## Reading the Report

The MaintenanceReport has three sections:

1. **mechanical** — fixes already applied (expired locks released, chains completed)
2. **recommendations** — items requiring your judgment (listed below)
3. **summary** — fix count, recommendation count, health score

If `summary.recommendations` is 0 and `mechanical.errors` is empty, the workspace is healthy. You're done.

## Processing Recommendations

Work through recommendations in this priority order. Skip any category with 0 items.

### 1. Inbox Processing

For each `recommendations.inboxItems`:
1. Read the document content (`bisque get <docId>`)
2. Determine the PARA category (Project, Area, Resource)
3. Check existing workspace structure (`bisque workspace structure`) to find the right destination
4. Move to the correct path (`bisque move <docId> --to <path>`)
5. Add relevant tags (`bisque tag <docId> --tags "tag1,tag2"`)
6. Link to related documents if applicable (`bisque link <docId> <relatedDocId>`)

For large backlogs (20+ items), batch in groups of 10. Report progress between batches.

### 2. AGENTS.md Refresh

For each `recommendations.agentMdRefreshNeeded`:
1. Read the current AGENTS.md (`bisque get-by-filepath "<projectPath>/AGENTS.md"`)
2. Read the project's frontmind docs (`bisque get-by-filepath "<projectPath>/frontmind/<file>"`)
3. Rewrite AGENTS.md to reflect current project state
4. Keep under 500 words
5. Preserve links to frontmind files
6. Update via `bisque update <docId>` with new content

### 3. Frontmind Re-distillation

For each `recommendations.frontmindStale` and `recommendations.frontmindMissing`:
1. Read the backmind source documents for this workstream
2. Write or rewrite the frontmind summary (~500 words)
3. If a frontmind file exceeds ~2000 words, split it into sub-files
4. Distill key learnings upward — if backmind contains patterns or decisions useful across the project, surface them in the frontmind summary
5. Create missing frontmind files; update stale ones

### 4. Knowledge Distillation Sweep

Scan recently updated documents (look at `recommendations.staleDocs` for context on what's been changing):
1. Identify learnings, patterns, and decisions not yet captured in frontmind summaries or Resources
2. For project-specific knowledge: add to the relevant frontmind summary
3. For cross-project knowledge: create or update a Resource document
4. Link new Resources back to their source documents

### 5. PARA Flow Maintenance

Facilitate natural movement through the PARA hierarchy:

**Projects to Areas:**
- Look for recurring themes across multiple Projects (e.g., three projects all have "API design patterns" docs)
- Extract the common thread into an Area with its own AGENTS.md and frontmind summary
- Link back to the source project documents

**Projects/Areas to Resources:**
- Find reference material repeated across Projects or Areas (style guides, architecture patterns, vendor comparisons)
- Consolidate into a single Resource document
- Replace originals with links to the Resource
- Update tags for discoverability

**Projects to Archive:**
- Check stale projects for "done" signals (all tasks completed, goal achieved)
- Run archive distillation (step 8) before moving to Archive

For each move: update links, tags, and affected frontmind summaries.

### 6. Context Map and BISQUE.md Regeneration

1. Read existing CONTEXT_MAP files for each project
2. Compare against actual workspace state (documents, structure)
3. Regenerate if drifted — update glossary terms, add new documents, remove deleted references
4. Run `bisque manifest` and compare output against current BISQUE.md
5. Regenerate BISQUE.md if different

Use content comparison to avoid unnecessary writes.

### 7. Stale Content Review

For each `recommendations.staleDocs`:
1. Read the document
2. Determine: should it be archived, updated, or left alone?
3. If archiving: run archive distillation first (step 8)
4. If updating: refresh the content or update the `updatedAt` timestamp
5. If leaving alone: no action needed (it may be intentionally stable)

### 8. Archive Distillation

For each `recommendations.archiveDistillation` and any document being archived from step 7:
1. Read the full document content
2. Extract reusable patterns, decisions, and learnings
3. Save extracted knowledge to Resources with proper tags and keywords
4. Distill key takeaways into relevant frontmind summaries (so knowledge survives archival)
5. Link the new Resource documents back to the archived source
6. Move to Archive if not already there

### 9. Broken Links and Misplaced Docs

For `recommendations.brokenLinks`:
1. Determine if the link target was deleted, moved, or is cross-workspace
2. If moved: update the link to the new document ID
3. If deleted: remove the link
4. If cross-workspace: leave as-is (unverifiable)

For `recommendations.misplacedDocs`:
1. Read the document to understand its content
2. Determine the correct PARA location
3. Move to the correct path

### 10. Ready Tasks

For `recommendations.readyTasks`:
- These are queued tasks whose dependencies are all met
- Surface them for awareness — mention them to the user
- No action needed unless the user wants to claim or start work

### 11. Workspace-wide AGENTS.md Sweep

Dispatch the Librarian with the list of every directory in the workspace (or a representative sampling if very large). The Librarian's report flags coverage gaps, drift, and stale entries. Incorporate findings into the workspace-health summary.

See `references/librarian.md` for the full invocation pattern. The Librarian output is logs, not gates — it never blocks the maintenance run.

## After All Steps

Print a concise summary of what was done. Example:

```
Maintenance complete:
- Processed N inbox items
- Refreshed N AGENTS.md files
- Re-distilled N frontmind summaries
- Archived N stale documents
- Created N new Resources
- Fixed N broken links
```

## Change-Awareness

This skill is designed to be run repeatedly without redundant work:
- The engine checks `updatedAt` timestamps to skip documents that haven't changed
- Content hashes prevent unnecessary writes
- Running maintenance twice in a row: the second run should report "healthy"
