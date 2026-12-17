# ADR-0013: Atomic transfers

- **Status:** Accepted
- **Date:** 2026-11-02

A transfer money between two accounts must not look like spending, and a failure must not leave the money on one side only.

A transfer is not an expense. It is two linked transaction rows, out and in, sharing one group id, created in one PostgreSQL transaction. Neither leg has a category. Different currencies are rejected. There is no silent conversion.

## Considered Options

- One transfer row. Worse for a per-account ledger and for a derived balance.
- Two independent API calls. A failure can apply only one side.
- A transfer as an expense plus an income with no group. That corrupts spending totals and loses the link between the legs.

## Consequences

Both balances move together or not at all, and a transfer does not inflate expense totals. The API and the screen need a transfer case of their own, not a single-leg create.
