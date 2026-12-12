"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import type { BookingStatus } from "@/generated/prisma/enums";
import { t } from "@/lib/i18n";
import type { ActionResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/primitives";
import { answerOffer, sendOffer, updateBookingStatus } from "./actions";
import { payDemoAction } from "@/features/payments/actions";

export function BookingActions({
  bookingId,
  role,
  status,
  hasPendingOffer,
  budgetRon,
}: {
  bookingId: string;
  role: "client" | "talent";
  status: BookingStatus;
  hasPendingOffer: boolean;
  budgetRon: number | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [showOffer, setShowOffer] = useState(false);

  const run = (fn: () => Promise<ActionResult>) =>
    start(async () => {
      const res = await fn();
      if (res.ok) toast.success(res.message);
      else toast.error(res.error);
      setShowOffer(false);
      router.refresh();
    });

  const talentCanOffer = role === "talent" && ["REQUESTED", "NEGOTIATING", "AWAITING_CONFIRMATION"].includes(status);
  const canCancel = ["REQUESTED", "NEGOTIATING", "AWAITING_CONFIRMATION", "AWAITING_PAYMENT", "CONFIRMED"].includes(status);

  return (
    <Card className="space-y-4 p-5">
      <p className="font-bold">{t.common.actions}</p>
      <div className="flex flex-wrap gap-2">
        {role === "client" && hasPendingOffer && status === "AWAITING_CONFIRMATION" && (
          <>
            <Button disabled={pending} onClick={() => run(() => answerOffer(bookingId, "accept"))}>
              <CheckCircle2 /> {t.bookings.acceptOffer}
            </Button>
            <Button variant="secondary" disabled={pending} onClick={() => run(() => answerOffer(bookingId, "decline"))}>
              <XCircle /> {t.bookings.declineOffer}
            </Button>
          </>
        )}
        {role === "client" && status === "AWAITING_PAYMENT" && (
          <Button disabled={pending} onClick={() => run(() => payDemoAction(bookingId))}>
            <CheckCircle2 /> {t.payments.payDemo}
          </Button>
        )}
        {talentCanOffer && budgetRon != null && status !== "AWAITING_CONFIRMATION" && (
          <Button disabled={pending} onClick={() => run(() => sendOffer({ bookingId, priceRon: budgetRon, message: "" }))}>
            <CheckCircle2 /> {t.bookings.accept}
          </Button>
        )}
        {talentCanOffer && (
          <Button variant={budgetRon == null ? "primary" : "secondary"} disabled={pending} onClick={() => setShowOffer((v) => !v)}>
            {t.bookings.proposeOffer}
          </Button>
        )}
        {role === "talent" && (status === "REQUESTED" || status === "NEGOTIATING") && (
          <Button variant="ghost" disabled={pending} onClick={() => run(() => updateBookingStatus(bookingId, "DECLINED"))}>
            {t.bookings.decline}
          </Button>
        )}
        {status === "CONFIRMED" && (
          <Button variant="dark" disabled={pending} onClick={() => run(() => updateBookingStatus(bookingId, "COMPLETED"))}>
            {t.bookings.markCompleted}
          </Button>
        )}
        {canCancel && (
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() => {
              if (confirm(`${t.bookings.cancel}?`)) run(() => updateBookingStatus(bookingId, "CANCELLED"));
            }}
          >
            {t.bookings.cancel}
          </Button>
        )}
      </div>
      {role === "client" && status === "AWAITING_PAYMENT" && <p className="text-xs text-ink-muted">{t.payments.demoNotice}</p>}
      {role === "talent" && budgetRon == null && talentCanOffer && <p className="text-xs text-ink-muted">{t.bookings.needBudgetToAccept}</p>}
      {showOffer && (
        <form
          className="space-y-3 rounded-xl border border-line bg-canvas p-4"
          action={(form) =>
            run(() => sendOffer({ bookingId, priceRon: Number(form.get("price")), message: String(form.get("message") ?? "") }))
          }
        >
          <Field label={t.bookings.offerPrice} htmlFor="price">
            <Input id="price" name="price" type="number" min={1} step="any" defaultValue={budgetRon ?? ""} required />
          </Field>
          <Field label={t.bookings.offerMessage} htmlFor="offer-message">
            <Textarea id="offer-message" name="message" rows={3} maxLength={2000} />
          </Field>
          <Button type="submit" disabled={pending}>
            {t.bookings.sendOffer}
          </Button>
        </form>
      )}
    </Card>
  );
}
