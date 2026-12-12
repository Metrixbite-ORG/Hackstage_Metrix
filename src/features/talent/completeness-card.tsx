import Link from "next/link";
import { Circle } from "lucide-react";
import { t } from "@/lib/i18n";
import type { CompletenessTip } from "@/server/services/profile-completeness";
import { Card } from "@/components/ui/primitives";

const tipLinks: Record<CompletenessTip, string> = {
  avatar: "/app/talent/profile",
  cover: "/app/talent/profile",
  headline: "/app/talent/profile",
  bio: "/app/talent/ai-studio",
  categories: "/app/talent/profile",
  skills: "/app/talent/profile",
  portfolio: "/app/talent/portfolio",
  services: "/app/talent/services",
};

export function CompletenessCard({ percent, missing }: { percent: number; missing: CompletenessTip[] }) {
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <p className="font-bold">{t.profileEditor.completeness}</p>
        <span className="text-2xl font-extrabold text-brand-700">{percent}%</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-xs text-ink-muted">{t.profileEditor.completenessHint}</p>
      {missing.length > 0 && (
        <ul className="mt-4 space-y-1.5">
          {missing.slice(0, 4).map((tip) => (
            <li key={tip}>
              <Link href={tipLinks[tip]} className="flex items-center gap-2 text-sm text-ink-soft hover:text-brand-700">
                <Circle className="size-3.5 text-ink-faint" /> {t.profileEditor.tips[tip]}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
