# Balance factory

Sequential pipeline. One stage, one model, one session. Do not launch subagents.

```text
Describe the task
  -> /analyst     clarify requirements
  -> /architect   write the spec and tickets
  -> /implement   implement against the spec
  -> /review      review without editing
  -> /fix         only if REVIEW_STATUS: CHANGES_REQUESTED
  -> /review       again until PASS
```

## Why commands, not background subagents

OpenCode subagents always run in the background. Two stages at once would make LM Studio JIT-switch models. A background analyst agent also cannot reliably stop and wait for your answers.

Slash commands keep the work in the current session, switch the agent, and switch the model.

Selecting a primary agent in the UI does **not** change the session model. Always enter a stage with its command.

## Skills

Project skills live in `.agents/skills/`. Load them with the `skill` tool.

Factory overrides for skills that ask for parallel or background subagents:

- `grilling`: look up repository facts yourself. Do not dispatch a subagent.
- `to-spec` / `to-tickets`: ask the user in this session and wait.
- `implement` / `implement-spec`: implement tickets yourself, one at a time. Do not spawn implementer, merger, or exploration subagents. Do not run `code-review` yourself.
- `code-review`: run the Standards axis, then the Spec axis, in this same session. Do not spawn parallel review subagents. Do not edit files.

## Stage gates

- No spec: do not code. Run `/analyst`, then `/architect`.
- `/analyst` summarizes confirmed requirements in the current session. Run `/architect` in that session, or pass the summary as an argument in a new session.
- Reviewer never edits. Findings go back to `/fix`.
- Developer may use Carbon MCP and the `carbon-builder` skill before writing Carbon UI.
- Keep Code Mode enabled for MCP tools.
