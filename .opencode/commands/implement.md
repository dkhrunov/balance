---
description: Implement the approved spec and tickets
agent: developer
model: lmstudio/qwen/qwen3.8-27b
subagent: false
---

Load `implement-spec` and `tdd`.

Scope:

$ARGUMENTS

If there is no approved spec, stop and tell the user to run `/analyst` then `/architect`.

Implement sequentially in this session. Do not launch subagents. Do not run code review.

For Carbon UI, use Carbon MCP before writing component code.

When done, report changed files and verification, then tell the user to run `/review`.
