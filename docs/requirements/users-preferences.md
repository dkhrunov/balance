---
id: domain.users-preferences
status: active
applies: [web, server, dto]
implementation: done
verified_at: 2026-11-07
---

# User preferences

## Problem Statement

Language, appearance, and the order of accounts are personal. If they live only in one browser, the next session or the next machine starts from scratch, and one person's order would otherwise look like a property of the shared space.

## Solution

Each person's locale, theme, and account order are stored on the server, on the person, and are the source of truth. A local cache may paint the first screen. Only that person can change their own preferences.

## User Stories

1. As a member of the financial space, I want my language to be English or Russian, so that the interface matches the language I read.
2. As a member of the financial space, I want my appearance to be light, dark, or following the system, so that the screen matches how I work.
3. As a member of the financial space, I want a new person to start in the deployment's default language and in the system appearance, so that I have a sensible screen before I choose.
4. As a member of the financial space, I want these choices to follow me across sign-outs, sessions, and browsers, so that I do not set them again on another machine.
5. As a member of the financial space, I want only myself to change my preferences, so that someone else in the space cannot switch my language or my theme.
6. As a member of the financial space, I want the first paint to use a local copy when I have one, so that the screen does not flash the wrong language or theme while the server answers.
7. As a member of the financial space, I want the server copy to win when they differ, so that another browser where I changed the setting is the one that sticks.
8. As a member of the financial space, I want to arrange accounts in an order that is mine, so that the dashboard shows them the way I use them.
9. As a member of the financial space, I want a withdrawn or unknown account in that order to be ignored, so that an old id does not leave a hole.
10. As a member of the financial space, I want an account I have not ordered yet to appear after the ones I have, so that a new shared account is still visible.
11. As a member of the financial space, I want a failed save of a preference to tell me and to keep the previous choice, so that a network error does not pretend the new setting was stored.

## Implementation Decisions

- Preferences are columns on the person, not a separate table: `locale` (`en` | `ru`), `theme` (`light` | `dark` | `system`), and `accountOrder` (an ordered list of account ids).
- Defaults: locale is the web application's deploy-time default language; theme is `system`; account order is empty until the person arranges accounts.
- The mutation is idempotent and is available only to the owner.
- A local cache for first paint is allowed. The backend remains the source of truth.
- Contract: `@balance/dto/users`. Reading and replacing preferences is `GET` and `PUT /users/me/preferences`.
- Clients ignore unknown or deleted ids in `accountOrder` and append accounts that are missing from it. The order does not change the shared account record or another member's screen.

## Testing Decisions

Tests check that the owner can read and replace locale, theme, and account order, that another member cannot, and that a replay of the same mutation does not create a second write. Prior art is the preferences API tests. They assert the stored values, not the browser cache.

## Out of Scope

- Sharing one account order across the space.
- Storing the default currency here. That hint lives on the person and is described in [`currency.md`](./currency.md).

## Links

- [`i18n.md`](./i18n.md)
- [`theme.md`](./theme.md)
- [`auth-security.md`](./auth-security.md)
- [`accounts.md`](./accounts.md)
