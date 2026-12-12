import type { BudgetType, OpportunityType, WorkMode } from "@/generated/prisma/enums";

export type OpportunityFormValues = {
  organizationId: string;
  eventId: string;
  title: string;
  description: string;
  type: OpportunityType;
  workMode: WorkMode;
  city: string;
  startDate: string;
  endDate: string;
  durationText: string;
  recurrence: string;
  artistsNeeded: number;
  applicationDeadline: string;
  budgetType: BudgetType;
  budgetMin: string;
  budgetMax: string;
  requirements: string;
  applicationInstructions: string;
  categoryIds: string[];
  skillIds: string[];
};

export const emptyOpportunity = (organizationId = ""): OpportunityFormValues => ({
  organizationId,
  eventId: "",
  title: "",
  description: "",
  type: "ONE_TIME_GIG",
  workMode: "ON_SITE",
  city: "",
  startDate: "",
  endDate: "",
  durationText: "",
  recurrence: "",
  artistsNeeded: 1,
  applicationDeadline: "",
  budgetType: "NEGOTIABLE",
  budgetMin: "",
  budgetMax: "",
  requirements: "",
  applicationInstructions: "",
  categoryIds: [],
  skillIds: [],
});
