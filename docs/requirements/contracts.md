---
id: contracts.overview
status: active
applies: [dto, web, server]
implementation: done
verified_at: 2026-11-07
---

# Contracts

## Problem Statement

The screen and the server have to agree on every amount, error, and list. Two copies of the same contract drift, and a screen built before its contract invents a shape the server will not keep.

## Solution

One TypeScript contract, shared by feature. A feature lands the contract first, then the server, then the web. Errors are a code the interface can translate. Lists that can grow without a bound are paginated.

## User Stories

1. As a member of the financial space, I want a failed save to come back as a stable error code, so that the message I see can be translated and does not depend on a sentence from the server.
2. As a member of the financial space, I want a long history to arrive in pages, so that opening an account stays usable as the financial space grows.
3. As a member of the financial space, I want the next page of history to continue from where the last page stopped, so that I do not skip or repeat operations.
4. As a developer of Balance, I want one contract for a feature, so that the web and the server cannot each invent a field.
5. As a developer of Balance, I want a new feature to add its own contract area when its work starts, so that unrelated features do not share a dumping ground.
6. As a developer of Balance, I want the contract written before the server and the screen, so that both sides implement an agreed shape.
7. As a developer of Balance, I want shared building blocks for ids, time, pagination, and errors, so that every feature reports a failure the same way.

## Implementation Decisions

- Do not duplicate DTOs between the applications.
- Areas: `auth`, `users`, `accounts`, `transactions`, `categories`, `currencies`, `common`. A new feature adds its own area when its work starts.
- Each area has `models/`, `requests/`, `responses/`, `errors/`, and `constraints/`, present even when empty.
- Imports go only through `@balance/dto/<domain>`. `common/` holds ids, time, pagination, and errors.
- Server request classes stay compatible with the shared types.
- Delivery order for a feature is the contract, then the backend, then the frontend.
- A structured API error is `{ code, message, details }`. The UI maps `code` through i18n.
- The API is REST with predictable paths: `/auth`, `/users/me/preferences`, `/accounts`, `/transactions`, `/categories`, and so on.
- A list that can grow without a bound is paginated. Transaction history prefers a cursor.

## Testing Decisions

Contract tests check the shapes that cross the boundary: a success body, an error body with `code`, `message`, and `details`, and a cursor page that does not overlap the previous page. They live next to the feature's API tests. A good test fails when a field a client relies on disappears, not when a private mapper is renamed.

## Out of Scope

- A second contract in OpenAPI, tRPC, or GraphQL beside the shared TypeScript types.
- Unbounded lists for transaction history.

## Links

- ADR-0003
- [`ERD.md`](./ERD.md)
