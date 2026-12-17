---
id: domain.multi-user
status: active
applies: [web, server, dto]
implementation: partial
verified_at: 2026-11-07
---

# Multi-user attribution

## Problem Statement

Several people keep one set of books. They need to see who entered an operation. They do not need personal copies of the accounts, and the product should not pretend that shared money has an owner.

## Solution

There is one financial space. Any signed-in member can read and change every account, category, and operation. Each financial change records who created it, and the lists show that person. Preferences belong only to their owner.

## User Stories

1. As a member of the financial space, I want to work in the same space as the other members, so that we do not switch between personal and shared books.
2. As a member of the financial space, I want every account, category, and operation to be readable and changeable by every member, so that access is the space, not an ownership list.
3. As a member of the financial space, I want who uses which account to be our agreement, so that the product does not enforce a permission list we have not asked for.
4. As a member of the financial space, I want each financial change to record who created it, so that the financial space shows who entered it.
5. As a member of the financial space, I want lists to show who created each row, so that attribution stays visible even when I narrow the list.
6. As a member of the financial space, I want an account's operations to start as everyone's, and to be limitable to my own or to chosen authors, so that two people posting to one account can be told apart without splitting the account.
7. As a member of the financial space, I want my language, theme, and account order to be mine alone, so that my preferences do not change someone else's screen.
8. As a member of the financial space, I want a later decision about several spaces to be a real decision, so that we do not build unused space-switching now.

## Implementation Decisions

- There are no per-person spaces, no switcher between them, and no "mine versus shared" authorization model.
- Which person uses which account is a social agreement, not an access-control list.
- Financial mutations record at least `createdBy`, and `updatedBy` where a later edit exists.
- Any authenticated member reads and changes all accounts, categories, and transactions in the space. Preferences are only the owner's, under `/users/me/...`.
- Do not introduce `Space` or `AccountMember`.
- Several financial spaces are undecided and are not built ahead of that decision.
- Lists show `createdBy`, and `updatedBy` where it applies. The default list is every author. An account's operations can be limited to the caller or to chosen authors. That limit is not ownership of the account.

## Testing Decisions

Tests check that a second authenticated member can read and change a shared account, category, and operation, that the stored author is the member who created it, and that one member cannot change another's preferences. They do not assert a private ownership field, because that field does not exist.

## Out of Scope

- Multiple financial spaces, membership, and per-account access control.
- Hiding other people's operations by default.

## Further Notes

`GET /transactions` already accepts `createdBy` as `all`, `me`, or `users`. The web does not call it yet. The list on screen is still everyone, with `createdBy` on each row.

## Links

- ADR-0006
- [`accounts.md`](./accounts.md)
- [`users-preferences.md`](./users-preferences.md)
