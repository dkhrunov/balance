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
5. As a member of the financial space, I want that month to be the space's month, so that two of us in different timezones are looking at the same 1st-to-last-day window.
6. As a member of the financial space, I want the chart's period to leave the tiles alone, so that choosing 30 days, 90 days, or all time does not rewrite the balance or the month's income and expenses.
7. As a member of the financial space, I want the chart to cover this month, the last 30 days, the last 90 days, or all time, so that I can see the shape of income and expenses over the stretch I care about.
8. As a member of the financial space, I want both ends of a bounded chart period included, so that an operation on the first or last day is not dropped.
9. As a member of the financial space, I want transfers left out of every income and expense total, so that moving money between accounts does not look like earning or spending.
10. As a member of the financial space, I want the same exclusion when the total is for one account, so that a selected account's income and expenses are only income and expenses.
11. As a member of the financial space, I want each currency to show income, expenses, and net income minus expenses, so that the month is one line per currency.
12. As a member of the financial space, I want the tiles to cover all active accounts, so that the account I am reading in the history does not silently shrink the space.
13. As a member of the financial space, I want operations on a withdrawn account left out, so that a closed account does not keep contributing.
14. As a member of the financial space, I want to narrow the chart by account, author, category, and currency, so that I can look at one slice without changing the tiles.
15. As a member of the financial space, I want the chart drawn by day or by month, with an empty day or month inside a bounded period shown as zero, so that a gap is visible.
16. As a member of the financial space, I want an empty result, a result still loading, and a failed load to be distinct, so that zero is not confused with either of the others.
17. As a member of the financial space, I want a backwards or unreasonably long chart period to be refused, so that a bad range does not run an unbounded aggregate.

## Implementation Decisions

- Tiles and charts are separate. The period control (this month, 30 days, 90 days, all time) belongs to the chart. It does not change the tiles.
- Tile balance is current capital: the sum of `Account.balance` of active accounts in that currency. It does not depend on a period.
- Tile income and expenses are the current calendar month in the application timezone (`APP_TIMEZONE`): `transactionDate` from the 1st through the last day of that month, both ends inclusive. February has 28 or 29 days; other months have 30 or 31. The income and expense tiles carry secondary text, through i18n, that the figures are for this calendar month.
- The account selected in the history does not change the tiles. Tiles always use every active account.
- Income and expense totals exclude `TRANSFER_IN` and `TRANSFER_OUT`. This is true for the space and for a single account.
- Totals are grouped by currency: `income`, `expense`, and `net = income − expense`. Rows of different currencies are not added. This spec does not convert.
- Operations on soft-deleted accounts are excluded.
- The chart series is those income and expense totals split into `day` or `month` buckets on `transactionDate`, by currency. Inside a bounded period, an empty bucket is returned as zero. All time runs from the earliest included operation through today in `APP_TIMEZONE`.
- Chart filters are the period, account, author (`createdBy`), category, and currency. Currency here is a filter that keeps one currency, not a conversion. The tiles do not take these filters.
- The server computes every total. The web does not load the ledger to sum it.
- Contract area `@balance/dto/analytics`:
  - `GET /analytics/summary` returns `{ from, to, totals: { currency, income, expense, net }[], capital: { currency, balance }[] }`. `from` and `to` are the current calendar month. There is no period argument.
  - `GET /analytics/cashflow?from&to&granularity&accountIds&createdBy&categoryId&currency` returns `{ from, to, granularity, points: { bucket, currency, income, expense }[] }`. The chart presets set `from` and `to`. All time omits both bounds.
- Amounts are decimal strings. `from`, `to`, and `bucket` are `YYYY-MM-DD`.
- Charts use Carbon Charts, with empty, loading, and error states.
- The endpoints require authentication. Aggregates use the existing transaction indexes (not deleted, `transaction_date`, `account_id`).
- `from > to`, or a bounded period longer than the limit in the contract constraints, is `400` `ANALYTICS_VALIDATION_FAILED`.
- Performance uses indexes, aggregates, and materialized views when profiling says so. A cache store is not added on speculation.

## Testing Decisions

Tests are part of the work. They assert grouping by currency, that two currencies are not summed, that transfers are excluded from income and expenses for the space and for one account, that a withdrawn account is excluded, that tile capital ignores the chart period, that tile income and expenses are the calendar month from the 1st through the last day, and that an empty bucket inside a bounded chart period is zero. A reversed or over-long period returns `ANALYTICS_VALIDATION_FAILED`. There is no prior art yet. The tests belong on the analytics API and check the response, not the SQL text.

## Out of Scope

- Currency conversion and a single report currency.
- Redis or another cache added before a measured need.
- Putting the chart period on the balance, income, or expense tiles.

## Further Notes

Nothing in this spec is built. The dashboard today shows balance, income, and expenses for the selected account, and the period control changes those income and expense tiles. The chart area is a placeholder. Income and expenses in that selected-account view already exclude transfers.

## Links

- [`currency.md`](./currency.md), [`account-balance.md`](./account-balance.md), [`transactions.md`](./transactions.md)
- ADR-0015
