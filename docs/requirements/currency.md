---
id: domain.currency
status: active
applies: [web, server, dto, domain]
implementation: done
verified_at: 2026-11-08
---

# Currency

## Problem Statement

Accounts, operations, and a person's default currency all need the same list of currencies. A list baked into the application cannot grow, and a name baked into the database cannot follow the language the person is reading.

## Solution

Currencies live in one PostgreSQL directory. Accounts, transactions, and `defaultCurrency` store the directory key. The application shows the directory's symbol and a localized name. Changing the directory is a database change, not a screen.

## User Stories

1. As a member of the financial space, I want to choose a currency from the shared directory when I create an account, so that the account is denominated in a currency the financial space actually knows.
2. As a member of the financial space, I want my default currency offered as the starting choice for a new account, so that I do not re-pick the same currency every time.
3. As a member of the financial space, I want that default to stay a hint, so that creating an account in another currency is an explicit choice and is not overwritten later.
4. As a member of the financial space, I want an account's currency to stay fixed after creation, so that past amounts keep the currency they were entered in.
5. As a member of the financial space, I want an operation to use the currency of its account, so that a ruble account never stores a dollar amount.
6. As a member of the financial space, I want to see a currency's symbol from the directory and its name in my language, so that I recognize it without a name stored in the database.
7. As a member of the financial space, I want the key itself when a symbol or a name cannot be resolved, so that an unknown currency is still identifiable.
8. As a member of the financial space, I want the currency list I already have to appear immediately, so that opening a form does not wait on the network when nothing has changed.
9. As a member of the financial space, I want a changed directory to replace that list, so that a currency added in the database shows up without a redeploy of the client.
10. As a member of the financial space, I want to keep the list I already have if a refresh fails, so that a network error does not empty the currency choices.
11. As a member of the financial space, I want no invented fallback list when I have never loaded currencies and the load fails, so that I am not offered codes the server did not confirm.
12. As a member of the financial space, I want another tab that has just refreshed the list to update this one, so that two open windows do not keep different directories.
13. As an administrator, I want to add, change, or remove a currency only in the database, so that the directory is not edited from the product UI.
14. As an administrator, I want a currency that is still used by an account, an operation, or a person to be undeletable, so that those records do not point at nothing.

## Implementation Decisions

- Directory table `currencies`: `key` (ISO 4217, primary key) and `symbol`. There is no name column and no precision column. Every amount has two decimal places.
- The migration seeds `RUB` / `₽`, `USD` / `$`, and `EUR` / `€`. A new currency is a new row. The stored value on an account, a transaction, and `defaultCurrency` is `key`.
- Checks that used to allow only those three codes are replaced by a foreign key to `currencies.key`. The column stays a string code, not a numeric surrogate. Deleting a referenced row is rejected by the database.
- There is no HTTP method that writes the directory.
- `defaultCurrency` on a person is a key from the directory and only a hint when creating an account. It does not replace an account's currency after creation.
- A transaction's currency equals its account's currency and is also a directory key.
- Contract: `@balance/dto/currencies`. `GET /currencies/version` returns `{ version }`. `GET /currencies` returns `{ version, items }` where each item is `{ key, symbol }`, ordered by `key`. `version` is a hash of the canonical rows (`key`, `symbol`). Any row change changes `version`. Both responses use `Cache-Control: no-store`.
- The web client has no hardcoded code list. The cache is `localStorage` under `balance.currencies` with `{ version, items }`. It is per application, not per person, and it is not cleared on sign-out. It is a directory, not financial state.
- The cache is missing when storage is unavailable, the JSON cannot be read, `version` is absent, or `items` is empty or the wrong shape.
- When the cache exists, show it immediately and request only the version. Matching versions skip the full list. A mismatch loads the full list and replaces the cache with that response's version, not the version from the earlier check.
- When the cache is missing, load the full list immediately, without a version check first.
- If the version check or the full load fails and a cache exists, keep the cache. A `401` does not erase it. If there is no cache and the full load fails, currency choices do not fall back to a built-in `RUB` / `USD` / `EUR` set.
- At most one version check and one full load run at a time. A cache written by another tab is picked up through the storage event.
- The symbol comes from the directory row. The name comes from `Intl.DisplayNames` for the active locale and the key. If either cannot be produced, the key is shown.
- Reading the directory requires an authenticated member. Account, transaction, and `defaultCurrency` validation uses `currencies.key`, not a list in code.

## Testing Decisions

Tests check the directory contract and the client cache rules as observable behavior: version match skips the full list, version mismatch replaces the cache, a failed refresh keeps a valid cache, and a failed first load does not invent codes. Currency validation rejects a key that is not in the directory. Prior art is the currencies API tests.

## Out of Scope

- Editing the directory from the UI.
- A precision column on a currency.
- A currency name stored in the database.
- Conversion and a report currency.

## Links

- ADR-0004
- [`money.md`](./money.md)
- [`accounts.md`](./accounts.md)
- [`ERD.md`](./ERD.md)
