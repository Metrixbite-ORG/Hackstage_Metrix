# RISE: UX restructuring (content-first individuals, dashboard-first organizations)

## Context
v1 works end to end: 40 unit and 18 e2e tests are green and Docker is verified. But after login it feels like a set of professional dashboards:
- **Left sidebars everywhere.** Personal, talent and org workspaces each have one.
- **Artists are a separate workspace.** "Talent" is something you switch into, and it opens a stats dashboard.
- **AI search is two clicks away.** It sits behind „Descrie ce cauți…” on `/talent?ai=1`.
- **Contextual AI is mostly centralized in AI Studio.** It is rarely available inside the actual forms.
- **Logged-in users see two different shells.** Public pages (profiles, services) use the public header, while `/app` uses the sidebar.

The goal is to make RISE feel like a modern entertainment platform, LinkedIn-like in structure but not in look:
- **Individuals (fans and artists)** land on a content feed.
- **Artist tools** are an extra layer on the same identity.
- **Organizations** keep a productivity dashboard.
- **AI** is present at the point of need.

This is a UX restructuring only. No features are removed, and backend, DB and business logic are reused. All copy stays Romanian.

Decisions confirmed by the user:
- **After login, everyone lands on the home feed.** Organizations are opened from the menu.
- **Guests get deterministic smart matching, with no LLM cost.** Logged-in users get real AI once a key is configured.
- **Non-artists get a private „Eu” hub.** There is no public fan profile.

## Target experience

### Three views in one platform
| View | Who | Default page | Shell |
|---|---|---|---|
| **Feed / discovery** | everyone (fans, artists, org members) | `/app` home feed | Global top bar (same on public pages when signed in) |
| **Artist tools** | users with a talent profile | reached from „Eu” → „Panoul artistului” | Same top bar + an in-page artist sub-navigation |
| **Organization workspace** | org members | `/app/organizations/[id]` | Productivity sidebar (kept), with „← Înapoi la RISE” to the feed |

„Personal” vs „Talent” stops being a workspace switch. The workspace switcher only lists organizations. The `rise_ws` cookie is still accepted, but login no longer redirects based on it: `/app` always shows the feed.

### Global top bar (signed in), replacing the individual sidebar and the public header
- **Left:** logo.
- **Centre:** the unified search bar „Caută artiști, servicii sau descrie ce ai nevoie…”, focusable with `/`.
- **Right, as icon + label:**
  - Acasă (feed)
  - Descoperă (artists)
  - Servicii
  - Oportunități
  - Mesaje (unread badge, via `unreadConversationCount`)
  - Notificări (badge)
  - **+ Creează** (menu: Postare*, Serviciu*, Oportunitate (gig), Eveniment†)
  - **Eu** (avatar menu)
- **„Eu” menu:**
  - Hub-ul meu
  - Profilul meu public* or „Devino artist”
  - Panoul artistului*
  - Organizațiile mele (list → open dashboard; „Creează organizație”)
  - Setări
  - Deconectare

  \* artists only · † org members only
- **Mobile:** compact top bar (logo, search icon, messages, notifications). There is also a **bottom tab bar** with Acasă · Descoperă · Creează · Mesaje · Eu.
- **Signed out:** the same component with the current public links (Explorează, Artiști, Servicii, Oportunități, Prețuri), the search bar, and login/register.

### Home feed `/app` (and public `/explore`, read-only)
A three-column layout (max ~1180px) that collapses to one column on mobile.
- **Left rail:**
  - **Identity card:** avatar, name, headline/city.
    - Artists see profile strength, profile views, and links „Profilul meu” / „Panoul artistului”.
    - Fans see a „Devino artist” CTA.
  - **Quick links:** Favorite, Rezervări, Oportunitățile mele, Conținutul meu, Mesaje.
  - **Organizations:** a short list, each with „Deschide panoul”.
- **Centre:**
  1. **Smart search card**, large: the same unified input plus example chips („Trupă de jazz pentru vineri în București…”).
  2. **Composer** („Distribuie o lucrare…”). Artists get the full composer with ✨ „Scrie cu AI”. Fans see an invitation card to become an artist.
  3. **Feed tabs:** *Pentru tine* · *Urmăriți* · *Recente*.
  4. **Post cards with large media**, interleaved every ~5 posts with modules: „Talente emergente” (artist carousel), „Servicii pentru tine”, „Oportunități potrivite” (artists only, from the gig finder).
  5. „Încarcă mai multe” cursor pagination plus a skeleton `loading.tsx`.
- **Right rail:**
  - „Artiști recomandați” (follow buttons)
  - „Oportunități pentru tine” (artists, top 3 AI matches)
  - „Următoarele colaborări” (confirmed bookings)
  - Footer links
- **Feed ranking (deterministic, no popularity boost):**
  - *Pentru tine* takes posts from followed artists, plus the categories of saved/followed artists and onboarding interests (reusing `recommendedTalentsFor` logic), then recency.
  - *Urmăriți* shows followed artists only.
  - *Recente* shows all public posts.

### Unified search: traditional + AI with no extra click
- A single route **`/search?q=…&tab=`** (public layout, works for guests and users), reached from the top bar, the home smart card and the landing hero.
- **Tabs:** *Toate* · *Artiști* · *Servicii* · *Oportunități* · *Postări*.
- *Toate* shows:
  1. **„Potriviri inteligente”**: matched artists with estimated compatibility and the interpreted criteria chips.
  2. Keyword results per entity (top 4 each, with „Vezi toate”).
- **Mode selection is automatic.** Natural-language queries (≥3 words, a number/budget, a city, or role words) trigger smart matching server-side on page load. Short keyword queries show keyword results first and still offer the smart section.
- **Guests:** `aiTalentSearch` runs with `userId = null` and uses only `fallbackTalentQuery` + `matchTalents` (no LLM). It is labelled „potrivire automată”.
- **Logged-in users:** the LLM extraction runs when configured, with the existing labels.
- `/talent` stays as the **advanced filters** page, linked as „Filtre avansate” from search results. `/app/discover` keeps the workspace variant.
- Reuses `aiTalentSearch`/`matchTalents` (`src/server/matching/talent-finder.ts`), `searchTalents`, `searchServices` and `searchOpportunities`. A small `searchPosts` (body `contains`) is added to `content-queries.ts`.

### Contextual AI: one recognizable pattern
- **New UI kit pieces** in `src/components/ai/`:
  - **`AIButton`**: a violet gradient-bordered pill with a ✨ icon and short verb labels („Scrie cu AI”, „Îmbunătățește”, „Completează cu AI”).
  - **`AIAssistPanel`**: an inline expanding panel or dialog with an optional context input → Generează → result preview → **Folosește** (fills the form field; it never saves or publishes) / Regenerează. It always shows `AISourceNotice`.
  - **`AIHint`**: a one-line „AI te poate ajuta să…” helper under section titles.
- **Rule:** at most one AI entry point per form section, and it always fills editable fields. It never auto-saves.

| Workflow | Placement (reusing the existing action) |
|---|---|
| Profile editor (`features/talent/profile-editor.tsx`) | Top banner „Completează profilul cu AI” → `aiProfileBuilder` → fills headline/bio/categories/skills in the form state (no immediate save). ✨ next to **Biografie** → `aiBio` |
| Post composer (feed + `/app/talent/posts`) | ✨ „Scrie cu AI” inside the composer → `aiPost` fills the body + hashtags |
| Portfolio (`portfolio-manager.tsx`) | ✨ on each item card → `aiPortfolioItem` → fills the edit dialog (title/description/tags) |
| Service form (`service-form.tsx`) | „Completează din descriere” at the top → `aiService` → fills all fields |
| Opportunity form | The existing AI creator, restyled with the pattern |
| Apply dialog | The existing „Ajută-mă cu mesajul”, restyled |
| Artist panel | A „Oportunități potrivite pentru tine (AI)” card with the top 3 from `findGigsForTalent` |
| Campaign creator | The existing AI brief, restyled (low priority) |

AI Studio stays as the hub („Toate instrumentele AI”) and is linked from the artist sub-navigation.

### Artist area (inside the top-bar shell)
- `/app/talent/*` keeps its URLs. A **`TalentSubnav`** (horizontal scrollable tabs on mobile, a slim left rail on desktop) replaces the sidebar groups:
  - Panou
  - Profil
  - Portofoliu
  - Postări
  - Servicii
  - Oportunități (AI)
  - Aplicări
  - Rezervări
  - Disponibilitate
  - AI Studio
- **„Panoul artistului” (`/app/talent`) becomes task-first:**
  1. **„De făcut”**: requests to answer, offers awaiting, application updates (existing queries).
  2. An **AI matches** card.
  3. A **profile setup stepper** (reusing `profileCompleteness` as „Configurare în 4 pași”: activează ✓ → completează cu AI → 3 lucrări → publică).
  4. A **compact stats row** (followers, views, earnings).
  5. An **AI tools grid**.

### Organization workspace (sidebar kept, refined)
- The sidebar header shows the org name, plus a switcher between the user's orgs and „← Înapoi la RISE” (feed). The sidebar adds a „Feed” link.
- **Overview becomes an action centre:**
  - **„Necesită atenție”**: new applicants, pending bookings, unread messages, license reviews.
  - **Quick actions:** Publică un gig cu AI, Creează eveniment, Caută artiști cu AI (`/app/discover`).
  - Upcoming events.
  - Active gigs with applicant counts.
  - A dismissible **„Primii pași”** checklist for new orgs (event → gig → discover).
- **Shared detail pages** (applicants, booking detail, license detail) render in the org shell when reached from org context. The shell picks the org sidebar for `/app/organizations/*`, and for shared routes when the URL has `?org=<id>`; org links append it.

### Onboarding v2 (light, two steps, skippable)
1. Intents (existing).
2. **„Ce îți place?”**: pick categories/genres (chips from the DB taxonomy) → instant „Artiști pe care i-ai putea urmări” with one-click follow. Saved as `UserSettings.interests String[]` (one small migration).

Routing after onboarding:
- Everyone lands on the feed with a dismissible welcome card tailored to their intents.
- „promote / find-gigs” → the welcome card shows „Configurează-ți profilul de artist în 3 pași”.
- „recruit / organize-events” → „Creează organizația ta”.

No user is forced into a dashboard.

### „Eu” hub `/app/me` (private)
Tabs or cards consolidating existing pages; the routes stay and are linked or embedded:
- Favorite and urmăriți (`/app/favorites`)
- Rezervări (`/app/bookings`)
- Oportunitățile mele (`/app/opportunities`)
- Conținutul meu (`/app/content`)
- Licențe (`/app/licenses`)
- Setări

Artists also get „Profilul public” and „Panoul artistului” shortcuts.

### Further UX improvements
- **Post detail page `/posts/[id]`:** a shareable post with full comments. Feed cards link to it.
- **Consistency:** every page uses `PageHeader`; deep pages get back links („← Rezervări”); there is a single content width scale.
- **Empty states:** every empty state gets a next-best action (e.g. empty feed → „Urmărește 3 artiști”).
- **Landing hero** uses the unified search bar.
- The floating assistant stays but sits above the mobile bottom bar.

## Implementation phases (each ends green: typecheck, lint, unit, e2e)
1. **Shell and navigation:**
   - `GlobalHeader` (server) + `HeaderNav`/`MeMenu`/`CreateMenu`/`MobileTabBar` (client) in `src/components/layout/`.
   - `src/app/(public)/layout.tsx` and `src/app/app/layout.tsx` use it.
   - A new client `AppShell` chooses the org sidebar (`/app/organizations/[id]/*` or `?org=`) vs top bar.
   - `navigationFor` is reduced to org nav + `talentSubnav`. The `workspace-switcher` lists orgs only.
   - `/app` no longer redirects by workspace.
2. **Home feed:**
   - A `src/features/feed/` component: `FeedPage`, `IdentityCard`, `SmartSearchCard`, `FeedTabs`, `FeedModules`, `RightRail`.
   - `getFeed({ userId, tab, cursor })` in `content-queries.ts`.
   - `/app/page.tsx` and `(public)/explore/page.tsx` use it.
   - Reuses `PostCard`, `TalentCard`, `ServiceCard`, `OpportunityCard`, `PostComposer`, `listTalentCards`, `recommendedTalentsFor` and `findGigsForTalent`.
3. **Unified search:** `(public)/search/page.tsx`, `searchPosts`, and guest mode in `aiTalentSearch(text, userId | null)`. Header, landing and home all link to `/search`.
4. **AI pattern:** `components/ai/{ai-button,ai-assist-panel,ai-hint}.tsx`, with the placements from the table above. Profile builder results are applied to form state rather than via `applyProfileSuggestions` (that stays for AI Studio).
5. **Artist area:** `TalentSubnav` (layout at `src/app/app/talent/layout.tsx`, excluding `activate`) and the task-first `/app/talent` dashboard.
6. **Org workspace:** sidebar header and back-to-feed link, the action-centre overview, and the „Primii pași” checklist (derived from existing counts, so no schema change).
7. **Onboarding v2 + „Eu” hub + post page:**
   - Migration: `UserSettings.interests`.
   - The onboarding step 2 component.
   - Welcome card.
   - `/app/me`.
   - `/posts/[id]`.
8. **QA and docs:**
   - Update e2e selectors that relied on the individual sidebar (most tests use URLs).
   - Add e2e for: feed landing after login, header search → smart results (guest + user), the AI fill pattern in profile editor and composer, the org back-to-feed link.
   - Desktop/mobile screenshots at 390px with no overflow.
   - Update `docs/DEMO_GUIDE.md`, `PROJECT_STATUS.md`, `CLAUDE.md` (navigation model + AI pattern rule).

## Critical files
- **Layout and navigation:**
  - `src/app/app/layout.tsx`
  - `src/app/(public)/layout.tsx`
  - `src/components/layout/{public-header,app-sidebar,workspace-switcher,user-menu,mobile-nav,use-workspace-key}.tsx`
  - `src/config/navigation.ts`
- **Pages:**
  - `src/app/app/page.tsx`
  - `src/app/(public)/explore/page.tsx`
  - `src/app/(public)/page.tsx` (hero search)
  - `src/app/app/talent/page.tsx`
  - `src/app/app/organizations/[id]/page.tsx`
  - `src/app/app/onboarding/page.tsx`
- **Forms getting AI placements:**
  - `src/features/talent/profile-editor.tsx`
  - `src/features/posts/post-composer.tsx`
  - `src/features/portfolio/portfolio-manager.tsx`
  - `src/features/services/service-form.tsx`
  - `src/features/opportunities/opportunity-form.tsx`
- **Server:**
  - `src/server/services/content-queries.ts` (feed, posts search)
  - `src/server/matching/talent-finder.ts` (guest mode)
  - `src/features/account/actions.ts` (onboarding interests)
- **i18n:** `src/lib/i18n/ro.ts`. All new copy goes here.

## Verification
- `pnpm typecheck && pnpm lint && pnpm test && pnpm test:e2e && pnpm build`
- Manual walkthroughs on desktop and at 390px width (Playwright screenshots plus the overflow check script used in v1):
  - **New user:** register → onboarding with interests → feed shows their categories → follow from suggestions.
  - **Fan:** header search „Fotograf de nuntă în Cluj sub 5.000 lei” → smart results with no extra click.
  - **Artist:** feed → composer „Scrie cu AI” → post; „Eu” → Panoul artistului → AI matches → apply; profile editor AI bio fills the field.
  - **Org member:** feed → „Eu” → organization → dashboard action centre → „← Înapoi la RISE”.
  - **Guest:** `/search?q=...` shows labelled automatic matching; landing hero search works.
- Regression: all 18 existing e2e flows still pass. Docker build and health check are re-verified at the end.
