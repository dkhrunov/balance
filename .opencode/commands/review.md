---
description: Read-only review of the current implementation
agent: reviewer
model: lmstudio/qwen/qwen3.8-27b
subagent: false
---

Load `code-review`.

Fixed point or extra scope:

$ARGUMENTS

If no fixed point is given, review the merge-base with the main branch plus uncommitted changes.

You are read-only. Do not edit files. Run Standards, then Spec, in this session.

Return REVIEW_STATUS. If changes are requested, tell the user to run `/fix`.
