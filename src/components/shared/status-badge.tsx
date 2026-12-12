import type {
  ApplicationStatus,
  BookingStatus,
  OfferStatus,
  OpportunityStatus,
  PublishStatus,
} from "@/generated/prisma/enums";
import { labels } from "@/lib/i18n";
import { Badge, type BadgeTone } from "@/components/ui/primitives";
import { CheckCircle2, Circle, Clock, PauseCircle, XCircle, type LucideIcon } from "lucide-react";

type Kind = "application" | "booking" | "offer" | "opportunity" | "publish";

const toneMap: Record<string, [BadgeTone, LucideIcon]> = {
  // shared semantics; icons ensure status is not conveyed by color alone
  SUBMITTED: ["info", Clock],
  UNDER_REVIEW: ["info", Clock],
  SHORTLISTED: ["brand", CheckCircle2],
  NEGOTIATION: ["warning", Clock],
  NEGOTIATING: ["warning", Clock],
  ACCEPTED: ["success", CheckCircle2],
  REJECTED: ["danger", XCircle],
  WITHDRAWN: ["neutral", XCircle],
  REQUESTED: ["info", Clock],
  AWAITING_CONFIRMATION: ["warning", Clock],
  AWAITING_PAYMENT: ["warning", Clock],
  CONFIRMED: ["success", CheckCircle2],
  IN_PROGRESS: ["brand", Clock],
  COMPLETED: ["success", CheckCircle2],
  CANCELLED: ["neutral", XCircle],
  DECLINED: ["danger", XCircle],
  DISPUTED: ["danger", XCircle],
  PENDING: ["warning", Clock],
  SUPERSEDED: ["neutral", Circle],
  DRAFT: ["neutral", Circle],
  PUBLISHED: ["success", CheckCircle2],
  PAUSED: ["warning", PauseCircle],
  CLOSED: ["neutral", XCircle],
  ARCHIVED: ["neutral", Circle],
};

export function StatusBadge({
  kind,
  status,
}:
  | { kind: "application"; status: ApplicationStatus }
  | { kind: "booking"; status: BookingStatus }
  | { kind: "offer"; status: OfferStatus }
  | { kind: "opportunity"; status: OpportunityStatus }
  | { kind: "publish"; status: PublishStatus }) {
  const dict: Record<Kind, Record<string, string>> = {
    application: labels.applicationStatus,
    booking: labels.bookingStatus,
    offer: labels.offerStatus,
    opportunity: labels.opportunityStatus,
    publish: labels.publishStatus,
  };
  const [tone, Icon] = toneMap[status] ?? ["neutral", Circle];
  return (
    <Badge tone={tone}>
      <Icon aria-hidden />
      {dict[kind][status]}
    </Badge>
  );
}
