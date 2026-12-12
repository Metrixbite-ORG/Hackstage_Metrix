# Demo guide

Before a demo, re-seed: `pnpm db:seed`. This resets all demo accounts and their data. All demo accounts use the password **`RiseDemo2026!`**, and with `DEMO_MODE=true` the login page has one-click buttons.

| Account | Persona |
|---|---|
| `client@rise.demo` | Ioana Marinescu: fan/client with favorites, bookings and a personal gig |
| `talent@rise.demo` | Andrei Pop: emerging acoustic singer-guitarist (Cluj-Napoca) |
| `org@rise.demo` | Radu Ionescu: owner of *Sunetul Verii Festival* and *Bistro Lumina* |
| `brand@rise.demo` | Elena Dobre: campaign manager at *Aurora Drinks*, admin at the festival |
| `admin@rise.demo` | Platform administrator (`/admin`) |

Every AI feature works without an API key in clearly labelled fallback mode. With `AI_PROVIDER` and a key set, the same flows use Claude or OpenAI. The floating **Asistent RISE** button is available on every workspace page.

## 0. Navigation tour (≈1 min)
- Log in with any account: everyone lands on the **home feed** (tabs *Pentru tine · Urmăriți · Recente*, discovery modules between posts, recommendations on the right).
- Type in the top search bar „Fotograf de nuntă în Cluj sub 5.000 lei” → **/search** shows *Potriviri inteligente* immediately, plus artists, services, gigs and posts. It works logged out too (automatic matching, no AI cost).
- **+ Creează** opens Postare / Serviciu / Oportunitate / Eveniment. **Eu** opens the private hub, the artist panel and your organizations.
- Open an organization from **Eu** to switch to its dashboard (sidebar, „Necesită atenție”, quick AI actions). **← Înapoi la RISE** returns to the feed.

## 1. Emerging artist (≈3 min)
1. Register → onboarding „Îmi promovez munca artistică” → **Ce îți place?** (pick categories, follow suggested artists) → feed with a welcome card → **Configurează-ți profilul de artist** → **Activează gratuit**.
2. **Profil profesional → Completează profilul cu AI**: free-text self-description fills headline, bio, categories and skills. ✨ next to *Biografie* rewrites the bio. Review → **Salvează**.
3. **Portofoliu**: drag & drop images, feature one, reorder; ✨ on an item writes its title, description and tags. Avatar/cover → **Publică**.
4. **Servicii → Serviciu nou → Completează din descriere** → save → publish.
5. **Panoul artistului**: „De făcut”, AI matches and the setup steps. **Oportunități potrivite** → **Aplică** (use „Ajută-mă cu mesajul”).
6. On the feed: **Scrie cu AI** in the composer → publish a post. **Disponibilitate**: block a date (shown on the public profile).

## 2. Client booking (≈3 min)
1. **Artiști** → AI search „Fotograf de nuntă în Cluj-Napoca, până la 5.000 lei”, or use the filters.
2. Open *Andrei Pop* → **Trimite o cerere** (or **Trimite mesaj**).
3. As `talent@rise.demo` → **Rezervări** → open → **Propune o ofertă**.
4. As the client → **Acceptă oferta** → **Plătește (demonstrativ)**. It's a simulated payment, and the commission and payout are shown → *Confirmată*.
5. **Marchează ca finalizată** → **Lasă o recenzie**. The verified review appears on the profile.

## 3. Event organizer + AI Lineup Builder (≈3 min)
1. As `org@rise.demo` → **Eu** → *Sunetul Verii Festival* (dashboard) → **Evenimente** → *Festivalul Sunetul Verii 2027*.
2. **Constructor AI de line-up**: „Festival de vară pentru 3.000 de oameni, vrem o trupă rock, un DJ pentru seară, fotograf de concert și un pictor live.” with a budget of 20.000 lei.
3. Swap artists via **Alternative** (totals recalculate in code) → **Salvează line-up-ul**.
4. **Oportunitate nouă → Creează cu AI** (a multi-role brief gets split into separate drafts) → publish.
5. **Aplicanți**: change statuses → **Trimite cerere de colaborare**.

## 4. Festival content (≈2 min)
1. Same event → **Colectare conținut → Generează link și cod QR**. The QR can be downloaded.
2. Open the link as a fan (on a phone, scan the QR) → upload photos, choose visibility, opt in to licensing.
3. The organizer sees the submissions in the event library. Private ones are never shown.

## 5. Brand campaign (optional, lower priority)
**Campanii → Campanie nouă** (AI brief) → content search → **Trimite cerere de licență** → creator accepts in **Licențe** → organizer completes the manual rights review → **Activează licența**.

## Not in this version
Real payments (Stripe), showreel rendering, team invitations, moderation tools. See `PROJECT_STATUS.md`.
