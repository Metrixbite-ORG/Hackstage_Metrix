"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Megaphone, Sparkles, User } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { t } from "@/lib/i18n";
import { START_PATH } from "@/config/navigation";

const DEMO_PASSWORD = "RiseDemo2026!";
const ACCOUNTS = [
  { email: "client@rise.demo", label: t.auth.demoRoles.client, icon: User },
  { email: "talent@rise.demo", label: t.auth.demoRoles.talent, icon: Sparkles },
  { email: "org@rise.demo", label: t.auth.demoRoles.org, icon: Building2 },
  { email: "brand@rise.demo", label: t.auth.demoRoles.brand, icon: Megaphone },
];

/** One-click demo sign-in. Only rendered when DEMO_MODE=true. */
export function DemoAccounts() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  async function signIn(email: string) {
    setBusy(email);
    const { error } = await authClient.signIn.email({ email, password: DEMO_PASSWORD });
    setBusy(null);
    if (!error) {
      router.push(START_PATH);
      router.refresh();
    }
  }
  return (
    <div className="mt-10 rounded-card border border-dashed border-brand-200 bg-brand-50/50 p-4">
      <p className="text-sm font-bold text-ink">{t.auth.demoAccounts}</p>
      <p className="mb-3 text-xs text-ink-muted">{t.auth.demoHint}</p>
      <div className="grid grid-cols-2 gap-2">
        {ACCOUNTS.map(({ email, label, icon: Icon }) => (
          <button
            key={email}
            type="button"
            onClick={() => signIn(email)}
            disabled={!!busy}
            className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-left text-xs font-semibold text-ink-soft transition-colors hover:border-brand-300 hover:text-ink disabled:opacity-50"
          >
            <Icon className="size-4 text-brand-600" />
            <span className="min-w-0">
              <span className="block truncate">{label}</span>
              <span className="block truncate font-normal text-ink-faint">{busy === email ? t.common.loading : email}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
