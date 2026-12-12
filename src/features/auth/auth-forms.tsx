"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { authClient } from "@/lib/auth/client";
import { initializeAccount } from "@/features/account/actions";
import { safeNextPath } from "@/lib/safe-redirect";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/input";
import { START_PATH } from "@/config/navigation";

const loginSchema = z.object({
  email: z.email(t.validation.email),
  password: z.string().min(1, t.validation.required),
});

function authErrorMessage(status?: number, code?: string) {
  if (status === 429) return t.auth.tooManyAttempts;
  if (code === "USER_ALREADY_EXISTS" || code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") return t.auth.emailTaken;
  if (code === "INVALID_EMAIL_OR_PASSWORD") return t.auth.invalidCredentials;
  return t.common.error;
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: z.infer<typeof loginSchema>) {
    setError(null);
    const { error } = await authClient.signIn.email(values);
    if (error) {
      setError(authErrorMessage(error.status, error.code));
      return;
    }
    router.push(safeNextPath(params.get("next"), START_PATH));
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <Field label={t.auth.email} htmlFor="email" error={form.formState.errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" placeholder={t.auth.emailPlaceholder} {...form.register("email")} />
      </Field>
      <Field label={t.auth.password} htmlFor="password" error={form.formState.errors.password?.message}>
        <Input id="password" type="password" autoComplete="current-password" {...form.register("password")} />
      </Field>
      {error && (
        <p className="rounded-lg bg-danger-50 px-3 py-2 text-sm font-medium text-danger-600" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? t.common.loading : t.auth.submitLogin}
      </Button>
      <p className="text-center text-sm text-ink-muted">
        {t.auth.noAccount}{" "}
        <Link href={`/register${params.get("next") ? `?next=${encodeURIComponent(params.get("next")!)}` : ""}`} className="font-semibold text-brand-700 hover:underline">
          {t.auth.submitRegister}
        </Link>
      </p>
    </form>
  );
}

const registerSchema = z.object({
  name: z.string().trim().min(2, t.validation.minLength).max(80, t.validation.maxLength),
  email: z.email(t.validation.email),
  password: z.string().min(8, t.validation.passwordMin).max(128),
  adult: z.literal(true, { error: t.validation.adult }),
});

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<z.input<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { adult: false as unknown as true },
  });

  async function onSubmit(values: z.input<typeof registerSchema>) {
    setError(null);
    const { error } = await authClient.signUp.email({ name: values.name, email: values.email, password: values.password });
    if (error) {
      setError(authErrorMessage(error.status, error.code));
      return;
    }
    await initializeAccount();
    toast.success(t.brand.tagline);
    const next = params.get("next");
    router.push(next ? safeNextPath(next) : "/app/onboarding");
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <Field label={t.auth.name} htmlFor="name" error={form.formState.errors.name?.message}>
        <Input id="name" autoComplete="name" placeholder={t.auth.namePlaceholder} {...form.register("name")} />
      </Field>
      <Field label={t.auth.email} htmlFor="email" error={form.formState.errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" placeholder={t.auth.emailPlaceholder} {...form.register("email")} />
      </Field>
      <Field label={t.auth.password} htmlFor="password" hint={t.auth.passwordHint} error={form.formState.errors.password?.message}>
        <Input id="password" type="password" autoComplete="new-password" {...form.register("password")} />
      </Field>
      <div>
        <Checkbox label={t.auth.adultConfirm} {...form.register("adult")} />
        {form.formState.errors.adult && (
          <p className="mt-1 text-xs font-medium text-danger-600" role="alert">
            {t.validation.adult}
          </p>
        )}
      </div>
      {error && (
        <p className="rounded-lg bg-danger-50 px-3 py-2 text-sm font-medium text-danger-600" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? t.common.loading : t.auth.submitRegister}
      </Button>
      <p className="text-center text-sm text-ink-muted">
        {t.auth.haveAccount}{" "}
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">
          {t.auth.submitLogin}
        </Link>
      </p>
    </form>
  );
}
