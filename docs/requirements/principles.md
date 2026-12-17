---
id: product.principles
status: active
applies: [web, server, dto]
implementation: partial
verified_at: 2026-11-07
---

# Principles

## Problem Statement

A shared financial space fails if the screen, the API, and the database disagree about money, about who changed what, or about which copy of the data is real.

## Solution

The server is the only source of financial state. Money is never a floating-point number. Changes are idempotent and versioned. The interface updates from the member's action, uses the shared contract, and does not invent a second design system or a second ledger.

## User Stories

1. As a member of the financial space, I want the server to be the only source of our financial state, so that my browser is not a second ledger.
2. As a member of the financial space, I want a failed save to leave the financial space unchanged and to tell me, so that I do not treat a rejected entry as kept.
3. As a member of the financial space, I want the screen to update as soon as I commit a change, and to roll back if the server rejects it, so that I am not left guessing whether it stuck.
4. As a member of the financial space, I want loading to occupy the same space as the finished content, so that the page does not jump when data arrives.
5. As a member of the financial space, I want my language and theme saved with me, so that the next session starts the way I left it.
6. As a member of the financial space, I want financial changes to stay auditable, so that we can see what happened and not only the latest value.
7. As a member of the financial space, I want a retried save to apply once, so that a repeated request does not double an operation.
8. As a member of the financial space, I want two simultaneous edits of the same record to conflict visibly, so that the later save does not silently win.

## Implementation Decisions

- Online desktop application, desktop-first (Carbon `lg+`).
- API contract-first, feature by feature: shared DTO, then backend, then frontend. The web and the server share one type-safe contract.
- Domain-driven, without extra ceremony. Modules follow the feature.
- No floating-point money.
- Mutations are idempotent (`operationId`). Concurrently mutable entities use optimistic concurrency (`version`).
- The server is the only source of system state.
- Financial operations must be convenient to audit.
- Language and theme are persisted user preferences.
- Do not introduce event sourcing without an explicit need. Prefer PostgreSQL state plus an audit or change log.
- Domain events only where they actually help. Do not turn CRUD into event sourcing.
- Optimistic UI: on create or update, reflect the member's action immediately, then roll back and show the error if the server rejects it.
- Loading uses a skeleton that matches the final geometry, so content does not shift the layout.
- Do not cache financial data without a clear invalidation strategy. PostgreSQL remains the source of truth, not a cache store.

## Testing Decisions

A good test checks the external outcome of a principle: one applied retry, a version conflict, a decimal amount that survives a round trip, or an error the client can show. It does not pin private structure. Domain, use case, and API behavior are written test-first. Markup is tested only when it contains logic.

## Out of Scope

- Redis, queues, or WebSocket added "for later" without a concrete need.

## Further Notes

Optimistic UI is not in the web client yet: mutations wait for the server response. `operationId` is not yet carried through the API.

## Links

- ADR-0003, ADR-0004, ADR-0008, ADR-0011, ADR-0012, ADR-0014
