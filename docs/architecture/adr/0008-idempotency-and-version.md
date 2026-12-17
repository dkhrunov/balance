# ADR-0008: operationId and version

- **Status:** Accepted
- **Date:** 2026-11-02

Several people share one online financial space, and the network or the screen can send the same request twice. A retry must be safe, and a concurrent edit must not be last-write-wins.

Every mutation carries a client `operationId` and is applied once. A concurrent edit carries the `version` the client read; a mismatch is a conflict, not a silent overwrite. Both fields are invariants of the online multi-user financial space.

## Considered Options

- Last-write-wins. Rejected for financial entities.
- Comparing `updatedAt` only. Weaker than an explicit integer `version`.
- Idempotency only at a gateway, in a cache. Without `operationId` on the contract, the client cannot reproduce the same retry.

## Consequences

Retries are safe and conflicts are explicit. The contract can later grow a client queue without changing what a mutation means. The client has to generate `operationId` and send `version`. `operationId` is not on the API yet; `version` is.
