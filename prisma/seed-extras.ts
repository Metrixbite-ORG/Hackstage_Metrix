// Extra demo data so every demo account has realistic activity in every main area:
// completed/paid/reviewed bookings, conversations, comments, availability, more applicants,
// extra events, a saved line-up, festival content and a brand campaign with license requests.
// Reuses the existing demo images (no new downloads). All rows are fictional; amounts are RON minor units.
import { randomUUID } from "node:crypto";
import type { BookingStatus, OfferStatus, Prisma, PrismaClient } from "../src/generated/prisma/client";
import { pickImage } from "./seed-data/images";

const DAY = 86_400_000;
const NOW = Date.now();
const ago = (days: number, hours = 0) => new Date(NOW - days * DAY - hours * 3_600_000);
const ron = (value: number) => Math.round(value * 100);
const id = () => randomUUID();
const COMMISSION = 0.1; // mirrors DEFAULT_TALENT_COMMISSION_RATE (src/server/services/booking-rules.ts)

export interface ExtrasContext {
  prisma: PrismaClient;
  user: (key: string) => string;
  profile: (key: string) => string;
  org: (key: string) => string;
  service: (artistKey: string, index: number) => string;
  opp: (key: string) => string;
  mainEventId: string;
  mediaByArtist: Map<string, string[]>;
  posts: { id: string; talentProfileId?: string | null; organizationId?: string | null; createdAt: Date }[];
}

interface ExtraBooking {
  key: string;
  clientKey: string;
  orgKey?: string;
  artistKey: string;
  serviceIndex?: number;
  eventInDays: number; // negative = in the past
  city: string;
  requirements: string;
  budgetRon: number;
  status: BookingStatus;
  createdDaysAgo: number;
  offer?: { by: "artist" | "client"; priceRon: number; message: string; status: OfferStatus; daysAgo: number };
  paid?: boolean;
  review?: { rating: number; body: string; daysAgo: number };
}

const EXTRA_BOOKINGS: ExtraBooking[] = [
  // ── client@rise.demo (Ioana) ──
  {
    key: "client-alexandra-wedding",
    clientKey: "client",
    artistKey: "alexandra",
    serviceIndex: 0,
    eventInDays: -45,
    city: "Cluj-Napoca",
    requirements: "Fotografie de nuntă: pregătiri, cununie civilă la Primărie și petrecere la Castelul Bánffy. Aproximativ 120 de invitați.",
    budgetRon: 4500,
    status: "COMPLETED",
    createdDaysAgo: 110,
    offer: { by: "artist", priceRon: 4200, message: "Pachet complet 10 ore, galerie online și 60 de fotografii editate în album.", status: "ACCEPTED", daysAgo: 105 },
    paid: true,
    review: { rating: 5, body: "Alexandra a fost discretă și atentă la fiecare moment. Fotografiile au ieșit superb, iar galeria a fost gata în 3 săptămâni.", daysAgo: 20 },
  },
  {
    key: "client-andrei-birthday",
    clientKey: "client",
    artistKey: "andrei",
    serviceIndex: 0,
    eventInDays: -30,
    city: "Cluj-Napoca",
    requirements: "Recital acustic de 90 de minute la o aniversare de 30 de ani, într-o grădină. Repertoriu pop-folk românesc și câteva piese în engleză.",
    budgetRon: 1500,
    status: "COMPLETED",
    createdDaysAgo: 60,
    offer: { by: "artist", priceRon: 1400, message: "90 de minute live, sistem de sunet inclus, o piesă la cerere pentru sărbătorită.", status: "ACCEPTED", daysAgo: 55 },
    paid: true,
    review: { rating: 5, body: "Andrei a creat o atmosferă caldă și a cântat exact piesele dorite. Invitații încă vorbesc despre seara aceea!", daysAgo: 26 },
  },
  {
    key: "client-corina-baptism",
    clientKey: "client",
    artistKey: "corina",
    eventInDays: 24,
    city: "Iași",
    requirements: "Pictură live la un botez (aprox. 3 ore), un tablou cu familia în timpul petrecerii. Restaurant Bellaria, ora 15:00.",
    budgetRon: 2200,
    status: "CONFIRMED",
    createdDaysAgo: 18,
    offer: { by: "artist", priceRon: 2000, message: "Pictură live 3 ore, pânză 50x70 cm, materialele incluse, transport în Iași gratuit.", status: "ACCEPTED", daysAgo: 15 },
    paid: true,
  },
  // ── talent@rise.demo (Andrei) receives more work ──
  {
    key: "fan1-andrei-anniversary",
    clientKey: "fan1",
    artistKey: "andrei",
    eventInDays: -75,
    city: "București",
    requirements: "Moment muzical surpriză la aniversarea de 10 ani de căsătorie, 45 de minute.",
    budgetRon: 1200,
    status: "COMPLETED",
    createdDaysAgo: 100,
    offer: { by: "artist", priceRon: 1300, message: "45 de minute + deplasare București (tren), sistem de sunet mic inclus.", status: "ACCEPTED", daysAgo: 96 },
    paid: true,
    review: { rating: 4, body: "Foarte talentat și punctual. Sunetul putea fi puțin mai tare la final, dar momentul a fost emoționant.", daysAgo: 70 },
  },
  {
    key: "bistro-andrei-fridays",
    clientKey: "org",
    orgKey: "bistro",
    artistKey: "andrei",
    eventInDays: 35,
    city: "Brașov",
    requirements: "Seri acustice de vineri la Bistro Lumina în ianuarie (4 seri, 2 seturi a câte 45 de minute). Avem sistem de sunet propriu.",
    budgetRon: 3600,
    status: "REQUESTED",
    createdDaysAgo: 1,
  },
  // ── org@rise.demo (Radu) – festival and bistro ──
  {
    key: "festival-nordvest-mainstage",
    clientKey: "org",
    orgKey: "festival",
    artistKey: "nordvest",
    eventInDays: 210,
    city: "Brașov",
    requirements: "Concert de 75 de minute pe scena principală, vineri seara. Rider tehnic complet asigurat de festival, cazare 2 nopți pentru 5 persoane.",
    budgetRon: 9000,
    status: "CONFIRMED",
    createdDaysAgo: 25,
    offer: { by: "artist", priceRon: 8500, message: "Concert 75 de minute, inginer de sunet propriu inclus. Cazarea și transportul echipamentului rămân în grija festivalului.", status: "ACCEPTED", daysAgo: 22 },
    paid: true,
  },
  {
    key: "festival-vlad-afterparty",
    clientKey: "org",
    orgKey: "festival",
    artistKey: "vlad",
    eventInDays: 211,
    city: "Brașov",
    requirements: "DJ set de 3 ore la afterparty-ul de sâmbătă (23:00–02:00), house și techno melodic.",
    budgetRon: 3500,
    status: "AWAITING_PAYMENT",
    createdDaysAgo: 12,
    offer: { by: "artist", priceRon: 3200, message: "Set de 3 ore, echipament propriu (CDJ-uri + mixer), transport Timișoara–Brașov inclus.", status: "ACCEPTED", daysAgo: 4 },
  },
  {
    key: "bistro-tudor-jazz",
    clientKey: "org",
    orgKey: "bistro",
    artistKey: "tudor",
    eventInDays: -20,
    city: "Brașov",
    requirements: "Seară de muzică live la Bistro Lumina, două seturi a câte 50 de minute.",
    budgetRon: 1600,
    status: "COMPLETED",
    createdDaysAgo: 40,
    offer: { by: "artist", priceRon: 1500, message: "Două seturi de 50 de minute, repertoriu acustic.", status: "ACCEPTED", daysAgo: 37 },
    paid: true,
    review: { rating: 5, body: "Tudor a umplut terasa. Profesionist, a venit cu o oră înainte pentru probe. Îl rechemăm sigur.", daysAgo: 18 },
  },
  // ── brand@rise.demo (Elena) – Aurora Drinks ──
  {
    key: "aurora-ilinca-video",
    clientKey: "brand",
    orgKey: "aurora",
    artistKey: "ilinca",
    eventInDays: -15,
    city: "București",
    requirements: "Clip de prezentare de 30 de secunde pentru noua limonadă Aurora, format vertical și orizontal, filmare într-o zi.",
    budgetRon: 6000,
    status: "COMPLETED",
    createdDaysAgo: 50,
    offer: { by: "artist", priceRon: 5800, message: "Filmare o zi, montaj, color grading, 2 formate + 3 variante de 6 secunde pentru reclame.", status: "ACCEPTED", daysAgo: 46 },
    paid: true,
    review: { rating: 5, body: "Ilinca a înțeles brief-ul din prima. Livrare înainte de termen, iar clipul a avut rezultate foarte bune în campanie.", daysAgo: 10 },
  },
];

interface ExtraConversation {
  a: string;
  b: string;
  subject: string;
  bookingKey?: string;
  messages: { from: "a" | "b"; body: string; hoursAgo: number }[];
  /** Participant keys who have NOT read the last message. */
  unreadFor?: ("a" | "b")[];
}

const CONVERSATIONS: ExtraConversation[] = [
  {
    a: "client",
    b: "andrei",
    subject: "Recital la aniversare",
    bookingKey: "client-andrei-birthday",
    messages: [
      { from: "a", body: "Bună, Andrei! Mulțumim încă o dată pentru seara de sâmbătă, a fost minunat.", hoursAgo: 640 },
      { from: "b", body: "Mulțumesc și eu! M-am bucurat mult să cânt pentru voi.", hoursAgo: 636 },
      { from: "a", body: "Ne gândim să te chemăm și la petrecerea de Crăciun a firmei, pe 19 decembrie. Ai fi liber?", hoursAgo: 30 },
    ],
    unreadFor: ["b"],
  },
  {
    a: "client",
    b: "corina",
    subject: "Pictură live la botez",
    bookingKey: "client-corina-baptism",
    messages: [
      { from: "a", body: "Bună, Corina! Am confirmat și plătit rezervarea. Restaurantul are o zonă luminoasă lângă geam, e bine acolo?", hoursAgo: 300 },
      { from: "b", body: "Perfect, lumina naturală ajută mult. Îmi poți trimite câteva fotografii cu familia înainte?", hoursAgo: 290 },
      { from: "b", body: "Am pregătit deja pânza și schița compoziției. Ne vedem pe 5!", hoursAgo: 20 },
    ],
    unreadFor: ["a"],
  },
  {
    a: "org",
    b: "nordvest",
    subject: "Sunetul Verii - scena principală",
    bookingKey: "festival-nordvest-mainstage",
    messages: [
      { from: "a", body: "Salut! Vă trimitem rider-ul tehnic al scenei principale. Aveți nevoie de backline?", hoursAgo: 500 },
      { from: "b", body: "Mulțumim! Avem nevoie doar de amplificator de bas și set de tobe complet, restul aducem noi.", hoursAgo: 490 },
      { from: "a", body: "Notat. Soundcheck-ul vostru e vineri la 16:30.", hoursAgo: 480 },
      { from: "b", body: "Super, confirmăm. Vă trimitem și setlist-ul până la finalul lunii.", hoursAgo: 470 },
    ],
  },
  {
    a: "org",
    b: "vlad",
    subject: "Afterparty sâmbătă",
    bookingKey: "festival-vlad-afterparty",
    messages: [
      { from: "b", body: "Bună ziua! Am văzut că oferta a fost acceptată. Când se face plata demonstrativă, ca să blochez data?", hoursAgo: 50 },
    ],
    unreadFor: ["a"],
  },
  {
    a: "brand",
    b: "carmen",
    subject: "Campanie UGC Aurora",
    messages: [
      { from: "a", body: "Bună, Carmen! Ne-ar plăcea 3 clipuri scurte cu noua limonadă, filmate în oraș, ton relaxat.", hoursAgo: 120 },
      { from: "b", body: "Sună foarte bine! Pot livra în 7 zile. Includ și drepturi de folosire pe social media 6 luni?", hoursAgo: 110 },
      { from: "a", body: "Da, 6 luni organic. Pentru reclame plătite discutăm separat.", hoursAgo: 100 },
    ],
  },
  {
    a: "andrei",
    b: "owner-ecou",
    subject: "Înregistrare EP",
    messages: [
      { from: "a", body: "Bună ziua! Aș vrea să înregistrez 4 piese acustice în ianuarie. Aveți disponibilitate?", hoursAgo: 200 },
      { from: "b", body: "Salut, Andrei! Da, avem zile libere în a doua jumătate a lunii. Îți trimit o ofertă pentru înregistrare + mix.", hoursAgo: 190 },
    ],
  },
  {
    a: "fan2",
    b: "andrei",
    subject: "Întrebare repertoriu",
    messages: [{ from: "a", body: "Salut! Cânți și piese de Phoenix în variantă acustică? Ne-ar plăcea la o nuntă în mai.", hoursAgo: 8 }],
    unreadFor: ["b"],
  },
];

const COMMENTS = [
  "Superb! Abia aștept să te văd live.",
  "Ce atmosferă! 👏",
  "Am fost acolo, a fost o seară de neuitat.",
  "Felicitări pentru proiect!",
  "Când mai vii în București?",
  "Foarte frumos lucrat, se vede munca din spate.",
  "Te-am recomandat deja unor prieteni.",
  "Arată minunat, bravo!",
];
const COMMENTERS = ["client", "fan1", "fan2", "fan3", "fan4", "fan5", "fan6", "org"];

const EXTRA_APPLICATIONS: { opp: string; artist: string; status: Prisma.ApplicationCreateManyInput["status"]; priceRon: number; daysAgo: number; message: string }[] = [
  { opp: "fest-band", artist: "tudor", status: "SUBMITTED", priceRon: 4000, daysAgo: 3, message: "Cânt cu trupa mea de folk-rock (4 membri). Avem experiență pe scene de festival și echipament propriu." },
  { opp: "fest-photo", artist: "alexandra", status: "UNDER_REVIEW", priceRon: 5500, daysAgo: 6, message: "Fotografiez evenimente live de 8 ani; pot livra selecții zilnice pentru social media în aceeași noapte." },
  { opp: "fest-photo", artist: "paul", status: "SUBMITTED", priceRon: 4800, daysAgo: 2, message: "Sunt din Brașov, deci fără costuri de cazare. Portofoliu cu concerte și festivaluri de muzică." },
  { opp: "fest-photo", artist: "diana", status: "SUBMITTED", priceRon: 5000, daysAgo: 1, message: "Fotograf de concert, lucrez rapid în condiții de lumină dificile. Pot veni cu un asistent." },
  { opp: "fest-dj", artist: "kris", status: "SUBMITTED", priceRon: 3000, daysAgo: 4, message: "Producător și DJ house; pot pregăti un set special cu remixuri proprii pentru afterparty." },
  { opp: "bistro-jazz", artist: "ana", status: "SUBMITTED", priceRon: 1200, daysAgo: 5, message: "Voce jazz și soul, cânt cu pianist. Repertoriu clasic de standarde, potrivit pentru cină." },
  { opp: "bistro-jazz", artist: "andrei", status: "SUBMITTED", priceRon: 1000, daysAgo: 2, message: "Recitaluri acustice chitară-voce, atmosferă relaxată pentru seri de cină. Pot veni cu sistem de sunet mic." },
  { opp: "aurora-ugc", artist: "teodora", status: "SUBMITTED", priceRon: 1800, daysAgo: 3, message: "Creez conținut vertical pentru branduri de băuturi; pot livra 3 clipuri în 5 zile." },
  { opp: "aurora-video", artist: "victor", status: "UNDER_REVIEW", priceRon: 7000, daysAgo: 7, message: "Regizor de reclame cu echipă proprie (operator, lumini). Exemple de spoturi pentru FMCG în portofoliu." },
  { opp: "client-duo", artist: "maria", status: "UNDER_REVIEW", priceRon: 2400, daysAgo: 4, message: "Formăm un duo voce + pian, repertoriu adaptat pentru aniversări în familie." },
];

const startOfDay = (d: Date) => new Date(`${d.toISOString().slice(0, 10)}T00:00:00Z`);
const endOfDay = (d: Date) => new Date(`${d.toISOString().slice(0, 10)}T23:59:59Z`);

export async function seedExtras(ctx: ExtrasContext) {
  const { prisma, user, profile, org, service, opp } = ctx;
  let extraMedia = 0;
  const mediaFor = async (ownerKey: string, topic: string, offset: number, title: string, description: string) => {
    const img = pickImage(topic, offset);
    if (!img) return null;
    const mediaId = id();
    await prisma.mediaAsset.create({
      data: {
        id: mediaId,
        ownerId: user(ownerKey),
        type: "IMAGE",
        mimeType: "image/webp",
        sizeBytes: 200_000 + extraMedia * 1371,
        storageKey: `demo:${img.file}#extra-${extraMedia++}`,
        originalFilename: img.file.split("/").pop() ?? null,
        width: img.width ?? null,
        height: img.height ?? null,
        title,
        description,
        tags: [topic],
        visibility: "PUBLIC",
        status: "READY",
        isDemo: true,
      },
    });
    return mediaId;
  };

  // ───────────── Bookings with offers, demo payments and verified reviews ─────────────
  const bookingIds = new Map<string, string>();
  for (const b of EXTRA_BOOKINGS) {
    const bookingId = id();
    bookingIds.set(b.key, bookingId);
    await prisma.booking.create({
      data: {
        id: bookingId,
        clientId: user(b.clientKey),
        organizationId: b.orgKey ? org(b.orgKey) : null,
        talentProfileId: profile(b.artistKey),
        serviceId: b.serviceIndex != null ? service(b.artistKey, b.serviceIndex) : null,
        eventDate: ago(-b.eventInDays),
        city: b.city,
        requirements: b.requirements,
        budgetMinor: ron(b.budgetRon),
        currency: "RON",
        status: b.status,
        isDemo: true,
        createdAt: ago(b.createdDaysAgo, 3),
      },
    });
    if (b.offer) {
      await prisma.offer.create({
        data: {
          bookingId,
          createdById: b.offer.by === "artist" ? user(b.artistKey) : user(b.clientKey),
          priceMinor: ron(b.offer.priceRon),
          currency: "RON",
          message: b.offer.message,
          status: b.offer.status,
          createdAt: ago(b.offer.daysAgo, 2),
        },
      });
    }
    if (b.paid && b.offer) {
      const amount = ron(b.offer.priceRon);
      const commission = Math.round(amount * COMMISSION);
      await prisma.payment.create({
        data: {
          bookingId,
          payerId: user(b.clientKey),
          provider: "DEMO",
          status: "SUCCEEDED",
          amountMinor: amount,
          currency: "RON",
          commissionRate: COMMISSION,
          commissionMinor: commission,
          payoutMinor: amount - commission,
          idempotencyKey: `demo-seed:${bookingId}`,
          isSimulated: true,
          createdAt: ago(b.offer.daysAgo - 1, 1),
        },
      });
    }
    if (b.review && b.status === "COMPLETED") {
      await prisma.review.create({
        data: {
          bookingId,
          authorId: user(b.clientKey),
          talentProfileId: profile(b.artistKey),
          rating: b.review.rating,
          body: b.review.body,
          isDemo: true,
          createdAt: ago(b.review.daysAgo, 2),
        },
      });
    }
  }

  // ───────────── Conversations ─────────────
  for (const c of CONVERSATIONS) {
    const conversationId = id();
    const last = Math.min(...c.messages.map((m) => m.hoursAgo));
    const lastAt = new Date(NOW - last * 3_600_000);
    const readAt = (side: "a" | "b") => (c.unreadFor?.includes(side) ? new Date(lastAt.getTime() - 3_600_000) : lastAt);
    await prisma.conversation.create({
      data: {
        id: conversationId,
        subject: c.subject,
        bookingId: c.bookingKey ? (bookingIds.get(c.bookingKey) ?? null) : null,
        lastMessageAt: lastAt,
        createdAt: new Date(NOW - Math.max(...c.messages.map((m) => m.hoursAgo)) * 3_600_000),
        participants: {
          create: [
            { userId: user(c.a), lastReadAt: readAt("a") },
            { userId: user(c.b), lastReadAt: readAt("b") },
          ],
        },
        messages: {
          create: c.messages.map((m) => ({ senderId: user(m.from === "a" ? c.a : c.b), body: m.body, createdAt: new Date(NOW - m.hoursAgo * 3_600_000) })),
        },
      },
    });
  }

  // ───────────── Comments on recent posts ─────────────
  const commentRows: Prisma.CommentCreateManyInput[] = [];
  const recent = [...ctx.posts].sort((x, y) => y.createdAt.getTime() - x.createdAt.getTime()).slice(0, 18);
  recent.forEach((p, i) => {
    const n = 1 + (i % 3);
    for (let k = 0; k < n; k++) {
      commentRows.push({
        postId: p.id,
        authorId: user(COMMENTERS[(i + k * 3) % COMMENTERS.length]!),
        body: COMMENTS[(i * 2 + k) % COMMENTS.length]!,
        createdAt: new Date(p.createdAt.getTime() + (k + 1) * 5_400_000),
      });
    }
  });
  await prisma.comment.createMany({ data: commentRows });

  // ───────────── Availability (blocked periods) ─────────────
  // ago(-n) = n days in the future, so the start is the smaller offset.
  await prisma.availabilityPeriod.createMany({
    data: [
      { talentProfileId: profile("andrei"), startDate: ago(-10), endDate: ago(-10), note: "Nuntă privată (rezervat în afara platformei)" },
      { talentProfileId: profile("andrei"), startDate: ago(-26), endDate: ago(-23), note: "Mini-turneu acustic Sibiu - Brașov" },
      { talentProfileId: profile("andrei"), startDate: ago(-53), endDate: ago(-60), note: "Concediu la mare" },
      { talentProfileId: profile("maria"), startDate: ago(-12), endDate: ago(-14), note: "Turneu cu trupa" },
      { talentProfileId: profile("maria"), startDate: ago(-31), endDate: ago(-31), note: null },
      { talentProfileId: profile("nordvest"), startDate: ago(-80), endDate: ago(-90), note: "Înregistrări album" },
      { talentProfileId: profile("alexandra"), startDate: ago(-28), endDate: ago(-30), note: null },
      { talentProfileId: profile("alexandra"), startDate: ago(-5), endDate: ago(-6), note: "Ședință foto în afara platformei" },
    ].map((p) => ({ ...p, startDate: startOfDay(p.startDate < p.endDate ? p.startDate : p.endDate), endDate: endOfDay(p.startDate < p.endDate ? p.endDate : p.startDate) })),
  });

  // ───────────── More applicants (festival, bistro, Aurora, client gig) ─────────────
  const existing = new Set(
    (await prisma.application.findMany({ select: { opportunityId: true, talentProfileId: true } })).map((a) => `${a.opportunityId}:${a.talentProfileId}`),
  );
  const appRows: Prisma.ApplicationCreateManyInput[] = [];
  const appItems: Prisma.ApplicationPortfolioItemCreateManyInput[] = [];
  for (const a of EXTRA_APPLICATIONS) {
    const key = `${opp(a.opp)}:${profile(a.artist)}`;
    if (existing.has(key)) continue;
    const appId = id();
    appRows.push({
      id: appId,
      opportunityId: opp(a.opp),
      talentProfileId: profile(a.artist),
      message: a.message,
      proposedPriceMinor: ron(a.priceRon),
      currency: "RON",
      status: a.status,
      isDemo: true,
      submittedAt: ago(a.daysAgo, 4),
    });
    for (const mediaAssetId of (ctx.mediaByArtist.get(a.artist) ?? []).slice(0, 2)) appItems.push({ applicationId: appId, mediaAssetId });
  }
  await prisma.application.createMany({ data: appRows });
  if (appItems.length) await prisma.applicationPortfolioItem.createMany({ data: appItems });

  // ───────────── Extra events: last year's festival (with fan content) and a bistro series ─────────────
  const pastEventId = id();
  await prisma.event.create({
    data: {
      id: pastEventId,
      slug: "sunetul-verii-2026",
      name: "Festivalul Sunetul Verii 2026",
      description: "Ediția de anul trecut: 3 zile, 2 scene, peste 2.500 de participanți pe malul lacului Noua.",
      createdById: user("org"),
      organizationId: org("festival"),
      eventType: "Festival",
      startDate: ago(155),
      endDate: ago(153),
      city: "Brașov",
      venue: "Lacul Noua",
      audienceSize: 2500,
      budgetMinor: ron(150_000),
      currency: "RON",
      visibility: "PUBLIC",
      coverUrl: pickImage("festival", 3)?.file ?? null,
      submissionCode: "SV2026DEMO",
      isDemo: true,
    },
  });
  await prisma.event.create({
    data: {
      slug: "seri-de-jazz-bistro-lumina",
      name: "Seri de jazz la Bistro Lumina",
      description: "Serie de 4 seri de muzică live în ianuarie, vinerea, pe terasa încălzită a bistro-ului.",
      createdById: user("org"),
      organizationId: org("bistro"),
      eventType: "Seară muzicală",
      startDate: ago(-35),
      endDate: ago(-56),
      city: "Brașov",
      venue: "Bistro Lumina",
      audienceSize: 80,
      budgetMinor: ron(6000),
      currency: "RON",
      visibility: "PRIVATE",
      coverUrl: pickImage("restaurant", 1)?.file ?? null,
      isDemo: true,
    },
  });

  // ───────────── Saved line-up for the upcoming festival (code-computed totals) ─────────────
  const lineupItems = [
    { positionLabel: "Trupă rock / indie - scena principală", categorySlug: "bands", artist: "nordvest", costRon: 8500, kind: "CONFIRMED", reason: "Trupă din Cluj cu experiență pe scene de festival; ofertă deja acceptată." },
    { positionLabel: "DJ afterparty", categorySlug: "djs", artist: "vlad", costRon: 3200, kind: "CONFIRMED", reason: "Set house/techno melodic, echipament propriu." },
    { positionLabel: "Fotograf oficial", categorySlug: "concert-photography", artist: "bogdan", costRon: 5000, kind: "STARTING_PRICE", reason: "Portofoliu de concert, livrare rapidă pentru social media." },
    { positionLabel: "Pictor live", categorySlug: "live-painters", artist: "corina", costRon: 2500, kind: "STARTING_PRICE", reason: "Pictură live la evenimente, potrivită pentru zona de relaxare." },
  ];
  await prisma.eventLineup.create({
    data: {
      eventId: ctx.mainEventId,
      createdById: user("org"),
      title: "Line-up principal (variantă de lucru)",
      brief: "Festival de vară pentru 3.000 de oameni: trupă rock, DJ pentru seară, fotograf de concert și pictor live.",
      budgetMinor: ron(20_000),
      currency: "RON",
      source: "FALLBACK",
      items: {
        create: lineupItems.map((it, i) => ({
          positionLabel: it.positionLabel,
          categorySlug: it.categorySlug,
          talentProfileId: profile(it.artist),
          costKind: it.kind,
          estimatedCostMinor: ron(it.costRon),
          reason: it.reason,
          sortOrder: i,
        })),
      },
    },
  });

  // ───────────── Fan content from last year's festival ─────────────
  const submissions: { key: string; contributor: string; topic: string; offset: number; description: string; visibility: "PRIVATE" | "EVENT_ORGANIZERS" | "CAMPAIGNS" | "PUBLIC"; licensing: boolean }[] = [
    { key: "client-crowd", contributor: "client", topic: "festival", offset: 4, description: "Publicul la apus, în fața scenei principale.", visibility: "PUBLIC", licensing: true },
    { key: "fan3-stage", contributor: "fan3", topic: "concert", offset: 2, description: "Lumini de scenă în timpul concertului de vineri.", visibility: "PUBLIC", licensing: true },
    { key: "fan5-lake", contributor: "fan5", topic: "festival", offset: 6, description: "Zona de relaxare de lângă lac, duminică dimineața.", visibility: "CAMPAIGNS", licensing: true },
    { key: "fan3-friends", contributor: "fan3", topic: "event", offset: 1, description: "Cu prietenii în zona de food trucks.", visibility: "EVENT_ORGANIZERS", licensing: false },
    { key: "fan5-private", contributor: "fan5", topic: "concert", offset: 4, description: "Fotografie personală din primul rând.", visibility: "PRIVATE", licensing: false },
  ];
  const submissionIds = new Map<string, string>();
  for (const s of submissions) {
    const mediaId = await mediaFor(s.contributor, s.topic, s.offset, "Sunetul Verii 2026", s.description);
    if (!mediaId) continue;
    const submissionId = id();
    submissionIds.set(s.key, submissionId);
    await prisma.mediaAsset.update({ where: { id: mediaId }, data: { visibility: s.visibility === "PUBLIC" ? "PUBLIC" : "PRIVATE" } });
    await prisma.contentSubmission.create({
      data: {
        id: submissionId,
        eventId: pastEventId,
        contributorId: user(s.contributor),
        mediaAssetId: mediaId,
        description: s.description,
        visibility: s.visibility,
        openToLicensing: s.licensing,
        declarationsAccepted: true,
        isDemo: true,
        createdAt: ago(150 - s.offset),
      },
    });
  }

  // ───────────── Brand campaign with license requests (lower priority; demonstrative) ─────────────
  const campaignId = id();
  await prisma.campaign.create({
    data: {
      id: campaignId,
      organizationId: org("aurora"),
      eventId: pastEventId,
      createdById: user("brand"),
      name: "Vara cu Aurora - momente reale de festival",
      objective: "Postări organice și reclame cu atmosfera autentică a festivalului",
      description: "Căutăm fotografii reale cu publicul și atmosfera de seară pentru lansarea limonadei de vară.",
      brief: "Fotografii de la festival cu publicul, apusul și luminile scenei, pentru Instagram și TikTok, 6 luni, România.",
      requiredScenes: ["public", "apus", "lumini de scenă"],
      mediaTypes: ["IMAGE"],
      platforms: ["Instagram", "TikTok"],
      paidAdvertising: false,
      usageDurationMonths: 6,
      territory: "România",
      budgetMinor: ron(3000),
      currency: "RON",
      deadline: ago(-40),
      status: "ACTIVE",
    },
  });
  // Aurora is not the event organizer, so only PUBLIC submissions are authorized for its campaign.
  const candidates = ["client-crowd", "fan3-stage"].map((k) => submissionIds.get(k)).filter((v): v is string => !!v);
  if (candidates.length) await prisma.campaignCandidate.createMany({ data: candidates.map((submissionId) => ({ campaignId, submissionId })) });

  const RIGHTS = ["COPYRIGHT", "MUSIC", "PERFORMER", "IMAGE_PRIVACY", "EVENT_RESTRICTIONS", "THIRD_PARTY"] as const;
  const termsBase = {
    intendedUsage: "Postări organice pe conturile Aurora Drinks",
    platforms: ["Instagram", "TikTok"],
    paidAdvertising: false,
    territory: "România",
    startDate: ago(-7),
    endDate: ago(-190),
    editingAllowed: true,
    attribution: "Foto: autorul, via RISE",
    compensationMinor: ron(300),
    currency: "RON",
  };
  const requests: { sub: string; contributor: string; status: "AWAITING_CREATOR" | "ACCEPTED"; license: "AWAITING_CREATOR_PERMISSION" | "AWAITING_VERIFICATION" }[] = [
    { sub: "client-crowd", contributor: "client", status: "AWAITING_CREATOR", license: "AWAITING_CREATOR_PERMISSION" },
    { sub: "fan3-stage", contributor: "fan3", status: "ACCEPTED", license: "AWAITING_VERIFICATION" },
  ];
  for (const r of requests) {
    const submissionId = submissionIds.get(r.sub);
    if (!submissionId) continue;
    await prisma.licenseRequest.create({
      data: {
        campaignId,
        organizationId: org("aurora"),
        submissionId,
        recipientId: user(r.contributor),
        status: r.status,
        licenseStatus: r.license,
        compensationStatus: "PENDING",
        createdAt: ago(r.status === "ACCEPTED" ? 6 : 2),
        terms: {
          create: { version: 1, proposedById: user("brand"), proposedBySide: "ORGANIZATION", ...termsBase, status: r.status === "ACCEPTED" ? "ACCEPTED" : "PROPOSED" },
        },
        rightsChecks: {
          create: RIGHTS.map((category) => ({
            category,
            status: category === "IMAGE_PRIVACY" || category === "EVENT_RESTRICTIONS" ? ("REVIEW_REQUIRED" as const) : ("NOT_ASSESSED" as const),
          })),
        },
      },
    });
  }

  // ───────────── Profile views (deterministic per slug, so dashboards are not empty) ─────────────
  await prisma.$executeRaw`UPDATE "TalentProfile" SET "profileViews" = 35 + (abs(hashtext(slug)) % 420) WHERE "isDemo" = true`;
  await prisma.talentProfile.update({ where: { id: profile("andrei") }, data: { profileViews: 286 } });

  // ───────────── Notifications for the new activity ─────────────
  const n = (userKey: string, type: string, title: string, body: string, link: string, daysAgo: number, read = false) => ({
    id: id(),
    userId: user(userKey),
    type,
    title,
    body,
    link,
    dedupeKey: `demo-extra:${userKey}:${type}:${link}`,
    readAt: read ? ago(Math.max(daysAgo - 1, 0)) : null,
    createdAt: ago(daysAgo, 2),
  });
  const bk = (key: string) => bookingIds.get(key) ?? "";
  await prisma.notification.createMany({
    data: [
      n("andrei", "booking.requested", "Cerere nouă de colaborare", "Bistro Lumina - seri acustice de vineri", `/app/bookings/${bk("bistro-andrei-fridays")}`, 1),
      n("andrei", "review.received", "Ai primit o recenzie de 5 stele", "Ioana Marinescu: „Andrei a creat o atmosferă caldă…”", "/talent/andrei-pop", 26, true),
      n("andrei", "message.received", "Mesaj nou", "Ioana Marinescu: petrecerea de Crăciun", "/app/messages", 1),
      n("client", "booking.confirmed", "Rezervare confirmată", "Corina Marin - pictură live la botez", `/app/bookings/${bk("client-corina-baptism")}`, 14, true),
      n("client", "license.requested", "Cerere de licență pentru fotografia ta", "Aurora Drinks - Vara cu Aurora", "/app/licenses", 2),
      n("org", "booking.offer", "Ofertă acceptată - plată în așteptare", "DJ Vlad Matei - afterparty sâmbătă", `/app/bookings/${bk("festival-vlad-afterparty")}`, 4),
      n("org", "application.new", "Aplicări noi la Fotograf oficial", "3 fotografi au aplicat în ultimele zile", `/app/opportunities/${opp("fest-photo")}/applicants`, 1),
      n("brand", "license.accepted", "Licență acceptată de autor", "Roxana Tănase a acceptat termenii - urmează verificarea drepturilor", `/app/organizations/${org("aurora")}/licenses`, 6),
    ],
  });

  // ───────────── Showcases + accent themes (profile customization) ─────────────
  const SHOWCASES: { key: string; theme: string; title: string; captions: string[]; highlights: string[] }[] = [
    {
      key: "andrei",
      theme: "coral",
      title: "Serile acustice - 2026",
      highlights: ["Repertoriu pop, folk și acustic", "Piese proprii în concert", "Disponibil pentru deplasări"],
      captions: [
        "O seară caldă de vineri, doar chitara și vocea",
        "Repetiții în grădină înainte de concert",
        "Aniversări private, cu piese alese de sărbătoriți",
        "Sesiuni live înregistrate acasă",
        "Open mic-uri în Cluj-Napoca, unde am început",
      ],
    },
    { key: "maria", theme: "night", title: "Soul & jazz, live", highlights: ["Voce soul și jazz", "Gale, recepții și cluburi"], captions: ["Voce soul pentru seri de club", "Recepții și gale cu repertoriu jazz", "Momente intime cu publicul", "Colaborări cu muzicieni live"] },
    { key: "alexandra", theme: "gold", title: "Povești de nuntă în lumină naturală", highlights: ["Stil documentar", "Lumină naturală", "Editare inclusă"], captions: ["Emoția primului dans", "Detalii care spun povestea zilei", "Portrete în lumină naturală", "Momente surprinse fără regie"] },
    { key: "vlad", theme: "ocean", title: "House & electronic - festival sets", highlights: ["Seturi house și electronic", "Echipament propriu"], captions: ["Seturi de festival până la răsărit", "Energie de club, public pe ringul de dans", "Evenimente corporate cu muzică pe măsură", "Echipament propriu, sunet curat"] },
    { key: "corina", theme: "emerald", title: "Pictură live la evenimente", highlights: ["Pictură live la nunți", "Tabloul rămâne cadou"], captions: ["Tabloul prinde viață în timpul evenimentului", "Nunți și botezuri, pictate pe loc", "Culori alese după atmosfera serii", "Un cadou care rămâne"] },
    { key: "tudor", theme: "violet", title: "Saxofon jazz - primii pași pe scenă", highlights: ["Saxofon jazz și blues", "Talent emergent"], captions: ["Seri de jazz în cluburi mici", "Improvizație și blues", "Repetiții cu trio-ul", "Concerte în aer liber"] },
  ];
  for (const sc of SHOWCASES) {
    const items = await prisma.portfolioItem.findMany({
      where: { talentProfileId: profile(sc.key), isPublished: true, mediaAsset: { visibility: "PUBLIC", type: { in: ["IMAGE", "VIDEO"] } } },
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
      take: sc.captions.length,
      select: { id: true, title: true },
    });
    if (!items.length) continue;
    await prisma.talentProfile.update({
      where: { id: profile(sc.key) },
      data: {
        accentTheme: sc.theme,
        showcaseEnabled: true,
        showcaseTitle: sc.title,
        showcaseSlides: items.map((it, i) => ({ itemId: it.id, caption: sc.captions[i] ?? it.title ?? "" })),
        highlights: sc.highlights,
      },
    });
  }

  return {
    bookings: EXTRA_BOOKINGS.length,
    conversations: CONVERSATIONS.length,
    comments: commentRows.length,
    applications: appRows.length,
    submissions: submissionIds.size,
  };
}
