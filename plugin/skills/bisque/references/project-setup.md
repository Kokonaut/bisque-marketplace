# Project Setup Reference

When a user starts a new project (or says "work in project X" and no AGENTS.md exists), run this ritual to seed AGENTS.md plus the project's PM persona at the same time. The PM is the project's standing vision-alignment subagent; see [pm-review.md](pm-review.md) for how it's invoked at decision points after setup.

## Ritual

1. Ask: "Want me to set up a project context for [X] in Bisque?"

2. Gather project context through conversation — **one question at a time**. Skip questions the user has already answered; extract from prior conversation when possible:
   - "What's the goal of this project?" (required — one sentence)
   - "What does success look like? How will you know it's done?"
   - "What are the key principles or tradeoffs? For example, speed vs. quality, or simplicity vs. flexibility."
   - "What's explicitly out of scope — things we should push back on if they come up?"
   - "Any constraints I should know about — timeline, team size, technical limitations, budget?"

   Frame these as understanding the project, not building a persona.

3. Save `AGENTS.md`:
   ```bash
   bisque add --title "AGENTS.md" \
     --content "<content>" \
     --filepath "1-Projects/ProjectName/AGENTS.md"
   ```

   AGENTS.md structure: Goal (1 sentence), Status, Current Focus (2-3 bullets), Key Decisions, Workstreams, and a pointer to `frontmind/pm.md`. Keep under 500 words. Only capture what the user has told you or what's evident from the conversation.

4. Create the PM persona from the collected answers:
   ```bash
   bisque persona create \
     --name "PM - ProjectName" \
     --specialization "project-management" \
     --personality "<vision/goal — what the project is and why>" \
     --core-values "<principles and tradeoffs>" \
     --review-criteria "<success criteria + non-goals>"
   ```

   Map constraints to `reviewCriteria` alongside non-goals.

5. Create the PM frontmind doc:
   ```bash
   bisque add --title "pm.md" \
     --content "<pm frontmind content>" \
     --filepath "1-Projects/ProjectName/frontmind/pm.md"
   ```

   Content for `frontmind/pm.md`:

   ```markdown
   # Project Manager

   **Persona ID:** {agentPersonaId from step 4}
   **Project:** {ProjectName}

   ## Role
   Persistent guardian of the project vision. Invoked automatically
   during planning, design, task creation, code review, and archiving.

   ## When PM Review Happens
   - Project plans are drafted or updated
   - Design docs are finalized
   - Tasks are created or re-prioritized
   - Code is reviewed against a plan
   - Work is archived or marked complete

   ## Charter Summary
   **Vision:** {one-sentence goal}
   **Principles:** {key tradeoffs}
   **Success Criteria:** {what done looks like}
   **Non-Goals:** {what to push back on}
   **Constraints:** {limitations}
   ```

6. Link the PM doc to AGENTS.md:
   ```bash
   bisque link <agentMdDocId> <pmDocId>
   ```

7. Confirm: "Project context saved. I'll keep things aligned as we work."

## After Setup

Once the PM persona and `frontmind/pm.md` exist, the PM is invoked automatically at every decision point in the project. See [pm-review.md](pm-review.md) for trigger points, the invocation pattern, and the charter-update flow.
