import { t } from "@/lib/i18n";
import { Notice } from "@/components/shared";

/** Always tells the user whether text came from AI or from a template fallback. */
export function AISourceNotice({ source, reason }: { source: "ai" | "fallback"; reason?: string }) {
  if (source === "ai") return <Notice tone="ai">{t.ai.aiNotice}</Notice>;
  if (reason === "guest") return <Notice tone="neutral">{t.search.smartGuest}</Notice>;
  return <Notice tone="warning">{reason === "rate_limited" ? t.ai.rateLimited : t.ai.fallbackNotice}</Notice>;
}
