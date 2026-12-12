import { requireUser } from "@/lib/auth/session";
import { TalentSubnav } from "@/features/talent/talent-subnav";

/** Artist tools live inside the same platform shell, with their own sub-navigation. */
export default async function TalentAreaLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/app/talent");
  // Before activation (/app/talent/activate) there is nothing to navigate yet.
  if (!user.talentProfile) return <>{children}</>;
  return (
    <div className="lg:flex lg:gap-8">
      <TalentSubnav
        identity={{
          displayName: user.talentProfile.displayName,
          avatarUrl: user.talentProfile.avatarUrl,
          slug: user.talentProfile.slug,
          isPublished: user.talentProfile.isPublished,
          headline: user.talentProfile.headline,
        }}
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
