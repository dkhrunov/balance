---
id: domain.transactions
status: active
applies: [web, server, dto]
implementation: partial
verified_at: 2026-12-26
---

# Transactions

## Problem Statement

The financial space records the income, the expenses, and the transfers between accounts. People need to enter them, find them, see who created them, and correct a mistake without silently rewriting history or leaving a transfer half-applied.

## Solution

A member records income and expenses on one account, and transfers between two accounts in the same currency. The list shows the author. A correction withdraws the original and creates a replacement together. A **Transaction date** is the moment the operation occupies, and an instant ahead of the server clock is refused. The list shows that moment as a calendar day in the device's timezone. An expense or an outgoing transfer that the balance cannot cover is refused.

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
12. As a member of the financial space, I want to choose the calendar day of an operation on this device, so that the day I pick is the day that has started where I am.
13. As a member of the financial space, I want every newly selected day to be stored as local midnight, so that the same rule applies to today and past days.
14. As a member of the financial space, I want a new operation to default to today's local midnight, so that I can save today's date without opening the calendar.
15. As a member of the financial space, I want an instant more than 60 seconds ahead of the server clock to be refused, so that income, an expense, or a transfer cannot be posted into the future.
16. As a member of the financial space, I want any past instant to be allowed, so that I can record something I forgot.
17. As a member of the financial space, I want the calendar to offer no day after today on this device, so that I cannot pick a day that has not started here.
18. As a member of the financial space, I want clearing the date to block submit immediately, and confirming a future or unreadable date to do the same, so that I can fix the date before sending.
19. As a member of the financial space, I want a date the server refuses to appear as the same form error as any other failed save, so that a server refusal uses the message I already know.
20. As a member of the financial space, I want the list to show the calendar day of the operation in this device's timezone, so that the day I read is the day on this device.
21. As a member of the financial space, I want the same operation allowed to show a different calendar day to someone in another timezone, so that each of us reads the shared list in our own zone.
22. As a member of the financial space, I want a correction to send every field, and to send the stored instant again when I did not change the date, so that an unchanged day keeps the moment it already had.
23. As a member of the financial space, I want both legs of a transfer to carry the same instant, so that one transfer sits at one point on the timeline.
24. As a member of the financial space, I want an operation already stored with a future instant to stay in the list, so that history already written is not rewritten.
25. As a member of the financial space, I want to see the operations of the account I selected, so that I am looking at one place's history.
26. As a member of the financial space, I want to narrow that list by kind, so that I can look at income, expenses, or transfers on their own.
27. As a member of the financial space, I want to search the operations of the selected account, so that I can find one row in a long history without downloading the whole history first.
28. As a member of the financial space, I want that search to run on the server, together with the page, so that a later page is a page of matches and not a filter of a full download.
29. As a member of the financial space, I want each row to show the date, the kind, the category or transfer, the note, the amount, and who created it, so that the list answers who did what.
30. As a member of the financial space, I want the list to start with everyone's operations on the account, so that the shared financial space is the default.
31. As a member of the financial space, I want to limit that list to my own operations or to chosen authors, so that I can see what I entered or what someone else entered on the same account.
32. As a member of the financial space, I want to correct an income, an expense, or a transfer as one action, so that a mistake is replaced without me deleting and recreating it by hand.
33. As a member of the financial space, I want a correction to withdraw the original and create a new record, so that the history of the mistake is not painted over.
34. As a member of the financial space, I want a failed correction to leave the original in place, so that a conflict, a bad date, or a lack of funds does not delete the operation I still need.
35. As a member of the financial space, I want the amount of the operation I am correcting to count as available while the correction is checked, so that replacing an expense with a similar one is not refused for lack of funds.
36. As a member of the financial space, I want both legs of a transfer to be corrected together, so that the two accounts stay paired.
37. As a member of the financial space, I want to withdraw an operation, so that a wrong entry stops affecting the balance.
38. As a member of the financial space, I want an empty history to tell me there is nothing yet, so that a new account does not look broken.
39. As a member of the financial space, I want a failed load or save to be visible, and a version conflict to ask me to refresh, so that I do not overwrite someone else's change.
40. As a member of the financial space, I want amounts entered as decimal money, so that what I type is what is stored.

## Implementation Decisions

- Income and expense carry `accountId`, `categoryId`, money, `transactionDate`, an optional `description` of at most 64 characters, `createdBy`, timestamps, and `version`. The amount is strictly greater than zero. The operation's currency matches the account. The category kind matches the operation: income only `INCOME`, expense only `EXPENSE`. The account and the category must be active.
- A transfer is two linked rows (`TRANSFER_OUT` / `TRANSFER_IN`) with one `transferGroupId`, written in one PostgreSQL transaction. `categoryId` is null. Different currencies on the two legs are rejected, with no hidden conversion.
- Correction is preferred to a silent in-place edit of critical fields. The client sends one correction request: `POST /transactions/:id/correction` for an income or expense, and `POST /transactions/transfers/:id/correction` for a transfer. It does not send a separate delete and create. The server soft-deletes the original and creates the replacement in one database transaction, with the original's `expectedVersion`. The replacement has a new id. Both legs of a transfer are corrected. Any failure — version conflict, validation, date, or insufficient funds — rolls the whole correction back and leaves the original. The funds check treats the amount of the operation being corrected as available.
- Timestamps (`createdAt`, `updatedAt`, `deletedAt`) and `transactionDate` are ISO-8601 UTC instants. `transactionDate` is the **Transaction date**: the moment the operation occupies, not the time of the database write. Both legs of a transfer carry the same instant. The column is `timestamptz`. A migration turns an existing calendar date `D` into `D` at midnight UTC.
- The client sends `transactionDate` with a `Z` suffix. The server also accepts a numeric offset and stores the instant in UTC. A string that is only a calendar day is rejected and writes nothing. Fractional seconds are accepted up to millisecond precision; extra fractional digits are accepted only when they are zero, so conversion to the server's `Date` does not silently change the instant. The response returns the stored instant with `Z`.
- On creation and when the date control confirms a different calendar day during correction, the form immediately stores midnight (`00:00:00.000`) of that day in the device timezone, converted to UTC. The default date on creation is today's local midnight. A direct API request may store any instant in the past.
- A correction always sends the full operation. When the member did not change the date, the client sends the stored instant again. The server does not rebuild the instant.
- The server rejects a `transactionDate` more than 60 seconds ahead of its own `now()` with `400` `TRANSACTION_FUTURE_DATE` and writes nothing. The 60 seconds cover clock skew between the device and the server. The server does not read a timezone for this check. Past instants are unlimited. The date control's last selectable day is today on this device. Clearing the field immediately marks it invalid, clears the date used for saving, and disables submit. For other manual input, the form validates the result on confirmation, including on blur or Enter: future, incomplete, and impossible calendar dates are rejected rather than normalized into another day. A `TRANSACTION_FUTURE_DATE` from the server is shown as the same form error as any other failed save.
- The list shows the calendar day of `transactionDate` in the current device timezone. The same instant can show different calendar days on two devices.
- An instant already stored in the future stays in the list and in the balance. New writes cannot add one.
- The list is the selected account, cursor-paginated. The server applies kind, author, and text search before it cuts the page. Search matches the fields shown on the row: date, kind, category name, note, amount, and author. The default author filter is everyone on the account (`all`). The member can limit it to themselves (`me`) or to chosen authors (`users`). `createdBy` stays on every row.
- Reads preserve the stored precision of `transactionDate` and `createdAt`. The cursor orders by both instants and then by ID (all descending), without rounding the timestamps.
- Contract: `@balance/dto/transactions`.
- Create and delete are meant to be idempotent, and the funds check is meant to use the balance rules in [`account-balance.md`](./account-balance.md). Until that lands, the server still checks funds from the derived ledger.

## Testing Decisions

Tests assert the operation a member would observe: an income posts, a cross-currency transfer does not, an instant more than 60 seconds ahead of the server clock does not, a date-only string does not, both transfer legs return the same instant, a correction sends the full operation and keeps the stored instant when the date was not changed, a correction either replaces the original or leaves it, and a conflict returns a version error without a second row. An instant already stored in the future still appears in the list. The transactions HTTP API is the seam. Prior art is the transactions API tests. They cover the atomic transfer and the single correction request, not the SQL text.

The income, expense, and transfer forms are the client seam. The default date on creation, a selected date, and a changed date during correction are sent as the UTC instant of local midnight. A correction without a date change keeps the stored instant. A future or unreadable date marks the field and disables submit. A server date error uses the same form message as any other failed save. The list shows the local calendar day of the returned instant.

## Out of Scope

- Hidden foreign exchange on a transfer.
- Editing the amount or the kind in place.
- A client-side search over a full download of the account's history.

## Further Notes

Create and delete are not idempotent yet: the server has no `operationId`. The funds check reads the ledger outside the write transaction, so two concurrent expenses can both pass. The stored balance in [`account-balance.md`](./account-balance.md) is the intended fix. The **Transaction date** is a UTC instant. The date control uses the browser's local today. The client still loads the selected account's full history and filters it in the browser, including search; server search arrives with cursor paging. The author filter (`all` / `me` / `users`) is already on `GET /transactions` and is not called by the client.

## Links

- ADR-0010, ADR-0013, ADR-0016
- [`categories.md`](./categories.md)
- [`idempotency-concurrency.md`](./idempotency-concurrency.md)
