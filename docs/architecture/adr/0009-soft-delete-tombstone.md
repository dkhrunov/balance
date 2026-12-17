# ADR-0009: Soft-delete tombstone

- **Status:** Accepted
- **Date:** 2026-11-02

The financial space is visible to several people at once. Physically deleting a row hides the deletion from other sessions and breaks the history the balances depend on.

Shared financial entities are withdrawn by setting `deletedAt`, a tombstone, instead of being removed. Lists and balances honor that tombstone. This is for multi-user consistency, not for a local queue.

## Considered Options

- Hard delete. Other people never see the removal, references break, and amounts disappear.
- A delete event log with no tombstone on the entity. Current queries get harder for the same fact.

## Consequences

A removal is observable and the ledger stays consistent. Active lists are a filter on `deletedAt`. Tables grow, and no retention or purge policy is decided yet.
