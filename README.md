# cty1ng

A local-first chat app for one person to work with AI role bots (BA, Designer, …).
The planned app gives bots personas, versioned skills, a Library per project and one Home Library.
Bots discuss within a turn budget you set and hand work to each other with your approval.

> Status: see [docs/status.md](docs/status.md) for the current step and what is left.
> Find merged PRs in `git log` and on
> [GitHub](https://github.com/binhle312/cty1ng/pulls?q=is%3Apr+is%3Amerged).

## Quickstart

Needs Node 26 (`.nvmrc`) and the pnpm version in `package.json` (`packageManager`). One
command starts the app; it installs the dependencies first when they are missing or out of
date:

```bash
nvm use                       # Node 26
npm install -g pnpm@12.16.1   # Node 26 has no corepack
make dev                      # open http://127.0.0.1:5173 (API on http://127.0.0.1:8000)
```

Other commands:

```bash
make start                    # the production build on http://127.0.0.1:8000 (pnpm start)
cp .env.example .env          # settings; a provider API key makes its models available
make seed                     # optional: example skills and the bots Guide, BA and Designer (the bots need a provider key)
pnpm lint && pnpm typecheck && pnpm test && pnpm check:index && pnpm check:events
pnpm e2e                      # Playwright; first run: pnpm exec playwright install chromium
pnpm gen:api                  # regenerate the API client after an API change
```

The backend applies pending database migrations when it starts. Other database commands:
`pnpm --filter backend db:generate`, `db:migrate`, `pnpm db:check`. In development the API docs
are at http://127.0.0.1:8000/api/docs. The repository scripts (checks, `gen:api`, `start`) are
in `scripts/`.

Runs on `127.0.0.1` only. There is no login in phase 1; do not expose the port. The code
layout and the folder indexes are in [docs/architecture.md](docs/architecture.md) §4.

## Documentation

Start at [docs/README.md](docs/README.md). Coding agents start at [AGENTS.md](AGENTS.md).

| I want to… | Read |
| --- | --- |
| Understand the product | [docs/requirements/product-brief.md](docs/requirements/product-brief.md) |
| See detailed requirements | [docs/requirements/](docs/requirements/README.md) |
| Know where we are | [docs/status.md](docs/status.md) |
| Know why it is built this way | [docs/decisions/](docs/decisions/README.md) |
| Understand the code layout | [docs/architecture.md](docs/architecture.md) |
| Build the next slice | [docs/development-plan.md](docs/development-plan.md) and [planning workflow](docs/workflows/planning.md) |
