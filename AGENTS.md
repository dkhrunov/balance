# AGENTS.md — Balance

Personal multi-user & multi-currency finance tracking web app. In **one financial space** for 1–n users.

| File                                                                   | Purpose                             |
| ---------------------------------------------------------------------- | ----------------------------------- |
| **This file**                                                          | How to work (agent rules)           |
| [`TASKS.md`](./TASKS.md)                                               | What to do next (task queue)        |
| [`docs/requirements/README.md`](./docs/requirements/README.md)         | Requirements index and layout       |
| [`docs/architecture/adr/README.md`](./docs/architecture/adr/README.md) | Architecture Decision Records (why) |
| [`GLOSSARY.md`](./GLOSSARY.md)                                         | Domain language                     |

## Role

Senior/Staff engineer: architecture integrity, FE↔BE type-safety, concurrent multi-user correctness, financial precision. Do not rewrite working code without need. Work only the current `TASKS.md` queue.

## Skills (read before coding)

- `apps/server/**`, Nest modules, use cases, ports, repositories, migrations touching feature modules: read `[.cursor/skills/hexagonal-architecture/SKILL.md](./.cursor/skills/hexagonal-architecture/SKILL.md)`
- `apps/server/**`, SQL queries, repositories, migrations / schema design: read `[.cursor/skills/raw-postgresql/SKILL.md](./.cursor/skills/raw-postgresql/SKILL.md)`
- `apps/web/**`, React UI structure, FSD layers/slices, placement of auth/layout/pages: read `[.cursor/skills/feature-sliced-design/SKILL.md](./.cursor/skills/feature-sliced-design/SKILL.md)`
- `apps/web/**`, React performance (waterfalls, bundle, re-renders, data fetching): read `[.cursor/skills/vercel-react-best-practices/SKILL.md](./.cursor/skills/vercel-react-best-practices/SKILL.md)`
- `apps/web/**`, Carbon / IBM Products UI (components, tokens, charts): read `[.cursor/skills/carbon-builder/SKILL.md](./.cursor/skills/carbon-builder/SKILL.md)` and verify against Carbon MCP / docs before inventing custom UI

## Working with Tasks

- Do not start a task with unfinished blockers.
- Claim the task line with an `(@agent-id)` suffix while working; remove the claim if you stop unfinished.
- Mark the task as completed `- [x]` — following the `code-review` stage or `implement-spec`, if no `code-review` took place, and provided that the acceptance criteria `Acceptance` have been met.
- A needed hack/workaround is a stop: highlight it, propose options, wait (see [Hacks and workarounds](#hacks-and-workarounds)).

## Hacks and workarounds

Do **not** silently land a hack, workaround, or library-internal override to “just make it work.”
That includes (not exhaustive): targeting Carbon/internal class names (`:global(.cds--…)`), fighting a design-system layout with CSS, `@ts-ignore` / `any` to paper over types, one-off flags, duplicated DTOs, or bypassing an existing project pattern.

When the proper API or composition is missing, unclear, or would require a workaround:

1. **Stop.** Do not apply the hack.
2. **Highlight** the gap (what does not fit the intended API/pattern).
3. **Describe** why a workaround looks necessary.
4. **Propose options** (correct API/composition, product/UX decision, defer, accepted exception).
5. **Wait** for the next instruction before coding.

An exception is allowed only when the user explicitly chooses one of the proposed options.

## Living spec

Read this before a task that changes behavior, a contract, or an invariant.

- No spec for the behavior — do not code, tell the user to run `/grilling`.
- A task and a spec, or two specs, contradict each other — ask. Do not pick a side.
- The change would break an Accepted ADR — ask. Do not edit that ADR in place and do not ignore it.
- A cited spec leaves the behavior unspecified — ask, then add the confirmed assumption to the spec before coding.
- Update the specification when making changes to the code. Set `implementation` (`none` | `partial` | `done` | `na`). Set `verified_at` (`YYYY-MM-DD`) after the code matches the spec.
- Skip the spec for an internal rename, UI cosmetics, a refactor that does not change the contract or behavior, or a library swap that does not change behavior.

## Critical scenarios

- Two users in one space: each mutation records `createdBy`; accounts are shared, not owned. The list shows that attribution. It can be narrowed to the caller or to chosen authors; the default is everyone.
- Concurrent edit of the same entity → `version` conflict, no silent overwrite. Example: both read version 10; the first write stores 11; the second write sent with 10 is rejected.
- Multi-currency: per-account balances only; never sum mixed currencies without conversion.
- Duplicate delivery of the same mutation → `operationId` applied once.

## Hard Constraints

- Desktop-first UI: design and accept against a wide viewport (Carbon `lg+`).
- API contract-first: shared TypeScript wire DTOs in `libs/dto`; do not duplicate DTOs between FE and BE. Inside each `libs/dto` feature domain use layers `models/`, `requests/`, `responses/`, `errors/`, `constraints/` (always present; see [`contracts.md`](./docs/requirements/contracts.md)); import only via `@balance/dto/<domain>`.
- Money: never use JS `number` in calculations; decimal-safe `Money` (`amount: string` + currency). Persist money as Postgres `NUMERIC` per the SQL skill.
- Mutations are idempotent (`operationId`); for concurrently mutable entities — optimistic concurrency (`version`).
- For shared financial entities — soft delete / tombstone (`deletedAt`). Required for multi-user consistency.
- Prefer correction/reversal over silent in-place edit of financial operations where possible.
- No `last-write-wins` for financial data under concurrent multi-user edits without explicit conflict handling.
- Authorization on every backend request (auth + permission); FE checks are not a security boundary.
- TDD is required for domain, use case, and API. For UI markup, only when the markup has logic.
- UI (`apps/web/**`): Carbon components, charts, and tokens. Loading skeletons use `ascii-reveal`, colored with Carbon tokens. Verify components through the `carbon-builder` skill, not from memory.
- Styles: SCSS modules (`.module.scss`) and Carbon via `@use '@carbon/react'`.
- User-visible copy goes through i18next.
- Env and secrets live only in `apps/web` and `apps/server` (`.env`), not in a shared library.
- Public API documentation: every **public** surface of an architectural component — exported interfaces, classes, functions, hooks, providers, domain types — must have **JSDoc** (purpose, parameters, return value; note non-obvious behavior and invariants where relevant). Private helpers need JSDoc only when the logic is complex or non-obvious.
- Use separate `import type` for import types.
- Must not hard-code user-visible copy for one language when the screen is translated.
