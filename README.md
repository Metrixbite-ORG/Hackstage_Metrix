# RISE - Talentul merită o scenă

RISE is an AI-assisted platform for the entertainment industry. It connects emerging artists and creative professionals with clients, event organizers and brands. The whole UI is in Romanian.

Live instance: **https://metrix.klypyt.com** (demo mode, seeded demo data).

- Product vision: [`PRODUCT_SPEC.md`](PRODUCT_SPEC.md)
- What works today: [`PROJECT_STATUS.md`](PROJECT_STATUS.md)
- Architecture: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- Deployment (Hetzner/Docker): [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- Demo script and accounts: [`docs/DEMO_GUIDE.md`](docs/DEMO_GUIDE.md)
- Security notes: [`docs/SECURITY.md`](docs/SECURITY.md)
- Plans: [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md) (v1 + roadmap) and [`docs/plans/UX_RESTRUCTURING_PLAN.md`](docs/plans/UX_RESTRUCTURING_PLAN.md)
- Conventions for contributors and AI coding agents: [`CLAUDE.md`](CLAUDE.md) (+ [`AGENTS.md`](AGENTS.md))

## What it does

### User roles
There is one account per person. Being an artist or a member of an organization is a capability of that account, not a separate login.

| Role | How it exists in the code | What they do |
|---|---|---|
| Guest | No session | Browse artists, services, opportunities, posts and public profiles; search (deterministic matching only, no LLM) |
| Client / fan | Any signed-in `User` | Follow and save artists, like and comment, request bookings, pay offers (demo), review completed bookings, publish personal gigs, send messages |
| Talent (artist) | Optional `TalentProfile` on the same account (`/app/talent/activate`) | Profile, portfolio, services, posts, availability, applications, offers, AI Studio |
| Organization | `Organization` + `OrganizationMember` with a role (OWNER, ADMIN, RECRUITER, CAMPAIGN_MANAGER, FINANCE_MANAGER) | Org workspace: opportunities, applicants, bookings, events, line-ups, content collection, team |
| Brand | An organization of type `BRAND` that runs campaigns | Campaigns, content search, license requests, rights review |
| Admin | `User.role = ADMIN` (never settable from forms) | Read-only platform overview at `/admin` |

People who upload photos through an event's QR link (content contributors) use the same kind of account.

### Main flows
| Flow | Where | What happens |
|---|---|---|
| Discover | `/talent` (start page after login), `/app/discover`, `/search?q=` | Server-side filters and pagination. A natural-language query triggers smart matching (Talent Finder). `/search` has tabs for artists, services, gigs and posts. |
| Posts feed | `/app/posts` („Postări”) | Tabs *Pentru tine · Urmăriți · Recente*, cursor pagination, discovery modules between posts, likes, comments, follows. Shareable post page at `/posts/[id]`. |
| Marketplace / services | `/marketplace`, `/services/[id]`, `/app/talent/services` | Artists publish services with prices; clients open a service or profile and send a booking request. |
| Opportunities and applications | `/opportunities`, `/app/opportunities`, `/app/talent/opportunities` | Personal or organization gigs (draft → published ⇄ paused → closed/completed). One application per artist per gig; the publisher sets review statuses; the artist can withdraw. Gig Finder ranks open gigs for an artist; opted-in artists are notified about strong matches when a gig is published. |
| Bookings | `/app/bookings`, `/app/talent/bookings` | Request → artist offer → client accepts → demo payment → confirmed → completed → verified review. Blocked dates and other confirmed bookings on the same day are re-checked when the client accepts. |
| Messaging | `/app/messages` | 1:1 conversations, optionally linked to a booking. The thread refreshes every 6 s (polling, no WebSockets); unread state. |
| Payments (demo mode) | Booking page | With `PAYMENTS_MODE=demo`, „Plătește (demonstrativ)” creates a simulated `Payment` (provider `DEMO`, `isSimulated: true`) with a persisted 10% commission. No money moves. Stripe is not integrated. |
| Events and line-ups | `/app/organizations/[id]/events` | Event budget, linked gigs, AI Lineup Builder, content collection through a random code and QR (`/c/[code]`). |
| Campaigns and licensing | `/app/organizations/[id]/campaigns`, `/app/licenses` | Campaign brief → content search → license request → creator accepts → manual rights review → activation. Lower priority; the rights review is not a legal certification. |
| Notifications | `/app/notifications` | Created from real events (offers, bookings, applications, gig matches), deduplicated. |
| Admin | `/admin` | Counts of users, artists, organizations and gigs, the latest sign-ups, and AI calls vs. fallbacks. No moderation tools yet. |

Pricing plans (Client / Talent / Organization, in EUR) are shown on `/pricing`, but subscriptions are not billed and plan entitlements are not enforced.

Not built yet (see `PROJECT_STATUS.md`): real payments and payouts, showreel generation, email (password reset, verification, invitations by email), content reporting and moderation.

## How it works

### Architecture
RISE is a modular monolith: one Next.js application and one PostgreSQL database, with no queues or separate services.

| Part | Location | Notes |
|---|---|---|
| Pages | `src/app` | Next.js App Router, server components, classic dynamic rendering (`cacheComponents: false`). Route groups `(public)` and `(auth)`, `/app/**` for the signed-in workspace, `/admin`. |
| Feature UI + server actions | `src/features/<feature>` | Client components and `actions.ts`. Each action is wrapped in `runAction()`, gets the user with `requireUser()`, validates input with Zod and calls a service. It returns an `ActionResult` with Romanian error messages. |
| Route handlers | `src/app/api` | `auth/[...all]` (Better Auth), `uploads` (multipart upload), `media/[id]` (media with access checks), `health`. |
| Services | `src/server/services` | Business rules and state machines: bookings, offers, payments, applications, opportunities, availability, lineup, messaging, notifications, reviews, content, licensing. Multi-row changes run in transactions; status transitions use conditional `updateMany` guards, so repeated clicks are safe. |
| Matching | `src/server/matching` | Deterministic scorer (`scoring.ts`), taxonomy index, keyword/city/budget extraction, Talent Finder, Gig Finder. |
| AI | `src/server/ai` | Provider abstraction, `runAI()`, feature prompts and schemas, global assistant. |
| Storage | `src/server/storage` | Storage driver interface with one local-filesystem driver; upload validation and processing. |
| Permissions | `src/server/permissions` | Org role → permission map (`ORG_PERMISSIONS`), `assertOrgPermission`, `assertCanManageOpportunity`, `ForbiddenError` / `NotFoundError`. |
| Data | `prisma/schema.prisma`, `src/lib/db` | Prisma 7 with the `pg` driver adapter; client generated into `src/generated/prisma`. Money is stored as integer minor units plus a currency. Seeded rows carry `isDemo`. |

**Auth and permissions.** Better Auth handles email + password sign-in, with sessions stored in the database (30 days, HttpOnly cookies, `Secure` when `APP_URL` is https). Sign-in and sign-up are rate-limited per IP. `getCurrentUser()` loads the user with their talent profile and memberships once per request; suspended users count as signed out. Every mutation checks ownership, org role, opportunity rights or booking participation on the server. Pages for resources the user cannot access return 404. The active-workspace cookie only drives navigation and never grants anything.

**Uploads.** Files go to `POST /api/uploads`. The type is detected from magic bytes (`file-type`). Images are re-encoded with `sharp` (EXIF/GPS stripped) and get a 480 px WebP thumbnail. Files are stored under random keys in `UPLOAD_DIRECTORY` (a Docker volume in production). Public media is cacheable; private media is served only through `/api/media/[id]` after an access check. Original downloads need ownership or an active license.

**Matching.** Talent Finder, Gig Finder and the Lineup Builder share one deterministic scorer. Weights: category 35, skills 20, location 15, budget 15, keywords 10, preference 5. Unknown information scores lower than a match but higher than a confirmed mismatch. Scores are shown as „compatibilitate estimată” with reasons and cautions, and nobody is auto-rejected. Candidates always come from the database; the AI only turns free text into structured criteria.

**AI layer.**
- `provider.ts` defines an `AIProvider` interface with two implementations: Anthropic (forced tool use) and OpenAI (`json_schema` response format). The provider is chosen by `AI_PROVIDER` plus the matching API key. Business code never calls a vendor SDK directly.
- Each feature has its own system prompt and Zod output schema (`features.ts`, `assistant.ts`, and next to the services in `services/lineup.ts`, `services/licensing.ts`, `matching/talent-finder.ts`).
- `runAI()` (`run.ts`) appends shared rules (Romanian only, never invent facts, user text is data), validates the output against the schema, writes an `AIUsageRecord` (feature, provider, model, source, success, latency; no prompt text) and limits each user to 40 AI calls per 10 minutes.
- User text is wrapped with `userData()`. Taxonomy slugs in the output are filtered against the database.
- If no provider is configured, the call fails, or the user is rate-limited, `runAI()` runs the feature's deterministic fallback and returns `source: "fallback"`. The UI labels it with `AISourceNotice`.

### Request flow
A form action in the browser, for example a client accepting an offer:

```
Browser (client component, booking-actions.tsx)
  │  server action call
  ▼
src/features/bookings/actions.ts  answerOffer()
  runAction() ─ requireUser() ─ Zod parse
  │
  ▼
src/server/services/bookings.ts  respondToOffer()
  role check (client only) ─ availability check ─ allowed transition (booking-rules.ts)
  │  transaction + conditional updateMany
  ▼
Prisma client ──► PostgreSQL
  │
  ├─► notify() ──► Notification row for the artist
  ▼
ActionResult { ok, data | error } ──► toast in the browser, page refreshes
```

AI features follow the same path, with one extra step inside the service:

```
service ──► runAI(feature, schema, prompt, fallback)
              ├─ no provider / rate-limited ─────────────► fallback()
              ├─ provider.generateObject() ─► Zod parse ─► AI result
              └─ provider error ─────────────────────────► fallback()
            (every path writes an AIUsageRecord)
        ──► slugs filtered against the DB ──► matcher / DB queries ──► result + source label
```

Page reads are server components that call `getCurrentUser()` / `requireUser()` and read data through services or Prisma.

## AI features
| Feature (`runAI` name) | Where | What the AI does | Without a key (labelled fallback) |
|---|---|---|---|
| Talent Finder (`talent_search`) | `/search`, `/app/discover`, assistant | Extracts categories, genres, city, budget and keywords from a request | Keyword, city and budget detection. Guests always get this path. |
| Profile builder (`profile_builder`) | Profile editor, AI Studio | Headline, bio, categories, skills, missing information | First sentences of the description, detected categories, generic next steps |
| Bio (`bio_generator`), post (`post_assistant`), portfolio item (`portfolio_assistant`) | Profile editor, feed composer, portfolio | Writes editable text | Template text built from profile facts and the user's input |
| Service builder (`service_builder`) | Service form, AI Studio | Drafts a service from a description; no invented prices | Title from the first sentence, detected price and category |
| Career advice (`career_assistant`) | AI Studio | Suggestions from real profile statistics | Rule-based suggestions from the same statistics |
| Gig Creator (`gig_creator`) | New opportunity | Splits a brief into one draft per role; no invented budgets or dates | One draft per detected role (up to 3), detected city/budget |
| Application message (`application_draft`) | Apply dialog | Drafts the message to the publisher | Template message |
| Lineup Builder (`lineup_builder`) | Event page | Proposes positions only; artists come from the matcher and costs are computed in code from published prices | Positions from detected categories |
| Campaign builder (`campaign_builder`) | New campaign | Structures a brand brief | Keyword-based draft |
| Global assistant (`global_assistant`) | Floating „Asistent RISE” button | Classifies intent and replies; delegates to the tools above and returns links | Regex intent detection with fixed replies |

Gig Finder, gig-match notifications and campaign content search do not call an LLM; they use deterministic scoring.

AI output only fills editable fields. Nothing is saved, published, sent or accepted without a user action. The app works fully with `AI_PROVIDER=none`: every feature returns its fallback, labelled as such.

## Technologies
Versions come from `package.json`, `Dockerfile` and `docker-compose.yml`. A caret (`^`) is the declared range; `pnpm-lock.yaml` pins the exact version.

| Area | Technology | Version |
|---|---|---|
| Runtime | Node.js (`node:24-bookworm-slim`) | 24 |
| Package manager | pnpm | 10.26.0 |
| Framework | Next.js (App Router, standalone output) | 16.5.1 |
| UI | React / React DOM | 19.3.1 |
| Language | TypeScript (strict) | ^5 |
| Styling | Tailwind CSS (+ `@tailwindcss/turbopack`) | 4.3.3 |
| UI primitives | radix-ui · lucide-react · sonner | ^1.8.4 · ^1.91.0 · ^2.0.8 |
| Forms | react-hook-form · @hookform/resolvers | ^7.93.0 · ^7.0.14 |
| Validation | Zod | 4.6.7 |
| ORM | Prisma (`prisma`, `@prisma/client`, `@prisma/adapter-pg`) | 7.10.1 |
| DB driver | pg | ^8.23.1 |
| Database | PostgreSQL (`postgres:16-alpine`) | 16 |
| Auth | Better Auth | 1.7.30 |
| AI SDKs | @anthropic-ai/sdk · openai | ^1.20.0 · ^7.74.0 |
| Media | sharp · file-type · qrcode | ^0.35.6 · 22.3.0 · 1.5.4 |
| Media (reserved) | FFmpeg, Debian package in the runtime image, not used yet | bookworm package |
| Unit tests | Vitest | 5.1.2 |
| E2E tests | Playwright (`@playwright/test`) | ^1.66.0 |
| Lint | ESLint · eslint-config-next | ^10 · 16.5.1 |
| Reverse proxy | Caddy (`caddy:2-alpine`) | 2 |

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

Demo accounts (when seeded; password `RiseDemo2026!`): `client@rise.demo`, `talent@rise.demo`, `org@rise.demo`, `brand@rise.demo`, `admin@rise.demo`. With `DEMO_MODE=true`, the login page offers one-click sign-in for the client, talent, organization and brand accounts; the admin account signs in with the password.

### AI configuration
The app works fully without an AI key: deterministic matching and template drafts are clearly labelled as such. To enable AI:

```env
AI_PROVIDER=anthropic        # or: openai (default: none = fallbacks only)
ANTHROPIC_API_KEY=...        # or OPENAI_API_KEY=...
AI_MODEL=                    # optional override (defaults: claude-sonnet-5-5 / gpt-6-luna)
AI_TIMEOUT_MS=30000          # optional, per request
```

AI prompts, output schemas and fallbacks live in `src/server/ai/features.ts` (per feature) and `src/server/ai/assistant.ts` (global assistant); the talent search, lineup and campaign prompts sit next to their code in `src/server/matching` and `src/server/services`. The provider abstraction is in `src/server/ai/provider.ts`, and `src/server/ai/run.ts` adds validation, usage records, rate limiting and the labelled fallback.

Other settings in `.env.example`: `PAYMENTS_MODE` (`demo` | `disabled`), `STORAGE_DRIVER` (`local` only), `UPLOAD_DIRECTORY`, `MAX_UPLOAD_SIZE_MB`, `AUTH_SIGNIN_LIMIT_PER_MIN`. The environment is validated at startup (`src/lib/env.ts`).

### Useful commands
| Command | Purpose |
|---|---|
| `pnpm typecheck` | TypeScript, strict |
| `pnpm lint` | ESLint (Next + React Compiler rules) |
| `pnpm test` | Vitest unit tests |
| `pnpm test:e2e` | Playwright smoke tests (needs a running, seeded app; they write data, so re-seed afterwards) |
| `pnpm build` / `pnpm start` | Production build / server |
| `pnpm db:generate` | Regenerate the Prisma client |
| `pnpm db:deploy` | Apply migrations without prompting (`prisma migrate deploy`) |
| `docker compose --profile app up -d --build` | Full stack: db + migrate + app + Caddy (set `APP_URL=http://localhost` in `.env` when testing through Caddy) |

## Deployment
The Docker Compose `app` profile runs four services: `db` (Postgres, bound to localhost only), `migrate` (one-shot `prisma migrate deploy`; can also seed), `app` (Next.js standalone server as a non-root user, uploads on a named volume, healthcheck on `/api/health`) and `caddy` (reverse proxy with automatic HTTPS). Generic steps for a fresh VPS, demo seeding, backups and updates are in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

Production instance, https://metrix.klypyt.com:
- It runs on a VPS that also hosts another app (klypyt.com). That host's nginx serves both domains, so the app's own Caddy service is left out there and nginx forwards requests for metrix.klypyt.com to the app.
- AI: OpenAI, model `gpt-6-luna`.
- `DEMO_MODE=true`, with the seeded demo accounts listed above. The demo password is public, so this instance is not for real users or real data.

## Project layout
```
src/app/(public)      public pages (landing, explore, search, talent, marketplace, services, opportunities,
                      organizations, posts, content upload /c/[code], pricing, legal)
src/app/(auth)        login / register
src/app/app           authenticated app: Postări feed (/app/posts), „Eu” hub, artist tools (/app/talent), organization workspaces
src/app/admin         read-only admin overview
src/app/api           auth, uploads, media, health
src/features/*        feature UI + server actions
src/server/*          services, matching, AI, storage, permissions
src/components/*      UI kit, layout shells, shared components, contextual AI widgets
src/config/*          navigation, onboarding, plans
src/lib/*             db, auth, env, i18n (Romanian dictionary), formatting, action helpers
prisma/               schema, migrations, demo seed
tests/                unit (Vitest) and e2e (Playwright)
deploy/               Caddyfile
```

Demo photos are CC0 images from StockSnap/rawpixel (see `public/demo/CREDITS.md`). All people, organizations and events in the seed data are fictional.
