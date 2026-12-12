# RISE - Talentul merită o scenă

RISE is an AI-assisted platform for the entertainment industry. It connects emerging artists and creative professionals with clients, event organizers and brands. The whole UI is in Romanian.

- Product vision: [`PRODUCT_SPEC.md`](PRODUCT_SPEC.md)
- What works today: [`PROJECT_STATUS.md`](PROJECT_STATUS.md)
- Architecture: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- Deployment (Hetzner/Docker): [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- Demo script and accounts: [`docs/DEMO_GUIDE.md`](docs/DEMO_GUIDE.md)
- Security notes: [`docs/SECURITY.md`](docs/SECURITY.md)
- Plans: [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md) (v1 + roadmap) and [`docs/plans/UX_RESTRUCTURING_PLAN.md`](docs/plans/UX_RESTRUCTURING_PLAN.md)
- Conventions for contributors and AI coding agents: [`CLAUDE.md`](CLAUDE.md) (+ [`AGENTS.md`](AGENTS.md))

## Stack
Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Prisma 7 + PostgreSQL 16 · Better Auth · Zod · Anthropic / OpenAI SDKs (optional) · sharp · Vitest · Playwright · Docker Compose + Caddy.

## Local development

Prerequisites: Node 24+, pnpm 10, Docker.

```bash
cp .env.example .env         # then set BETTER_AUTH_SECRET (openssl rand -base64 32)
pnpm install                 # also runs `prisma generate`
pnpm db:up                   # Postgres in Docker on localhost:5436
pnpm db:migrate              # apply migrations
pnpm db:seed                 # optional: Romanian demo data + demo accounts
pnpm dev                     # http://localhost:3000
```

Demo accounts (when seeded; password `RiseDemo2026!`): `client@rise.demo`, `talent@rise.demo`, `org@rise.demo`, `brand@rise.demo`, `admin@rise.demo`. With `DEMO_MODE=true`, the login page offers one-click demo sign-in.

### AI configuration
The app works fully without an AI key: deterministic matching and template drafts are clearly labelled as such. To enable AI:

```env
AI_PROVIDER=anthropic        # or: openai
ANTHROPIC_API_KEY=...        # or OPENAI_API_KEY=...
AI_MODEL=                    # optional override (defaults: claude-sonnet-5-5 / gpt-6-luna)
```

AI prompts, output schemas and fallbacks live in `src/server/ai/features.ts` (per feature) and `src/server/ai/assistant.ts` (global assistant). The provider abstraction is in `src/server/ai/provider.ts`, and `src/server/ai/run.ts` adds validation, usage records, rate limiting and the labelled fallback.

### Useful commands
| Command | Purpose |
|---|---|
| `pnpm typecheck` | TypeScript, strict |
| `pnpm lint` | ESLint (Next + React Compiler rules) |
| `pnpm test` | Vitest unit tests |
| `pnpm test:e2e` | Playwright smoke tests (needs a running, seeded app) |
| `pnpm build` / `pnpm start` | Production build / server |
| `pnpm db:generate` | Regenerate the Prisma client |
| `docker compose --profile app up -d --build` | Full stack: db + migrate + app + Caddy (set `APP_URL=http://localhost` in `.env` when testing through Caddy) |

## Project layout
```
src/app/(public)      public pages (landing, explore, talent, marketplace, opportunities, pricing, legal)
src/app/(auth)        login / register
src/app/app           authenticated app: Postări feed (/app/posts), „Eu” hub, artist tools (/app/talent), organization workspaces
src/features/*        feature UI + server actions
src/server/*          services, matching, AI, storage, permissions
src/lib/*             db, auth, env, i18n (Romanian dictionary), formatting
prisma/               schema, migrations, demo seed
tests/                unit (Vitest) and e2e (Playwright)
deploy/               Caddyfile
```

Demo photos are CC0 images from StockSnap/rawpixel (see `public/demo/CREDITS.md`). All people, organizations and events in the seed data are fictional.
