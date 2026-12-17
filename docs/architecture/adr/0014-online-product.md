# ADR-0014: Online desktop product

- **Status:** Accepted
- **Date:** 2026-11-02

Financial state is shared by several people, so it cannot live only in one browser. The server is the source of that state.

The client reads and changes data through the API. Financial state is not stored only in the browser. Mutations keep `operationId`, `version`, and the tombstone from ADR-0008 and ADR-0009.

## Considered Options

- Local storage as the source of financial state. That breaks the shared space and concurrent edits.
- Dropping `operationId`, `version`, and the tombstone. Rejected. Online concurrency and idempotency still need them.

## Consequences

The client works against the API, and attribution and version conflicts are decided on the server. Without a network the client does not keep the books.
