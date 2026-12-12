# v1.2 - Polish, AI visibility, calendar and showcase (7-hour window)

Window: 2026-12-13 00:35 → 07:30 EET (hard stop). Features until ~05:00, then stabilization. The last ~90 minutes are reserved for demo data, tests and visual verification.

Rule: no functionality is removed. Each item is tagged **[UI]** (visual/structural only, reuses existing logic) or **[LOGIC]** (new behaviour, actions or DB).

## Audit findings (screenshots at 1440px and 390px)
- **Descoperă filters.** The filter form is `sticky top-24` with no max height. On short viewports, „Aplică filtrele” falls below the fold and can never be reached. **[UI]**
- **Profil profesional.** The save button is `sticky bottom-20`, so it floats over the cover picker and other cards. **[UI]**
- **Org sidebar.** The `h-dvh` sidebar ends at the viewport height and leaves a gap below it. Stat cards have uneven heights. Section headings use inconsistent sizes (`SectionHeader` vs card titles). **[UI]**
- **Flat sidebars.** The artist sub-navigation has 10 flat items and the org sidebar 11. Grouping them would help. **[UI]**
- **Mobile.** The artist panel overflows horizontally at 390px. **[UI]**
- **Availability.** It is only a list, with no calendar. The seed creates periods whose end date is before the start date. The public profile shows the ranges only as text. **[LOGIC + data]**
- **Organizations.** There is no organization profile editor at all, and no AI for organization profiles. **[LOGIC]**
- **AI visibility.**
  - The public „Oportunități” page has no AI entry point for artists.
  - The org create form has no AI.
  - AI Studio is the only place for promo content.
  - There is no AI that works from the artist's existing materials (portfolio). **[UI + LOGIC]**
- **Experiences look alike.** The client, artist and org areas look the same. Each needs a clear identity header and accent. **[UI]**

## Priority 1 - visual bugs and restructuring
1. Filter sidebar: sticky with `max-h` and internal scroll, and actions pinned at the bottom of the panel.
2. Profile editor: a proper sticky save bar (full-width, bottom of the viewport, „Modificări nesalvate” state), never covering content (padding below the form).
3. Grouped navigation:
   - Artist: *Profil* (Panou, Profil profesional, Portofoliu, Prezentare, Postări), *Activitate* (Oportunități, Aplicări, Rezervări, Calendar), *Vânzări* (Servicii), *AI* (AI Studio).
   - Org: *Recrutare*, *Evenimente*, *Organizație*, plus the general links.
4. Identity headers so each experience feels distinct:
   - the artist area gets an artist card on top of the sub-navigation (avatar, name, status, public profile);
   - the org sidebar gets a full-height dark „night” workspace look;
   - the „Eu” hub gets a client/fan header with grouped shortcuts.
5. Equal-height stat cards and consistent section headers. Centre content in wide areas (`mx-auto` max widths), and fix mobile overflow.

## Priority 2 - AI visibility
1. A shared `AIFeatureCard`/banner style for page-level entry points (same visual language as `AIButton`).
2. Entry points:
   - the „Oportunități” page shows artists an AI gig-match banner (top matches) and guests a sign-in prompt;
   - the marketplace gets a smart search hint;
   - the org overview already has quick actions.
3. **AI profile from materials [LOGIC]:** the profile builder can include the artist's portfolio titles and descriptions as context („Folosește lucrările mele”). It returns headline/bio/categories/skills plus suggested portfolio captions. The user still applies every field manually.
4. **Organization profile [LOGIC]:** add `/app/organizations/[id]/profile` (name, type, city, website, description, logo/cover from uploads) with „Scrie descrierea cu AI” (`aiOrgProfile`). The create-org form gets the same AI fill.
5. **Promo kit [LOGIC]:** AI generates short promo texts (Instagram caption, short pitch, press blurb) from the profile and showcase. It lives in AI Studio and the showcase editor. The texts are copy-only and never posted automatically.

## Priority 3 - new features
1. **Availability calendar [LOGIC, no schema change]:**
   - a month-grid component;
   - the artist selects a day range and marks it unavailable, with an optional private note, and can delete periods;
   - confirmed bookings appear as „Ocupat”;
   - the public profile shows a read-only calendar (indisponibil/ocupat, no notes or client data);
   - the booking request form warns when the chosen date is marked unavailable.
2. **Profile customization + showcase [LOGIC + migration]:**
   - new `TalentProfile` fields: `accentTheme`, `showcaseEnabled`, `showcaseTitle` and `showcaseSlides` (JSON: ordered portfolio item ids plus captions);
   - the editor page „Prezentare” lets the artist pick and order slides manually or with „Generează cu AI” (ids validated against their own published items) and choose the accent theme;
   - the public profile shows an auto-playing slideshow (images with Ken Burns motion, videos muted) as a featured hero section, with the accent colour applied to profile highlights.

## Priority 4 - deferred spec items (pick by value/time)
- Already covered by the showcase: a client-side alternative to the FFmpeg showreel.
- If time allows: an organization public page refresh (cover and description from the new editor) and an „Arată disponibilitatea” filter on Descoperă („disponibil la data”).
- Stays deferred: Stripe, email, moderation/reports, AI credits, S3, WebSockets.

## Demo data
Fix the availability date ranges and add future blocked periods plus confirmed bookings for the calendar. Add showcases and accent themes for 4–5 artists, plus organization profile descriptions and covers.

## Verification
`pnpm typecheck && pnpm lint && pnpm test && pnpm build`, then the e2e suite against a reseeded DB, new e2e for the calendar, showcase and org profile, and screenshots at 1440px and 390px for every touched page (overflow check).
