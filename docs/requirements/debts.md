---
id: domain.debts
status: draft
applies: [web, server, dto]
implementation: none
---

# Debts and obligations

## Problem Statement

A loan, an installment plan, and a mortgage do not behave like an expense category. When the space needs them, each kind has to keep its own balance, interest, and schedule instead of being forced into one generic row.

## Solution

Debts are added when there is a real need. Kinds that behave differently stay separate. A typical debt records principal, what remains, interest, a payment schedule, the next payment, a currency, and a status.

## User Stories

1. As a member of the financial space, I want a debt recorded only when we actually have one to track, so that the financial space does not grow an unused loans module.
2. As a member of the financial space, I want a loan, an installment plan, and a mortgage kept as the kinds they are, so that a schedule that matters for one is not flattened away for the others.
3. As a member of the financial space, I want to see the principal and what remains, so that I know the size of the obligation and how much is left.
4. As a member of the financial space, I want to see the interest, so that the cost of the debt is part of the record.
5. As a member of the financial space, I want a payment schedule and the next payment, so that I know what is due.
6. As a member of the financial space, I want the debt in one currency, so that it follows the same money rules as an account.
7. As a member of the financial space, I want a status, so that an open obligation is distinct from a closed one.

## Implementation Decisions

- Do not collapse different debt kinds into one table when their behavior differs.
- Typical fields: principal, remaining balance, interest, payment schedule, next payment, currency, status.
- Amounts are decimal-safe money.

## Testing Decisions

Nothing is built, and the kinds are not chosen yet. A future test should assert the fields a member can read for one concrete kind, and should fail if two kinds with different behavior were stored as one indistinguishable row.

## Out of Scope

- Building any debt kind before there is a concrete need.
- One generic debt table for kinds whose schedules and balances differ.

## Links

- [`money.md`](./money.md)
