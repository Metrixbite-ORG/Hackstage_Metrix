/**
 * Commercial configuration defaults (spec §40). These are product defaults, not final
 * commercial commitments - change them here, never as scattered constants.
 */
export type PlanAudience = "clients" | "talent" | "orgs";

export type Plan = {
  id: string;
  audience: PlanAudience;
  name: string;
  priceMinor: number; // EUR cents per month
  currency: "EUR";
  commissionRate: number | null; // fraction applied to eligible marketplace transactions
  features: string[];
  highlighted?: boolean;
  available: boolean;
};

export const PLANS: Plan[] = [
  {
    id: "client-free",
    audience: "clients",
    name: "Client Free",
    priceMinor: 0,
    currency: "EUR",
    commissionRate: null,
    available: true,
    features: [
      "Explorează artiști și conținut",
      "Favorite și artiști urmăriți",
      "Cereri de colaborare către artiști",
      "Oportunități personale (gig-uri)",
      "Căutare AI limitată",
    ],
  },
  {
    id: "talent-free",
    audience: "talent",
    name: "Talent Free",
    priceMinor: 0,
    currency: "EUR",
    commissionRate: 0.1,
    available: true,
    features: [
      "Profil profesional public",
      "Portofoliu multimedia standard",
      "Postări și servicii",
      "Aplicări nelimitate la oportunități",
      "Utilizare AI limitată",
    ],
  },
  {
    id: "talent-pro",
    audience: "talent",
    name: "Talent Pro",
    priceMinor: 999,
    currency: "EUR",
    commissionRate: 0.05,
    highlighted: true,
    available: false,
    features: [
      "Tot ce include Talent Free",
      "Utilizare AI extinsă",
      "Portofoliu extins și personalizare avansată",
      "Statistici avansate",
      "Instrumente promoționale extinse",
    ],
  },
  {
    id: "org-free",
    audience: "orgs",
    name: "Organization Free",
    priceMinor: 0,
    currency: "EUR",
    commissionRate: null,
    available: true,
    features: [
      "Profil de organizație",
      "Descoperire artiști",
      "Oportunități publicate (limitat)",
      "Gestionare de bază a aplicanților și evenimentelor",
      "Funcții AI limitate",
    ],
  },
  {
    id: "org-pro",
    audience: "orgs",
    name: "Organization Pro",
    priceMinor: 2999,
    currency: "EUR",
    commissionRate: null,
    highlighted: true,
    available: false,
    features: [
      "Oportunități și evenimente extinse",
      "Constructor AI de line-up extins",
      "Liste scurte avansate",
      "Echipe extinse",
      "Statistici de recrutare",
    ],
  },
];

/** Default commission applied to talent marketplace transactions (Talent Free). */
export const DEFAULT_TALENT_COMMISSION_RATE = 0.1;
