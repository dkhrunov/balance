# ADR-0011: Nest, raw PostgreSQL, and hexagonal modules

- **Status:** Accepted
- **Date:** 2026-11-02

The backend has to be testable, with a visible boundary between domain, application, and infrastructure, and without an ORM hiding the SQL that money and locks depend on.

The application framework is NestJS. PostgreSQL is queried with `pg` and `@ts-safeql/sql-tag`: raw SQL, typed queries. Each feature is a hexagonal module: HTTP in, use cases, ports, Postgres adapters. Schema changes are the SQL migrations in `apps/server/migrations/`, recorded as ADR-0002 describes.

## Considered Options

- Prisma or TypeORM. Faster to start, and worse control of `NUMERIC`, SQL, and lock patterns.
- A textbook clean architecture without Nest. Extra frame around a dependency-injection system we already have.
- Redis or queues added for later. Not without a concrete need.

## Consequences

SQL and money stay under our control, and use cases can be tested through ports. There is more port and adapter boilerplate than a single ORM service would have. Behavioral database rules stay in the idempotency spec; module shape stays in the architecture skill, not in a second spec.
