# Balance factory (Grok Build)

Sequential pipeline. One stage at a time. Analyst questions stay interactive.

```text
Describe the task
  -> /analyst      grill, ask questions, write docs/requirements/grilling/
  -> /architect    spec + tickets, ask when a decision is missing
  -> /developer    code, TDD, Carbon MCP
  -> /reviewer     read-only review
  -> /developer    only if REVIEW_STATUS: CHANGES_REQUESTED
  -> /reviewer     again until PASS
```

`/reviewer` is the project subagent. The built-in `/review` skill is a different command.

## Why this shape

- Analyst and architect must be able to stop and ask. Keep those stages in the foreground.
- Reviewer uses `readonly: true`, so findings go back to developer.
- Skills already live in `.agents/skills/`. Agents load them by ID.

## Skill overrides

- `grilling`: look up repository facts yourself. Do not dispatch a subagent.
- `to-spec` / `to-tickets`: ask the user and wait.
- `implement` / `implement-spec`: implement tickets yourself, one at a time. Do not spawn implementer, merger, or exploration subagents. Do not run `code-review` yourself.
- `code-review`: run the Standards axis, then the Spec axis, in this same session. Do not spawn parallel review subagents. Do not edit files.

## Stage gates

- No spec: do not code. Run `/analyst`, then `/architect`.
- Reviewer never edits. Findings go back to `/developer`.
- Developer may use Carbon MCP and the `carbon-builder` skill before writing Carbon UI.

## Carbon MCP

Server: `https://mcp.carbondesignsystem.com/mcp`

If Carbon MCP needs authentication, sign in from Grok Build MCP settings. Do not paste tokens into the repo.
