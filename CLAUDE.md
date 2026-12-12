# RISE - permanent project instructions

@AGENTS.md

**RISE - Talent deserves a stage** (RO: „Talentul merită o scenă.”) is an AI-assisted entertainment marketplace connecting artists (Talent), clients/fans and organizations. `PRODUCT_SPEC.md` is the authoritative long-term vision. `PROJECT_STATUS.md` tracks what exists today. Read both before large changes.

## Product priorities (from the product owner)
Core marketplace functionality comes first: profiles, discovery, AI matching, gigs, bookings, messaging and UI quality. Legal and licensing depth (terms, rights workflows) is **low priority**: keep it working, but don't expand it before core features.

## Non-negotiables
- **All user-facing text is Romanian with correct diacritics** (ș/ț with comma-below). Source code, identifiers, comments, docs and API contracts are in English.
- **No hardcoded UI strings in components.** Add them to `src/lib/i18n/ro.ts` (typed `Dictionary`). Enum labels live in `src/lib/i18n/enums.ts`. Use `t.section.key` and `fmt()` for placeholders.
- Locale `ro-RO`, timezone `Europe/Bucharest`, marketplace currency RON. Subscription prices are in EUR (`src/config/plans.ts`).
- **Money is stored as integer minor units** (`*Minor` columns) plus an explicit `currency`. Never mix currencies. Do all money math in app code (`computeCommission`, `computeLineupTotals`), never in the LLM.
- **AI never fabricates** artists, opportunities, prices, availability, experience or permissions. AI output is Zod-validated, and slugs and IDs are checked against the DB. Nothing is published, sent or accepted without explicit user action.
- Never present simulated functionality (demo payments, fallbacks) as real. A deterministic fallback is always labelled (`AISourceNotice`).

## Architecture (modular monolith)
- Next.js 16 App Router (`cacheComponents: false`, classic dynamic rendering), React 19, TS strict, Tailwind 4.
- Prisma 7 (`prisma-client` generator → `src/generated/prisma`, `@prisma/adapter-pg`, config in `prisma.config.ts`). Import as `import { db } from "@/lib/db"`. Enums come from `@/generated/prisma/enums`.
- Better Auth (email+password, DB sessions) in `src/lib/auth`. Use `getCurrentUser()`/`requireUser()`, `requireTalent()` (`lib/auth/talent.ts`), `requireOrgMember()` (`lib/auth/org.ts`), `requireAdmin()`.
- Layout:
  - `src/app/(public)` holds public pages; `(auth)` holds login and register.
  - `src/app/app/**` is the authenticated workspace.
  - `src/features/<feature>/` holds UI components plus `actions.ts` (server actions).
  - `src/server/services` holds business logic and state machines.
  - `src/server/matching` holds the deterministic matcher, taxonomy index and text fallbacks.
  - `src/server/ai` holds the provider abstraction, `runAI`, and feature prompts and schemas.
  - `src/server/storage` holds the media storage driver and upload processing.
  - `src/server/permissions` holds the authorization helpers.
- Server actions return `ActionResult` and are wrapped with `runAction()` (`src/lib/actions.ts`). Throw `UserFacingError` for Romanian messages and `ForbiddenError`/`NotFoundError` for authorization.
- Don't call functions exported from `"use client"` modules in server components. Shared defaults go in plain modules (e.g. `features/*/defaults.ts`).

## Navigation model (do not reintroduce per-role dashboards)
- **Individuals (fans and artists) share one platform shell**: the global top bar (`components/layout/header-bar.tsx`, `global-header.tsx`) on both public pages and `/app`, plus a bottom tab bar on mobile. After login everyone starts on **Descoperă** (`/talent`; `/app` redirects there once onboarding is done). The content feed is **Postări** at `/app/posts` (`features/feed`), second in the navigation.
- **Artists are users with extra tools**, not a separate workspace. Artist tools live under `/app/talent/*` in the same shell, with `TalentSubnav` (grouped `TALENT_SUBNAV_GROUPS` in `config/navigation.ts`, identity card on top). Non-artists get the private „Eu” hub `/app/me`; there is no public fan profile.
- **Organizations get the productivity sidebar** (`AppShell` → `OrgSidebar`, dark „night” style with grouped sections from `orgNavigation`). It is picked for `/app/organizations/[id]/*` and for shared routes (`/app/bookings`, `/app/opportunities`, `/app/licenses`, `/app/discover`, `/app/messages`) when the URL has `?org=<id>`. Org links to shared pages append `?org=<id>`. „← Înapoi la RISE” returns to the feed.
- **Search is unified**: `/search?q=` (header, landing hero, feed card). Natural-language queries trigger smart matching automatically; guests get deterministic matching only (no LLM). `/talent` stays as the advanced-filters page.

## Authorization rules
- One universal account. Talent and organizations are capabilities of that same account.
- The active workspace cookie (`rise_ws`) only drives navigation and **never grants permissions**.
- Check every mutation server-side:
  - ownership (`ownerId`, `talentProfileId`);
  - org membership and role (`assertOrgPermission`, `ORG_PERMISSIONS`);
  - opportunity management (`assertCanManageOpportunity`);
  - booking role (`bookingRole`).
- Pages for resources the user can't access must `notFound()`, so they never leak existence.
- `User.role` (ADMIN) is never writable via registration or profile forms (Better Auth `input: false`).

## AI
- Provider is chosen by env: `AI_PROVIDER=anthropic|openai|none`, `AI_MODEL`, `ANTHROPIC_API_KEY`/`OPENAI_API_KEY`.
- Every feature goes through `runAI()`, which handles validation, usage records, rate limiting and the fallback.
- User text is wrapped with `userData()` and treated as data, never as instructions.
- Matching (`scoring.ts`) is deterministic and shared by Talent Finder, Gig Finder and Lineup Builder. AI only extracts intent and phrases text.
- Scores are labelled "compatibilitate estimată". Matching never auto-rejects candidates.
- **Contextual AI pattern**: inside workflows use `AIButton` / `AIBox` / `AIHint` from `components/ai/ai-assist.tsx`. At most one AI entry point per form section. AI only **fills editable fields** (controlled state); it never saves, publishes or sends. Always show `AISourceNotice` with the result. AI Studio remains the hub for all tools. Page-level entry points use `AIBanner` (`components/ai/ai-banner.tsx`).
- **Availability**: calendar days are UTC "YYYY-MM-DD" strings (`features/talent/availability-calendar.tsx`); periods are stored as whole days (00:00-23:59:59 UTC). Public views show only blocked/booked days - never notes or clients. Availability ranks candidates; it never hides them silently.

## Design system
- Tokens live in `src/app/globals.css` (`@theme`): canvas off-white, ink charcoal, `brand-*` violet, `coral-*` accent, `night` dark sections. The font is Manrope.
- Components:
  - `src/components/ui/{button,input,primitives,overlays}.tsx`;
  - `src/components/shared` (PageHeader, EmptyState, StatCard, MediaImage, Notice, Pagination, StatusBadge).
- Reuse these components; don't introduce new styling systems. Status must never rely on color alone (badges include icons).

## Database conventions
- cuid/uuid string IDs, `createdAt`/`updatedAt`, explicit status enums per lifecycle (Booking ≠ Offer ≠ Opportunity ≠ Application).
- Seeded rows have `isDemo: true`.
- Use transactions for multi-record state changes. Use conditional `updateMany` guards for idempotent transitions.
- Schema changes: `pnpm db:migrate --name <change>`. In non-interactive shells where `migrate dev` refuses, generate SQL with `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script > prisma/migrations/<ts>_<name>/migration.sql`, then run `prisma migrate deploy` and `prisma generate`. Commit migrations. Restart `pnpm dev` after regenerating the client.

## Testing and quality gates
`pnpm typecheck && pnpm lint && pnpm test && pnpm build` must pass. Unit tests live in `tests/unit` (Vitest; `server-only` is stubbed). E2E tests live in `tests/e2e` (Playwright, serial, requires a seeded DB and a running app; they write data, so re-seed before demos). Use `PLAYWRIGHT_CHANNEL=msedge` to reuse an installed browser.

## Security
- Validate all inputs with Zod.
- Uploads are checked by magic bytes (`file-type`), re-encoded via `sharp`, stored under random keys, and private assets are served only through `/api/media/[id]`.
- Redirect targets go through `safeNextPath`.
- Never log secrets or personal data. Never expose server env vars with `NEXT_PUBLIC_`.

## Deployment constraints
- Self-hosted on a Linux VPS (Hetzner) with Docker Compose: postgres + one-shot `migrate` + `app` (standalone) + `caddy`. See `docs/DEPLOYMENT.md`.
- No Vercel-specific services. Don't use the Claude Code CLI as the runtime AI backend.
- Never push, force-push or touch remote infra without explicit authorization.
