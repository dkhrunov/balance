# Balance

Online **desktop-first** multi-user finance app: **one financial space**, 1–n users (multi-currency, operation attribution).
Requirements: [`docs/requirements/README.md`](./docs/requirements/README.md).
Agent rules: [`AGENTS.md`](./AGENTS.md).
Task queue: [`TASKS.md`](./TASKS.md).

## AI development

```mermaid
flowchart LR
    describe["Describe the feature"] --> grilling["/grilling"]
    grilling --> toSpec["/to-spec"]
    toSpec --> requirements["docs/requirements"]
    requirements --> toTickets["/to-tickets"]
    toTickets --> tasks["TASKS.md"]
    tasks --> implement["/implement-spec"]
    implement --> review["/code-review"]
```

Describe the feature and start the `/grilling`, after grilling is fihished run `/to-spec`, `/to-tickets`, `/implement-spec` in this chat or a new one, then `/code-review`.

Answer whether to fix findings, mark the task done, commit, and open a PR.

### OpenCode multi-agent factory

OpenCode factory: [`.opencode/FACTORY.md`](./.opencode/FACTORY.md). Stages run sequentially with models available through ChatGPT Plus. LM Studio is a manual fallback.

```mermaid
flowchart LR
    describeOc["Describe the feature"] --> analyst["/analyst"]
    analyst --> architect["/architect"]
    architect --> requirementsOc["docs/requirements"]
    architect --> tasksOc["TASKS.md"]
    tasksOc --> implementOc["/implement"]
    implementOc --> reviewOc["/review"]
    reviewOc --> fix["/fix"]
    fix --> reviewOc
```

Describe the feature, then `/analyst`, `/architect`, `/implement`, `/review`. If review requests changes, `/fix` and `/review` again.

Answer whether to mark the task done, commit, and open a PR.

### Curosr (Grok Build) multi-agent factory

Cursor factory: [`.cursor/FACTORY.md`](./.cursor/FACTORY.md). Subagents live in [`.cursor/agents/`](./.cursor/agents/). Stages run one after another. Analyst and architect stop for questions.

```mermaid
flowchart LR
    describeGb["Describe the feature"] --> analystGb["/analyst"]
    analystGb --> architectGb["/architect"]
    architectGb --> requirementsGb["docs/requirements"]
    architectGb --> tasksGb["TASKS.md"]
    tasksGb --> developerGb["/developer"]
    developerGb --> reviewerGb["/reviewer"]
    reviewerGb --> developerGb
```

Describe the feature, then `/analyst`, `/architect`, `/developer`, `/reviewer`. If review requests changes, `/developer` and `/reviewer` again.

`/reviewer` is the project subagent. The built-in `/review` skill is separate.

## Prerequisites

- **Node.js 22+** (see [`.nvmrc`](./.nvmrc)): `nvm use`
- npm (comes with Node)
- **Docker** + Docker Compose (local PostgreSQL)

```bash
npm install
```

## Workspace layout

```text
apps/
  web/     # React + Vite + TypeScript (env: .env / VITE_*)
  server/  # NestJS + TypeScript (env: .env — DB, JWT, …)
libs/
  dto/     # Shared FE↔BE TypeScript wire DTOs
  domain/  # Domain primitives (stub)
```

Import shared code via `@balance/dto`, `@balance/domain`. App env/secrets stay in each app — no shared `libs/config`.

## Start local PostgreSQL

```bash
# Optional: override compose defaults
cp .env.example .env

# Start Postgres (port 5432 by default)
docker compose up -d   # or: npm run db:up

# Wait until healthy, then:
docker compose ps
```

Server connection settings live in `apps/server/.env` (copy from `apps/server/.env.example`). Defaults match Compose. Do not commit `.env` files.

```bash
cp apps/server/.env.example apps/server/.env
```

Apply schema migrations before starting the server. To create the initial local user, set
the `SEED_ADMIN_*` values in `apps/server/.env` and run the seed command; it never stores
the supplied password in plaintext.

```bash
npm run db:migrate
npm run db:seed:admin          # creates admin + shared default expense categories
# or only categories (idempotent; needs an existing user):
npm run db:seed:categories
```

Default category names follow `SEED_CATEGORIES_LOCALE` (`en` | `ru`, default `en`) in `apps/server/.env`.

Stop / remove the container (volume kept):

```bash
docker compose down
```

## Start apps locally

In two terminals (Node 22), with Postgres running:

```bash
# Server — http://localhost:3000/api
npx nx serve server

# Web — http://localhost:4200 (proxies /api → :3000)
npx nx serve web
```

Or via npm scripts: `npm run start:server` and `npm run start:web`.

## Useful Nx commands

```bash
npx nx graph
npx nx build web
npx nx build server
npx nx run-many -t build --projects=web,server
npx nx run-many -t lint,typecheck

# One project: web | server | dto | domain
npx nx lint <project>
npx nx typecheck <project>
npx nx test <project>    # Vitest on web, Jest on server
npx nx e2e <project>     # Playwright, when an e2e project exists
```

## (DRAFT) Self-hosted

Draft sizing for a single-node Docker Compose deploy (server + PostgreSQL + static web). Numbers will change when Redis, queues, replicas, or heavier sync load are added — treat this as a starting point, not a guarantee.

|              | Minimum                                                 | Recommended                                     |
| ------------ | ------------------------------------------------------- | ----------------------------------------------- |
| **CPU**      | 1 vCPU                                                  | 2 vCPU                                          |
| **RAM**      | 2 GB                                                    | 4 GB                                            |
| **Disk**     | 20 GB SSD                                               | 40 GB SSD (or more if you keep long DB backups) |
| **OS**       | Linux x86_64 (Ubuntu 22.04+ / Debian 12+ or equivalent) | same                                            |
| **Software** | Docker Engine + Docker Compose                          | same                                            |
| **Network**  | HTTPS reverse proxy (e.g. Caddy / nginx) + outbound DNS | same; stable public IP or DNS                   |

### Notes

- Minimum is aimed at a small personal / household income–expense tracker with a few concurrent users. Expect tight headroom when Postgres and the server share one VM.
- Recommended leaves room for OS, Docker, Postgres shared buffers, and occasional migrations / backups without swapping.
- Disk grows with transaction history and backup retention; plan capacity separately from the app image size.
- Multi-node, HA Postgres, or extra services (Redis, workers) are out of scope for this draft.
