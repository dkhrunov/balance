# Balance factory (OpenCode + LM Studio)

Sequential pipeline. One stage, one model, one session. Do not launch subagents.

```text
Describe the task
  -> /analyst     Gemma 4 31B QAT     questions allowed
  -> /architect    Gemma 4 31B QAT     spec + tickets, questions allowed
  -> /implement    Qwen 3.8 27B        code, Carbon MCP
  -> /review       Qwen 3.8 27B        read-only
  -> /fix          Qwen 3.8 27B        only if REVIEW_STATUS: CHANGES_REQUESTED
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
- Reviewer never edits. Findings go back to `/fix`.
- Developer may use Carbon MCP and the `carbon-builder` skill before writing Carbon UI.
- Keep Code Mode enabled. If `execute` is denied, OpenCode Desktop sends raw browser tools to LM Studio. `browser_tabs_list` has no `parameters.properties`, and LM Studio rejects the whole request.

## LM Studio

Developer → Server Settings:

- Just-in-Time Model Loading: ON
- Only Keep Last JIT Loaded Model: ON
- Auto unload unused JIT loaded models, Max idle TTL: 10–15 min

Do not preload models with `lms load` for this factory. Manual loads bypass JIT eviction.

Start the local server on `http://127.0.0.1:1234` before opening OpenCode.

Expected model IDs after download:

- `lmstudio/google/gemma-4-31b-qat`
- `lmstudio/qwen/qwen3.8-27b`

If `/models` shows a different ID, update the matching agent and command `model` fields.

## Carbon MCP

Server: `https://mcp.carbondesignsystem.com/mcp`

On first use, run `/mcps`, select `carbon-mcp`, and sign in with IBMid. Do not paste tokens into the repo.
