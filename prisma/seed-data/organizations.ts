// Fictional demo accounts (non-talent), organizations, memberships and the demo event.
import type { OrganizationRole, OrganizationType, UserRole } from "../../src/generated/prisma/enums";

export const DEMO_PASSWORD = "RiseDemo2026!";

export interface PlainUserSeed {
  key: string;
  email: string;
  name: string;
  role?: UserRole;
  city?: string;
  intents: string[];
}

// Onboarding intent ids (assumed to match src/config/onboarding.ts once it exists).
export const INTENTS = {
  discover: "discover",
  hire: "hire",
  promote: "promote",
  findGigs: "find-gigs",
  recruit: "recruit",
  organizeEvents: "organize-events",
  campaigns: "campaigns",
  shareContent: "share-content",
} as const;

export const PLAIN_USERS: PlainUserSeed[] = [
  { key: "client", email: "client@rise.demo", name: "Ioana Marinescu", city: "Cluj-Napoca", intents: [INTENTS.discover, INTENTS.hire] },
  { key: "org", email: "org@rise.demo", name: "Radu Ionescu", city: "Brașov", intents: [INTENTS.recruit, INTENTS.organizeEvents] },
  { key: "brand", email: "brand@rise.demo", name: "Elena Dobre", city: "București", intents: [INTENTS.campaigns, INTENTS.recruit] },
  { key: "admin", email: "admin@rise.demo", name: "Admin RISE", role: "ADMIN", city: "București", intents: [] },
  // Organization owners
  { key: "owner-ecou", email: "victoria.lazar@rise.demo", name: "Victoria Lazăr", city: "Cluj-Napoca", intents: [INTENTS.recruit] },
  { key: "owner-carpatia", email: "gabriel.stoica@rise.demo", name: "Gabriel Stoica", city: "Sinaia", intents: [INTENTS.recruit, INTENTS.organizeEvents] },
  { key: "owner-teatru", email: "simona.preda@rise.demo", name: "Simona Preda", city: "Iași", intents: [INTENTS.recruit] },
  // Fans
  { key: "fan1", email: "fan1@rise.demo", name: "Mihaela Constantin", city: "București", intents: [INTENTS.discover, INTENTS.hire] },
  { key: "fan2", email: "fan2@rise.demo", name: "Alexandru Dinu", city: "Cluj-Napoca", intents: [INTENTS.discover, INTENTS.hire] },
  { key: "fan3", email: "fan3@rise.demo", name: "Roxana Tănase", city: "București", intents: [INTENTS.discover, INTENTS.shareContent] },
  { key: "fan4", email: "fan4@rise.demo", name: "Florin Neacșu", city: "Timișoara", intents: [INTENTS.discover] },
  { key: "fan5", email: "fan5@rise.demo", name: "Cristina Bălan", city: "Iași", intents: [INTENTS.discover, INTENTS.shareContent] },
  { key: "fan6", email: "fan6@rise.demo", name: "Ovidiu Ștefănescu", city: "Constanța", intents: [INTENTS.discover] },
];

export interface OrgSeed {
  key: string;
  slug: string;
  name: string;
  type: OrganizationType;
  city: string;
  description: string;
  website?: string;
  isVerified: boolean;
  imageTopic: string;
  logoOffset: number;
  ownerKey: string;
  members: { userKey: string; role: OrganizationRole }[];
}

export const ORGANIZATIONS: OrgSeed[] = [
  {
    key: "festival",
    slug: "sunetul-verii-festival",
    name: "Sunetul Verii Festival",
    type: "FESTIVAL_ORGANIZER",
    city: "Brașov",
    description:
      "Festival de muzică în aer liber organizat în fiecare iulie lângă Brașov. Punem pe aceeași scenă trupe consacrate și artiști la început de drum, cu accent pe muzică live, artă vizuală și experiențe pentru familii.",
    website: "sunetulverii.ro",
    isVerified: true,
    imageTopic: "festival",
    logoOffset: 0,
    ownerKey: "org",
    members: [
      { userKey: "org", role: "OWNER" },
      { userKey: "brand", role: "ADMIN" },
    ],
  },
  {
    key: "bistro",
    slug: "bistro-lumina",
    name: "Bistro Lumina",
    type: "RESTAURANT",
    city: "București",
    description:
      "Bistro cu bucătărie de sezon în centrul Bucureștiului. De joi până sâmbătă găzduim seri de muzică live – jazz, soul și acustic – și căutăm constant muzicieni care să se alăture programului.",
    isVerified: true,
    imageTopic: "restaurant",
    logoOffset: 0,
    ownerKey: "org",
    members: [{ userKey: "org", role: "OWNER" }],
  },
  {
    key: "aurora",
    slug: "aurora-drinks",
    name: "Aurora Drinks",
    type: "BRAND",
    city: "București",
    description:
      "Brand românesc de băuturi răcoritoare naturale. Colaborăm cu creatori de conținut, ilustratori și videografi pentru campanii care pun în valoare artiștii locali.",
    website: "auroradrinks.ro",
    isVerified: false,
    imageTopic: "event",
    logoOffset: 1,
    ownerKey: "brand",
    members: [{ userKey: "brand", role: "CAMPAIGN_MANAGER" }],
  },
  {
    key: "ecou",
    slug: "studio-ecou",
    name: "Studio Ecou",
    type: "CREATIVE_STUDIO",
    city: "Cluj-Napoca",
    description:
      "Studio creativ din Cluj-Napoca specializat în producție audio, coloane sonore și videoclipuri pentru artiști independenți și agenții.",
    website: "studioecou.ro",
    isVerified: true,
    imageTopic: "producer",
    logoOffset: 2,
    ownerKey: "owner-ecou",
    members: [{ userKey: "owner-ecou", role: "OWNER" }],
  },
  {
    key: "carpatia",
    slug: "hotel-carpatia",
    name: "Hotel Carpatia",
    type: "HOTEL",
    city: "Sinaia",
    description:
      "Hotel de patru stele în Sinaia, cu salon de evenimente pentru 250 de invitați. Organizăm nunți, gale de Revelion și seri muzicale în lobby pe tot parcursul anului.",
    isVerified: false,
    imageTopic: "event",
    logoOffset: 2,
    ownerKey: "owner-carpatia",
    members: [{ userKey: "owner-carpatia", role: "OWNER" }],
  },
  {
    key: "teatru",
    slug: "teatrul-mic-de-cartier",
    name: "Teatrul Mic de Cartier",
    type: "THEATER",
    city: "Iași",
    description:
      "Teatru independent cu 80 de locuri, într-un fost atelier din Iași. Montăm texte contemporane și lucrăm cu actori, scenografi și muzicieni la început de carieră.",
    isVerified: false,
    imageTopic: "theater",
    logoOffset: 3,
    ownerKey: "owner-teatru",
    members: [{ userKey: "owner-teatru", role: "OWNER" }],
  },
];

export const DEMO_EVENT = {
  slug: "festivalul-sunetul-verii-2027",
  name: "Festivalul Sunetul Verii 2027",
  description:
    "A șaptea ediție a festivalului: trei zile de concerte pe două scene, zonă de artă vizuală și program pentru familii. Lineup-ul este în lucru; căutăm trupe, DJ și artiști vizuali.",
  orgKey: "festival",
  ownerKey: "org",
  eventType: "Festival de muzică",
  startDate: new Date("2027-07-16T14:00:00+03:00"),
  endDate: new Date("2027-07-18T23:59:00+03:00"),
  city: "Brașov",
  venue: "Platoul Livada Soarelui",
  audienceSize: 8000,
  budgetMinor: 12_000_000,
};
