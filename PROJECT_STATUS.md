# Project status

_Last updated: 2026-12-13 (v1.2: polish, AI visibility, calendar, showcase, organization profile)_

Legend: ✅ fully implemented · 🟡 partially implemented · 🎭 demonstration mode · 🔑 blocked by external credentials · ⏸ deferred · 🧪 covered by automated tests

## Foundation
| Area | Status | Notes |
|---|---|---|
| Next.js 16 + TS strict + Tailwind 4 design system | ✅ | Tokens in `globals.css`; UI kit in `src/components` |
| PostgreSQL + Prisma 7 schema and migrations | ✅ 🧪 | 10 migrations in `prisma/migrations` |
| Universal auth (Better Auth, email+password, DB sessions) | ✅ 🧪 | Register/login/logout; sign-in rate limit configurable (`AUTH_SIGNIN_LIMIT_PER_MIN`) |
| Onboarding (intents + interests, follow suggestions) | ✅ 🧪 | Two skippable steps; first visit after onboarding shows a welcome card on Postări, later logins start on Descoperă; intents never restrict access |
| Talent activation on the same account | ✅ 🧪 | |
| Organizations, memberships, roles, team management | ✅ 🧪 | Owners/admins add existing accounts with a role and remove members; last owner protected |
| Navigation model | ✅ 🧪 | One top-bar shell for individuals (public + app) with mobile tab bar; artist tools via a grouped sub-navigation with an identity card; organizations get a dark, grouped sidebar workspace (`?org=` context on shared pages); server re-checks every action |
| Organizations: public profile editor | ✅ 🧪 | `/app/organizations/[id]/profile` (owners/admins): name, type, city, website, description, logo/cover from uploads; AI description draft |
| Postări feed (`/app/posts`) | ✅ 🧪 | Pentru tine / Urmăriți / Recente, cursor pagination, interleaved discovery modules, identity card, recommendations, gig matches |
| Unified search `/search` | ✅ 🧪 | Automatic smart matching for natural-language queries (guests: deterministic only), artists/services/gigs/posts tabs |
| „Eu” hub, post page | ✅ | Private `/app/me`; shareable `/posts/[id]` with full comments |
| Romanian localization (central dictionary + plural rules) | ✅ | `src/lib/i18n/ro.ts`, `plural()`; English-ready structure |
| Password reset / email verification | 🔑 ⏸ | Needs an email provider |

## Discovery and profiles
| Area | Status | Notes |
|---|---|---|
| Landing, Explore, pricing, legal drafts | ✅ 🧪 | Real seeded content; personalized „Recomandate” on Explore from saved/followed artists |
| Talent discovery (server filters + pagination) | ✅ 🧪 | Public `/talent` and in-workspace `/app/discover` share one component; ratings on cards |
| AI Talent Finder | ✅ 🧪 | AI extraction → validated slugs → DB → deterministic scoring; labelled fallback 🎭 without a key |
| Public talent profile | ✅ 🧪 | Portfolio, services, posts, verified reviews, availability ranges, contact, booking, share |
| Profile editor + completeness guidance | ✅ | Privacy toggles, taxonomy, avatar/cover from portfolio; profile view counter on the dashboard |
| Portfolio (images/video/audio) | ✅ | Magic-byte validation, sharp re-encode, thumbnails, feature, reorder, visibility, delete |
| Posts, likes, comments, follows, favorites | ✅ 🧪 | Report/moderation tools ⏸ |
| Services marketplace | ✅ 🧪 | |
| Availability calendar | ✅ 🧪 | Month grid: artists select day ranges to block (private notes), confirmed collaborations shown; read-only public calendar (no notes/clients); booking dialog warns on blocked dates; re-checked before confirmation; „Disponibil la data” discovery filter; line-up builder ranks free artists first |
| Profile customization + showcase | ✅ 🧪 | Accent themes (6 presets) and an auto-playing slideshow of the artist's own works on the public profile; manual ordering/captions or AI proposal |

## AI (all labelled when running in fallback mode)
| Area | Status | Notes |
|---|---|---|
| Provider abstraction (Anthropic + OpenAI) | ✅ | `AI_PROVIDER` + key; Zod-validated structured output |
| Live AI calls | ✅ | OpenAI `gpt-6-luna` verified locally; without a key every feature runs with labelled deterministic/template fallbacks 🎭 |
| AI Studio: profile builder, bio, post, service, portfolio, career | ✅ | Editable suggestions; nothing auto-published |
| AI showcase builder + promo kit | ✅ 🧪 | Picks/orders the artist's own published items (ids validated) and writes captions; promo texts are copy-only |
| AI profile from existing materials | ✅ | Profile builder can use the artist's portfolio titles/descriptions/tags as evidence |
| AI organization profile | ✅ 🧪 | Description + tagline from short notes (create and edit forms); fills fields only |
| AI fit check on artist profiles | ✅ 🧪 | Shared deterministic scorer + calendar + matching service computed in code; AI phrases summary/questions; guests deterministic only |
| AI applicant comparison | ✅ 🧪 | Ranked active applicants with calendar conflicts, up to 3 suggested for a closer look (ids validated); never changes statuses |
| Organization calendar | ✅ 🧪 | Month grid of events, confirmed collaborations and gig dates |
| AI reply suggestions in messages | ✅ 🧪 | Draft fills the composer only; the thread is treated as data |
| Profile highlights | ✅ 🧪 | Up to 4 pinned facts, manual or AI-suggested from declared facts |
| Page-level AI entry points | ✅ | `AIBanner` on Oportunități (artist matches / AI gig creation), Servicii (smart search), AI Studio; AI hub on the artist panel |
| Contextual AI in workflows | ✅ 🧪 | One pattern (`AIButton`/`AIBox`): profile editor (profile + bio), feed composer, service form, portfolio items, gig creator, apply dialog, campaigns; fills fields only |
| AI Gig Creator (multi-role split) | ✅ 🧪 | Never invents budgets/dates |
| AI Gig Finder | ✅ 🧪 | Real published opportunities with reasons/cautions; opted-in artists are notified about strong matches when a gig is published |
| AI application drafting | ✅ 🧪 | |
| AI Event Lineup Builder | ✅ 🧪 | Real artists, code-computed costs, alternatives, save, gig for unfilled slot |
| Global RISE assistant | ✅ 🧪 | Delegates to matching/gig finder/drafting; never takes binding actions |
| Usage records + per-user AI rate limit | ✅ | `AIUsageRecord`; 40 AI calls / 10 min |
| AI credits / plan entitlements | ⏸ | |

## Opportunities and collaboration
| Area | Status | Notes |
|---|---|---|
| Opportunities (personal + organization) | ✅ 🧪 | Draft/publish/pause/close/reopen; unpaid always labelled |
| Applications + applicant management | ✅ 🧪 | One per talent/opportunity, withdraw/revive, statuses, save, collaboration request |
| Booking → offer → demo payment → confirmed → completed | ✅ 🧪 🎭 | Separate booking/offer/payment statuses; idempotent; 10% commission persisted per payment |
| Verified reviews | ✅ 🧪 | Only for completed bookings, once per booking |
| Messaging | ✅ 🧪 | 1:1 conversations (optionally linked to bookings), polling, unread state |
| In-app notifications | ✅ | Created from real events, deduplicated |
| Events + event dashboard | ✅ 🧪 | Budget, linked opportunities, lineups, content collection |
| Event content collection + QR | ✅ 🧪 | Random submission code; visibility per submission; private never shown to organizers |
| Campaigns + content finder + license requests + rights review | 🟡 🧪 | Working end to end (lower priority per product owner). Rights review is manual and demonstrative, not a legal certification |
| Stripe / real payouts | ⏸ | Payment provider abstraction ready (`PAYMENTS_MODE`) |
| Showreel generator (FFmpeg) | 🟡 | In-browser showcase slideshow covers the demo; server-side video rendering deferred (FFmpeg is already in the runtime image) |
| Admin moderation | 🟡 | Read-only admin overview (`/admin`). A `Report` table exists (migration `reports`) but the report button and admin queue are deferred |

## Quality gates (last run)
| Check | Result |
|---|---|
| `pnpm typecheck` | ✅ |
| `pnpm lint` | ✅ |
| `pnpm test` (Vitest) | ✅ 40 tests: matching, commissions, booking/application rules, lineup math, permissions, redirects, AI validation and fallback, licensing activation |
| `pnpm test:e2e` (Playwright) | ✅ 34 flows (v1.2 adds calendar grid + public calendar, AI showcase, promo kit, org profile with AI, date filter, fit check, applicant comparison, highlights) - previously 24 (incl. feed landing, header/guest smart search, AI fill in profile editor and composer, org back-to-feed, gig-match notifications and team management): registration/onboarding, talent service, AI search, booking + offer + demo payment + review, messaging, AI gig creator, gig finder apply, lineup builder, assistant, availability, content QR + privacy, comments, campaign licensing, unauthorized access |
| `pnpm build` | ✅ |
| Docker: `docker compose --profile app build` + `up` | ✅ verified locally: migrate → app (healthy) → Caddy on :80; login and pages through the proxy; data survives app restart |
| Deployment to a public VPS | ⏸ No VPS provisioned yet (see `docs/DEPLOYMENT.md`) |

## Known limitations
- Without an AI key, AI features use deterministic fallbacks and the UI says so. Prompt quality with a real model has not been evaluated yet.
- Demo photos are CC0, roughly 1000px wide, so hero images are slightly soft on very large screens. 17 male avatars cycle across male artists.
- Rate limiting is in-memory (single instance). There is no CSP header yet.
- Messaging uses polling (6s), not WebSockets.
- The e2e suite writes to the dev database. Re-seed (`pnpm db:seed`) before demos.

## Recommended next steps
1. Add an AI key and review Romanian output quality for each AI feature.
2. Stripe test mode behind the existing payment abstraction, then Connect payouts.
3. Showreel generator (FFmpeg job table + worker).
4. Email-based team invitations for people without an account; admin moderation (reports, suspensions).
5. CSP header, audit log table, email provider (password reset).
