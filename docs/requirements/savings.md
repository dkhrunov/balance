---
id: domain.savings
status: draft
applies: [web, server, dto]
implementation: none
---

# Savings goals

## Problem Statement

People in the space set money aside for something specific, such as a trip or a reserve, and they need to see how far that goal has come without turning it into a spending limit.

## Solution

A savings goal is a shared record with a name, a target amount, a current amount, an optional deadline, and a status. Any member can create and withdraw it. Progress is visible. It is not a budget.

## User Stories

1. As a member of the financial space, I want to create a savings goal with a name and a target amount, so that we have a place for a purpose such as a trip or a reserve.
2. As a member of the financial space, I want the target to be decimal money in one currency, so that the goal is as exact as the rest of the financial space.
3. As a member of the financial space, I want to see how much of the goal is already set aside, so that progress is visible.
4. As a member of the financial space, I want that current amount to be one model, either an explicit number or a linked account, so that we do not keep two competing definitions of progress.
5. As a member of the financial space, I want an optional deadline, so that a goal can be dated when the date matters and undated when it does not.
6. As a member of the financial space, I want a status on the goal, so that we can tell an open goal from a finished one.
7. As a member of the financial space, I want every member to see and change goals, so that a goal belongs to the space.
8. As a member of the financial space, I want to see who created a goal, so that attribution matches the rest of the financial space.
9. As a member of the financial space, I want to withdraw a goal without erasing the fact of it, so that a retired goal follows the same tombstone rule as other shared records.
10. As a member of the financial space, I want a conflicting edit of a goal to be rejected, so that two of us do not silently overwrite the target.

## Implementation Decisions

- Fields: id, name, target amount as money, current amount as either an explicit number or a linked account (one model, not both), optional deadline, status, `createdBy`, timestamps, `version`, `deletedAt`.
- CRUD is in the one financial space. Progress is visible to members. Withdrawal is a soft delete. Amounts are decimal-safe.
- This is not a budget and not a spending limit.

## Testing Decisions

Nothing is built, so there is no prior art yet. When it is built, tests should assert the goal a member can read back: target, progress, a rejected conflict, and a withdrawn goal that leaves the active list. They should not assert which table stores it.

## Out of Scope

- Automatic transfers into a goal.
- Complicated funding of a goal.
- Adding up a goal across several currencies without conversion, for the first version.
- Budgets and spending limits.

## Links

- [`money.md`](./money.md)
- [`accounts.md`](./accounts.md)
