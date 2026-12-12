import "server-only";
import { db } from "@/lib/db";
import { roleAllows } from "@/server/permissions";
import type { CurrentUser } from "@/lib/auth/session";

/** Data needed by the opportunity editor: publishers the user may act for, events, taxonomy. */
export async function opportunityEditorData(user: CurrentUser) {
  const publishers = user.memberships
    .filter((m) => roleAllows(m.role, "manageOpportunities"))
    .map((m) => ({ id: m.organizationId, name: m.organization.name }));
  const [categories, skills, events] = await Promise.all([
    db.category.findMany({ where: { kind: { in: ["CATEGORY", "SUBCATEGORY"] } }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.skill.findMany({ orderBy: { name: "asc" } }),
    db.event.findMany({
      where: { OR: [{ organizationId: { in: publishers.map((p) => p.id) } }, { createdById: user.id, organizationId: null }] },
      select: { id: true, name: true, organizationId: true },
      orderBy: { startDate: "asc" },
    }),
  ]);
  return {
    publishers,
    events,
    categories: categories.map((c) => ({ id: c.id, slug: c.slug, name: c.name, kind: c.kind, parentId: c.parentId })),
    skills: skills.map((s) => ({ id: s.id, name: s.name, categoryId: s.categoryId })),
  };
}
