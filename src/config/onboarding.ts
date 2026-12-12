export const ONBOARDING_INTENTS = [
  "discover",
  "hire",
  "promote",
  "find-gigs",
  "recruit",
  "organize-events",
  "campaigns",
  "share-content",
] as const;

export type OnboardingIntent = (typeof ONBOARDING_INTENTS)[number];
