---
id: domain.account-balance
status: draft
applies: [web, server, dto]
implementation: none
---

# Account balance

## Problem Statement

The current balance of every account has to be trustworthy without downloading that account's whole history. A check that reads the history and then writes the operation lets two simultaneous expenses both pass and drive the account negative.

## Solution

The server stores each account's balance as a cache of the ledger formula and updates that cache in the same database transaction as the operation. The ledger remains the source of truth. The web reads the balance it is given and no longer derives it.

## User Stories

1. As a member of the financial space, I want every account to show its current balance, so that I do not have to open an account to know what it holds.
2. As a member of the financial space, I want that balance to include the opening amount, income, and transfers in, and to subtract expenses and transfers out, so that it matches the operations that are still in effect.
3. As a member of the financial space, I want a withdrawn operation to stop affecting the balance, so that a deleted expense or transfer does not linger in the total.
4. As a member of the financial space, I want a correction to move the balance from the old amount to the new amount together, so that a failed correction does not leave the balance half-updated.
5. As a member of the financial space, I want an expense or an outgoing transfer to be refused when the balance cannot cover it, so that two of us cannot both spend the same money.
6. As a member of the financial space, I want a refused operation to change nothing, so that a failed spend does not leave a partial ledger or a partial balance.
7. As a member of the financial space, I want the screen to warn me before I submit an expense the shown balance cannot cover, so that I can fix the amount before sending it.
8. As a member of the financial space, I want the server's decision to win over that warning, so that a balance someone else just changed is the one that counts.
9. As a member of the financial space, I want the balances I see to update from the save itself, so that I do not reload the whole history to see the new total.
10. As a member of the financial space, I want an account's history in pages, so that a long ledger does not have to load before the balance is known.
11. As a member of the financial space, I want renaming an account to succeed even while someone else is posting to it, so that an operation does not block a rename with a false conflict.
12. As a member of the financial space, I want a withdrawn account to keep its last balance and to drop out of totals, so that closing an account does not zero it and does not add it into what we still hold.
13. As a member of the financial space, I want a repeated save of the same operation to move the balance only once, so that a retry does not subtract the amount twice.
14. As a member of the financial space, I want a transfer to take from one account and add to the other together, so that the money cannot disappear on one side only.
15. As an operator of the deployment, I want a scheduled check to compare each stored balance with the ledger and repair a mismatch, so that a balance edited outside the application does not stay wrong.

## Implementation Decisions

- Balance = `initialBalance` + `INCOME` + `TRANSFER_IN` − `EXPENSE` − `TRANSFER_OUT` over the account's non-deleted operations, in the account's currency. Every operation on the account counts, including an instant already stored in the future. A new operation whose `transactionDate` is more than 60 seconds ahead of the server clock is refused.
- The ledger is the source of truth. `accounts.balance` is a stored cache of that formula.
- The cache changes only in the same database transaction as the ledger mutation:
  - creating income or an expense applies `±amount` on that account;
  - a transfer subtracts on the source and adds on the destination, locking both accounts in `id` order;
  - soft-deleting an operation applies the reverse delta, and a transfer reverses both legs;
  - a correction applies the reverse delta of the original and the delta of the replacement in one database transaction.
- An expense and a `TRANSFER_OUT` are applied only when `balance >= amount` at write time, under the row lock. Otherwise the result is `TRANSACTION_INSUFFICIENT_FUNDS` and neither the ledger nor the cache changes.
- Soft-deleting an account does not zero `balance`. A withdrawn account is excluded from totals.
- Replaying a mutation with the same `operationId`, once that field exists, does not apply the delta again.
- Reconciliation recomputes the derived balance for each account and compares it with `balance`. A mismatch is logged (`accountId`, stored, derived) and corrected to the derived value. A match is not logged. The schedule is external (deployment cron, a maintenance window). Reconciliation locks the account row for the compare and the write; a concurrent mutation waits.
- Contract: `@balance/dto/accounts` adds `Account.balance` as a decimal string in `Account.currency`. Create, transfer, correction, and delete responses include `accountBalances`: `{ accountId, balance, currency }[]` for the accounts they touched.
- Tiles and the overview read `Account.balance`. The web does not derive the balance. After a mutation it applies `accountBalances` from the response to the account cache and does not reload the ledger for the total.
- History of the selected account loads by cursor, with further pages on demand. The client no longer fetches every transaction to compute a sum.
- The expense form may warn from `Account.balance` before submit. The server decides.
- A migration adds `accounts.balance NUMERIC(20,2) NOT NULL` and fills it from the current ledger in the same migration.
- The funds check that reads the ledger outside the write transaction is replaced by a conditional update of `accounts` in the write transaction.
- `GET /accounts` and `GET /accounts/:id` return `balance`.

## Testing Decisions

Tests treat the balance as an observable result of a mutation. They cover the formula, a refused overspend that leaves both ledger and cache unchanged, a transfer that moves both accounts or neither, a correction that commits both deltas or neither, a rename that still succeeds after another member posts, and a replay that does not apply twice. Reconciliation is tested as: mismatch logged and repaired, match silent. Prior art is the transaction and account API tests, extended to assert returned balances rather than a client-side sum.

## Out of Scope

- A balance on an arbitrary past date, and a history of balances.
- Currency conversion and one balance in a single currency.
- Refusing a negative balance when income or an incoming transfer is deleted. That behavior does not change.

## Further Notes

Nothing in this spec is built yet. Until it is, the web derives the selected account's balance from its full history, and other tiles show the opening balance.

## Links

- ADR-0005, ADR-0015, ADR-0016
- [`accounts.md`](./accounts.md), [`transactions.md`](./transactions.md), [`analytics.md`](./analytics.md)
- [`idempotency-concurrency.md`](./idempotency-concurrency.md)
