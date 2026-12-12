import type { PricingType, PublishStatus } from "@/generated/prisma/enums";

export type ServiceFormValues = {
  title: string;
  description: string;
  categoryId: string;
  pricingType: PricingType;
  basePriceRon: number | null;
  durationText: string;
  deliverables: string;
  locationNote: string;
  remoteAvailable: boolean;
  cancellationTerms: string;
  coverUrl: string | null;
  status: PublishStatus;
};

export const emptyService: ServiceFormValues = {
  title: "",
  description: "",
  categoryId: "",
  pricingType: "FIXED",
  basePriceRon: null,
  durationText: "",
  deliverables: "",
  locationNote: "",
  remoteAvailable: false,
  cancellationTerms: "",
  coverUrl: null,
  status: "DRAFT",
};
