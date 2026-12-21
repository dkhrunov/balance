---
description: Analyst grills the task until requirements are settled
agent: analyst
model: lmstudio/google/gemma-4-31b-qat
subagent: false
---

Load the `grilling` and `domain-modeling` skills.

Task:

$ARGUMENTS

Stop and ask questions whenever a decision belongs to the user. Wait for answers. Do not invent missing requirements. Do not design implementation.

When grilling is complete and the user confirms shared understanding, write `docs/requirements/grilling/<kebab-id>.md` and tell the user to run `/architect` with that path.
