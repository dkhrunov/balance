---
id: product.scope
status: active
applies: [web, server, dto]
implementation: partial
verified_at: 2026-11-07
---

# Product scope

## Problem Statement

People who share money need one record of income, expenses, and transfers. They do that work online, at a desk, and they need to see who entered each operation without splitting the accounts into personal books.

## Solution

One financial space for one to many people. Accounts, categories, and operations are shared. Each operation records who created it. Each account has its own currency and balance. The product is online and desktop-first.

## User Stories

1. As a member of the financial space, I want one shared place for our money, so that we are not keeping separate books.
2. As a member of the financial space, I want every other member to see the same accounts and operations, so that nothing is hidden as personal.
3. As a member of the financial space, I want to record income, expenses, and transfers, so that the financial space matches how money actually moves.
4. As a member of the financial space, I want each account to keep its own currency and balance, so that amounts in different currencies are never added into one number.
5. As a member of the financial space, I want to see who created an operation, so that we know who entered it without making that person the owner of the account.
6. As a member of the financial space, I want a repeated save to count once, so that a shaky connection does not post the same operation twice.
7. As a member of the financial space, I want a conflicting edit to be rejected, so that one of us does not silently overwrite the other.
8. As a member of the financial space, I want a removed shared record to stay withdrawn, so that history and balances remain explainable.
9. As a member of the financial space, I want amounts to stay exact decimal money, so that a balance is never a floating-point accident.
10. As a member of the financial space, I want the interface in English or Russian, so that each of us can read it.
11. As a member of the financial space, I want a light, dark, or system appearance, so that the screen matches how I work.
12. As a member of the financial space, I want to work on a wide desktop screen while online, so that the layout we accept is the one I use.

## Implementation Decisions

- One financial space. People are added by an administrator or a database seed and sign in with a JWT session. There is no public registration.
- Accounts live in that space. Each account has an explicit currency and is not owned by a person.
- Income and expense categories are shared.
- Operations are income, expense, and transfer. Attribution is `createdBy` on the operation.
- A balance belongs to one account, in that account's currency. Mixed currencies are not summed.
- Concurrent edits use `operationId`, `version`, and a tombstone (`deletedAt`).
- Money is decimal-safe end to end.
- The interface is desktop-first (Carbon `lg+`) and online.
- Languages are English and Russian. Theme is light, dark, or system.

## Testing Decisions

This spec has no seam of its own. Tests live with the specs it points at and check a visible outcome of the space: shared data, attribution, a rejected conflict, or a balance that stays in one currency.

## Out of Scope

- Budgets and spending limits as a product feature.
- A phone or tablet layout. That question is recorded separately and is not part of the desktop product.

## Further Notes

Idempotent `operationId` is not yet on the API. A stored account balance is a separate draft.

## Links

- ADR-0006, ADR-0012, ADR-0014
- [`principles.md`](./principles.md)
- [`ERD.md`](./ERD.md)
