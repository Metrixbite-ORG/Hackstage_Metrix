import { GlobalHeader, GlobalTabBar, getHeaderUser } from "@/components/layout/global-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { cn } from "@/lib/utils";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const signedIn = !!(await getHeaderUser());
  return (
    <div className={cn("flex min-h-dvh flex-col", signedIn && "pb-16 lg:pb-0")}>
      <GlobalHeader />
      <main className="flex-1">{children}</main>
      <PublicFooter />
      <GlobalTabBar />
    </div>
  );
}
