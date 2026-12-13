# Implementation plan

The full vision is in `PRODUCT_SPEC.md`. Development happens in connected vertical slices. Version 1 was built in a 5-hour window for the first internal demo. For per-feature status see `PROJECT_STATUS.md`.

## v1 - first demo
- [x] Foundation: Next 16, Prisma 7, Better Auth, env validation, Romanian i18n, design system
- [x] Universal account, onboarding, talent activation, organizations, URL-driven workspace navigation
- [x] Landing, Explore, discovery (filters + AI search), profiles, marketplace, opportunities, pricing, legal drafts
- [x] Talent workspace: profile editor, portfolio uploads, services, posts, AI Studio, availability, earnings summary
- [x] Opportunities: manual + AI Gig Creator, applications, applicant management, AI Gig Finder
- [x] Collaboration: booking requests → offers → demo payments (commission persisted) → completion → verified reviews
- [x] Messaging (polling) and in-app notifications
- [x] Events + AI Lineup Builder; event content collection with QR codes
- [x] Global RISE assistant
- [x] Campaigns + licensing workflow (lower priority, working end to end)
- [x] 40 unit + 16 e2e tests, lint, typecheck, production build
- [x] Docker Compose stack (db, migrate, app, Caddy), verified locally

## v1.1 - UX restructuring (content-first platform)
Full plan: [`docs/plans/UX_RESTRUCTURING_PLAN.md`](docs/plans/UX_RESTRUCTURING_PLAN.md). No features removed.
- [x] One top-bar shell for fans and artists (public + app), mobile tab bar; organizations keep a sidebar workspace
- [x] Home feed after login (Pentru tine / Urmăriți / Recente, discovery modules, recommendations)
- [x] Unified `/search` with automatic smart matching (guests: deterministic only)
- [x] Contextual AI pattern (`AIButton`/`AIBox`/`AIHint`) in profile editor, composer, services, portfolio, gigs, apply
- [x] Artist sub-navigation + task-first artist panel; org action centre with first steps
- [x] Onboarding interests step, private „Eu” hub, shareable post page
- [x] 40 unit + 24 e2e tests, lint, typecheck, production build, Docker re-verified

## v1.2 - polish, AI visibility, calendar, showcase
Full plan: [`docs/plans/V1_2_POLISH_PLAN.md`](docs/plans/V1_2_POLISH_PLAN.md). No features removed.
- [x] Visual fixes: Descoperă filter panel scroll, profile save bar, equal-height stats, mobile overflow, consistent section headers
- [x] Grouped artist sub-navigation with identity card; dark grouped organization sidebar; restructured artist panel, Eu hub and org overview
- [x] Month-grid availability calendar (artist + public), booking warning, date filter, line-up ranking by availability
- [x] Showcase slideshow + accent themes; AI showcase builder and promo kit
- [x] Organization profile editor with AI; AI in create-organization form; AI profile from portfolio materials
- [x] Page-level AI banners (Oportunități, Servicii, Portofoliu, AI Studio)
- [x] AI fit check on artist profiles; AI applicant comparison; applicant calendar badges; profile highlights

## Next phases (priority order agreed with the product owner: core app first)
1. Plug in an AI key and tune Romanian prompts per feature.
2. Payments: Stripe test mode behind `PAYMENTS_MODE`, then Connect payouts.
3. Showreel generator (FFmpeg job queue + worker).
4. Organization team invitations, shortlists UI, recruitment analytics.
5. Admin moderation (reports, suspensions, category management).
6. Hardening: CSP, audit log, email provider, S3 storage driver, distributed rate limiting.
