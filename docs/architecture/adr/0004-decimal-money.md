# ADR-0004: Decimal-safe Money

- **Status:** Accepted
- **Date:** 2026-11-02

JavaScript `number` is the wrong type for money. The domain, the contract, and the database need one representation that does not round behind our backs.

Money is a decimal string amount plus a currency key from the directory. Arithmetic goes through the domain money helper, never through `number`. PostgreSQL stores the amount as `NUMERIC`. An account's currency is explicit. A person's default currency is only a hint when creating an account.

## Considered Options

- Integer minor units. Possible. A decimal string plus `NUMERIC` is simpler for several currencies and is already the choice.
- A decimal.js library only on the server. The web still has to enter and show amounts without a float.

## Consequences

There is no silent cast of money to a float, and the same abstraction crosses the web, the server, and the database. Call sites have to refuse the convenient cast to `number`. Exchange rates are a separate decision and are not part of this one.
