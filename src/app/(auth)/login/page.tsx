import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/auth-forms";
import { DemoAccounts } from "@/features/auth/demo-accounts";
import { t } from "@/lib/i18n";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: t.nav.login };

export default function LoginPage() {
  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight">{t.auth.loginTitle}</h1>
      <p className="mt-2 mb-8 text-ink-muted">{t.auth.loginSubtitle}</p>
      <Suspense>
        <LoginForm />
      </Suspense>
      {env.DEMO_MODE && <DemoAccounts />}
    </div>
  );
}
