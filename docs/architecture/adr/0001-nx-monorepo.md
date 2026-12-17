# ADR-0001: Nx monorepo

- **Status:** Accepted
- **Date:** 2026-11-02

Web, server, and the shared TypeScript contracts live in one Nx monorepo so the wire types are not copied and dependency boundaries stay explicit.

The applications are `apps/web` and `apps/server`. The shared libraries are `libs/dto` and `libs/domain`. Environment and secrets stay inside each app. There is no shared `libs/config`.

## Considered Options

- Separate frontend and backend repositories. The contracts drift and stay hard to keep in step.
- Turborepo or plain npm workspaces without Nx. Weaker generators and boundary enforcement. Nx is already the workspace.

## Consequences

One project graph, lint boundaries, and contracts next to both consumers. Nx has a learning curve, and CI has to respect affected projects.
