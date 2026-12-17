---
id: cross.idempotency
status: active
applies: [web, server, dto]
implementation: partial
verified_at: 2026-11-07
---

# Idempotency and concurrency

## Problem Statement

Two people edit the same financial space, and the network repeats requests. A second copy of a save must not post twice, and a later save must not silently replace a change the sender has not seen.

## Solution

Every mutation carries a client `operationId` and is applied once. A change to a mutable entity carries the `version` the client read, and a mismatch is a conflict the client must reload. Shared financial records are withdrawn with a tombstone rather than deleted.

## User Stories

1. As a member of the financial space, I want a save I retry to apply once and return the same result, so that a repeated request is not a second operation and is not a "duplicate" error.
2. As a member of the financial space, I want an edit to be checked against the version I read, so that I am changing the record I think I am changing.
3. As a member of the financial space, I want a stale edit to be refused, so that my save does not overwrite a change I have not seen.
4. As a member of the financial space, I want that refusal to tell me the record changed, so that I can load it again and decide.
5. As a member of the financial space, I want a successful edit to move the version forward by one, so that the next edit has a new expected version.
6. As a member of the financial space, I want a withdrawn account, category, or operation to remain as a tombstone, so that other sessions can see that it was removed and balances stay explainable.
7. As a member of the financial space, I want the order of concurrent edits decided by the server's version, so that my computer's clock cannot win a race.

## Implementation Decisions

- Every API mutation is idempotent on a client `operationId`. A repeat applies once, returns the first result, writes nothing the second time, and is not a duplicate error.
- Mutable entities use optimistic concurrency on `version`, not on `updatedAt`.
- The client sends `expectedVersion` equal to the `version` it read. The server applies the change only on a match and increments `version` by one. Example: read `12`, send `12`, the stored version becomes `13`. A different current version is `409` with a `*_VERSION_CONFLICT` code and a body `{ code, message, details }`. The client reloads the entity. There is no silent overwrite.
- Financial entities are not last-write-wins.
- Shared financial entities use a soft-delete tombstone (`deletedAt`), not a hard delete.
- Records store `createdAt`, `updatedAt`, and `deletedAt`.
- Concurrent writes are ordered by the server `version`, not by the client clock.
- The database uses optimistic locking. Atomic aggregates use a database transaction and row locks where needed. There is no global lock without a strong reason.
- Mutation logs may include `operationId`, `userId`, `entityId`, the operation type, and the error code. They do not include passwords, secrets, or full financial payloads.
- Contract: an entity `version` is a `number`. A mutation `operationId` is a `string`, once the request contract includes it.

## Testing Decisions

A good test is two outcomes a member can see: the same `operationId` returns one result and one row, and a write with a stale `version` returns a conflict code and leaves the stored row unchanged. The next successful write stores the previous version plus one. Prior art is the version checks already covered by the account, category, and transaction API tests. `operationId` replay tests belong with those mutations when the field exists.

## Out of Scope

- Last-write-wins for financial records.
- Using `updatedAt` as the concurrency token.
- Hard-deleting shared financial entities.

## Further Notes

`operationId` is not on the API yet, so create and delete can still be applied twice. `version` conflicts are already enforced for the entities that carry `version`.

## Links

- ADR-0008, ADR-0009, ADR-0010
- [`transactions.md`](./transactions.md)
