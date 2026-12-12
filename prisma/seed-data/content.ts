// Social graph, bookings, org posts and notifications for the demo.
import type { BookingStatus, OfferStatus } from "../../src/generated/prisma/enums";

export interface BookingSeed {
  key: string;
  clientKey: string; // plain user key
  orgKey?: string;
  artistKey: string;
  serviceIndex?: number; // index into the artist's services
  status: BookingStatus;
  eventDate: string;
  city: string;
  requirements: string;
  budgetRon?: number;
  daysAgo: number;
  offers?: { by: "artist" | "client"; priceRon: number; message: string; status: OfferStatus; daysAgo: number }[];
}

export const BOOKINGS: BookingSeed[] = [
  {
    key: "client-andrei-requested",
    clientKey: "client",
    artistKey: "andrei",
    serviceIndex: 0,
    status: "REQUESTED",
    eventDate: "2027-03-13T19:00:00+02:00",
    city: "Cluj-Napoca",
    requirements:
      "Cină aniversară pentru 30 de persoane într-un restaurant din centrul Clujului. Ne-ar plăcea două seturi acustice, cu câteva piese românești vechi și „La mulți ani” la tort.",
    budgetRon: 1200,
    daysAgo: 1,
  },
  {
    key: "client-andrei-offer",
    clientKey: "client",
    artistKey: "andrei",
    serviceIndex: 1,
    status: "AWAITING_CONFIRMATION",
    eventDate: "2027-04-24T18:00:00+03:00",
    city: "Florești",
    requirements:
      "Petrecere în grădină pentru inaugurarea casei, cu aproximativ 50 de invitați. Muzică relaxată la început și ceva mai ritmat spre final.",
    budgetRon: 700,
    daysAgo: 4,
    offers: [
      {
        by: "artist",
        priceRon: 850,
        message:
          "Mulțumesc pentru cerere! Pentru 50 de invitați în aer liber am nevoie de o boxă în plus, așa că propun 850 lei pentru trei ore, cu sonorizare inclusă.",
        status: "PENDING",
        daysAgo: 2,
      },
    ],
  },
  {
    key: "fan1-maria-confirmed",
    clientKey: "fan1",
    artistKey: "maria",
    serviceIndex: 1,
    status: "CONFIRMED",
    eventDate: "2027-02-14T20:00:00+02:00",
    city: "București",
    requirements: "Cină de Ziua Îndrăgostiților pentru 20 de cupluri, într-un salon privat. Repertoriu soul și jazz, volum discret.",
    budgetRon: 1800,
    daysAgo: 12,
    offers: [
      {
        by: "artist",
        priceRon: 1800,
        message: "Confirm data și programul de două ore. Vin cu sistemul audio compact și un microfon pentru discursuri.",
        status: "ACCEPTED",
        daysAgo: 10,
      },
    ],
  },
  {
    key: "fan2-alexandra-completed",
    clientKey: "fan2",
    artistKey: "alexandra",
    serviceIndex: 1,
    status: "COMPLETED",
    eventDate: "2027-01-09T10:00:00+02:00",
    city: "Cluj-Napoca",
    requirements: "Ședință foto de logodnă în zăpadă, pe dealurile din jurul Clujului.",
    budgetRon: 900,
    daysAgo: 25,
    offers: [
      {
        by: "artist",
        priceRon: 900,
        message: "Perfect, rezerv dimineața de 9 ianuarie. Dacă nu ninge, mutăm ședința în Grădina Botanică.",
        status: "ACCEPTED",
        daysAgo: 24,
      },
    ],
  },
  {
    key: "fan3-matei-declined",
    clientKey: "fan3",
    artistKey: "matei",
    serviceIndex: 0,
    status: "DECLINED",
    eventDate: "2027-02-27T16:00:00+02:00",
    city: "București",
    requirements: "Caricaturi pentru o petrecere de 30 de ani, aproximativ 40 de invitați, timp de trei ore.",
    budgetRon: 600,
    daysAgo: 9,
  },
  {
    key: "brand-carmen-negotiating",
    clientKey: "brand",
    orgKey: "aurora",
    artistKey: "carmen",
    serviceIndex: 0,
    status: "NEGOTIATING",
    eventDate: "2027-03-10T10:00:00+02:00",
    city: "București",
    requirements:
      "Trei clipuri UGC pentru lansarea aromei de primăvară Aurora, cu drept de utilizare în reclame plătite timp de șase luni.",
    budgetRon: 900,
    daysAgo: 3,
    offers: [
      {
        by: "artist",
        priceRon: 1200,
        message: "Pentru licența de reclame plătite propun 1.200 lei pentru pachetul de trei clipuri.",
        status: "SUPERSEDED",
        daysAgo: 3,
      },
      {
        by: "client",
        priceRon: 1050,
        message: "Putem merge pe 1.050 lei dacă adăugăm și o variantă fără text pentru fiecare clip.",
        status: "PENDING",
        daysAgo: 2,
      },
    ],
  },
  {
    key: "fan4-vlad-requested",
    clientKey: "fan4",
    artistKey: "vlad",
    serviceIndex: 0,
    status: "REQUESTED",
    eventDate: "2027-06-12T21:00:00+03:00",
    city: "Timișoara",
    requirements: "Petrecere de absolvire pentru 120 de persoane, muzică pop și house până la 2 dimineața.",
    budgetRon: 2500,
    daysAgo: 2,
  },
];

// Social graph
export const CLIENT_FOLLOWS = ["andrei", "maria", "nordvest", "alexandra", "corina"];
export const CLIENT_FAVORITE_TALENTS = ["andrei", "maria", "alexandra", "ana"];
export const CLIENT_FAVORITE_SERVICES: [artistKey: string, serviceIndex: number][] = [
  ["andrei", 0],
  ["corina", 0],
];
export const FAN_FOLLOWS: Record<string, string[]> = {
  fan1: ["maria", "kris", "ilinca", "oana", "andreea"],
  fan2: ["andrei", "nordvest", "alexandra", "cosmin", "alex"],
  fan3: ["matei", "carmen", "corina", "larisa"],
  fan4: ["vlad", "diana", "marius"],
  fan5: ["ana", "corina", "sebastian", "sorin"],
  fan6: ["vlad", "bogdan", "flavia", "stefan"],
  brand: ["carmen", "ioana-s", "teodora"],
  org: ["nordvest", "vlad", "bogdan", "horia"],
};
export const FAN_FAVORITE_TALENTS: Record<string, string[]> = {
  fan1: ["maria", "andreea"],
  fan2: ["alexandra"],
  fan3: ["matei"],
  org: ["nordvest", "vlad"],
};

export interface OrgPostSeed {
  orgKey: string;
  body: string;
  daysAgo: number;
  imageTopic: string;
  imageOffset: number;
}

export const ORG_POSTS: OrgPostSeed[] = [
  {
    orgKey: "festival",
    body: "Am deschis înscrierile pentru artiștii ediției 2027! Căutăm trupe, DJ și fotografi pentru cele trei zile de festival de lângă Brașov. Detaliile sunt în secțiunea de oportunități.",
    daysAgo: 7,
    imageTopic: "festival",
    imageOffset: 4,
  },
  {
    orgKey: "bistro",
    body: "Din februarie, serile de vineri la Bistro Lumina devin seri de jazz. Căutăm trupa potrivită – dacă știți muzicieni buni, trimiteți-le anunțul.",
    daysAgo: 5,
    imageTopic: "restaurant",
    imageOffset: 1,
  },
  {
    orgKey: "teatru",
    body: "Audiții pentru „Ferestre”, noul nostru spectacol despre vecinii unui bloc din Iași. Căutăm trei actori pentru repetițiile din primăvară.",
    daysAgo: 8,
    imageTopic: "theater",
    imageOffset: 4,
  },
];

export interface NotificationSeed {
  userKey: string;
  type: string;
  title: string;
  body: string;
  link: string; // may contain {opp:<key>} placeholders resolved in the seed
  daysAgo: number;
  read?: boolean;
}

export const NOTIFICATIONS: NotificationSeed[] = [
  {
    userKey: "talent",
    type: "booking.requested",
    title: "Cerere nouă de colaborare",
    body: "Ioana Marinescu te-a solicitat pentru o cină aniversară pe 13 martie 2027, în Cluj-Napoca.",
    link: "/app/talent/bookings",
    daysAgo: 1,
  },
  {
    userKey: "talent",
    type: "application.status",
    title: "Aplicația ta a intrat pe lista scurtă",
    body: "Hotel Carpatia te-a adăugat pe lista scurtă pentru „Muzică acustică live pentru serile de weekend din lobby”.",
    link: "/app/talent/applications",
    daysAgo: 3,
  },
  {
    userKey: "talent",
    type: "opportunity.recommended",
    title: "O oportunitate potrivită pentru tine",
    body: "„Duo acustic pentru o aniversare în familie” în Cluj-Napoca se potrivește cu profilul tău.",
    link: "/opportunities/{opp:client-duo}",
    daysAgo: 6,
    read: true,
  },
  {
    userKey: "client",
    type: "offer.received",
    title: "Ai primit o ofertă de la Andrei Pop",
    body: "Andrei Pop a propus 850 lei pentru petrecerea din 24 aprilie 2027. Poți accepta sau răspunde cu o altă ofertă.",
    link: "/app/bookings",
    daysAgo: 2,
  },
  {
    userKey: "client",
    type: "application.received",
    title: "Aplicație nouă la anunțul tău",
    body: "Andrei Pop a aplicat la „Duo acustic pentru o aniversare în familie”.",
    link: "/opportunities/{opp:client-duo}",
    daysAgo: 2,
  },
  {
    userKey: "org",
    type: "application.received",
    title: "Aplicație nouă pentru scena principală",
    body: "Trupa Nord-Vest a aplicat la „Trupă rock sau indie pentru scena principală – Sunetul Verii 2027”.",
    link: "/opportunities/{opp:fest-band}",
    daysAgo: 6,
  },
  {
    userKey: "org",
    type: "application.received",
    title: "Aplicație nouă pentru serile de jazz",
    body: "Tudor Ene a aplicat la „Trupă de jazz pentru serile de vineri” la Bistro Lumina.",
    link: "/opportunities/{opp:bistro-jazz}",
    daysAgo: 3,
    read: true,
  },
  {
    userKey: "brand",
    type: "application.received",
    title: "Aplicație nouă la campania de vară",
    body: "Carmen Voicu a aplicat la „Creatori UGC pentru campania de vară Aurora”.",
    link: "/opportunities/{opp:aurora-ugc}",
    daysAgo: 1,
  },
  {
    userKey: "brand",
    type: "offer.received",
    title: "Contraofertă trimisă către Carmen Voicu",
    body: "Ai propus 1.050 lei pentru pachetul de trei clipuri UGC. Așteptăm răspunsul creatoarei.",
    link: "/app/bookings",
    daysAgo: 2,
    read: true,
  },
  {
    userKey: "admin",
    type: "system.info",
    title: "Datele demonstrative au fost încărcate",
    body: "Conturile și conținutul demo sunt marcate și pot fi regenerate oricând prin rularea seed-ului.",
    link: "/admin",
    daysAgo: 0,
  },
  {
    userKey: "fan1",
    type: "booking.confirmed",
    title: "Colaborare confirmată",
    body: "Maria Stan a confirmat cina de Ziua Îndrăgostiților din 14 februarie 2027.",
    link: "/app/bookings",
    daysAgo: 10,
    read: true,
  },
];
