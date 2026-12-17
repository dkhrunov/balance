---
id: domain.transactions
status: active
applies: [web, server, dto]
implementation: partial
verified_at: 2026-12-14
---

# Transactions

## Problem Statement

The financial space records the income, the expenses, and the transfers between accounts. People need to enter them, find them, see who created them, and correct a mistake without silently rewriting history or leaving a transfer half-applied.

## Solution

A member records income and expenses on one account, and transfers between two accounts in the same currency. The list shows the author. A correction withdraws the original and creates a replacement together. A date cannot be in the future. An expense or an outgoing transfer that the balance cannot cover is refused.

## User Stories

1. As a member of the financial space, I want to record income on an account, so that money coming in increases what that account holds.
2. As a member of the financial space, I want to record an expense on an account, so that money going out decreases what that account holds.
3. As a member of the financial space, I want to give income or an expense a category of the same kind, so that salary is not filed as an expense and food is not filed as income.
4. As a member of the financial space, I want to add an optional note of up to 64 characters, so that I can remember what the operation was.
5. As a member of the financial space, I want the amount to be greater than zero and in the account's currency, so that a zero, a negative, or a foreign amount is not an operation.
6. As a member of the financial space, I want an operation on a withdrawn account or a withdrawn category to be refused, so that we cannot post to something we have closed.
7. As a member of the financial space, I want to move money between two accounts in the same currency, so that a transfer is neither income nor an expense and does not change how much we hold in that currency.
8. As a member of the financial space, I want a transfer to a different currency to be refused, so that the financial space never invents an exchange rate.
9. As a member of the financial space, I want a transfer to succeed on both accounts or on neither, so that money cannot leave one account and fail to arrive.
10. As a member of the financial space, I want a transfer to have no income or expense category, so that it is not counted as spending or earnings.
11. As a member of the financial space, I want an expense or an outgoing transfer to be refused when the account cannot cover it, so that two spends cannot both take the same money.
12. As a member of the financial space, I want the date of an operation to be the day it happened, not the moment I typed it, so that backdating stays honest.
13. As a member of the financial space, I want a future date to be refused, so that I cannot post income, an expense, or a transfer ahead of today in the space's timezone.
14. As a member of the financial space, I want any past date to be allowed, so that I can record something I forgot.
15. As a member of the financial space, I want the calendar to offer no day after today in the space's timezone, so that the last day I can pick is the same day the server will accept.
16. As a member of the financial space, I want to see the operations of the account I selected, so that I am looking at one place's history.
17. As a member of the financial space, I want to narrow that list by kind, so that I can look at income, expenses, or transfers on their own.
18. As a member of the financial space, I want to search the operations of the selected account, so that I can find one row in a long history without downloading the whole history first.
19. As a member of the financial space, I want that search to run on the server, together with the page, so that a later page is a page of matches and not a filter of a full download.
20. As a member of the financial space, I want each row to show the date, the kind, the category or transfer, the note, the amount, and who created it, so that the list answers who did what.
21. As a member of the financial space, I want the list to start with everyone's operations on the account, so that the shared financial space is the default.
22. As a member of the financial space, I want to limit that list to my own operations or to chosen authors, so that I can see what I entered or what someone else entered on the same account.
23. As a member of the financial space, I want to correct an income, an expense, or a transfer as one action, so that a mistake is replaced without me deleting and recreating it by hand.
24. As a member of the financial space, I want a correction to withdraw the original and create a new record, so that the history of the mistake is not painted over.
25. As a member of the financial space, I want a failed correction to leave the original in place, so that a conflict, a bad date, or a lack of funds does not delete the operation I still need.
26. As a member of the financial space, I want the amount of the operation I am correcting to count as available while the correction is checked, so that replacing an expense with a similar one is not refused for lack of funds.
27. As a member of the financial space, I want both legs of a transfer to be corrected together, so that the two accounts stay paired.
28. As a member of the financial space, I want to withdraw an operation, so that a wrong entry stops affecting the balance.
29. As a member of the financial space, I want an empty history to tell me there is nothing yet, so that a new account does not look broken.
30. As a member of the financial space, I want a failed load or save to be visible, and a version conflict to ask me to refresh, so that I do not overwrite someone else's change.
31. As a member of the financial space, I want amounts entered as decimal money, so that what I type is what is stored.

## Implementation Decisions

- Income and expense carry `accountId`, `categoryId`, money, `transactionDate`, an optional `description` of at most 64 characters, `createdBy`, timestamps, and `version`. The amount is strictly greater than zero. The operation's currency matches the account. The category kind matches the operation: income only `INCOME`, expense only `EXPENSE`. The account and the category must be active.
- A transfer is two linked rows (`TRANSFER_OUT` / `TRANSFER_IN`) with one `transferGroupId`, written in one PostgreSQL transaction. `categoryId` is null. Different currencies on the two legs are rejected, with no hidden conversion.
- Correction is preferred to a silent in-place edit of critical fields. The web sends one correction request: `POST /transactions/:id/correction` for an income or expense, and `POST /transactions/transfers/:id/correction` for a transfer. It does not send a separate delete and create. The server soft-deletes the original and creates the replacement in one database transaction, with the original's `expectedVersion`. The replacement has a new id. Both legs of a transfer are corrected. Any failure — version conflict, validation, date, or insufficient funds — rolls the whole correction back and leaves the original. The funds check treats the amount of the operation being corrected as available.
- Timestamps (`createdAt`, `updatedAt`, `deletedAt`) are ISO-8601 UTC. `transactionDate` is a calendar date, not the time of the database write.
- `transactionDate` is not after today. Today is the server's current date in the application timezone (`APP_TIMEZONE`, one IANA zone for the space). A missing or invalid zone prevents the server from starting. A later date on income, expense, or transfer is `400` `TRANSACTION_FUTURE_DATE` and writes nothing. Past dates are unlimited. The date control's last selectable day is that same today, not the browser's local date.
- Ordering of concurrent writes uses the server `version`, not the client clock.
- The list is the selected account, cursor-paginated. The server applies kind, author, and text search before it cuts the page. Search matches the fields shown on the row: date, kind, category name, note, amount, and author. The default author filter is everyone on the account (`all`). The member can limit it to themselves (`me`) or to chosen authors (`users`). `createdBy` stays on every row.
- Contract: `@balance/dto/transactions`.
- Create and delete are meant to be idempotent, and the funds check is meant to use the balance rules in [`account-balance.md`](./account-balance.md). Until that lands, the server still checks funds from the derived ledger.

## Testing Decisions

Tests assert the operation a member would observe: an income posts, a cross-currency transfer does not, a future date does not, a correction either replaces the original or leaves it, and a conflict returns a version error without a second row. Prior art is the transactions API tests. They cover the atomic transfer and the single correction request, not the SQL text.

## Out of Scope

- Hidden foreign exchange on a transfer.
- Editing the amount or the kind in place.
- A client-side search over a full download of the account's history.

## Further Notes

Create and delete are not idempotent yet: the server has no `operationId`. The funds check reads the ledger outside the write transaction, so two concurrent expenses can both pass. The stored balance in [`account-balance.md`](./account-balance.md) is the intended fix. The date control still uses the browser's local today. The web still loads the selected account's full history and filters it in the browser, including search; server search arrives with cursor paging. The author filter (`all` / `me` / `users`) is already on `GET /transactions` and is not called by the web.

## Links

- ADR-0010, ADR-0013
- [`categories.md`](./categories.md)
- [`idempotency-concurrency.md`](./idempotency-concurrency.md)
