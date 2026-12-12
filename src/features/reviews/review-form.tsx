"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { fmt, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/primitives";
import { submitReview } from "./actions";

export function Stars({ value, size = "sm" }: { value: number; size?: "sm" | "md" }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={fmt(t.reviews.stars, { count: Math.round(value * 10) / 10 })}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn(size === "sm" ? "size-3.5" : "size-5", i <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-line")} aria-hidden />
      ))}
    </span>
  );
}

export function ReviewForm({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();
  return (
    <Card className="space-y-4 p-5">
      <p className="font-bold">{t.reviews.leave}</p>
      <div role="radiogroup" aria-label={t.reviews.rating} className="flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} type="button" role="radio" aria-checked={rating === i} aria-label={fmt(t.reviews.stars, { count: i })} onClick={() => setRating(i)} className="cursor-pointer">
            <Star className={cn("size-7", i <= rating ? "fill-amber-400 text-amber-400" : "text-line")} />
          </button>
        ))}
      </div>
      <Field label={t.reviews.body} htmlFor="review-body">
        <Textarea id="review-body" value={body} onChange={(e) => setBody(e.target.value)} rows={3} maxLength={2000} />
      </Field>
      <Button
        disabled={pending || body.trim().length < 10}
        onClick={() =>
          start(async () => {
            const res = await submitReview({ bookingId, rating, body });
            if (res.ok) toast.success(res.message);
            else toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
            router.refresh();
          })
        }
      >
        {t.reviews.submit}
      </Button>
    </Card>
  );
}
