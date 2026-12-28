# Architecture Decision Records (ADR)

Short records of **why** an architectural decision was made.

A new ADR is written by `domain-modeling` from [ADR-FORMAT.md](../../../.agents/skills/domain-modeling/ADR-FORMAT.md). Alternatives and consequences only when the choice is unclear without them.

## Index

| ADR                                               | Title                                | Status                 |
| ------------------------------------------------- | ------------------------------------ | ---------------------- |
| [0001](./0001-nx-monorepo.md)                     | Nx monorepo                          | Accepted               |
| [0002](./0002-sql-migrations.md)                  | SQL migrations and schema_migrations | Accepted               |
| [0003](./0003-dto-contract-first.md)              | Shared DTO contract-first            | Accepted               |
| [0004](./0004-decimal-money.md)                   | Decimal-safe Money                   | Accepted               |
| [0005](./0005-derived-account-balance.md)         | Derived account balance              | Superseded by ADR-0015 |
| [0006](./0006-one-financial-space.md)             | One financial space                  | Accepted               |
| [0007](./0007-auth-jwt-cookies.md)                | JWT in HttpOnly cookies              | Accepted               |
| [0008](./0008-idempotency-and-version.md)         | operationId and version              | Accepted               |
| [0009](./0009-soft-delete-tombstone.md)           | Soft-delete tombstone                | Accepted               |
| [0010](./0010-correct-via-delete-create.md)       | Correct via delete and create        | Accepted               |
| [0011](./0011-nest-raw-pg-hexagonal.md)           | Nest, raw PostgreSQL, hexagonal      | Accepted               |
| [0012](./0012-carbon-desktop-first.md)            | Carbon desktop-first UI              | Accepted               |
| [0013](./0013-atomic-transfers.md)                | Atomic transfers                     | Accepted               |
| [0014](./0014-online-product.md)                  | Online desktop product               | Accepted               |
| [0015](./0015-stored-account-balance.md)          | Stored account balance               | Proposed               |
| [0016](./0016-transaction-date-as-utc-instant.md) | Transaction date as a UTC instant    | Accepted               |
