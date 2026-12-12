import { Heart } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { talentCardInclude, toTalentCard } from "@/server/services/talent-queries";
import { serviceCardInclude } from "@/server/services/content-queries";
import { EmptyState, PageHeader, SectionHeader } from "@/components/shared";
import { TalentCard } from "@/features/talent/talent-card";
import { ServiceCard } from "@/features/services/service-card";

export default async function FavoritesPage() {
  const user = await requireUser("/app/favorites");
  const [favTalents, favServices, follows] = await Promise.all([
    db.favorite.findMany({ where: { userId: user.id, talentProfileId: { not: null } }, include: { talentProfile: { include: talentCardInclude } }, orderBy: { createdAt: "desc" } }),
    db.favorite.findMany({ where: { userId: user.id, serviceId: { not: null } }, include: { service: { include: serviceCardInclude } }, orderBy: { createdAt: "desc" } }),
    db.follow.findMany({ where: { followerId: user.id }, include: { talentProfile: { include: talentCardInclude } }, orderBy: { createdAt: "desc" } }),
  ]);
  const talents = favTalents.map((f) => f.talentProfile).filter((p): p is NonNullable<typeof p> => !!p && p.isPublished);
  const services = favServices.map((f) => f.service).filter((s): s is NonNullable<typeof s> => !!s && s.status === "PUBLISHED");
  const followed = follows.map((f) => f.talentProfile).filter((p) => p.isPublished);
  const empty = !talents.length && !services.length && !followed.length;
  return (
    <div className="space-y-10">
      <PageHeader title={t.favorites.title} subtitle={t.favorites.subtitle} />
      {empty && <EmptyState icon={Heart} title={t.favorites.empty} />}
      {talents.length > 0 && (
        <section>
          <SectionHeader size="md" title={t.favorites.artists} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {talents.map((p) => (
              <TalentCard key={p.id} talent={toTalentCard(p)} favorited />
            ))}
          </div>
        </section>
      )}
      {services.length > 0 && (
        <section>
          <SectionHeader size="md" title={t.favorites.services} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <ServiceCard key={s.id} service={s} favorited />
            ))}
          </div>
        </section>
      )}
      {followed.length > 0 && (
        <section>
          <SectionHeader size="md" title={t.favorites.following} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {followed.map((p) => (
              <TalentCard key={p.id} talent={toTalentCard(p)} favorited={talents.some((x) => x.id === p.id)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
