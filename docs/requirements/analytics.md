---
id: domain.analytics
status: draft
applies: [web, server, dto]
implementation: none
---

# Analytics and capital

## Problem Statement

People need to see what the whole space holds, and what came in and went out, without opening each account and without adding rubles to dollars. A transfer between accounts is not earnings and not spending. A chart over a chosen stretch of time is a different question from the figures that sit above it.

## Solution

Tiles show the space, one block per currency: the current balance, and income and expenses for the current calendar month. The income and expense tiles say so in secondary text. Charts use a separate period: this month, the last 30 days, the last 90 days, or all time. Transfers are never part of income or expenses. The server computes the figures.

## User Stories

1. As a member of the financial space, I want the balance of every active account added up by currency, so that I can see what the space holds now.
2. As a member of the financial space, I want a ruble total and a dollar total kept apart, so that 10 000 RUB and 1 000 USD are not presented as 11 000 of anything.
3. As a member of the financial space, I want income and expenses on those tiles for the current calendar month, from the 1st through the last day, so that the month is a fixed window and not a range I have to pick.
4. As a member of the financial space, I want secondary text on the income and expense tiles to say they are for that calendar month, so that I do not read them as all-time or as the chart's period.
5. As a member of the financial space, I want that month to be the current month on this device, so that the window matches the calendar day I am looking at.
6. As a member of the financial space, I want the chart's period to leave the tiles alone, so that choosing 30 days, 90 days, or all time does not rewrite the balance or the month's income and expenses.
7. As a member of the financial space, I want the chart to cover this month, the last 30 days, the last 90 days, or all time, so that I can see the shape of income and expenses over the stretch I care about.
8. As a member of the financial space, I want every operation of the first and last local day of a bounded period included, so that an operation on either end is not dropped.
9. As a member of the financial space, I want transfers left out of every income and expense total, so that moving money between accounts does not look like earning or spending.
10. As a member of the financial space, I want the same exclusion when the total is for one account, so that a selected account's income and expenses are only income and expenses.
11. As a member of the financial space, I want each currency to show income, expenses, and net income minus expenses, so that the month is one line per currency.
12. As a member of the financial space, I want the tiles to cover all active accounts, so that the account I am reading in the history does not silently shrink the space.
13. As a member of the financial space, I want operations on a withdrawn account left out, so that a closed account does not keep contributing.
14. As a member of the financial space, I want to narrow the chart by account, author, category, and currency, so that I can look at one slice without changing the tiles.
15. As a member of the financial space, I want the chart drawn by day or by month, with an empty day or month inside a bounded period shown as zero, so that a gap is visible.
16. As a member of the financial space, I want each chart day to be a local day on this device, so that an operation I read as today is not drawn on yesterday.
17. As a member of the financial space, I want all time to run from the start of 2000 through today on this device, so that the chart has a fixed beginning and still reaches the current day.
18. As a member of the financial space, I want an operation already stored with a future instant to stay in the balance and to stay off a chart that ends at the next local midnight, so that the balance and the chart answer different questions.
19. As a member of the financial space, I want an empty result, a result still loading, and a failed load to be distinct, so that zero is not confused with either of the others.
20. As a member of the financial space, I want a backwards or unreasonably long chart period to be refused, so that a bad range does not run an unbounded aggregate.

## Implementation Decisions

- Tiles and charts are separate. The period control (this month, 30 days, 90 days, all time) belongs to the chart. It does not change the tiles.
- Tile balance is current capital: the sum of `Account.balance` of active accounts in that currency. It does not depend on a period.
- Tile income and expenses are the current calendar month on the device. The web sends `from` as local midnight of the 1st and `to` as local midnight of the day after the last day of that month, both as UTC instants. The server includes a **Transaction date** that is at least `from` and strictly before `to`. February has 28 or 29 days; other months have 30 or 31. The income and expense tiles carry secondary text, through i18n, that the figures are for this calendar month. The server does not receive a timezone.
- The account selected in the history does not change the tiles. Tiles always use every active account.
- Income and expense totals exclude `TRANSFER_IN` and `TRANSFER_OUT`. This is true for the space and for a single account.
- Totals are grouped by currency: `income`, `expense`, and `net = income − expense`. Rows of different currencies are not added. This spec does not convert.
- Operations on soft-deleted accounts are excluded.
- The chart request sends `from` and `to` as UTC instants and no timezone. The server splits `[from, to)` into 24-hour buckets starting at `from` and returns the UTC instant at the start of each bucket. The web labels that instant as a calendar day in the device timezone. A month view sums those day buckets on the web by the device's calendar month. Inside a bounded period, an empty bucket is returned as zero.
- All time sends `from` as local midnight of 1 January 2000 on the device and `to` as local midnight of the next local day. The series starts at the first 24-hour bucket that contains an operation of that selection. Empty days before that bucket are omitted. Empty days from that bucket until `to` are zero. An operation before 1 January 2000 is outside the chart.
- In a zone that shifts clocks, one local day lasts 23 or 25 hours and later 24-hour buckets drift by that shift. Russian zones do not shift clocks.
- The balance counts every non-deleted operation. The chart counts only instants inside `[from, to)`. A future instant already stored stays in the balance and stays outside the chart. `to` may be ahead of the server clock. The 60-second rule applies to a transaction's instant, not to `to`.
- Chart filters are the period, account, author (`createdBy`), category, and currency. Currency here is a filter that keeps one currency, not a conversion. The tiles do not take these filters.
- The server computes every total. The web does not load the ledger to sum it.
- Contract area `@balance/dto/analytics`:
  - `GET /analytics/summary` takes `from` and `to` and returns `{ from, to, totals: { currency, income, expense, net }[], capital: { currency, balance }[] }`. The web sets `from` and `to` to the current local month.
  - `GET /analytics/cashflow?from&to&accountIds&createdBy&categoryId&currency` returns `{ from, to, points: { bucket, currency, income, expense }[] }`. The chart presets set `from` and `to`, including all time. The server always returns day buckets. The month view is a sum on the web.
- Amounts are decimal strings. `from`, `to`, and `bucket` are ISO-8601 UTC instants.
- Charts use Carbon Charts, with empty, loading, and error states.
- The endpoints require authentication. Aggregates use the existing transaction indexes (not deleted, `transaction_date`, `account_id`).
- `from > to`, or a bounded period longer than the limit in the contract constraints, is `400` `ANALYTICS_VALIDATION_FAILED`.
- Performance uses indexes, aggregates, and materialized views when profiling says so. A cache store is not added on speculation.

## Testing Decisions

Tests are part of the work. They assert grouping by currency, that two currencies are not summed, that transfers are excluded from income and expenses for the space and for one account, that a withdrawn account is excluded, that tile capital ignores the chart period, that tile income and expenses use the half-open UTC bounds of the device's current month, that a bounded chart returns 24-hour buckets with an empty bucket as zero, and that all time starts at the first bucket that contains an operation and ends before the next local midnight. A future instant already stored is in the balance total and outside the chart. A reversed or over-long period returns `ANALYTICS_VALIDATION_FAILED`. There is no prior art yet. The seam is the analytics HTTP API. The tests check the response, not the SQL text.

## Out of Scope

- Currency conversion and a single report currency.
- Redis or another cache added before a measured need.
- Putting the chart period on the balance, income, or expense tiles.

## Further Notes

Nothing in this spec is built. The dashboard today shows balance, income, and expenses for the selected account, and the period control changes those income and expense tiles. The chart area is a placeholder. Income and expenses in that selected-account view already exclude transfers.

## Links

- [`currency.md`](./currency.md), [`account-balance.md`](./account-balance.md), [`transactions.md`](./transactions.md)
- ADR-0015, ADR-0016
