# OpenGames SDK

OpenGames public TypeScript contracts, Client/Server SDKs, and Plugin CLI (`AGPL-3.0`).

## Packages

| Package                      | Path                                           | Description                                                              |
| ---------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------ |
| `@opengames-labs/protocol`   | [`packages/protocol`](./packages/protocol)     | Versioned Zod schemas and TypeScript contracts                           |
| `@opengames-labs/client-sdk` | [`packages/client-sdk`](./packages/client-sdk) | Browser Host-Bridge and multiplayer client SDK                           |
| `@opengames-labs/server-sdk` | [`packages/server-sdk`](./packages/server-sdk) | Authoritative game server plugin SDK and Runtime API client              |
| `@opengames-labs/plugin-cli` | [`packages/plugin-cli`](./packages/plugin-cli) | CLI (`opengames-plugin`) for validating and packing `.tgz` game releases |

## Requirements

- Node.js `>=26`
- pnpm `12.26.0` (pinned via `packageManager`)

## Workspace Commands

```bash
pnpm install
pnpm run build               # Compile all packages (strict ESM + .d.ts)
pnpm run typecheck           # Typecheck package sources and tests
pnpm run lint                # Lint with Biome
pnpm run format:check        # Check formatting with Biome
pnpm run test                # Run Vitest suite across all packages
pnpm run version:bump patch  # Bump all workspace packages (patch | minor | major | X.Y.Z)
```

## Publishing

Packages are published to npm under `@opengames-labs/*` via `.github/workflows/publish.yml` using npm Trusted Publishing (OIDC) when a GitHub Release is published (or via `workflow_dispatch` with `dry_run`). Release tags must match the workspace package versions (`vX.Y.Z`).
