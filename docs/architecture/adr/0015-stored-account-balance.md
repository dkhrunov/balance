# ADR-0015: Stored account balance

- **Status:** Proposed
- **Date:** 2026-11-23

ADR-0005 derives the balance on every read. In practice the web downloads an account's whole ledger to do that itself: unselected accounts show only the opening balance, history cannot be paged, a space-wide summary cannot be built without the ledger on the client, and the funds check reads the ledger outside the write, so two concurrent expenses can both pass.

`accounts.balance` becomes a stored cache of the same formula. The ledger stays the source of truth. Each ledger mutation updates the cache in the same PostgreSQL transaction, with an atomic conditional update for the funds check, and a transfer locks both accounts in id order. A scheduled reconciliation compares the cache with the ledger and repairs it. Period totals are SQL aggregates on the server.

## Considered Options

- Derive on every read (ADR-0005), including one sum per read on the server. The result stays correct and linear in the ledger, and the funds check stays racy without a separate lock. Superseded.
- A periodic snapshot plus a delta of later operations. A delta on the operation date breaks on backdated operations and on soft delete. A delta on write and delete times works, and still reads a tail on every request. More moving parts than a stored balance for the same or a worse read. The schedule stays, only for reconciliation.
- Database triggers. The same semantics, outside the application and harder to test, against ADR-0011.
- An event-sourced projection. More than this product needs.

## Consequences

Any account's balance is a single-row read, history can be paged, and the funds check is atomic under concurrent writes. Each mutation writes the operation and the account, and holds the account row for the database transaction. A balance edited outside the application can drift until reconciliation. A balance on a past date is not stored; it would be the current balance minus operations after that date.

This decision supersedes ADR-0005. The ledger remains the source of truth, and the cache is not in the code yet.
