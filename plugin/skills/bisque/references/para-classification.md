# PARA Classification Reference

This document defines how agents classify and organize documents using the PARA method. The agent decides classification based on content -- users never categorize manually.

---

## Decision Tree

```
Is the document about active work?
├─ YES: Does it have a deadline or clear completion point?
│  ├─ YES -> Project (1-Projects/)
│  └─ NO  -> Area (2-Areas/)
└─ NO: Is it still relevant to current goals?
   ├─ YES -> Resource (3-Resources/)
   └─ NO  -> Archive (4-Archive/)
```

---

## Category Indicators

### Project (`1-Projects/<ProjectName>/`)

Active work with a goal and a deadline.

**Indicators:**
- Deadline language: "due", "launch", "ship", "deadline", "Q1/Q2/Q3/Q4"
- Action verbs: "build", "create", "complete", "finish", "deliver"
- Project-specific: "sprint", "milestone", "deliverable", "roadmap"
- Specific outcomes: "v1.0", "MVP", "beta launch"
- Meeting notes with action items and next steps
- Design docs with implementation plans

**Example:**
```
Title: "Payment Integration Architecture"
Content: "Ship by Q2. Use Stripe. Need fraud detection..."
-> 1-Projects/Payment-Integration/architecture.md
Reason: Clear deadline (Q2), specific deliverable
```

### Area (`2-Areas/<AreaName>/`)

Ongoing responsibilities without an end date.

**Indicators:**
- Ongoing responsibility: "manage", "maintain", "oversee", "monitor"
- Domain-specific: "team", "health", "finances", "marketing", "operations"
- No clear completion point
- Recurring activities: "weekly", "monthly", "ongoing"
- Standard operating procedures (SOPs), best practices, guidelines

**Example:**
```
Title: "Team Onboarding Checklist"
Content: "For all new hires: setup env, pair with senior..."
-> 2-Areas/Team-Management/onboarding.md
Reason: Ongoing responsibility, no completion point
```

### Resource (`3-Resources/<TopicName>/`)

Reference material for future use.

**Indicators:**
- Reference material: "reference", "guide", "tutorial", "example", "template"
- Curated lists: "tools", "links", "inspiration", "research"
- External content: articles, papers, documentation
- No immediate action required
- Future-oriented: "might use", "for later", "someday"

**Example:**
```
Title: "React Performance Patterns"
Content: "Memoization, lazy loading, code splitting examples..."
-> 3-Resources/React/performance.md
Reason: Reference material for future use
```

### Archive (`4-Archive/<Year>/`)

Completed or no longer relevant.

**Indicators:**
- Completion language: "completed", "finished", "done", "closed"
- Past tense: "launched", "shipped", "delivered"
- Old dates (>6 months ago if inferable)
- Explicitly marked as "archived" or "deprecated"
- No recent activity or updates

**Example:**
```
Title: "Q1 Launch Retrospective"
Content: "Launched March 15. Lessons learned..."
-> 4-Archive/2026/Projects/q1-retro.md
Reason: Completed project, past tense
```

---

## Folder Naming Conventions

### Path Patterns

| Category | Path | Example |
|----------|------|---------|
| Inbox | `0-Inbox/` | `0-Inbox/raw-notes.md` |
| Project | `1-Projects/<ProjectName>/` | `1-Projects/Payment-Integration/architecture.md` |
| Area | `2-Areas/<AreaName>/` | `2-Areas/Team-Management/onboarding.md` |
| Resource | `3-Resources/<TopicName>/` | `3-Resources/Design-Patterns/react-hooks.md` |
| Archive | `4-Archive/<Year>/<Category>/` | `4-Archive/2026/Projects/q1-retro.md` |

### Naming Rules

- Use Title-Case-With-Hyphens for folder names (e.g., `Payment-Integration`, not `payment integration`)
- Be specific but concise (e.g., `Marketing-Campaign`, not `Campaign`)
- Match existing folders when possible -- always check workspace structure first

---

## Workflow

### Step 1: Fetch Workspace Structure

Before classifying, get the existing folder hierarchy to avoid creating duplicates:

```bash
bisque workspace structure
```

Always prefer existing folders over creating new ones.

### Step 2: Read Document

```bash
bisque get <docId>
```

Read the title, content, and metadata to understand what the document is about.

### Step 3: Classify Using the Decision Tree

Apply the decision tree above. Match against the category indicators.

### Step 4: Move Document

```bash
bisque move <docId> --to "1-Projects/Payment-Integration/architecture.md"
```

### Step 5: Tag

```bash
bisque tag <docId> --tags "architecture,payments,backend"
```

---

## Edge Cases

### Multi-Topic Documents

A document that covers multiple projects (e.g., a meeting covering two projects):
- Place in the primary project (most content devoted to it)
- Link from other projects using `bisque link <docId> <relatedDocId>`

### Ambiguous Documents (Project vs. Area)

If a document could be either a Project or an Area:
- Prioritize Project over Area if the content has any deadline or milestone
- If still uncertain, ask the user: "Is this part of [Project]?" before moving

### Insufficient Content

Documents with minimal or empty content (e.g., "TODO" with no body):
- Leave in Inbox for manual review
- Do not guess when content is insufficient

---

## Critical Rules

1. **Never auto-create projects** -- only use existing project folders from workspace structure. If a document suggests a new project, ask the user first: "Sounds like a new project! Should I create [ProjectName]?"
2. **Fetch structure first** -- always run `bisque workspace structure` before organizing. Do not guess what folders exist.
3. **One document, one location** -- each document lives in one primary folder. Use linking for cross-references.
4. **Links over duplicates** -- use `bisque link` for documents relevant to multiple projects. Never duplicate a document.
5. **Inbox for uncertain** -- when in doubt, leave the document in Inbox. Do not guess.
