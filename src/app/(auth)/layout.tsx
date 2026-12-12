import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { Logo } from "@/components/layout/logo";
import { t } from "@/lib/i18n";
import { START_PATH } from "@/config/navigation";

export const dynamic = "force-dynamic";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect(START_PATH);
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-4 py-6 sm:px-10">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-night lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/demo/hero/hero-02.webp" alt="" className="absolute inset-0 size-full object-cover opacity-55" />
        <div className="absolute inset-0 bg-gradient-to-t from-night via-night/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <p className="text-4xl font-extrabold tracking-tight text-balance">{t.auth.sideTitle}</p>
          <p className="mt-3 max-w-md text-white/75">{t.auth.sideBody}</p>
        </div>
      </div>
    </div>
  );
}
