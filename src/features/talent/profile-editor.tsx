"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { OpportunityType } from "@/generated/prisma/enums";
import { labels, t } from "@/lib/i18n";
import { splitList } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/primitives";
import { updateTalentProfile } from "./actions";
import { ImagePicker } from "@/features/portfolio/image-picker";
import { AIBox, AIButton } from "@/components/ai/ai-assist";
import { AISourceNotice } from "@/features/ai/ai-source-notice";
import { aiBio, aiProfileBuilder } from "@/features/ai/actions";

type Cat = { id: string; slug: string; name: string; kind: "CATEGORY" | "SUBCATEGORY" | "GENRE"; parentId: string | null };
type Skill = { id: string; name: string; categoryId: string | null };
type Img = { id: string; url: string; title: string | null };


export type EditableProfile = {
  displayName: string;
  slug: string;
  headline: string;
  bio: string;
  city: string;
  experienceYears: number | null;
  achievements: string;
  collaborations: string;
  languages: string[];
  website: string;
  instagram: string;
  youtube: string;
  remoteAvailable: boolean;
  travelAvailable: boolean;
  availabilityNote: string;
  preferredOpportunityTypes: OpportunityType[];
  showCity: boolean;
  showSocialLinks: boolean;
  showExperience: boolean;
  categoryIds: string[];
  skillIds: string[];
  avatarUrl: string | null;
  coverUrl: string | null;
};

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
        active ? "border-brand-500 bg-brand-600 text-white" : "border-line bg-surface text-ink-soft hover:border-brand-300",
      )}
    >
      {active && <Check className="size-3" />}
      {children}
    </button>
  );
}

export function ProfileEditor({ profile, categories, skills, images }: { profile: EditableProfile; categories: Cat[]; skills: Skill[]; images: Img[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [cats, setCats] = useState<string[]>(profile.categoryIds);
  const [skillIds, setSkillIds] = useState<string[]>(profile.skillIds);
  const [prefs, setPrefs] = useState<OpportunityType[]>(profile.preferredOpportunityTypes);
  const [avatarId, setAvatarId] = useState<string | null>(null);
  const [coverId, setCoverId] = useState<string | null>(null);
  const [headline, setHeadline] = useState(profile.headline);
  const [bio, setBio] = useState(profile.bio);
  // Contextual AI: profile builder (fills several fields) and bio generator (fills the bio). Never saves.
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderText, setBuilderText] = useState("");
  const [useMaterials, setUseMaterials] = useState(images.length > 0);
  const [builderResult, setBuilderResult] = useState<{ source: "ai" | "fallback"; reason?: string; missing: string[] } | null>(null);
  const [bioOpen, setBioOpen] = useState(false);
  const [bioTone, setBioTone] = useState<keyof typeof t.studio.tones>("professional");
  const [bioExtra, setBioExtra] = useState("");
  const [bioSource, setBioSource] = useState<{ source: "ai" | "fallback"; reason?: string } | null>(null);
  const [aiPending, startAI] = useTransition();
  const [dirty, setDirty] = useState(false);

  function runBuilder() {
    startAI(async () => {
      const res = await aiProfileBuilder(builderText, useMaterials);
      if (!res.ok) {
        toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
        return;
      }
      const d = res.data.data;
      if (d.headline) setHeadline(d.headline);
      if (d.bio) setBio(d.bio);
      const picked = categories.filter((c) => [...d.categorySlugs, ...d.genreSlugs].includes(c.slug));
      const withParents = new Set([...cats, ...picked.map((c) => c.id), ...picked.map((c) => c.parentId).filter((v): v is string => !!v)]);
      setCats([...withParents]);
      const skillMatches = skills.filter((sk) => d.skills.some((n) => n.toLowerCase() === sk.name.toLowerCase())).map((sk) => sk.id);
      setSkillIds((prev) => [...new Set([...prev, ...skillMatches])]);
      setBuilderResult({ source: res.data.source, reason: res.data.reason, missing: d.missingInfo });
    });
  }

  function runBio() {
    startAI(async () => {
      const res = await aiBio({ tone: bioTone, extra: bioExtra });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setBio(res.data.data.bio);
      setBioSource({ source: res.data.source, reason: res.data.reason });
    });
  }

  const top = categories.filter((c) => c.kind === "CATEGORY");
  const genres = categories.filter((c) => c.kind === "GENRE");
  const selectedTop = top.filter((c) => cats.includes(c.id) || categories.some((s) => s.parentId === c.id && cats.includes(s.id)));
  const topIds = new Set(selectedTop.map((c) => c.id));
  const visibleSkills = (topIds.size ? skills.filter((s) => !s.categoryId || topIds.has(s.categoryId) || skillIds.includes(s.id)) : skills).slice(0, 60);

  const toggle = <T,>(list: T[], set: (v: T[]) => void, v: T) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  function toggleSub(sub: Cat) {
    const next = cats.includes(sub.id) ? cats.filter((x) => x !== sub.id) : [...cats, sub.id];
    // Keep the parent category selected whenever one of its subcategories is.
    if (sub.parentId && !next.includes(sub.parentId) && next.includes(sub.id)) next.push(sub.parentId);
    setCats(next);
  }

  function onSubmit(form: FormData) {
    const s = (k: string) => String(form.get(k) ?? "");
    const exp = s("experienceYears");
    start(async () => {
      const res = await updateTalentProfile({
        displayName: s("displayName"),
        slug: s("slug"),
        headline: s("headline"),
        bio: s("bio"),
        city: s("city"),
        experienceYears: exp === "" ? null : Number(exp),
        achievements: s("achievements"),
        collaborations: s("collaborations"),
        languages: splitList(s("languages"), 10),
        website: s("website"),
        instagram: s("instagram"),
        youtube: s("youtube"),
        remoteAvailable: form.get("remoteAvailable") === "on",
        travelAvailable: form.get("travelAvailable") === "on",
        availabilityNote: s("availabilityNote"),
        preferredOpportunityTypes: prefs,
        showCity: form.get("showCity") === "on",
        showSocialLinks: form.get("showSocialLinks") === "on",
        showExperience: form.get("showExperience") === "on",
        categoryIds: cats,
        skillIds,
        avatarMediaId: avatarId,
        coverMediaId: coverId,
      });
      if (!res.ok) {
        setErrors(res.fieldErrors ?? {});
        toast.error(res.error);
        return;
      }
      setErrors({});
      setDirty(false);
      toast.success(res.message);
      router.refresh();
    });
  }

  return (
    <form id="profile-form" action={onSubmit} onChange={() => setDirty(true)} onClickCapture={(e) => (e.target as HTMLElement).closest("button[type=button]") && setDirty(true)} className="space-y-6">
      {builderOpen ? (
        <AIBox title={t.profileEditor.aiBuilderTitle} onClose={() => setBuilderOpen(false)}>
          <p className="text-sm text-ink-soft">{t.studio.profileBuilderHint}</p>
          <Textarea value={builderText} onChange={(e) => setBuilderText(e.target.value)} rows={4} placeholder={t.studio.profileBuilderPlaceholder} aria-label={t.profileEditor.aiBuilderTitle} maxLength={3000} className="bg-surface" />
          <Checkbox checked={useMaterials} onChange={(e) => setUseMaterials(e.target.checked)} label={t.profileEditor.aiUseMaterials} />
          <AIButton pending={aiPending} disabled={builderText.trim().length < 15 && !useMaterials} onClick={runBuilder}>
            {t.profileEditor.aiFill}
          </AIButton>
          {builderResult && (
            <div className="space-y-2">
              <AISourceNotice source={builderResult.source} reason={builderResult.reason} />
              <p className="text-sm font-semibold text-success-600">{t.profileEditor.aiFilled}</p>
              {builderResult.missing.length > 0 && (
                <p className="text-xs text-warning-600">
                  {t.ai.missingInfo}: {builderResult.missing.join(" · ")}
                </p>
              )}
            </div>
          )}
        </AIBox>
      ) : (
        <Card className="flex flex-col gap-3 border-brand-200 bg-gradient-to-r from-brand-50 to-surface p-5 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="font-bold text-ink">{t.profileEditor.aiBuilderTitle}</p>
            <p className="text-sm text-ink-muted">{t.profileEditor.aiBuilderBody}</p>
          </div>
          <AIButton onClick={() => setBuilderOpen(true)}>{t.profileEditor.aiBuilderCta}</AIButton>
        </Card>
      )}

      <Card className="space-y-4 p-6">
        <h2 className="font-bold">{t.profileEditor.sections.identity}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.profileEditor.displayName} htmlFor="displayName" error={errors.displayName}>
            <Input id="displayName" name="displayName" defaultValue={profile.displayName} required maxLength={80} />
          </Field>
          <Field label={t.profileEditor.slug} htmlFor="slug" error={errors.slug} hint={`rise.ro/talent/${profile.slug}`}>
            <Input id="slug" name="slug" defaultValue={profile.slug} required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={60} />
          </Field>
        </div>
        <Field label={t.profileEditor.headline} htmlFor="headline" error={errors.headline}>
          <Input id="headline" name="headline" value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={120} placeholder={t.profileEditor.headlinePlaceholder} />
        </Field>
        <Field label={t.profileEditor.avatar}>
          <ImagePicker images={images} value={avatarId} onChange={setAvatarId} current={profile.avatarUrl} label={t.profileEditor.avatar} />
        </Field>
        <Field label={t.profileEditor.cover}>
          <ImagePicker images={images} value={coverId} onChange={setCoverId} current={profile.coverUrl} label={t.profileEditor.cover} />
        </Field>
      </Card>

      <Card className="space-y-4 p-6">
        <h2 className="font-bold">{t.profileEditor.sections.about}</h2>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="bio" className="text-sm font-semibold text-ink-soft">
              {t.profileEditor.bio}
            </label>
            {!bioOpen && (
              <AIButton size="sm" onClick={() => setBioOpen(true)}>
                {bio ? t.profileEditor.aiImproveBio : t.profileEditor.aiWriteBio}
              </AIButton>
            )}
          </div>
          {bioOpen && (
            <AIBox title={t.studio.bio} onClose={() => setBioOpen(false)}>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Select value={bioTone} onChange={(e) => setBioTone(e.target.value as keyof typeof t.studio.tones)} aria-label={t.studio.tone} className="sm:w-44">
                  {(Object.keys(t.studio.tones) as (keyof typeof t.studio.tones)[]).map((k) => (
                    <option key={k} value={k}>
                      {t.studio.tones[k]}
                    </option>
                  ))}
                </Select>
                <Input value={bioExtra} onChange={(e) => setBioExtra(e.target.value)} placeholder={t.studio.bioExtra} aria-label={t.studio.bioExtra} maxLength={1500} className="flex-1" />
              </div>
              <AIButton pending={aiPending} onClick={runBio}>
                {t.ai.generate}
              </AIButton>
              {bioSource && <AISourceNotice source={bioSource.source} reason={bioSource.reason} />}
            </AIBox>
          )}
          <Textarea id="bio" name="bio" value={bio} onChange={(e) => setBio(e.target.value)} rows={6} maxLength={3000} aria-invalid={!!errors.bio} />
          {errors.bio && <p className="text-xs font-medium text-danger-600">{errors.bio}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t.profileEditor.city} htmlFor="city">
            <Input id="city" name="city" defaultValue={profile.city} maxLength={80} />
          </Field>
          <Field label={t.profileEditor.experienceYears} htmlFor="experienceYears" error={errors.experienceYears}>
            <Input id="experienceYears" name="experienceYears" type="number" min={0} max={80} defaultValue={profile.experienceYears ?? ""} />
          </Field>
          <Field label={t.profileEditor.languages} htmlFor="languages">
            <Input id="languages" name="languages" defaultValue={profile.languages.join(", ")} />
          </Field>
        </div>
        <Field label={t.profileEditor.achievements} htmlFor="achievements">
          <Textarea id="achievements" name="achievements" defaultValue={profile.achievements} rows={3} maxLength={2000} />
        </Field>
        <Field label={t.profileEditor.collaborations} htmlFor="collaborations">
          <Textarea id="collaborations" name="collaborations" defaultValue={profile.collaborations} rows={3} maxLength={2000} />
        </Field>
      </Card>

      <Card className="space-y-5 p-6">
        <h2 className="font-bold">{t.profileEditor.sections.categories}</h2>
        <div className="space-y-3">
          <p className="text-sm font-semibold text-ink-soft">{t.profileEditor.categories}</p>
          <div className="flex flex-wrap gap-2">
            {top.map((c) => (
              <Chip key={c.id} active={cats.includes(c.id)} onClick={() => toggle(cats, setCats, c.id)}>
                {c.name}
              </Chip>
            ))}
          </div>
        </div>
        {selectedTop.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-ink-soft">{t.profileEditor.subcategories}</p>
            {selectedTop.map((parent) => (
              <div key={parent.id} className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-ink-faint uppercase">{parent.name}:</span>
                {categories
                  .filter((s) => s.parentId === parent.id)
                  .map((s) => (
                    <Chip key={s.id} active={cats.includes(s.id)} onClick={() => toggleSub(s)}>
                      {s.name}
                    </Chip>
                  ))}
              </div>
            ))}
          </div>
        )}
        <div className="space-y-3">
          <p className="text-sm font-semibold text-ink-soft">{t.profileEditor.genres}</p>
          <div className="flex flex-wrap gap-2">
            {genres.map((g) => (
              <Chip key={g.id} active={cats.includes(g.id)} onClick={() => toggle(cats, setCats, g.id)}>
                {g.name}
              </Chip>
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <p className="text-sm font-semibold text-ink-soft">{t.profileEditor.skills}</p>
          <div className="flex flex-wrap gap-2">
            {visibleSkills.map((s) => (
              <Chip key={s.id} active={skillIds.includes(s.id)} onClick={() => toggle(skillIds, setSkillIds, s.id)}>
                {s.name}
              </Chip>
            ))}
          </div>
        </div>
      </Card>

      <Card className="space-y-4 p-6">
        <h2 className="font-bold">{t.profileEditor.sections.work}</h2>
        <div className="flex flex-col gap-2.5">
          <Checkbox name="remoteAvailable" defaultChecked={profile.remoteAvailable} label={t.profileEditor.remoteAvailable} />
          <Checkbox name="travelAvailable" defaultChecked={profile.travelAvailable} label={t.profileEditor.travelAvailable} />
        </div>
        <Field label={t.profileEditor.availabilityNote} htmlFor="availabilityNote" hint={t.talent.availabilityUnknown}>
          <Input id="availabilityNote" name="availabilityNote" defaultValue={profile.availabilityNote} maxLength={300} />
        </Field>
        <div className="space-y-2">
          <p className="text-sm font-semibold text-ink-soft">{t.opportunities.type}</p>
          <div className="flex flex-wrap gap-2">
            {Object.values(OpportunityType).map((ot) => (
              <Chip key={ot} active={prefs.includes(ot)} onClick={() => toggle(prefs, setPrefs, ot)}>
                {labels.opportunityType[ot]}
              </Chip>
            ))}
          </div>
        </div>
      </Card>

      <Card className="space-y-4 p-6">
        <h2 className="font-bold">{t.profileEditor.sections.links}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t.profileEditor.website} htmlFor="website" error={errors.website}>
            <Input id="website" name="website" type="url" defaultValue={profile.website} placeholder="https://" />
          </Field>
          <Field label="Instagram" htmlFor="instagram">
            <Input id="instagram" name="instagram" defaultValue={profile.instagram} placeholder="@" />
          </Field>
          <Field label="YouTube" htmlFor="youtube">
            <Input id="youtube" name="youtube" defaultValue={profile.youtube} />
          </Field>
        </div>
      </Card>

      <Card className="space-y-3 p-6">
        <h2 className="font-bold">{t.profileEditor.sections.privacy}</h2>
        <Checkbox name="showCity" defaultChecked={profile.showCity} label={t.profileEditor.showCity} />
        <Checkbox name="showSocialLinks" defaultChecked={profile.showSocialLinks} label={t.profileEditor.showSocialLinks} />
        <Checkbox name="showExperience" defaultChecked={profile.showExperience} label={t.profileEditor.showExperience} />
      </Card>

      <div className="sticky bottom-20 z-20 flex items-center justify-between gap-3 rounded-card border border-line bg-surface/95 px-4 py-3 shadow-lift backdrop-blur lg:bottom-4">
        <p className={cn("flex items-center gap-2 text-sm font-semibold", dirty ? "text-warning-600" : "text-ink-muted")}>
          <span className={cn("size-2 shrink-0 rounded-full", dirty ? "bg-warning-600" : "bg-success-600")} aria-hidden />
          {dirty ? t.profileEditor.unsaved : t.profileEditor.saveHint}
        </p>
        <Button type="submit" disabled={pending}>
          {pending ? t.common.saving : t.profileEditor.saveChanges}
        </Button>
      </div>
    </form>
  );
}
