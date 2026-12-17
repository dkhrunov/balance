# ADR-0007: JWT in HttpOnly cookies

- **Status:** Accepted
- **Date:** 2026-11-02

The web app needs a signed-in session, and the access token must not sit where page scripts can read it. A token in script-reachable storage is stolen with the page.

The session is a short-lived access JWT plus a rotating refresh token. Both live only in `HttpOnly`, `Secure`, `SameSite=Strict` cookies. `Secure` may be off only for local HTTP. The page does not read or store tokens; it learns who is signed in from the auth endpoint. The refresh token is opaque, only its hash is stored, and reuse after rotation revokes the session. Unsafe requests are checked against an allow-listed `Origin`, with credentialed CORS.

## Considered Options

- A bearer token in `localStorage`. Easier for non-browser clients, and worse under XSS.
- A server session cookie only. Viable. The access JWT plus refresh already matches the auth spec.
- Public registration. Not needed. People are created by a seed or an administrator.

## Consequences

Page scripts cannot read the tokens, so the XSS story is narrower, and refresh rotation limits replay. Unsafe requests need the `Origin` check.
