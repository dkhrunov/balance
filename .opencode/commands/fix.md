---
description: Developer fixes review findings without changing the spec
agent: developer
model: openai/gpt-6-luna#medium
subagent: false
---

The reviewer returned findings. Fix only those issues. Preserve the approved specification.

Findings or extra notes:

$ARGUMENTS

If the findings are not in this message, read the latest review output in the conversation.

Do not launch subagents. Do not run a new review yourself. When the fixes are done, tell the user to run `/review` again.
