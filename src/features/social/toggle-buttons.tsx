"use client";
import { useOptimistic, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart, UserCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { toggleFavoriteService, toggleFavoriteTalent, toggleFollow, toggleLike } from "./actions";

type Toggle = (id: string) => Promise<{ ok: true; active: boolean } | { ok: false; requiresAuth: true }>;

function useToggle(action: Toggle, id: string, initial: boolean) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [active, setActive] = useOptimistic(initial);
  function toggle() {
    start(async () => {
      setActive(!active);
      const res = await action(id);
      if (!res.ok) {
        toast.info(t.auth.loginRequired, { description: t.auth.loginRequiredBody });
        router.push(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }
      router.refresh();
    });
  }
  return { active, pending, toggle };
}

export function FavoriteButton({
  id,
  kind = "talent",
  initial = false,
  variant = "icon",
  className,
}: {
  id: string;
  kind?: "talent" | "service";
  initial?: boolean;
  variant?: "icon" | "overlay" | "full";
  className?: string;
}) {
  const { active, toggle, pending } = useToggle(kind === "talent" ? toggleFavoriteTalent : toggleFavoriteService, id, initial);
  const label = active ? t.talent.saved : t.talent.save;
  if (variant === "full") {
    return (
      <Button variant="secondary" onClick={toggle} disabled={pending} aria-pressed={active} className={className}>
        <Heart className={cn(active && "fill-coral-500 text-coral-500")} /> {label}
      </Button>
    );
  }
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle();
      }}
      aria-pressed={active}
      aria-label={label}
      title={label}
      disabled={pending}
      className={cn(
        "inline-flex size-9 cursor-pointer items-center justify-center rounded-full transition-colors",
        variant === "overlay" ? "bg-white/90 text-ink shadow-sm backdrop-blur hover:bg-white" : "text-ink-muted hover:bg-muted hover:text-ink",
        className,
      )}
    >
      <Heart className={cn("size-4", active && "fill-coral-500 text-coral-500")} />
    </button>
  );
}

export function FollowButton({ id, initial = false, size = "md", iconOnly }: { id: string; initial?: boolean; size?: "sm" | "md"; iconOnly?: boolean }) {
  const { active, toggle, pending } = useToggle(toggleFollow, id, initial);
  if (iconOnly) {
    const label = active ? t.talent.following : t.talent.follow;
    return (
      <Button variant={active ? "secondary" : "soft"} size="iconSm" onClick={toggle} disabled={pending} aria-pressed={active} aria-label={label} title={label}>
        {active ? <UserCheck /> : <UserPlus />}
      </Button>
    );
  }
  return (
    <Button variant={active ? "secondary" : "dark"} size={size} onClick={toggle} disabled={pending} aria-pressed={active}>
      {active ? <UserCheck /> : <UserPlus />} {active ? t.talent.following : t.talent.follow}
    </Button>
  );
}

export function LikeButton({ id, initial = false, count }: { id: string; initial?: boolean; count: number }) {
  const { active, toggle, pending } = useToggle(toggleLike, id, initial);
  const shown = count + (active && !initial ? 1 : !active && initial ? -1 : 0);
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={active}
      aria-label={t.posts.like}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-1 text-sm font-semibold text-ink-muted hover:bg-muted hover:text-ink"
    >
      <Heart className={cn("size-4", active && "fill-coral-500 text-coral-500")} />
      {shown > 0 && shown}
    </button>
  );
}
