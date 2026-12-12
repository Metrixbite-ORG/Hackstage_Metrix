# MASTER IMPLEMENTATION PROMPT

# RISE — AI-Powered Entertainment Ecosystem

## 1. Your Role and Mission

You are acting as a senior full-stack software engineer, software architect, product engineer, UI/UX designer, database architect, AI integration specialist, security engineer, QA engineer, and DevOps engineer.

Your mission is to design, implement, test, and prepare for deployment a complete, professional, functional web application called **RISE**.

The official brand concept is:

**RISE — Talent deserves a stage.**

We are building this application for HackStage 2026, a competitive AI-assisted software development hackathon.

However, this project must not feel like a disposable hackathon prototype. It should feel like the first credible release of a real startup product, with a coherent architecture, meaningful functionality, excellent user experience, and a clear path toward production.

You are responsible for implementing the application directly inside the current repository.

Do not merely describe the architecture.

Do not return code snippets without integrating them into the project.

Do not build only a landing page or a collection of disconnected frontend mockups.

Build the actual application, including frontend, backend, database, authentication, business logic, AI integrations, persistent workflows, testing, and deployment configuration.

Prioritize reliable end-to-end functionality over unnecessary architectural complexity.

---

# 2. CRITICAL LANGUAGE REQUIREMENT

This implementation prompt is written entirely in English.

However, the entire user-facing RISE application MUST be written in Romanian.

This is a strict, non-negotiable requirement.

All user-visible content must use natural, grammatically correct Romanian with proper diacritics.

This includes:

- Navigation menus.
- Page titles.
- Buttons.
- Landing page content.
- Authentication screens.
- Registration forms.
- Onboarding.
- Dashboard content.
- Form labels.
- Input placeholders.
- Validation messages.
- Error messages.
- Notifications.
- Success messages.
- Confirmation dialogs.
- Empty states.
- Loading messages.
- Tooltips.
- Categories and skill labels.
- Pricing pages.
- Subscription descriptions.
- Booking interfaces.
- Payment interfaces.
- AI-generated profile descriptions.
- AI-generated opportunity descriptions.
- AI assistant responses.
- Campaign interfaces.
- Licensing workflows.
- Sample content and database seed data.
- Accessibility labels.
- Email templates, if implemented.

The brand name RISE remains unchanged.

Translate the brand tagline naturally into Romanian when displaying it in the application.

All source code, variable names, database models, internal documentation, comments, API contracts, and technical configuration should remain in English.

Use Romanian locale conventions:

- Locale: `ro-RO`.
- Default timezone: `Europe/Bucharest`.
- Primary marketplace currency: RON.
- Subscription pricing may be represented in EUR.
- Store timestamps consistently in UTC and display them in the appropriate local timezone.
- Use locale-aware currency and date formatting.
- Never combine different currencies in financial calculations without an explicit conversion mechanism.

Create a centralized localization structure even if Romanian is the only supported language initially.

Do not scatter hardcoded interface strings across unrelated components.

The architecture should support English localization in the future without requiring a complete frontend rewrite.

---

# 3. Product Vision

RISE is an AI-powered professional entertainment ecosystem that connects emerging artists, creative professionals, fans, individual clients, event organizers, record labels, brands, marketing agencies, and creative businesses.

Its primary mission is to democratize access to professional opportunities in entertainment.

Many talented artists lack visibility, professional connections, marketing knowledge, and access to paid opportunities.

At the same time, businesses and event organizers struggle to discover relevant creative talent efficiently.

Additionally, thousands of authentic photos and videos are created by fans during concerts, festivals, and entertainment events, but most of this content remains commercially unused because discovering creators and managing usage permissions is difficult.

RISE solves these interconnected problems through one unified platform.

Conceptually, RISE combines selected characteristics of:

- LinkedIn: professional identity, networking, recruitment, and opportunities.
- Fiverr: creative services, pricing, and bookings.
- Behance: multimedia portfolios and artistic presentation.
- Instagram: content discovery and artistic promotion.
- Event management platforms: event planning, talent recruitment, and lineup organization.
- Content licensing platforms: creator permissions, commercial content discovery, and rights management.
- AI productivity platforms: intelligent assistance embedded directly into user workflows.

RISE must maintain its own identity rather than visually copying any existing platform.

This is not a general-purpose freelance marketplace.

Only entertainment-related talent and creative professionals should be represented.

The platform should support creative industries such as music, performance, photography, film, visual arts, gaming, creative production, and entertainment events.

---

# 4. Core Product Principles

Every implementation decision should follow these principles:

1. Talent should be discovered based on relevance and compatibility, not exclusively popularity.
2. Emerging artists should be able to access professional opportunities without mandatory subscriptions.
3. AI should create practical value throughout the platform rather than existing as a decorative chatbot.
4. Artists must retain control over their public identity, content, services, and prices.
5. Users must explicitly approve important commercial actions.
6. Content ownership and commercial usage permissions must be treated separately.
7. Users must never be forced to create multiple accounts to access different platform capabilities.
8. The application must be easy to understand even for non-technical users.
9. Every important user workflow must persist real data.
10. The platform should generate revenue when it creates genuine economic value.
11. AI must never fabricate artists, opportunities, professional achievements, availability, permissions, or transactions.
12. The application must remain functional when optional external integrations are unavailable.
13. A smaller working feature is preferable to a larger non-functional feature.
14. Never misrepresent simulated functionality as a real external service.

---

# 5. Technology Stack

Use a modern, reliable, maintainable, self-hostable technology stack.

Preferred architecture:

## Frontend

- Next.js with App Router.
- React.
- TypeScript with strict typing.
- Tailwind CSS.
- shadcn/ui or equivalent accessible reusable components.
- Lucide icons.
- React Hook Form where appropriate.
- Zod for schema validation.
- Lightweight charting library for meaningful dashboard statistics.

## Backend

- Next.js server-side capabilities.
- Route handlers and server actions where appropriate.
- Clearly separated business logic and data-access layers.
- PostgreSQL.
- Prisma ORM.
- Database migrations.
- Transactional operations for important state transitions.

## Authentication

Use a mature, compatible authentication solution such as Auth.js or an equivalent well-maintained library.

Implement secure session management and authentication flows.

Do not implement custom cryptographic authentication mechanisms when established libraries are available.

## Artificial Intelligence

Use a centralized, server-side AI provider abstraction.

The preferred initial integration is the Anthropic API, using its official SDK and a configurable model identifier.

The architecture should allow another AI provider to be added later without changing the product's business logic.

AI API credentials must never be exposed to the browser.

## Multimedia

Use a storage abstraction that supports:

- Persistent local filesystem storage for the initial self-hosted deployment.
- S3-compatible object storage as an optional future production integration.
- Protected media access.
- Image thumbnails.
- Multimedia previews.
- File metadata.
- Video and image processing.

Use FFmpeg for actual slideshow and promotional showreel generation.

Do not depend on expensive generative video APIs for the core implementation.

## Infrastructure

- Docker.
- Docker Compose.
- PostgreSQL container.
- Application container.
- Media-processing worker if needed.
- Caddy or Nginx reverse proxy.
- Persistent storage volumes.
- Environment-based configuration.

The application must be deployable on a standard Linux VPS, including Hetzner Cloud.

Avoid requiring Vercel-specific services.

Avoid unnecessary microservices, Kubernetes, complex message brokers, or enterprise infrastructure that would slow development without providing immediate value.

Use a modular monolith architecture.

Choose stable, mutually compatible package versions. Verify dependencies against the actual development environment and official documentation instead of blindly using outdated APIs.

Commit the package manager lockfile.

---

# 6. Repository Initialization and Engineering Workflow

Before implementing features:

1. Inspect the current repository.
2. Inspect existing files, Git status, dependencies, and configuration.
3. Preserve existing valid code and team contributions.
4. Determine whether the repository is empty or partially initialized.
5. Establish the project architecture.
6. Create an implementation roadmap.
7. Initialize the application if necessary.
8. Begin implementation immediately.

Create and maintain:

- `README.md`
- `CLAUDE.md`
- `IMPLEMENTATION_PLAN.md`
- `PROJECT_STATUS.md`
- `docs/ARCHITECTURE.md`
- `docs/DEPLOYMENT.md`
- `docs/DEMO_GUIDE.md`
- `docs/SECURITY.md`
- `.env.example`

`CLAUDE.md` must contain the permanent project requirements, particularly:

- Product identity.
- Romanian user-facing language requirement.
- Architecture conventions.
- Authentication and authorization rules.
- AI behavior.
- Design system.
- Database conventions.
- Testing requirements.
- Security requirements.
- Deployment constraints.

Keep `PROJECT_STATUS.md` updated throughout development.

It must distinguish between:

- Fully implemented.
- Partially implemented.
- Demonstration mode.
- Blocked by external credentials.
- Deferred.
- Tested.
- Not yet tested.

Do not falsely mark an unfinished feature as complete.

Use small, understandable implementation stages.

Avoid modifying unrelated files unnecessarily.

Never reset the repository, force-push, delete existing branches, or overwrite team members' work.

Do not push to a remote repository without explicit authorization.

---

# 7. Application Architecture

Use a feature-oriented structure with clear responsibilities.

A suggested structure is:

```text
src/
  app/
    (public)/
    (auth)/
    (dashboard)/
    api/
  components/
    ui/
    layout/
    shared/
  features/
    auth/
    users/
    talent/
    organizations/
    social/
    discovery/
    opportunities/
    marketplace/
    bookings/
    events/
    campaigns/
    content/
    licensing/
    messaging/
    notifications/
    subscriptions/
    payments/
    administration/
    ai/
  lib/
    auth/
    database/
    storage/
    validation/
    security/
    localization/
  server/
    services/
    repositories/
    permissions/
    jobs/
  types/
  config/

prisma/
  schema.prisma
  migrations/
  seed.ts

public/

tests/
  unit/
  integration/
  e2e/

docs/

Dockerfile
docker-compose.yml
docker-compose.prod.yml
```

Adapt this structure where necessary.

Avoid creating excessive abstraction layers.

Shared business logic must not be duplicated across pages.

Keep UI components separate from database access.

Database access, authorization checks, payment calculations, AI API calls, and licensing decisions must execute server-side.

---

# 8. Universal Account System

Implement one universal authentication system.

Users must not need separate email addresses or passwords for different roles.

Every registered user receives a personal account.

Additional capabilities can be activated through the same account.

The platform supports the following user experiences:

## 8.1. Guest

An unauthenticated visitor.

Guests can:

- Access the landing page.
- Browse public artist profiles.
- Explore public posts.
- Search for artists.
- Browse public services.
- View public opportunities.
- View public events.
- Access pricing information.
- Open publicly shared portfolios.

Guests cannot:

- Send messages.
- Save favorites.
- Publish content.
- Apply for gigs.
- Request bookings.
- Submit commercial licensing requests.
- Upload event content.

Protected actions should display a clear authentication prompt and return users to their intended action after login.

## 8.2. Client / Fan

The default free registered user experience.

This account is intended for ordinary people who may simply enjoy discovering entertainment talent.

A client does not need to be an artist or professional organizer.

Clients can:

- Explore artistic content.
- Browse the artist discovery feed.
- Follow artists.
- Like and comment on posts.
- Save artists and services.
- Search and filter artists.
- Use limited AI-powered talent discovery.
- Send messages.
- Request service quotes.
- Book artists.
- Publish simple personal gig requests.
- View personal bookings.
- Submit event content.
- Receive commercial content licensing requests.
- Accept, reject, or negotiate content licensing offers.
- Receive creator compensation.

Clients must not be forced into a professional dashboard.

Their default homepage should be a beautiful, content-focused Explore experience.

They should primarily see artwork, artists, recommendations, creative categories, and available services.

## 8.3. Talent

Any registered user can activate a professional Talent profile.

Talent capabilities include:

- Professional public profile.
- Multimedia portfolio.
- Artist posts.
- Service listings.
- Opportunity applications.
- AI-assisted promotion.
- AI-assisted professional profile creation.
- AI-powered gig discovery.
- Booking management.
- Availability management.
- Earnings.
- Professional analytics.
- Content licensing.
- Verified reviews.
- Professional profile sharing.

Talent users retain access to all ordinary client functionality.

A photographer should also be able to hire a musician through the same account.

Do not create a separate authentication system for Talent.

## 8.4. Organization

An organization is a professional workspace controlled by one or more personal user accounts.

Supported organization types include:

- Event organizer.
- Festival organizer.
- Record label.
- Music producer.
- Marketing agency.
- Brand or sponsor.
- Restaurant.
- Hotel.
- Entertainment venue.
- Film production company.
- Creative studio.
- Game development studio.
- Cultural institution.
- Theater.
- Other entertainment-related business.

Organizations can:

- Create professional organization profiles.
- Search artists.
- Publish opportunities.
- Recruit creative professionals.
- Manage applicants.
- Create shortlists.
- Invite artists.
- Create and manage events.
- Build event lineups.
- Request bookings.
- Manage recurring collaborations.
- Create content campaigns.
- Collect event-generated media.
- Request content licenses.
- Track rights verification.
- Manage billing and subscriptions.

An organization must be represented as a separate entity from its owner's personal account.

A single person may own or belong to multiple organizations.

## 8.5. Content Contributor

Content Contributor is a capability available to registered users, not a mandatory separate account type.

An ordinary festival attendee can upload media and receive licensing opportunities without creating a professional Talent profile.

Do not require a paid subscription for contributors.

## 8.6. Platform Administrator

Implement a protected administrative role for platform operations.

Administrators can:

- Manage user reports.
- Review reported content.
- Manage entertainment categories.
- Suspend abusive accounts.
- Review organization verification requests.
- Review disputes.
- Monitor platform activity.
- Manage demo configuration where appropriate.

Administrator privileges must never be assignable through ordinary registration or profile editing.

---

# 9. Authorization and Workspace Switching

Implement server-side authorization for every protected operation.

Do not rely only on hidden frontend buttons.

Users should be able to switch between:

- Personal workspace.
- Talent workspace.
- Organization workspaces.

The active workspace controls navigation and dashboard presentation.

It must not independently grant permissions.

Always validate account ownership, organization membership, and relevant role permissions on the server.

Organization membership should support at least:

- Owner.
- Administrator.
- Recruiter.
- Campaign Manager.
- Finance Manager.

For the initial implementation, Owner and Administrator permissions may cover most organization operations, but the schema should support the additional roles.

Never allow users to access another organization's private data by modifying URL parameters.

Implement explicit permission checks for messages, media, bookings, applicants, campaigns, payments, licenses, and organization settings.

---

# 10. Authentication and Onboarding

Implement polished authentication pages.

Required functionality:

- Registration.
- Login.
- Logout.
- Persistent sessions.
- Password hashing using a secure established implementation.
- Protected routes.
- Account settings.
- Basic profile editing.
- Password reset if a real email provider is configured.
- Clear account validation and error handling.

During onboarding, ask users what they want to accomplish.

Possible intentions include:

- Discover entertainment talent.
- Hire an artist.
- Promote my artistic work.
- Find gigs and professional opportunities.
- Recruit talent for an organization.
- Organize events.
- Create marketing campaigns.
- Share content captured at an event.

Users may select multiple intentions.

Their choices determine initial navigation and onboarding recommendations, not permanent access restrictions.

Allow users to activate Talent capabilities or create an organization later.

Do not overwhelm ordinary clients with a long professional onboarding process.

---

# 11. Entertainment Categories and Skills

Implement a database-driven taxonomy.

Do not hardcode every category throughout the frontend.

Support multiple categories, subcategories, genres, and skills per artist.

Initial categories should include:

## Music and Performance

- Singers.
- Bands.
- DJs.
- Guitarists.
- Pianists.
- Instrumentalists.
- Classical musicians.
- Live performers.

Genres may include pop, rock, jazz, soul, blues, electronic, classical, folk, hip-hop, alternative, indie, and acoustic.

## Music Production

- Music producers.
- Songwriters.
- Composers.
- Mixing engineers.
- Mastering engineers.
- Sound designers.

## Photography

- Event photography.
- Wedding photography.
- Concert photography.
- Portrait photography.
- Fashion photography.
- Commercial photography.
- Editorial photography.

## Film and Video

- Videographers.
- Film producers.
- Directors.
- Cinematographers.
- Video editors.
- Documentary creators.

## Visual Arts

- Painters.
- Illustrators.
- Sculptors.
- Caricature artists.
- Digital artists.
- Live painters.

## Dance and Performance

- Dancers.
- Choreographers.
- Contemporary performers.
- Traditional dance performers.

## Theater and Acting

- Actors.
- Voice actors.
- Improvisation performers.
- Theater artists.

## Street and Circus Entertainment

- Magicians.
- Jugglers.
- Acrobats.
- Street performers.

## Comedy and Hosting

- Stand-up comedians.
- Event hosts.
- Presenters.
- Masters of ceremonies.

## Gaming and Digital Creation

- Game artists.
- Concept artists.
- 3D artists.
- Animators.
- Game composers.
- Motion graphics artists.

## Creative Event Production

- Stage designers.
- Lighting designers.
- Sound engineers.
- Scenographers.

## Content Creation

- UGC creators.
- Short-form video creators.
- Creative storytellers.

All categories displayed to users must be translated into Romanian.

Allow artists to manually select categories and accept or reject AI-generated category suggestions.

Distinguish between profile thumbnails, professional categories, skill tags, and artistic genres.

---

# 12. Public Landing Page

Build a visually impressive, professional public landing page.

The landing page should communicate what RISE does within a few seconds.

Required sections:

## Hero

- Strong brand identity.
- Clear explanation of the platform.
- Prominent primary call to action for discovering artists.
- Secondary call to action for joining as Talent.
- Attractive artistic imagery or a tasteful multimedia composition.

## Talent Discovery

Show a curated preview of artist cards representing different entertainment categories.

## Platform Benefits

Explain the benefits for:

- Artists.
- Individual clients.
- Organizations.
- Brands.
- Content contributors.

## How It Works

Present the journey from artistic talent to discovery, collaboration, and monetization.

## AI Features

Introduce the AI-powered profile builder, matching system, lineup builder, and content discovery tools.

## Emerging Talent

Highlight the platform's mission to support undiscovered creative professionals.

## Pricing Preview

Explain that basic access is free and professional tools are available through optional subscriptions.

## Final Call to Action

Encourage visitors to explore or create an account.

The landing page must not be overloaded with text.

Make it visually attractive, responsive, accessible, and focused on conversion.

Use real seeded application content where appropriate.

Do not display invented platform statistics as actual achievements.

---

# 13. Explore — The Free Client Experience

Build a dedicated public and authenticated content-discovery experience.

This should be the main page for ordinary clients and fans.

The interface should feel like an elegant creative discovery platform rather than a corporate administration dashboard.

Include:

- Featured artists.
- Emerging talent.
- Recommended artist posts.
- Multimedia content cards.
- Entertainment categories.
- Featured services.
- Popular creative styles.
- Public events.
- Recently active artists.
- Search.
- Saved content for authenticated users.

Users should be able to browse without creating a professional profile.

Artist cards must provide fast access to:

- Public profile.
- Portfolio.
- Services.
- Follow action.
- Favorite action.
- Booking request.
- Contact action.

Each feed card should display the appropriate actions based on its content type.

Avoid displaying every possible feature on the same card.

Support responsive layouts:

- Multi-column discovery grids on desktop.
- Comfortable single-column or two-column layouts on mobile.
- Optimized image and video previews.
- Skeleton loading.
- Useful empty states.
- Pagination or incremental loading.

---

# 14. Professional Talent Profiles

Talent profiles are a central part of the application.

They must resemble polished personal creative websites rather than traditional CV documents.

Every Talent profile should support:

- Artist name.
- Profile picture.
- Cover image.
- Professional headline.
- Biography.
- Location.
- Entertainment categories.
- Skills.
- Artistic genres.
- Experience.
- Professional achievements.
- Previous collaborations.
- Portfolio.
- Featured showreel.
- Published services.
- Starting prices.
- Availability.
- Travel preferences.
- Remote availability.
- Spoken languages.
- Social links.
- Website links.
- Verified reviews.
- Completed bookings.
- Public posts.
- Contact action.
- Booking action.

Create a unique public profile slug.

Public profiles should be accessible through shareable links.

Implement profile preview and editing.

Allow artists to organize portfolio content into projects or collections.

Support reordering featured portfolio items.

Allow artists to choose which profile information is public.

Never automatically expose private email addresses, phone numbers, or sensitive account information.

Create profile completeness guidance without treating it as a measurement of artistic talent.

---

# 15. Portfolio and Multimedia Management

Implement a real multimedia library.

Supported media types should include:

- Images.
- Videos.
- Audio.
- GIFs where appropriate.

Each media asset should include relevant metadata:

- Owner.
- File type.
- File size.
- Storage location.
- Original filename.
- Creation date.
- Upload date.
- Visibility.
- Thumbnail.
- Description.
- Tags.
- Processing status.

Artists must be able to:

- Upload media.
- Preview media.
- Edit titles and descriptions.
- Add tags.
- Delete owned media.
- Create portfolio projects.
- Select featured content.
- Reorder content.
- Publish portfolio items.
- Change media visibility.

Use safe file upload validation.

Validate actual file formats rather than trusting filename extensions.

Set configurable size limits.

Generate safe storage identifiers.

Prevent path traversal.

Do not store large binary files directly inside PostgreSQL.

Use persistent media storage.

Private assets must not be accessible through unrestricted public file URLs.

Generate thumbnails and optimized previews where practical.

Do not duplicate original files unnecessarily when the same asset is used in multiple features.

However, always preserve separate usage permissions for different contexts.

---

# 16. AI Profile Builder

Implement an AI-assisted profile creation workflow.

Users can describe themselves in natural language.

The assistant should generate structured suggestions for:

- Professional headline.
- Biography.
- Appropriate categories.
- Relevant skills.
- Artistic genres.
- Portfolio organization.
- Possible service offerings.
- Suggested next steps.

Support manual editing and AI-assisted editing.

Display generated suggestions in editable fields.

Never automatically publish generated content.

Never invent professional experience, awards, qualifications, previous clients, or performance history.

When information is missing, leave the relevant field incomplete or request clarification.

All generated user-facing content must be in Romanian.

Persist approved profile changes.

---

# 17. AI Promotion Studio

Create a dedicated AI Studio for Talent users.

Its purpose is to help artists promote their existing work professionally.

Include the following tools:

## Biography Generator

Generate or improve professional artist biographies.

## Post Assistant

Help artists write promotional posts.

## Portfolio Assistant

Suggest titles, descriptions, categories, tags, and media organization.

## Service Builder

Transform a description of a creative service into a structured commercial listing.

## Career Assistant

Provide practical profile improvement recommendations and relevant opportunity suggestions.

## Showreel Generator

Allow artists to select uploaded photographs and videos, choose a presentation style, choose a duration, and generate a promotional slideshow or montage.

The showreel workflow should be:

1. Select existing media.
2. Choose presentation preferences.
3. Generate an AI-assisted storyboard.
4. Suggest media ordering.
5. Generate titles and captions.
6. Render a real video using FFmpeg.
7. Display rendering progress.
8. Preview the result.
9. Allow the artist to save or download the completed showreel.
10. Optionally publish it as featured profile content.

Use owned or appropriately licensed audio only.

Do not automatically add copyrighted commercial music.

Support a silent showreel when no permitted soundtrack is available.

A functional, attractive slideshow is sufficient for the initial version.

The rendered output should be a real media file, not merely a simulated video player.

Use bounded processing jobs so video generation does not block ordinary application requests.

---

# 18. Social Feed

Implement a lightweight professional artistic social network.

Talent users can publish:

- Artwork.
- Photographs.
- Videos.
- Creative projects.
- Performances.
- Professional announcements.
- Recent achievements.
- Availability updates.

Organizations can publish:

- Professional announcements.
- Project updates.
- Event announcements.
- Creative initiatives.

Support:

- Post creation.
- Editing.
- Deletion.
- Media attachments.
- Likes.
- Comments.
- Follows.
- Saved posts.
- Public profile links.
- Report actions.

The social module should prioritize creative discovery and professional value.

Do not attempt to reproduce every feature of Instagram or LinkedIn.

Keep interactions simple and reliable.

A public artwork post must not automatically grant anyone commercial usage rights.

Clearly distinguish between public social content and content explicitly submitted for a campaign.

---

# 19. Artist Discovery and Search

Create a dedicated artist discovery page.

Implement traditional search and filtering.

Searchable information should include:

- Artist name.
- Headline.
- Biography.
- Categories.
- Skills.
- Artistic genres.
- Location.
- Service descriptions.
- Public portfolio metadata.

Filters should include:

- Category.
- Subcategory.
- Genre.
- Location.
- Budget range.
- Availability.
- Remote work.
- Travel availability.
- Experience where available.
- Verified reviews.
- Emerging talent preference.

Use server-side filtering and pagination.

Create appropriate database indexes.

Results should display attractive Talent Cards containing:

- Thumbnail.
- Artist name.
- Professional headline.
- Main category.
- Relevant tags.
- Location.
- Starting price where available.
- Review summary.
- Featured media.
- Profile action.
- Save action.
- Contact or booking action.

Do not present artists without reviews as low-quality artists.

Support an explicit emerging talent discovery mode.

Paid subscriptions must not artificially increase an artist's relevance score.

---

# 20. AI Talent Finder

Implement natural-language talent discovery.

Example use case:

A restaurant owner wants a jazz band to perform every Friday evening within a specified budget.

The AI should extract structured requirements such as:

- Required talent category.
- Preferred genre.
- Skills.
- Location.
- Dates.
- Recurrence.
- Budget.
- Number of performers.
- Travel requirements.
- Collaboration type.

The AI must not invent search results.

Use the following architecture:

1. Receive the user's natural-language query.
2. Extract structured requirements through the AI provider.
3. Validate the extracted requirements.
4. Query actual database records.
5. Apply hard eligibility filters.
6. Calculate relevance using deterministic matching logic.
7. Optionally use AI to improve semantic interpretation and explain results.
8. Return existing artist IDs and associated match explanations.
9. Display the results in the normal discovery interface.

Use configurable relevance weights for:

- Category compatibility.
- Skills and genre compatibility.
- Location.
- Confirmed availability.
- Budget compatibility.
- Portfolio relevance.
- Collaboration preferences.

Distinguish unknown information from confirmed incompatibility.

Never invent availability or prices.

Avoid presenting compatibility percentages as scientifically validated measurements.

If scores are displayed, clearly identify them as estimated compatibility indicators.

The system evaluates compatibility with a specific opportunity, not the intrinsic quality or value of a person.

For employment-related opportunities, present relevant results for human review rather than automatically accepting, rejecting, or ranking candidates for a final hiring decision.

Do not use sensitive personal characteristics in matching.

---

# 21. Gigs and Jobs

Implement a complete opportunity marketplace.

Clients and organizations can create opportunities.

Talent users can discover and apply to them.

Supported opportunity types:

- One-time gig.
- Recurring gig.
- Freelance project.
- Creative collaboration.
- Audition.
- Long-term collaboration.
- Employment opportunity.
- Entertainment production project.

Each opportunity should contain:

- Title.
- Description.
- Publisher.
- Organization where applicable.
- Associated event where applicable.
- Opportunity type.
- Categories.
- Required skills.
- Location.
- Remote or on-site requirement.
- Start date.
- End date.
- Duration.
- Recurrence information.
- Number of artists needed.
- Application deadline.
- Budget type.
- Budget amount or range.
- Currency.
- Additional requirements.
- Optional media.
- Publication status.

Support payment configurations:

- Fixed price.
- Hourly rate.
- Per performance.
- Budget range.
- Negotiable.
- Undisclosed.
- Explicitly unpaid.

Never ambiguously present an unpaid opportunity as paid.

Opportunity states:

- Draft.
- Published.
- Paused.
- Closed.
- Cancelled.
- Completed where appropriate.

Allow authorized publishers to edit, close, reopen eligible opportunities, and review applications.

---

# 22. AI Gig Creator

Allow clients and organizations to describe a professional opportunity in natural language.

Generate:

- Suggested title.
- Professional description.
- Relevant category.
- Required skills.
- Opportunity type.
- Structured requirements.
- Budget information if provided.
- Suggested application instructions.

Identify missing critical information.

If the description contains multiple distinct talent requirements, suggest separate linked opportunities rather than forcing everything into one gig.

Do not invent budgets, dates, locations, or commitments.

Allow users to edit the generated draft before publication.

Never automatically publish without user confirmation.

---

# 23. Opportunity Applications

Talent users must be able to apply directly using their existing professional profile.

An application should support:

- Selected Talent profile.
- Introductory message.
- Relevant portfolio items.
- Proposed price.
- Optional notes.
- Submission date.
- Application status.

Implement application status transitions:

- Submitted.
- Under review.
- Shortlisted.
- Negotiation.
- Accepted.
- Rejected.
- Withdrawn.

Prevent duplicate active applications for the same Talent profile and opportunity.

Provide an applicant dashboard for opportunity publishers.

Provide a personal application dashboard for artists.

Organizations must be able to:

- View applicant profiles.
- Review selected portfolio content.
- Save applicants.
- Shortlist applicants.
- Contact applicants.
- Update application statuses.
- Send collaboration offers.

AI may help artists draft application messages.

It must not fabricate qualifications.

An accepted application does not automatically mean a paid booking exists.

Allow accepted applications to lead into a separate offer or booking workflow.

---

# 24. AI Gig Finder

Provide a prominent action inside the Talent dashboard that discovers opportunities based on the artist's profile.

The matching system should analyze:

- Categories.
- Skills.
- Genres.
- Location.
- Availability.
- Preferred collaboration types.
- Service prices.
- Portfolio tags.
- Career preferences.

Return actual published opportunities from the database.

Display explanations describing why each opportunity may be relevant.

Allow artists to save, open, or apply to recommendations.

Do not automatically apply on the artist's behalf.

Support optional notification preferences for new relevant opportunities.

This creates a two-way matching ecosystem:

- Clients and organizations discover suitable artists.
- Artists discover suitable opportunities.

Reuse the same underlying matching infrastructure where practical.

---

# 25. Services Marketplace

Implement a dedicated marketplace for creative services.

Talent users can publish commercial service listings independently of gig postings.

Examples include:

- Wedding photography.
- Portrait photography.
- Festival videography.
- Acoustic performances.
- DJ performances.
- Music production.
- Mixing and mastering.
- Illustration.
- Caricature drawing.
- Live painting.
- Voice acting.
- Video editing.
- Game art.

Each service should support:

- Title.
- Category.
- Description.
- Gallery.
- Thumbnail.
- Pricing type.
- Base price.
- Currency.
- Estimated duration.
- Deliverables.
- Location restrictions.
- Remote availability.
- Additional options.
- Cancellation terms.
- Publication status.

Supported pricing models:

- Fixed price.
- Hourly price.
- Starting price.
- Per event.
- Custom quote.

Artists must be able to create and manage multiple services.

Clients should discover services through marketplace search or directly through an artist profile.

Use booking requests instead of instant purchase for services that require artist availability confirmation.

---

# 26. Booking and Offer System

Implement a complete simplified booking lifecycle.

Booking flow:

1. Client discovers a Talent profile or service.
2. Client submits a booking request.
3. Client provides the date, location, requirements, and optional budget.
4. Artist reviews the request.
5. Artist accepts, declines, or proposes a custom offer.
6. Client reviews the proposed terms.
7. Client confirms the offer.
8. Payment is initiated in the configured payment mode.
9. Booking is confirmed.
10. Service is completed.
11. Settlement or simulated settlement is recorded.
12. Participants can submit verified reviews.

Implement separate status models for:

- Booking.
- Offer.
- Payment.

Do not use one overloaded status field for everything.

Suggested booking states:

- Requested.
- Negotiating.
- Awaiting confirmation.
- Awaiting payment.
- Confirmed.
- In progress.
- Completed.
- Cancelled.
- Disputed.

Validate state transitions on the backend.

Prevent users from accepting their own offers where inappropriate.

Prevent duplicate payment operations.

Recheck availability before booking confirmation.

Use database transactions to prevent conflicting confirmations where practical.

Support cancellation and refund records.

Do not claim real payment protection when the application is operating in simulation mode.

---

# 27. Availability Calendar

Implement a simplified artist availability system.

Artists can:

- Mark unavailable dates.
- Mark available periods.
- Specify recurring availability where practical.
- View confirmed bookings.
- Manage scheduling conflicts.

Organizations and clients should be able to view appropriate public availability information without accessing private calendar details.

AI matching should consider availability.

If availability is not known, display that confirmation is required.

Do not treat an empty calendar as guaranteed availability.

---

# 28. Event Management

Implement events as separate entities from opportunities.

An event can contain multiple talent requirements and multiple gig postings.

Examples:

- Music festival.
- Wedding.
- Concert.
- Corporate event.
- Restaurant entertainment program.
- Art exhibition.
- Cultural event.
- Gaming event.

Each event should include:

- Name.
- Description.
- Owner.
- Organization if applicable.
- Start and end dates.
- Location.
- Event type.
- Expected audience size.
- Entertainment budget.
- Currency.
- Visibility.
- Event status.
- Cover image.
- Associated opportunities.
- Associated bookings.
- Associated campaigns.
- Associated content submissions.

Provide event dashboards showing:

- Event overview.
- Required talent.
- Open opportunities.
- Applicants.
- Selected artists.
- Confirmed bookings.
- Estimated costs.
- Remaining budget.
- Content collection.
- Associated campaigns.

Support private events.

Private event details must only be available to authorized users.

An individual client's wedding must not automatically appear publicly.

---

# 29. AI Event Lineup Builder

This is a flagship feature.

Implement an intelligent entertainment planning assistant.

An organization should be able to describe an event, its atmosphere, audience, required creative services, and total budget.

The assistant should:

1. Extract event requirements.
2. Identify necessary talent categories.
3. Suggest a structured lineup.
4. Search the database for suitable artists.
5. Consider budget and confirmed availability.
6. Calculate estimated costs.
7. Suggest alternative artists.
8. Identify missing talent requirements.
9. Allow users to replace individual lineup members.
10. Allow users to adjust budgets.
11. Save the proposed lineup.
12. Generate draft gig postings for unfilled positions.
13. Allow authorized users to send collaboration invitations.

Example lineup positions:

- Live music.
- DJ.
- Photographer.
- Videographer.
- Live painter.
- Street performer.
- Event host.

Perform all financial calculations in application code.

Never rely on language model arithmetic for final budget totals.

Clearly distinguish between:

- Confirmed costs.
- Advertised starting prices.
- Estimated costs.
- Unknown prices.

Do not represent a suggested lineup as confirmed bookings.

The event organizer must approve invitations and offers.

This feature should be visually compelling and easy to demonstrate during the hackathon.

---

# 30. Event Content Collection

Implement a module that allows organizers to collect authentic user-generated content from events.

Each event can have a dedicated content submission page.

Organizers can generate:

- A shareable submission link.
- A downloadable QR code pointing to the submission page.

A festival attendee should be able to scan the QR code, open the submission page on a mobile device, authenticate or register, and upload photos or videos.

The upload workflow must be simple.

Contributors can:

- Select media.
- Add an optional description.
- Associate content with the event.
- Choose permitted visibility.
- Indicate whether they are open to commercial licensing requests.
- Confirm appropriate upload declarations.
- Submit content.

Submitting media does not automatically grant commercial advertising rights.

Support distinct visibility modes:

- Private.
- Accessible to authorized event organizers.
- Accessible to specifically authorized campaigns.
- Public, when explicitly selected.

Do not grant all organizations unrestricted access to every uploaded asset.

Public social posts and event content submissions must remain separate concepts.

---

# 31. Event Content Library

Create an event-specific multimedia library for authorized organizers.

Display:

- Content thumbnails.
- Creator information.
- Submission dates.
- Media types.
- Descriptions.
- Tags.
- Visibility.
- Commercial licensing availability.
- Processing status.
- Rights review indicators.
- Associated campaigns.

Support:

- Search.
- Filtering.
- Sorting.
- Previewing.
- Selecting multiple assets.
- Creating candidate collections.
- Requesting permissions through authorized campaign workflows.

Protect original media files.

Authorized campaign reviewers may preview media according to its visibility settings.

Original-quality commercial downloads must be controlled separately from preview access.

---

# 32. AI Content Analysis

Implement AI-assisted multimedia classification.

The system should help organize event content through:

- Generated descriptions.
- Relevant tags.
- Scene classification.
- Media categories.
- Technical metadata.
- Campaign relevance.
- Potential rights-review flags.

Potential tags may describe:

- Stage performance.
- Audience atmosphere.
- Product visibility.
- Brand activation.
- Outdoor scenery.
- Festival experience.
- Artistic performance.
- Interview.
- Behind-the-scenes content.

For videos, analyze representative extracted frames when direct video analysis is not available.

Use FFmpeg to extract a limited number of frames.

Do not send unnecessarily large files to AI providers.

Use image-capable AI models only when configured and appropriate.

If actual multimodal AI is unavailable, fall back to user-provided metadata and clearly identify the resulting limitations.

Do not pretend that video content was analyzed when only its description was processed.

The system may flag:

- Recognizable people.
- Possible copyrighted audio.
- Visible performers.
- Potential third-party content.
- Possible event restrictions.

These flags are review prompts, not legal determinations.

Do not implement facial recognition or identity inference.

Do not claim that AI can automatically establish copyright ownership or guarantee commercial rights clearance.

---

# 33. Brand and Campaign Management

Implement brand campaign functionality inside Organization workspaces.

Organizations with relevant capabilities can create marketing campaigns associated with events or independent creative projects.

A campaign should include:

- Campaign name.
- Organization.
- Associated event where applicable.
- Description.
- Campaign objectives.
- Desired media types.
- Creative brief.
- Required scenes or visual elements.
- Intended distribution platforms.
- Organic or paid advertising usage.
- Usage duration.
- Territory.
- Compensation model.
- Compensation budget.
- Submission deadline.
- Campaign status.

Examples of campaign objectives:

- Authentic festival recap.
- Social media advertising.
- Brand awareness.
- Product promotion.
- Artist promotion.
- Event sponsorship content.

Allow manual campaign creation and AI-assisted brief creation.

The AI Campaign Builder should convert natural-language instructions into structured campaign drafts.

Do not automatically publish campaigns without confirmation.

Campaigns should be able to receive eligible content submissions and select existing assets when their visibility permits it.

---

# 34. AI Campaign Content Finder

Build a search and recommendation tool for organizations looking for relevant event-generated content.

A brand should be able to describe the content it needs using natural language.

The system should:

1. Extract relevant campaign requirements.
2. Search media assets the organization is authorized to access.
3. Apply relevant media type and visibility filters.
4. Evaluate metadata and available AI-generated tags.
5. Return existing media assets.
6. Explain their relevance.
7. Identify outstanding rights-review flags.
8. Allow reviewers to save candidates.
9. Allow reviewers to initiate licensing requests.

Never generate fake media results.

Never expose private content through AI search.

Do not use visual matching claims when the available data only supports text-based matching.

The campaign dashboard should display the full content discovery and permission workflow.

---

# 35. Rights and Licensing Management

Implement a dedicated module for commercial content permissions.

This functionality is especially important because the person uploading content may not own every right required for commercial usage.

The platform must distinguish between:

- Content ownership claims.
- Permission granted by the contributor.
- Copyright ownership.
- Music rights.
- Performer rights.
- Image and privacy rights.
- Event restrictions.
- Other relevant third-party rights.

Do not treat the contributor's acceptance as automatic clearance of all rights.

## License Requests

A brand or authorized organization can send a license request for a selected content asset.

The request must include:

- Requesting organization.
- Recipient.
- Content asset.
- Associated campaign.
- Intended usage.
- Distribution platforms.
- Organic or paid advertising usage.
- Territory.
- Usage start date.
- Usage end date.
- Editing permissions.
- Attribution requirements.
- Compensation.
- Currency.
- Additional terms.

The creator must be able to:

- Review the full request.
- Accept the proposed conditions.
- Reject the request.
- Propose different conditions.

Store versions of negotiated terms.

An accepted version should not be silently modified.

## Rights Review

Implement separate review records for relevant rights categories.

Possible review statuses:

- Not assessed.
- Review required.
- Evidence requested.
- Under review.
- Verified.
- Not applicable.
- Rejected.

Only authorized reviewers should be able to update verification states.

Require an appropriate explanation or evidence reference for meaningful verification decisions.

AI may suggest which checks should be performed.

AI must not independently mark rights as legally verified.

## License Lifecycle

Maintain separate statuses for:

- Permission request.
- Rights review.
- License.
- Compensation payment.

Suggested license states:

- Draft.
- Awaiting creator permission.
- Awaiting additional verification.
- Ready for activation.
- Active.
- Expired.
- Revoked or terminated where applicable.
- Rejected.

A license cannot become active unless the required permission and rights-review conditions are satisfied.

Payment conditions must also be satisfied where applicable.

## Campaign-Ready Library

Create a view showing assets whose required permissions and verification records have been completed.

Display:

- Active licenses.
- Permitted usage.
- Expiration dates.
- Distribution restrictions.
- Compensation status.
- Supporting documentation.

Restrict original-quality commercial downloads to authorized users with appropriate active permissions.

Use clear warnings for pending or expired rights.

Do not claim that technical download restrictions can prevent misuse of previously downloaded files.

Maintain an audit trail.

For the hackathon, manual rights verification and explicitly simulated evidence are acceptable.

Never present simulated verification as an actual legal certification.

---

# 36. Creator Rewards and Earnings

Content contributors should be able to receive compensation without activating a professional Talent profile.

Support:

- Fixed financial compensation.
- Negotiated financial compensation.
- Explicitly agreed non-financial rewards.
- Unpaid permission grants when knowingly accepted.

Create a unified earnings interface for eligible users.

Show:

- Service earnings.
- Gig earnings.
- Content licensing earnings.
- Pending amounts.
- Completed transactions.
- Platform fees.
- Payout records.
- Refunds where applicable.

Distinguish actual settled earnings from simulated or pending transactions.

Never label internal accounting records as a bank account or real wallet.

---

# 37. Messaging System

Implement one centralized messaging infrastructure.

Support conversations between:

- Clients and artists.
- Organizations and artists.
- Artists and other artists.
- Brands and content contributors.

Conversations may be associated with:

- General inquiries.
- Booking requests.
- Applications.
- Opportunities.
- Events.
- Campaigns.
- License requests.

Provide:

- Conversation list.
- Message history.
- Message composer.
- Unread counts.
- Read status.
- Relevant context links.
- Text messages.
- Authorized attachments where practical.

Use polling or another straightforward update mechanism initially.

Real-time WebSockets are optional if they introduce unnecessary complexity.

Users must only be able to access conversations in which they are authorized participants.

AI-assisted message drafting is optional.

AI must never send messages, accept offers, or negotiate binding terms without explicit user action.

---

# 38. Notifications

Implement persistent in-app notifications.

Relevant notification types include:

- New messages.
- New booking requests.
- Booking updates.
- New opportunities.
- Application updates.
- Collaboration invitations.
- New campaign requests.
- License requests.
- Rights review updates.
- License expiration reminders.
- Payment status changes.
- New followers.
- Relevant AI opportunity recommendations.

Support:

- Notification center.
- Unread badge.
- Mark as read.
- Mark all as read.
- Contextual navigation.

Create notifications from real business events.

Avoid creating duplicate notifications for repeated requests.

Allow notification preferences where practical.

Do not depend on external email delivery for core functionality.

---

# 39. Reviews and Reputation

Implement verified reviews associated with completed collaborations.

Reviews should support:

- Rating.
- Written feedback.
- Review author.
- Reviewed Talent or organization.
- Associated completed booking.
- Creation date.

Prevent users from reviewing themselves.

Prevent duplicate reviews for the same eligible collaboration.

Do not allow fabricated reviews to appear as verified.

Clearly identify demonstration data.

Display artists without reviews neutrally.

The platform should never imply that emerging artists are inherently less capable.

Allow abusive reviews to be reported.

---

# 40. Business Model and Pricing

Implement a configurable hybrid business model.

The approved conceptual model is:

- Free basic access.
- Optional professional subscriptions.
- Transaction commissions.
- Optional AI credits.
- B2B campaign products.
- Enterprise services.

## Client Free

Price: EUR 0 per month.

Includes:

- Explore.
- Artist discovery.
- Profile browsing.
- Favorites.
- Social interactions.
- Messaging.
- Personal opportunity requests.
- Booking requests.
- Limited AI discovery.
- Event content submissions.
- Content licensing participation.

Clients pay for booked services, not for ordinary platform access.

## Talent Free

Price: EUR 0 per month.

Includes:

- Professional Talent profile.
- Standard portfolio.
- Artist posts.
- Service listings.
- Applications to opportunities.
- Booking management.
- Limited AI usage.
- Basic professional statistics.

Suggested transaction commission: 10%.

## Talent Pro

Suggested price: EUR 9.99 per month.

Includes:

- Everything in Talent Free.
- Expanded AI usage.
- Expanded portfolio capabilities.
- Advanced profile customization.
- More showreel generation capacity.
- Advanced analytics.
- Expanded promotional tools.

Suggested transaction commission: 5%.

## Organization Free

Price: EUR 0 per month.

Includes:

- Organization profile.
- Artist discovery.
- Limited opportunity postings.
- Basic event management.
- Basic applicant management.
- Limited AI features.

## Organization Pro

Suggested price: EUR 29.99 per month.

Includes:

- Expanded opportunity management.
- Advanced event management.
- Expanded AI talent discovery.
- AI lineup generation.
- Advanced shortlists.
- Expanded team capabilities.
- Recruitment analytics.

## Campaign Products

Support the concept of:

- Campaign add-ons.
- Paid event content collection packages.
- Dedicated brand subscriptions.
- AI multimedia-processing allowances.
- Enterprise agreements.

Do not invent final commercial prices for these packages.

Represent them through configurable plans or contact-based pricing until commercial pricing is approved.

## Transaction Commission Rules

Apply configurable commissions to eligible marketplace transactions.

Eligible transactions may include:

- Artist bookings.
- Creative service purchases.
- Freelance projects.
- One-time performances.
- Commercial content licensing when configured.

Do not automatically claim a commission from external employment contracts or multi-year record-label agreements.

Monetize complex professional recruitment primarily through organization subscriptions or legally reviewed B2B services.

Store monetary values in integer minor units.

Store commission rates as configuration, not scattered hardcoded constants.

Persist the actual commission rate applied to each transaction.

Changing a plan later must not retroactively alter previous transactions.

Display transparent fee calculations.

The suggested prices and rates are product configuration defaults, not financially validated permanent commercial commitments.

---

# 41. AI Credits and Usage Limits

Implement configurable AI usage allowances.

Distinguish between:

- Free AI usage.
- Subscription allowances.
- Additional credit purchases.
- Demonstration allowances.

Example AI actions include:

- Profile generation.
- Post generation.
- Gig creation.
- Talent search.
- Showreel generation.
- Event lineup generation.
- Campaign creation.
- Media analysis.

Do not treat credits as withdrawable money.

Create persistent usage records.

Validate usage allowances server-side.

Use transactional deduction or reservation of credits to prevent race conditions.

Handle failed generations fairly.

Avoid consuming multiple credits for accidental duplicate requests.

Make usage limits configurable.

Do not make basic artist visibility or opportunity applications dependent on purchasing AI credits.

---

# 42. Payments and Subscriptions

Implement a payment provider abstraction.

Support the following modes:

- Disabled.
- Demonstration or simulated payments.
- Stripe test mode.
- Future production mode.

The default hackathon deployment should operate in clearly identified demonstration mode unless valid Stripe test configuration is available.

Demonstration mode must persist realistic transaction records and display the correct booking and payment state transitions.

Do not request real card details in simulated checkout.

Do not represent simulated money as real money.

For Stripe integration, use official SDKs and established marketplace payment patterns.

Use Stripe Connect as the intended future infrastructure for payments to artists and creators.

Support the architectural foundations for:

- Payment creation.
- Checkout.
- Transaction fee calculation.
- Payment confirmation.
- Refunds.
- Subscriptions.
- Marketplace payouts.

Real production payment functionality requires appropriate payment-provider configuration, connected-account onboarding, legal review, and operational procedures.

Do not enable live payment processing by default.

When implementing actual Stripe test functionality:

- Create payments server-side.
- Verify webhook signatures.
- Use idempotency.
- Never trust amounts provided by the browser.
- Validate ownership and transaction status.
- Persist external payment identifiers.
- Confirm payments through authoritative provider events.
- Prevent duplicate processing.

Do not implement a custom financial custody system or describe an unsupported payment mechanism as escrow.

---

# 43. AI Architecture and Safety

Create a centralized AI service.

Avoid separate ad hoc SDK integrations inside individual UI components.

The AI layer should support:

- Configurable provider.
- Configurable model.
- Structured outputs.
- Schema validation.
- Prompt templates.
- Request timeouts.
- Controlled retries.
- Usage tracking.
- Error handling.
- Rate limits.
- Token limits.
- Cost-aware configuration.
- Appropriate caching where safe.

Create dedicated AI functions for:

- Profile generation.
- Biography improvement.
- Skill extraction.
- Post generation.
- Service generation.
- Opportunity generation.
- Talent search intent extraction.
- Opportunity matching assistance.
- Application drafting.
- Event planning.
- Lineup suggestions.
- Campaign generation.
- Media metadata extraction.
- Campaign content matching.
- Rights review suggestions.

Use Zod or equivalent validation for structured AI responses.

Never execute AI-generated SQL directly.

Never allow an AI response to bypass authorization checks.

Treat uploaded content and user-generated text as untrusted input.

Prevent prompt injection from granting access to private data or privileged operations.

Do not include unnecessary private user data in AI requests.

AI-generated results must be validated against actual database records.

Important financial, legal, publishing, licensing, messaging, and booking actions require explicit confirmation.

## AI Fallback

If AI credentials are missing or an API request fails:

- Keep the application functional.
- Provide deterministic matching based on existing categories and tags.
- Provide manual form editing.
- Provide template-based drafts where appropriate.
- Display understandable Romanian notices describing the unavailable AI functionality.

Never silently pretend that a deterministic fallback is a real AI response.

---

# 44. Global AI Assistant

Provide a contextual AI assistant accessible from authenticated application pages.

Use an unobtrusive floating action or dedicated assistant interface.

The assistant adapts to the current workspace.

For clients, it can help discover artists and services.

For Talent users, it can help discover opportunities and improve professional content.

For organizations, it can help build events, create opportunities, search artists, and prepare campaigns.

For campaign managers, it can help discover eligible content and understand outstanding review requirements.

The assistant may navigate users to relevant pages and generate drafts.

It must not autonomously complete binding commercial actions.

The global assistant should reuse existing AI tools and business services rather than duplicating business logic.

All assistant responses must be in Romanian.

---

# 45. Dashboard Experiences

Build role-specific dashboards.

## Client Dashboard

Keep it simple and discovery-oriented.

Include:

- Explore.
- Favorite artists.
- Saved services.
- Personal requests.
- Bookings.
- Messages.
- Submitted content.
- Licensing requests.
- Account settings.

The default Client experience should not resemble a complex organization dashboard.

## Talent Dashboard

Include:

- Professional overview.
- Profile completion.
- Profile editing.
- Portfolio management.
- Artist posts.
- Services.
- Recommended opportunities.
- Applications.
- Bookings.
- Availability.
- AI Studio.
- Content licensing.
- Earnings.
- Analytics.
- Subscription settings.

Show meaningful statistics derived from actual application records.

## Organization Dashboard

Include:

- Organization overview.
- Talent discovery.
- Shortlists.
- Events.
- Lineup Builder.
- Opportunity postings.
- Applicants.
- Bookings.
- Campaigns.
- Content collection.
- Content library.
- Rights and licenses.
- Team management.
- Billing.

Provide a clean overview of active operations.

Use dashboard cards, tables, status badges, and meaningful actions.

## Administration Dashboard

Include:

- User overview.
- Reported content.
- Suspended accounts.
- Organization verification requests.
- Category management.
- Disputes.
- Basic system information.

Protect all administrative routes.

---

# 46. User Interface and Design System

The design quality is extremely important.

RISE must look like a modern, polished entertainment startup.

The visual identity should communicate creativity, professionalism, trust, and opportunity.

Do not build a generic dashboard template with random colors and excessive cards.

Do not make the application visually overwhelming.

## Design Direction

Use a modern editorial and creative marketplace aesthetic.

Combine:

- Strong typography.
- Generous whitespace.
- Clean navigation.
- High-quality artistic media.
- Comfortable spacing.
- Consistent cards.
- Clear information hierarchy.
- Subtle shadows.
- Restrained animations.
- Responsive layouts.

Suggested visual identity:

- Deep charcoal or near-black primary text.
- Off-white or light neutral backgrounds.
- A vibrant purple or violet brand accent.
- Carefully controlled secondary accent colors.
- Soft neutral surfaces.
- Dark presentation sections where they enhance multimedia.

Choose a coherent palette and define it using design tokens.

Do not use excessive gradients, neon effects, glassmorphism, or decorative animations.

Use a light-first application experience with carefully designed dark sections.

An optional dark mode may be added after the main experience is complete.

## Typography

Use a modern readable sans-serif font such as Inter, Manrope, or a suitable equivalent.

Use consistent typography scales.

Ensure proper support for Romanian diacritics.

## Components

Create reusable components for:

- Buttons.
- Inputs.
- Select menus.
- Textareas.
- Dialogs.
- Dropdowns.
- Cards.
- Badges.
- Avatars.
- Tabs.
- Tables.
- Filters.
- Pagination.
- Search bars.
- Notifications.
- Media upload zones.
- Empty states.
- Skeletons.
- Progress indicators.
- Status timelines.
- Pricing cards.
- Dashboard statistics.

## Navigation

Public pages should have a clean top navigation.

Authenticated desktop workspaces may use a left sidebar and a top header.

Include a workspace switcher.

Mobile navigation must remain simple and accessible.

Avoid showing every module to every user.

Only display capabilities relevant to the active workspace.

## Visual Consistency

Use consistent:

- Border radii.
- Spacing.
- Button heights.
- Input heights.
- Icon sizes.
- Color usage.
- Status colors.
- Modal behavior.
- Hover states.
- Focus states.

Ensure readable contrast.

Support keyboard navigation.

Use semantic HTML and accessible form labels.

Do not rely only on color to communicate status.

## Multimedia Presentation

Artist portfolios and Explore pages should emphasize photographs, artwork, and performance content.

Use consistent media aspect ratios.

Avoid layout shifts caused by unloaded images.

Use tasteful placeholders when media is unavailable.

Do not show broken image links.

Use locally available, properly licensed demonstration assets rather than relying entirely on unstable external image URLs.

---

# 47. Required Pages and Routes

Create coherent routing for the application.

Suggested public routes:

```text
/
 /explore
 /talent
 /talent/[slug]
 /marketplace
 /services/[id]
 /opportunities
 /opportunities/[id]
 /events
 /events/[slug]
 /organizations/[slug]
 /pricing
 /login
 /register
```

Suggested Client routes:

```text
/app
/app/favorites
/app/requests
/app/bookings
/app/content
/app/license-requests
/app/messages
/app/notifications
/app/settings
```

Suggested Talent routes:

```text
/app/talent
/app/talent/profile
/app/talent/portfolio
/app/talent/posts
/app/talent/services
/app/talent/opportunities
/app/talent/applications
/app/talent/bookings
/app/talent/availability
/app/talent/ai-studio
/app/talent/earnings
/app/talent/analytics
```

Suggested Organization routes:

```text
/app/organizations
/app/organizations/[id]
/app/organizations/[id]/talent
/app/organizations/[id]/events
/app/organizations/[id]/events/[eventId]
/app/organizations/[id]/opportunities
/app/organizations/[id]/applications
/app/organizations/[id]/shortlists
/app/organizations/[id]/bookings
/app/organizations/[id]/campaigns
/app/organizations/[id]/content
/app/organizations/[id]/licenses
/app/organizations/[id]/team
/app/organizations/[id]/billing
```

Additional routes:

```text
/events/[slug]/submit-content
/app/ai
/admin
/api/health
```

These are suggested internal route structures.

Adapt them if needed.

All displayed navigation labels must be Romanian.

Every visible navigation item must lead to a meaningful implemented page.

Do not expose unfinished routes as if they were complete.

---

# 48. Database Requirements

Design a normalized PostgreSQL database using Prisma.

Expected entities include:

## Identity and Permissions

- User.
- AuthenticationAccount.
- Session.
- UserSettings.
- TalentProfile.
- Organization.
- OrganizationMember.
- OrganizationVerification.

## Taxonomy

- Category.
- Skill.
- TalentCategory.
- TalentSkill.

## Multimedia and Social

- MediaAsset.
- PortfolioCollection.
- PortfolioItem.
- Post.
- PostMedia.
- Comment.
- Like.
- Follow.
- Favorite.

## Marketplace and Opportunities

- Service.
- ServiceOption.
- Opportunity.
- OpportunitySkill.
- Application.
- ApplicationPortfolioItem.
- Offer.
- Booking.
- AvailabilityPeriod.
- Review.

## Events

- Event.
- EventTalentRequirement.
- EventLineup.
- EventLineupItem.
- EventOrganization.
- Shortlist.
- ShortlistItem.

## Campaigns and Licensing

- Campaign.
- CampaignMediaCandidate.
- ContentSubmission.
- MediaAnalysis.
- LicenseRequest.
- LicenseTermsVersion.
- RightsCheck.
- RightsEvidence.
- License.
- LicenseUsageRecord.

## Communication

- Conversation.
- ConversationParticipant.
- Message.
- Notification.

## Commercial

- SubscriptionPlan.
- Subscription.
- PlanEntitlement.
- Payment.
- Transaction.
- Refund.
- PayoutRecord.
- AICreditTransaction.
- AIUsageRecord.

## Operations

- ProcessingJob.
- Report.
- AuditLog.
- PlatformSettings.

Adapt names and relationships according to the final implementation.

Do not create unused database tables solely to make the architecture appear more sophisticated.

For each important entity, define:

- Ownership.
- Visibility.
- Authorization requirements.
- Creation timestamp.
- Update timestamp.
- Status where applicable.
- Relevant foreign keys.
- Appropriate indexes.
- Uniqueness constraints.
- Deletion behavior.

Use relational integrity.

Avoid unnecessary polymorphic relationships that weaken database constraints.

Define clear lifecycle rules for bookings, payments, opportunities, applications, campaigns, and licenses.

Use database transactions for critical multi-record updates.

Create and test actual database migrations.

---

# 49. Security and Privacy

Treat the application as publicly accessible software.

Implement essential protections:

- Secure password handling.
- Server-side authorization.
- Input validation.
- Output sanitization where needed.
- CSRF protections appropriate to the authentication architecture.
- Secure session cookies.
- Rate limiting.
- Authentication throttling.
- Safe redirects.
- File upload validation.
- Protection against path traversal.
- Protection against unauthorized object access.
- Safe database queries.
- Security headers.
- Controlled error messages.
- Environment variable validation.
- Protection against accidental secret exposure.

Sensitive operations must be audited appropriately.

Do not log passwords, API keys, session tokens, private payment information, or unnecessary personal data.

Use generic public error messages where appropriate while preserving useful server-side debugging logs.

Keep private contact information private by default.

Implement basic reporting, blocking, and moderation capabilities.

Provide account privacy settings.

Include clearly marked preliminary privacy and terms pages in Romanian.

Do not represent placeholder legal documents as finalized legal advice or verified regulatory compliance.

For initial release assumptions, restrict commercial transactions and content licensing participation to adults.

Document the need for production legal review covering:

- Data protection.
- Copyright.
- Image rights.
- Performer rights.
- Marketplace obligations.
- Payment processing.
- Taxation.
- Employment-related AI requirements.
- Consumer protection.

Do not automatically reject people from employment opportunities through AI.

---

# 50. Performance and Reliability

The application should run smoothly on a normal VPS.

Implement:

- Optimized database queries.
- Appropriate indexes.
- Pagination.
- Bounded list sizes.
- Image optimization.
- Thumbnail generation.
- Lazy media loading.
- Controlled video playback.
- Background multimedia processing where appropriate.
- Request timeouts.
- Sensible caching.
- Loading states.
- Error boundaries.
- Retry mechanisms where safe.

Do not load all artists, posts, or media files at once.

Do not autoplay multiple large videos simultaneously.

Ensure private authenticated data is not incorrectly cached and shared between users.

Avoid expensive AI calls for every ordinary page render.

AI generation should be initiated by meaningful user actions or controlled background jobs.

Use configurable concurrency and processing limits.

Prefer predictable reliability over unnecessarily elaborate animations.

---

# 51. Environment Configuration and Secrets

Create a documented `.env.example`.

Include the required configuration names for the actual implementation.

Potential variables include:

```env
DATABASE_URL=
AUTH_SECRET=
APP_URL=
APP_ENV=
DEMO_MODE=
AI_PROVIDER=
AI_MODEL=
ANTHROPIC_API_KEY=
PAYMENTS_MODE=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STORAGE_DRIVER=
UPLOAD_DIRECTORY=
MAX_UPLOAD_SIZE_MB=
```

Add additional variables when needed.

Never commit actual secret values.

The team may share non-sensitive configuration through Git.

However, private API keys, database passwords, authentication secrets, and payment credentials must be stored in ignored local environment files or server-side secret configuration.

Inspect the repository's existing `.gitignore` and environment-file conventions before modifying them.

Do not expose server-only variables using public frontend prefixes.

Do not copy AI development-agent authentication credentials into the deployed application.

Application AI access must use an appropriately configured application API integration.

Do not install or invoke the Claude Code CLI as the runtime AI backend.

---

# 52. Seed Data and Demonstration Environment

Create rich, realistic seed data.

All user-facing seed content must be Romanian.

Use fictional individuals, organizations, and events.

Do not impersonate real companies or imply actual partnerships.

Create approximately:

- 25 to 40 diverse artist profiles.
- Multiple entertainment categories.
- Realistic skill combinations.
- Multimedia portfolios.
- Several published artist posts.
- Creative service listings.
- Different price ranges.
- Active opportunities.
- Recurring opportunities.
- Multiple organizations.
- Several events.
- Example applications.
- Example bookings.
- Example campaigns.
- Example event content submissions.
- Example license requests.
- Different rights-review states.
- Sample notifications.
- Sample conversations.

Include emerging artists without reviews and artists with more professional experience.

Create seed records that demonstrate relationships across modules.

Provide documented demonstration accounts for:

- Client.
- Talent.
- Organization.
- Brand or campaign manager.
- Content contributor.
- Administrator, where needed.

Do not automatically enable publicly known administrative passwords on production deployments.

Demonstration accounts and seeded data must be explicitly enabled through a demo configuration or initialization command.

Keep demonstration data distinguishable from genuine user activity.

If deploying a public interactive demo, document shared-account limitations and protect administrative operations.

Do not seed fictional financial transactions into a live commercial environment.

---

# 53. Required End-to-End Demonstration Scenarios

The application must support the following complete demonstrations.

## Scenario A: Emerging Artist

1. Register an account.
2. Activate Talent capabilities.
3. Generate or manually complete a professional profile.
4. Upload portfolio media.
5. Publish the profile.
6. Create a service.
7. Discover a suitable opportunity through matching.
8. Submit an application.
9. View the application in the Talent dashboard.

## Scenario B: Ordinary Client

1. Open the public application.
2. Browse artist content.
3. Search for a photographer or performer.
4. View a professional profile.
5. Explore service prices.
6. Authenticate.
7. Request a booking.
8. Receive an offer.
9. Confirm the offer.
10. Complete a clearly identified demonstration payment.
11. View the booking.

## Scenario C: Event Organizer

1. Create an organization.
2. Create an event.
3. Define event requirements and budget.
4. Generate a proposed entertainment lineup.
5. View real artist recommendations.
6. Replace one recommended artist.
7. Save the lineup.
8. Create a gig for an unfilled position.
9. Review an application.
10. Send a collaboration invitation or offer.

## Scenario D: Festival Content Contributor

1. Open an event content submission link or QR code.
2. Create or access a personal account.
3. Upload event media.
4. Select appropriate visibility.
5. Indicate availability for licensing requests.
6. View the submitted content.
7. Receive a commercial license request.
8. Review the conditions.
9. Accept or negotiate the request.

## Scenario E: Brand Campaign

1. Access an organization workspace.
2. Create a campaign associated with an event.
3. Generate or manually complete a campaign brief.
4. Search authorized event content.
5. Select relevant content.
6. Send a licensing request.
7. Receive contributor acceptance.
8. Complete the required manual rights review.
9. Activate an eligible demonstration license.
10. View the permitted usage and expiration information.

These scenarios should use consistent database records and real application state transitions.

Do not create separate hardcoded demonstration screens unrelated to the normal application.

---

# 54. Testing Requirements

Testing is mandatory.

Do not treat a successful frontend build as proof that the application works.

Implement useful unit tests for:

- Matching logic.
- Commission calculations.
- Currency handling.
- Permission checks.
- Booking state transitions.
- Opportunity application constraints.
- License activation rules.
- AI output validation.
- Credit usage calculations.

Implement integration tests for critical server workflows.

Use Playwright or an equivalent browser testing tool for end-to-end tests.

Test at least:

- Registration and login.
- Workspace switching.
- Talent profile creation.
- Artist discovery.
- Service creation.
- Booking request.
- Opportunity application.
- Organization event creation.
- Event content submission.
- License request and acceptance.
- Rights-review restrictions.
- Unauthorized resource access.

Include negative tests.

Verify that one user cannot access another user's private records by changing identifiers.

Verify that an organization cannot search unauthorized private media.

Verify that license acceptance alone does not activate a license when required reviews remain incomplete.

Verify that repeated payment confirmation requests do not create duplicate completed transactions.

Run:

- Type checking.
- Linting.
- Unit tests.
- Integration tests where configured.
- End-to-end tests.
- Production build.

Resolve discovered errors.

Do not suppress TypeScript errors or disable validation merely to make the build pass.

Document any tests that cannot run due to missing infrastructure.

---

# 55. Deployment Requirements

The application must be independently deployable and publicly accessible through a URL.

The target hosting environment is a Linux VPS such as Hetzner Cloud.

Provide:

- Production-ready multi-stage Dockerfile.
- Docker Compose configuration.
- PostgreSQL configuration.
- Persistent database volume.
- Persistent uploaded-media volume.
- Worker configuration where required.
- Reverse proxy configuration.
- Health checks.
- Restart policies.
- Environment variable documentation.
- Database migration procedure.
- Optional demo seeding procedure.
- Backup instructions.
- Deployment documentation.

Use Next.js self-hosting through a supported production server configuration.

Use a standalone build where appropriate.

Verify that static files and required runtime assets are included in the Docker image.

Include FFmpeg in the relevant runtime container if showreel generation depends on it.

Do not run the development server as the production hosting strategy.

Do not expose PostgreSQL publicly.

The reverse proxy should handle HTTP and HTTPS.

When a domain is available, document automatic TLS configuration.

Document an IP-based temporary HTTP demonstration setup if a domain is not yet available.

Do not enable insecure production authentication merely to make IP-based access convenient.

Keep public demonstration access and production security requirements clearly distinguished.

The deployment must survive container restarts without losing users, bookings, uploaded content, or other persistent data.

Provide a documented health endpoint.

Use production logging that supports debugging without exposing secrets.

## Deployment Documentation

Document the exact process for:

1. Preparing an Ubuntu or equivalent Linux VPS.
2. Installing Docker and Docker Compose.
3. Configuring the firewall.
4. Cloning the private repository using authorized credentials.
5. Creating server environment configuration.
6. Configuring the public application URL.
7. Building the Docker images.
8. Starting infrastructure services.
9. Running database migrations.
10. Starting the application.
11. Optionally initializing demonstration data.
12. Configuring a domain and DNS.
13. Enabling HTTPS.
14. Verifying application health.
15. Updating the deployment.
16. Viewing logs.
17. Backing up the database.
18. Backing up uploaded media.
19. Restoring backups.
20. Performing a basic rollback.

Do not claim that deployment has occurred unless the server has actually been configured and the application URL has been verified.

Do not provision paid infrastructure or modify external production systems without explicit authorization.

---

# 56. Developer Experience

Make the project straightforward for multiple developers to work on.

Provide clear commands for:

- Installing dependencies.
- Starting PostgreSQL.
- Generating the Prisma client.
- Running migrations.
- Seeding demonstration data.
- Starting the development server.
- Starting the media worker where needed.
- Running tests.
- Building production assets.
- Running Docker Compose.

Prefer one documented package manager.

Avoid requiring every developer to install a complicated collection of unrelated services.

Ensure a fresh clone can be configured using the README.

Include the database schema and migrations in Git.

Do not commit dependency folders, generated build outputs, large uploaded videos, temporary caches, or credentials.

Store only the demonstration assets necessary for the initial project experience.

---

# 57. Implementation Priorities

The full product vision is intentionally ambitious.

Implement it through connected vertical slices.

Do not spend excessive time designing the complete architecture before delivering working features.

## Phase 1 — Foundation

Implement:

- Project initialization.
- Design system.
- Database.
- Authentication.
- User profiles.
- Organization ownership.
- Workspace switching.
- Basic navigation.
- Landing page.
- Development and production configuration.

Verify authentication and permissions.

## Phase 2 — Talent Discovery

Implement:

- Talent profiles.
- Categories and skills.
- Portfolio uploads.
- Explore page.
- Social posts.
- Artist discovery.
- Search and filters.
- Demonstration seed data.

Verify real data persistence and public profile access.

## Phase 3 — Opportunities and Marketplace

Implement:

- Opportunity creation.
- Opportunity discovery.
- Applications.
- Service listings.
- Booking requests.
- Offers.
- Booking management.
- Demonstration payment records.

Verify an entire artist-to-client collaboration.

## Phase 4 — Core AI

Implement:

- AI provider abstraction.
- AI Profile Builder.
- AI Gig Creator.
- AI Talent Finder.
- AI Gig Finder.
- Structured output validation.
- Fallback functionality.

Verify that AI results reference actual application records.

## Phase 5 — Events

Implement:

- Event management.
- Talent requirements.
- Event lineups.
- AI Lineup Builder.
- Associated opportunities.
- Budget tracking.
- Collaboration invitations.

Verify the full event recruitment workflow.

## Phase 6 — Content and Rights

Implement:

- Event submission links.
- QR code generation.
- Media submission.
- Event content library.
- Campaign creation.
- AI content search.
- License requests.
- Creator responses.
- Rights review.
- License activation.
- Creator compensation records.

Verify the contributor-to-brand workflow.

## Phase 7 — Professional Tools

Implement:

- Messaging.
- Notifications.
- AI Promotion Studio.
- Actual showreel rendering.
- Availability management.
- Pricing pages.
- Subscription entitlements.
- AI usage accounting.
- Reviews.
- Basic analytics.

## Phase 8 — Finalization

Complete:

- Responsive design.
- Romanian localization review.
- Accessibility.
- Security review.
- Performance review.
- Automated tests.
- Production build.
- Docker deployment verification.
- Documentation.
- Demonstration preparation.

Advanced enterprise functionality, legally binding contract automation, full financial payouts, sophisticated dispute resolution, advanced recommendation infrastructure, and extensive analytics can remain explicitly documented production extensions if they cannot be implemented reliably during the hackathon.

Do not replace essential workflows with mock screens.

---

# 58. Implementation Behavior

Follow these working rules throughout development.

Do not ask for confirmation of routine technical decisions already covered by this specification.

Make reasonable engineering decisions and document meaningful deviations.

If an optional integration is unavailable, implement a functional fallback and continue.

If a feature is blocked by external credentials, complete its local architecture and explicitly document the limitation.

Do not spend excessive time debating framework choices.

Do not repeatedly rewrite working foundations.

Do not introduce a new UI design system for each module.

Do not duplicate authentication or authorization logic.

Do not use hardcoded arrays as the permanent backend.

Do not build fake buttons.

Every visible action must either work or clearly explain why it is unavailable.

Do not claim successful testing without executing tests.

Do not claim successful deployment without verifying the deployed application.

After each major implementation phase:

1. Review the relevant changes.
2. Run appropriate tests.
3. Fix regressions.
4. Update project documentation.
5. Update `PROJECT_STATUS.md`.
6. Continue to the next priority.

Keep enough implementation context in project files so another Claude Code session or another team member can continue without reconstructing the entire product specification.

If context limitations require stopping, leave the repository in a working state and document the exact next implementation step.

---

# 59. Final Acceptance Criteria

The application should be considered successful when:

- Users can register and authenticate.
- Guests can browse public creative content.
- Free clients have a dedicated discovery experience.
- Users can activate Talent profiles.
- Users can create and manage organizations.
- Workspace switching works correctly.
- Artists can create professional multimedia profiles.
- Artists can upload and organize portfolios.
- Clients can discover artists using search and filters.
- AI-assisted talent discovery works when configured.
- Artists can publish services.
- Clients can request bookings.
- Booking offers can be accepted.
- Demonstration payments persist correctly.
- Organizations can publish opportunities.
- Artists can apply to opportunities.
- Organizations can manage applicants.
- AI can help artists discover relevant opportunities.
- Organizations can create events.
- Event lineups can be generated and edited.
- Event submission links and QR codes work.
- Contributors can upload event content.
- Brands can create campaigns.
- Authorized organizations can search eligible content.
- Commercial license requests can be created.
- Contributors can accept, reject, or negotiate requests.
- Rights verification is managed separately from permission acceptance.
- License activation respects required conditions.
- Messaging and notifications support relevant workflows.
- Professional pricing and subscription concepts are represented.
- User-facing text is Romanian.
- The interface is visually consistent and responsive.
- Unauthorized access is prevented.
- Persistent data survives application restarts.
- Core automated tests pass.
- The production build succeeds.
- Docker deployment is documented and verified locally where possible.
- Remaining limitations are clearly identified.

---

# 60. Final Deliverables

At the end of implementation, provide a concise engineering handover containing:

1. Architecture summary.
2. Implemented functionality.
3. Remaining functionality.
4. Required environment variables.
5. Local startup instructions.
6. Demonstration accounts.
7. Automated test results.
8. Production build results.
9. Deployment instructions.
10. Known limitations.
11. Security considerations.
12. External credentials still required.
13. Recommended next development steps.

Update all relevant repository documentation.

The final result should be an attractive, professional, interconnected entertainment ecosystem that demonstrates the following complete product story:

An emerging artist joins RISE, creates a professional identity, receives AI-assisted promotion, discovers opportunities, and earns through creative collaborations.

An organization discovers suitable artists, plans events, recruits talent, and manages collaborations.

An ordinary fan explores artistic content, hires creative professionals, and can monetize authentic media captured at an event.

A brand discovers relevant event-generated content, requests permission, manages rights verification, and prepares eligible assets for commercial campaigns.

All of these experiences coexist inside one coherent application.

---

# FINAL INSTRUCTION

Begin by inspecting the repository and development environment.

Create the implementation plan and permanent project instructions.

Then immediately start building the application.

Do not stop after producing a plan.

Do not stop after creating the landing page.

Implement the connected product workflows according to the priorities above.

Make the application professional, modern, reliable, maintainable, and straightforward to deploy.

Remember the most important product requirements:

- The application is called RISE.
- Its mission is to create real opportunities for entertainment talent.
- Basic access remains free.
- One universal account supports multiple capabilities.
- Artificial intelligence must provide genuine contextual assistance.
- Commercial permissions must remain explicit and verifiable.
- The entire user-facing application must be in Romanian.
- The application must be self-hostable on a standard Linux VPS.
- Working functionality is more important than superficial complexity.

Build RISE.