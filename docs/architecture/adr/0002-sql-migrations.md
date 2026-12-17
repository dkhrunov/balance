# ADR-0002: SQL migrations and schema_migrations

- **Status:** Accepted
- **Date:** 2026-11-07

The PostgreSQL schema changes with features and there is no ORM, so each change needs a repeatable order and a record of what this database has already applied. Without that, a second run creates objects again and a rollback cannot tell which file to undo.

Each change is a pair of files, `apps/server/migrations/NNN-kebab.up.sql` and `NNN-kebab.down.sql`. `NNN` is the next number with no gaps. The name without the suffix is the migration key.

The journal is `schema_migrations` (`name` primary key, `applied_at`). The runner creates that table when it starts; a numbered up file does not.

Apply walks names in order, skips a name already recorded, and commits one file plus its journal row in one transaction.

Rollback takes only the latest journal row, ordered by `applied_at` and then by name, and runs that pair's down file.

Two runs cannot overlap: the runner takes an advisory lock before it works. An already applied file is not edited; the next schema change is a new pair.

Apply is `npm run db:migrate`. Rollback of the latest migration is `npm run db:migrate:down`. The connection comes from `apps/server/.env`: `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_NAME`.

## Considered Options

- Prisma or TypeORM migrations. The same rejection as ADR-0011: control of the SQL and of `NUMERIC` matters more than a generator.
- Flyway, golang-migrate, or node-pg-migrate. A separate tool for ordered SQL files. Our runner is enough.
- Hand-run SQL with no journal. A repeat is unsafe, and there is no record of which migration is last.

## Consequences

The schema can be reproduced from the repository, and a second apply does nothing. Only the latest step can be rolled back, and only while its down file still matches its up file. The runner does not prove that the down file is a true inverse.
