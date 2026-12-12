import { Suspense } from "react";
import type { Metadata } from "next";
import { RegisterForm } from "@/features/auth/auth-forms";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t.nav.register };

export default function RegisterPage() {
  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight">{t.auth.registerTitle}</h1>
      <p className="mt-2 mb-8 text-ink-muted">{t.auth.registerSubtitle}</p>
      <Suspense>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
