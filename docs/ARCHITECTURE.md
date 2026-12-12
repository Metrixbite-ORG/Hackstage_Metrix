# Architecture

## Overview
RISE is a **modular monolith**: one Next.js 16 application with server components, server actions and route handlers, backed by PostgreSQL through Prisma 7. There are no microservices or message brokers. Media is stored on the local filesystem behind a storage interface.

```
Browser ──► Caddy (TLS) ──► Next.js standalone server ──► PostgreSQL
                                   │
                                   ├── local media volume (/app/storage/uploads)
                                   └── optional AI provider (Anthropic | OpenAI) over HTTPS
```

## Layers
| Layer | Location | Responsibility |
|---|---|---|
| Routes / pages | `src/app` | Server components that render data and enforce access with `requireUser`/`requireTalent`/`requireOrgMember`/`notFound()` |
| Feature UI + actions | `src/features/<feature>` | Client components; `actions.ts` server actions validate input (Zod) and call services |
| Services | `src/server/services` | Business rules and state machines: bookings, applications, opportunities, lineup, notifications, queries |
| Matching | `src/server/matching` | Deterministic scoring, taxonomy index, keyword fallbacks, Talent Finder, Gig Finder |
| AI | `src/server/ai` | `AIProvider` interface (Anthropic, OpenAI), `runAI()` wrapper, feature prompts and schemas |
| Storage | `src/server/storage` | Storage driver (local FS), upload validation and processing (`file-type`, `sharp`), media URLs |
| Permissions | `src/server/permissions` | Org role → permission map, ownership assertions |
| Lib | `src/lib` | db client, env validation, Better Auth, i18n dictionary, formatting, action result helpers |

## Identity and workspaces
- **One account per person** (Better Auth `user`). Talent is a `TalentProfile` (1:1, optional). Organizations are separate entities with `OrganizationMember` rows (roles OWNER, ADMIN, RECRUITER, CAMPAIGN_MANAGER, FINANCE_MANAGER).
- Navigation is URL-driven: fans and artists share one top-bar shell (start page Descoperă at `/talent`, feed „Postări” at `/app/posts`, artist tools under `/app/talent` with a sub-navigation), while organization routes (`/app/organizations/[id]`, or shared routes with `?org=<id>`) render the org sidebar (`src/components/layout/app-shell.tsx`, `src/config/navigation.ts`). The legacy `rise_ws` cookie is still accepted but never grants anything. Every mutation re-checks authorization.

## AI pipeline (no fabrication by design)
1. A user action triggers a feature function (e.g. `aiTalentSearch`, `generateOpportunityDrafts`, `buildLineup`).
2. `runAI()` calls the configured provider with a Zod schema. Anthropic uses forced tool use; OpenAI uses `json_schema` response format. The output is Zod-validated.
3. Taxonomy slugs are filtered against the DB (`validSlugs`). Talent/opportunity results always come from DB queries plus the deterministic scorer (`scoring.ts`), never from the model.
4. If no provider is configured, the request fails, or the user is rate-limited (40 AI calls per 10 min), a deterministic fallback runs. The UI labels it.
5. Every call writes an `AIUsageRecord` (feature, provider, model, source, success, latency).

## Key lifecycles
- **Booking**: `REQUESTED → AWAITING_CONFIRMATION (talent offer) → CONFIRMED (client accepts) → COMPLETED`, with `NEGOTIATING`, `DECLINED` and `CANCELLED` branches. Transitions and actors are defined in `booking-rules.ts` and use conditional updates (idempotent). Offers have their own status (`PENDING/ACCEPTED/DECLINED/SUPERSEDED`).
- **Opportunity**: `DRAFT → PUBLISHED ⇄ PAUSED → CLOSED/COMPLETED`, `CANCELLED`.
- **Application**: one row per (opportunity, talent), enforced by a unique index. Re-applying after `WITHDRAWN` revives the row. Publishers set review statuses and the talent can withdraw.
- **Payment (demo)**: accepting an offer moves the booking to `AWAITING_PAYMENT` when `PAYMENTS_MODE=demo`. `payBookingDemo` creates one `Payment` per accepted offer (unique idempotency key), persists the commission rate and amounts, and confirms the booking.
- **Availability**: `AvailabilityPeriod` blocks dates. `availabilityConflict()` is checked when the client accepts an offer, together with other confirmed bookings on the same day.
- **Messaging**: 1:1 `Conversation`s (optionally booking-scoped). Only participants can read them. The UI polls every 6s.
- **Content collection**: events get a random `submissionCode` behind `/c/[code]`. Each `ContentSubmission` has its own visibility. Organizers can preview private media only through submissions shared with their event (`canPreviewSubmittedAsset`).
- **Licensing (lower priority)**: `LicenseRequest` keeps separate permission, license and compensation statuses. Terms are versioned (`LicenseTermsVersion`) and never edited once accepted. Rights review uses one `RightsCheck` per category. Activation rules live in `licensing-rules.ts`.
- **Lineup**: the AI proposes positions only. Candidates come from the matcher. Costs are computed in code from published prices (`STARTING_PRICE` / `UNKNOWN`) and recomputed server-side on save.

## Data model highlights
See `prisma/schema.prisma`. Money is stored as `Int` minor units plus `currency`. Taxonomy is DB-driven (`Category` with kinds CATEGORY/SUBCATEGORY/GENRE, plus `Skill`). Media assets are stored once and referenced by portfolio items, posts and applications. Visibility is per asset. Demo rows carry `isDemo`.

## Localization
All UI strings live in `src/lib/i18n/ro.ts` (typed `Dictionary`) and `enums.ts`. Adding English means creating `en.ts` with the same type and switching `t` in `src/lib/i18n/index.ts`. Taxonomy names are stored in Romanian, with `nameEn` columns available.
