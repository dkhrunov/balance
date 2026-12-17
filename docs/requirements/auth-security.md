---
id: cross.auth-security
status: active
applies: [web, server, dto]
implementation: partial
verified_at: 2026-11-07
---

# Auth and security

## Problem Statement

The financial space is online and shared. A person needs a session that the page's scripts cannot read, and every change has to be checked on the server. People are invited, not self-registered, and a password guess must not reveal whether an email exists.

## Solution

Sign-in uses an email and a password issued for this space. The session is a short-lived access token and a rotating refresh token, both in cookies the page cannot read. The server checks every request. Preferences stay private to their owner; everything financial is shared by every signed-in member.

## User Stories

1. As a member of the financial space, I want to sign in with the email and password I was given, so that I can open the financial space.
2. As a member of the financial space, I want to be told that accounts are created by an administrator, so that I do not look for a way to register myself.
3. As a member of the financial space, I want a wrong email or password to be refused with one message, so that the failure does not tell me which of the two was wrong.
4. As a member of the financial space, I want repeated failures to be slowed, so that guessing a password is not practical.
5. As a member of the financial space, I want that slowdown to say nothing about whether the email exists, so that the limit is not an account probe.
6. As a member of the financial space, I want a successful sign-in to clear my recent failures, so that a later typo is not punished for an old one.
7. As a member of the financial space, I want to stay signed in across reloads, so that I am not asked again on every page.
8. As a member of the financial space, I want the page scripts never to see my tokens, so that a script injected into the page cannot copy the session.
9. As a member of the financial space, I want to see the email and name I am signed in as, so that I know which person this session is.
10. As a member of the financial space, I want to sign out, so that this browser no longer acts as me.
11. As a member of the financial space, I want a stolen refresh token that is used twice to end the session, so that a replay after rotation does not keep working.
12. As a member of the financial space, I want every financial request checked on the server, so that hiding a button is not what protects the financial space.
13. As a member of the financial space, I want every signed-in member to reach the same accounts, categories, and operations, so that authorization matches the one shared space.
14. As a member of the financial space, I want only myself to read and change my preferences, so that my language and theme are not part of the shared financial space.
15. As a member of the financial space, I want financial details kept out of the address bar, so that a shared link or a log does not carry amounts and notes.

## Implementation Decisions

- There is no public registration. People are created by an administrator or a database seed.
- Passwords are Argon2 or bcrypt, never stored in the clear. The JWT payload carries no sensitive data.
- The session is a short-lived access JWT plus a rotating refresh token. Lifetimes come only from server environment variables `AUTH_ACCESS_TTL`, `AUTH_REFRESH_TTL`, and `AUTH_SESSION_TTL`. Nothing is hardcoded. The required relation is access < refresh ≤ session. A configuration that breaks it prevents the server from starting.
- Both tokens are only in `HttpOnly`, `Secure`, `SameSite=Strict` cookies. `Secure` may be off only for local HTTP development.
- Frontend JavaScript does not read or store tokens. Identity is restored with `GET /auth/me`. The signed-in person can see their email and display name, and can sign out.
- Endpoints: `POST /auth/login`, `POST /auth/refresh` (rotates the refresh token), `POST /auth/logout`.
- The refresh token is opaque. PostgreSQL stores only its hash. Reuse after rotation revokes the session.
- CSRF protection is an allow-listed `Origin` check plus CORS with credentials on unsafe requests.
- The frontend does not hold the password, the JWT secret, or database credentials.
- The backend checks authentication and authorization on every request. The frontend is not a security boundary.
- Any authenticated member can access all financial data in the space. Preferences are owner-only.
- Login attempt limits are stored in PostgreSQL, not in process memory. The limit is 5 failures per normalized email in 15 minutes and 30 failures per IP in 15 minutes. Over the limit the response is `429` and does not say whether the email exists. A successful sign-in resets that email's counter. A wrong password stays a single generic failure.
- Contract: `@balance/dto/auth`, `@balance/dto/users`.

## Testing Decisions

Tests cover sign-in success, a generic failure that does not distinguish a missing person from a bad password, lockout by email and by IP, reset on success, refresh rotation, reuse revocation, logout, and a request without a session being rejected. A preferences request by another member is forbidden; a financial request by any member is allowed. Prior art is the auth API tests. They assert status codes and the absence of token material in the JSON body.

## Out of Scope

- Public registration.
- Tokens in `localStorage` or in any store the page can read.
- Per-account or per-person financial permissions.

## Further Notes

The login attempt limit is not built yet. The profile screen shows email and display name; its visible copy is not yet going through i18n.

## Links

- ADR-0007
- [`users-preferences.md`](./users-preferences.md)
- [`multi-user.md`](./multi-user.md)
