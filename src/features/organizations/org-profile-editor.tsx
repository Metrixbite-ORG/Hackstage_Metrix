"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { OrganizationType } from "@/generated/prisma/enums";
import { labels, t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/primitives";
import { AIBox, AIButton } from "@/components/ai/ai-assist";
import { AISourceNotice } from "@/features/ai/ai-source-notice";
import { aiOrgProfile } from "@/features/ai/actions";
import { ImagePicker, type PickerImage } from "@/features/portfolio/image-picker";
import { updateOrganizationProfile } from "./profile-actions";

export type EditableOrg = { id: string; name: string; type: OrganizationType; description: string; city: string; website: string; logoUrl: string | null; coverUrl: string | null };

/** Organization profile form: manual fields + AI description draft (fills the textarea only) + images from the editor's uploads. */
export function OrgProfileEditor({ org, images: initialImages }: { org: EditableOrg; images: PickerImage[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [aiPending, startAI] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [name, setName] = useState(org.name);
  const [type, setType] = useState<OrganizationType>(org.type);
  const [city, setCity] = useState(org.city);
  const [website, setWebsite] = useState(org.website);
  const [description, setDescription] = useState(org.description);
  const [notes, setNotes] = useState("");
  const [draft, setDraft] = useState<{ tagline: string; missing: string[]; source: "ai" | "fallback"; reason?: string } | null>(null);
  const [images, setImages] = useState(initialImages);
  const [logoId, setLogoId] = useState<string | null>(null);
  const [coverId, setCoverId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function runAI() {
    startAI(async () => {
      const res = await aiOrgProfile({ name, typeLabel: labels.organizationType[type], city, notes: [notes, description].filter(Boolean).join("\n") });
      if (!res.ok) {
        toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
        return;
      }
      setDescription(res.data.data.description);
      setDraft({ tagline: res.data.data.tagline, missing: res.data.data.missingInfo, source: res.data.source, reason: res.data.reason });
      toast.success(t.orgProfile.aiApplied);
    });
  }

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append("files", files[0]!);
      const res = await fetch("/api/uploads", { method: "POST", body });
      const json = (await res.json()) as { uploaded?: { id: string; url: string; type: string }[]; errors?: string[]; error?: string };
      const img = json.uploaded?.find((u) => u.type === "IMAGE");
      if (!img) {
        toast.error(json.errors?.[0] ?? json.error ?? t.common.error);
        return;
      }
      setImages((all) => [{ id: img.id, url: img.url, title: null }, ...all]);
      toast.success(t.portfolio.uploaded);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function save() {
    start(async () => {
      const res = await updateOrganizationProfile({ organizationId: org.id, name, type, description, city, website, logoMediaId: logoId, coverMediaId: coverId });
      if (!res.ok) {
        setErrors(res.fieldErrors ?? {});
        toast.error(res.error);
        return;
      }
      setErrors({});
      toast.success(res.message);
      router.refresh();
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-6">
        <Card className="space-y-4 p-6">
          <h2 className="font-bold">{t.orgProfile.identity}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.organizations.name} htmlFor="org-name" error={errors.name}>
              <Input id="org-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
            </Field>
            <Field label={t.organizations.type} htmlFor="org-type">
              <Select id="org-type" value={type} onChange={(e) => setType(e.target.value as OrganizationType)}>
                {Object.values(OrganizationType).map((v) => (
                  <option key={v} value={v}>
                    {labels.organizationType[v]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t.organizations.city} htmlFor="org-city">
              <Input id="org-city" value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} />
            </Field>
            <Field label={t.organizations.website} htmlFor="org-website" error={errors.website}>
              <Input id="org-website" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://" />
            </Field>
          </div>
          <Field label={t.organizations.description} htmlFor="org-description" error={errors.description}>
            <Textarea id="org-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={6} maxLength={2000} />
          </Field>
          {draft?.tagline && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm">
              <span className="font-semibold text-brand-800">{t.orgProfile.tagline}:</span>
              <span className="flex-1 text-ink-soft">{draft.tagline}</span>
              <Button size="sm" variant="ghost" onClick={() => setDescription((d) => `${draft.tagline}\n\n${d}`)}>
                {t.orgProfile.useTagline}
              </Button>
            </div>
          )}
        </Card>

        <Card className="space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">{t.orgProfile.images}</h2>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files)} aria-label={t.orgProfile.upload} />
            <Button size="sm" variant="secondary" disabled={uploading} onClick={() => fileRef.current?.click()}>
              <Upload /> {uploading ? t.orgProfile.uploading : t.orgProfile.upload}
            </Button>
          </div>
          {images.length ? (
            <>
              <div>
                <p className="mb-1 text-sm font-semibold text-ink-soft">{t.orgProfile.logo}</p>
                <ImagePicker images={images} value={logoId} onChange={setLogoId} current={org.logoUrl} label={t.orgProfile.logo} />
              </div>
              <div>
                <p className="mb-1 text-sm font-semibold text-ink-soft">{t.orgProfile.cover}</p>
                <ImagePicker images={images} value={coverId} onChange={setCoverId} current={org.coverUrl} label={t.orgProfile.cover} />
              </div>
            </>
          ) : (
            <p className="text-sm text-ink-muted">{t.orgProfile.noImages}</p>
          )}
        </Card>

        <div className="flex justify-end">
          <Button disabled={pending} onClick={save}>
            {pending ? t.common.saving : t.orgProfile.save}
          </Button>
        </div>
      </div>

      <div>
        <AIBox title={t.orgProfile.aiTitle} className="xl:sticky xl:top-24">
          <p className="text-sm text-ink-soft">{t.orgProfile.aiBody}</p>
          <Field label={t.orgProfile.aiNotes} htmlFor="org-notes">
            <Textarea id="org-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} maxLength={1500} placeholder={t.orgProfile.aiNotesPlaceholder} className="bg-surface" />
          </Field>
          <AIButton pending={aiPending} disabled={name.trim().length < 2} onClick={runAI}>
            {t.orgProfile.aiGenerate}
          </AIButton>
          {draft && (
            <div className="space-y-2">
              <AISourceNotice source={draft.source} reason={draft.reason} />
              {draft.missing.length > 0 && (
                <p className="text-xs text-warning-600">
                  {t.ai.missingInfo}: {draft.missing.join(" · ")}
                </p>
              )}
            </div>
          )}
        </AIBox>
      </div>
    </div>
  );
}
