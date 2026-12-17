# ADR-0003: Shared DTO contract-first

- **Status:** Accepted
- **Date:** 2026-11-02

The web and the server need one contract. Copying types, or building the screen before the API, breaks type safety and the order features are delivered.

Shared TypeScript DTO types live in `libs/dto` and are imported as `@balance/dto/<domain>`. A feature is delivered contract, then backend, then frontend. Inside a domain the layers are `models`, `requests`, `responses`, `errors` and `constraints`.

## Considered Options

- OpenAPI with code generation. Possible later. Hand-written TypeScript types are simpler and already in place.
- Duplicating types inside each app. Rejected. The contracts diverge.
- tRPC or GraphQL. Extra machinery for this REST API.

## Consequences

One source for the shared shapes, and a predictable implementation order. A contract change touches the contract, the server, and the web together.
