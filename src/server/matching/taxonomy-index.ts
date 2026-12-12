import "server-only";
import { db } from "@/lib/db";
import { normalizeText } from "./text";

export type TaxonomyEntry = { id: string; slug: string; name: string; kind: "CATEGORY" | "SUBCATEGORY" | "GENRE"; parentSlug: string | null };
export type TaxonomyIndex = {
  entries: TaxonomyEntry[];
  bySlug: Map<string, TaxonomyEntry>;
  skills: { id: string; slug: string; name: string }[];
};

let cache: { at: number; index: TaxonomyIndex } | null = null;

/** DB-driven taxonomy, cached briefly in memory (taxonomy changes rarely). */
export async function getTaxonomyIndex(): Promise<TaxonomyIndex> {
  if (cache && Date.now() - cache.at < 5 * 60 * 1000) return cache.index;
  const [cats, skills] = await Promise.all([
    db.category.findMany({ include: { parent: { select: { slug: true } } } }),
    db.skill.findMany({ select: { id: true, slug: true, name: true } }),
  ]);
  const entries: TaxonomyEntry[] = cats.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    kind: c.kind,
    parentSlug: c.parent?.slug ?? null,
  }));
  const index = { entries, bySlug: new Map(entries.map((e) => [e.slug, e])), skills };
  cache = { at: Date.now(), index };
  return index;
}

/** Compact taxonomy description used inside AI prompts so models can only pick real slugs. */
export function taxonomyPrompt(index: TaxonomyIndex) {
  const top = index.entries.filter((e) => e.kind === "CATEGORY");
  const lines = top.map((c) => {
    const subs = index.entries.filter((e) => e.parentSlug === c.slug).map((s) => `${s.slug} (${s.name})`);
    return `- ${c.slug} (${c.name}): ${subs.join(", ")}`;
  });
  const genres = index.entries.filter((e) => e.kind === "GENRE").map((g) => `${g.slug} (${g.name})`);
  return `Categorii disponibile (slug (nume): subcategorii):\n${lines.join("\n")}\nGenuri: ${genres.join(", ")}`;
}

/** Keeps only slugs that really exist - AI output is never trusted blindly. */
export function validSlugs(index: TaxonomyIndex, slugs: string[] | undefined, kinds?: TaxonomyEntry["kind"][]) {
  return [...new Set(slugs ?? [])].filter((s) => {
    const e = index.bySlug.get(s);
    return e && (!kinds || kinds.includes(e.kind));
  });
}

export function topSlugFor(index: TaxonomyIndex, slug: string): string | null {
  const e = index.bySlug.get(slug);
  if (!e) return null;
  return e.kind === "SUBCATEGORY" ? e.parentSlug : e.kind === "CATEGORY" ? e.slug : null;
}

export function matchSkillsByName(index: TaxonomyIndex, names: string[]) {
  const wanted = names.map(normalizeText).filter(Boolean);
  return index.skills.filter((s) => {
    const n = normalizeText(s.name);
    return wanted.some((w) => n === w || n.includes(w) || w.includes(n));
  });
}
