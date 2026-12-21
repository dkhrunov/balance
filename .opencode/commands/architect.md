---
description: Write the spec and tickets from grilled requirements
agent: architect
model: lmstudio/google/gemma-4-31b-qat
subagent: false
---

Load `to-spec` and `to-tickets`.

Grilling input:

$ARGUMENTS

If the argument is empty, find the latest file in `docs/requirements/grilling/`. If none exists, stop and tell the user to run `/analyst`.

Ask the user to confirm test seams and the ticket breakdown. Wait for answers.

When the spec and tickets are approved, tell the user to run `/implement`.
