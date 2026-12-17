---
id: domain.accounts
status: active
applies: [web, server, dto]
implementation: partial
verified_at: 2026-11-07
---

# Accounts

## Problem Statement

Shared money sits in different places — cash, a bank, a card, savings — and each place has one currency. People in the space need to see those places, their balances, and their history without owning them personally.

## Solution

An account is a shared place that holds money in one currency. Any member can create, rename, reorder, and withdraw it. The currency and the opening balance are fixed at creation. Withdrawing an account hides it from new operations and leaves its history in place.

## User Stories

1. As a member of the financial space, I want to keep money in named accounts such as cash, a bank account, a card, savings, or investments, so that each place I hold money is visible.
2. As a member of the financial space, I want to create an account with a name, an icon, a currency, and an opening balance, so that the account starts from a known amount.
3. As a member of the financial space, I want my default currency offered when I create an account, so that the usual currency is the starting choice.
4. As a member of the financial space, I want to pick a different currency from the directory, so that an account can be in another currency on purpose.
5. As a member of the financial space, I want the currency to stay fixed after creation, so that later edits cannot re-denominate the history.
6. As a member of the financial space, I want to rename an account and change its icon, so that the label stays recognizable as our habits change.
7. As a member of the financial space, I want every member to see and change every account, so that an account is shared rather than owned.
8. As a member of the financial space, I want each account to show its own currency and balance, so that I can see what that place holds.
9. As a member of the financial space, I want balances in different currencies kept apart, so that 10 000 RUB and 1 000 USD are not presented as 11 000 of anything.
10. As a member of the financial space, I want to arrange accounts in my own order, so that the ones I use most sit where I expect them.
11. As a member of the financial space, I want that order to be mine alone, so that rearranging my screen does not rearrange it for someone else.
12. As a member of the financial space, I want an account I have not ordered yet to still appear, so that a new account is not hidden by my saved order.
13. As a member of the financial space, I want to withdraw an account that already has operations, so that closing a place does not require erasing its history.
14. As a member of the financial space, I want a withdrawn account to leave the active list and to be unavailable for a new operation, so that we stop posting to it.
15. As a member of the financial space, I want existing operations to keep their `accountId` when the account is withdrawn, so that those operations are not deleted with the account.
16. As a member of the financial space, I want an empty account list to tell me that nothing exists yet, so that the first account is an obvious next step.
17. As a member of the financial space, I want a failed load or a failed save to be visible and retryable, so that a network problem is not a blank screen.
18. As a member of the financial space, I want a conflicting rename to be rejected, so that I do not overwrite a change someone else just saved.

## Implementation Decisions

- Creating an account requires a name, a currency, and `initialBalance`. An icon is part of the account. After creation the currency does not change. A later edit changes the name and other non-currency fields and sends `version`.
- Accounts are not owned. Any authenticated member can create, read, update, and withdraw any account.
- The balance is per account, in the account's currency. How it is stored and updated is [`account-balance.md`](./account-balance.md).
- Withdrawal is a soft delete (`deletedAt`). Mutable accounts carry `version`.
- Withdrawing an account that already has transactions is allowed. Those transactions are not deleted and do not lose `accountId`. The account disappears from the active list and cannot be selected for a new operation. Active account queries do not return withdrawn rows, so the name and currency are not read back with the history.
- The server update does not accept a new currency. Soft delete does not look for transactions and does not cascade them.
- Contract: `@balance/dto/accounts`.
- On the web, the dashboard lists, creates, and edits accounts and shows currency and balance, with empty, loading, and error states. The create form includes currency and opening balance. The edit form does not include currency and opening balance.
- Display order is the member's `accountOrder` preference. Unknown or withdrawn ids in that list are ignored. Accounts missing from the list are appended. The shared account list itself stays in API order.

## Testing Decisions

Tests check create, rename, rejected currency change, version conflict, and withdraw-with-history as API outcomes: the account leaves the active list, its transactions remain, and a new operation cannot target it. Prior art is the accounts API tests. They assert responses and persistence, not repository internals.

## Out of Scope

- Summing accounts of different currencies into one total.
- Income, expense, and chart totals. Those are [`analytics.md`](./analytics.md).
- The stored balance cache. That is [`account-balance.md`](./account-balance.md).

## Further Notes

The web still computes a balance from the full history of the selected account; an unselected account tile shows `initialBalance`. The server cache in [`account-balance.md`](./account-balance.md) is not built yet.

## Links

- ADR-0006, ADR-0015 (ADR-0005 is superseded)
- [`ERD.md`](./ERD.md)
- [`users-preferences.md`](./users-preferences.md)
