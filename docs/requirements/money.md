---
id: domain.money
status: active
applies: [web, server, dto, domain]
implementation: done
verified_at: 2026-11-07
---

# Money

## Problem Statement

A shared balance is wrong if `0.1 + 0.2` can become the money we store. Every layer has to mean the same amount.

## Solution

Money is a decimal amount together with a currency. The amount is a string, arithmetic goes through one domain helper, and the database stores it as an exact numeric value. The whole system uses two decimal places.

## User Stories

1. As a member of the financial space, I want an amount I enter to be the amount that is stored, so that a balance does not drift by a fraction of a cent.
2. As a member of the financial space, I want to type a decimal amount on a desktop keyboard, so that I can enter money the way I write it.
3. As a member of the financial space, I want the amount field to accept at most two digits after the decimal point, so that I cannot save a precision the financial space does not use.
4. As a member of the financial space, I want `1.5` to be kept as `1.50`, so that every amount has the same scale.
5. As a member of the financial space, I want an amount with more than two decimal places to be rejected, so that extra precision is not silently rounded.
6. As a member of the financial space, I want an invalid amount to be refused, so that a malformed value never becomes part of the financial space.
7. As a member of the financial space, I want the same money value on screen, on the wire, and in the database, so that a later correction starts from the amount I see.

## Implementation Decisions

- Never use a JavaScript `number` for money arithmetic. `0.1 + 0.2` through `number` is not an acceptable money result.
- `Money` is `{ amount: string; currency: string }`. `currency` is an ISO 4217 key from the currency directory. `amount` is a decimal-safe string, not a float.
- Persistence is PostgreSQL `NUMERIC`.
- Arithmetic goes only through the domain money helper.
- Scale is system-wide: two digits after the decimal point. It is not stored or configured per currency or in the directory. A value with more places fails validation. A shorter value is padded to two places (`1.5` becomes `1.50`).
- The amount field accepts only a decimal representation, never a float, and at most two fractional digits.

## Testing Decisions

Tests cover the external money contract: accepted and rejected amounts, padding to two places, and arithmetic that does not pass through a floating-point number. The existing domain money tests are the prior art. They assert results, not the helper's private steps.

## Out of Scope

- Floating-point money "for convenience" on the web or the server.

## Links

- ADR-0004
- [`currency.md`](./currency.md)
