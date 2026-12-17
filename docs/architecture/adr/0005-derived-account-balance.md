# ADR-0005: Derived account balance

- **Status:** Superseded by ADR-0015
- **Date:** 2026-11-02

An account balance has to agree with its operations. A stored "current balance" as the source of truth drifts under concurrent edits, transfers, and soft delete.

The balance is derived from the opening balance plus the account's ledger. There is no separate current-balance column that the application treats as truth.

## Considered Options

- A stored balance column maintained by database triggers. Faster to read, and easier to drift away from the rules under concurrent updates.
- An event-sourced projection. More machinery than this product needs.

## Consequences

The ledger stays authoritative, which makes audit and corrections simpler. Reading the balance on every request costs a computation that grows with the ledger.

ADR-0015 replaces this decision: the same formula is cached on the account and updated in the mutation's database transaction. The code still derives the balance; the cache is not built yet.
