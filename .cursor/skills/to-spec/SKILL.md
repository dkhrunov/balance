---
name: to-spec
description: "Turn the current conversation into a spec in docs/requirements: no interview, just synthesis of what you've already discussed."
disable-model-invocation: true
---

This skill takes the current conversation context and codebase understanding and produces a spec. Do NOT interview the user; just synthesize what you already know.

Do not invent a decision that was not made in the conversation.

One file per capability, in `docs/requirements/`, with no nested folders. Write it from [SPEC-FORMAT.md](./SPEC-FORMAT.md), set `implementation: none`, and update the index in `docs/requirements/README.md`.

Use terms from `GLOSSARY.md`. If a settled term is missing there, add it by following `domain-modeling`. Do not open a new interview. If a decision passes the ADR bar in `domain-modeling`, offer to record it with `ADR-FORMAT.md`. Do not decide the ADR here.

## Process

1. Explore the repo to understand the current state of the codebase, if you haven't already. Use the project's domain glossary vocabulary throughout the spec, and respect any ADRs in the area you're touching.

2. Sketch out the seams at which you're going to test the feature. Existing seams should be preferred to new ones. Use the highest seam possible. If new seams are needed, propose them at the highest point you can. The fewer seams across the codebase, the better - the ideal number is one.

   Check with the user that these seams match their expectations.

3. Write the spec file, following the specified format in [SPEC-FORMAT.md](./SPEC-FORMAT.md).

This list of user stories should be extremely extensive and cover all aspects of the feature that were already decided. Do not add a story that was not in the conversation.

Do NOT include specific file paths or code snippets. They may end up being outdated very quickly.

Exception: if a prototype produced a snippet that encodes a decision more precisely than prose can (state machine, reducer, schema, type shape), inline it within the relevant decision and note briefly that it came from a prototype. Trim to the decision-rich parts, not a working demo, just the important bits.
