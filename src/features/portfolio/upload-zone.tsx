"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { fmt, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function UploadZone({ maxMb, portfolio = true, onUploaded }: { maxMb: number; portfolio?: boolean; onUploaded?: (ids: string[]) => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const tooBig = [...files].find((f) => f.size > maxMb * 1024 * 1024);
    if (tooBig) {
      toast.error(`${tooBig.name}: ${t.portfolio.tooLarge}`);
      return;
    }
    const body = new FormData();
    [...files].slice(0, 10).forEach((f) => body.append("files", f));
    if (portfolio) body.append("portfolio", "1");
    setBusy(true);
    try {
      const res = await fetch("/api/uploads", { method: "POST", body });
      const json = (await res.json()) as { uploaded?: { id: string }[]; errors?: string[]; error?: string };
      json.errors?.forEach((e) => toast.error(e));
      if (json.error) toast.error(json.error);
      if (json.uploaded?.length) {
        toast.success(t.portfolio.uploaded);
        onUploaded?.(json.uploaded.map((u) => u.id));
        router.refresh();
      }
    } catch {
      toast.error(t.common.error);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        void upload(e.dataTransfer.files);
      }}
      className={cn(
        "flex flex-col items-center justify-center rounded-card border-2 border-dashed px-6 py-10 text-center transition-colors",
        drag ? "border-brand-400 bg-brand-50" : "border-line bg-surface",
      )}
    >
      {busy ? <Loader2 className="size-8 animate-spin text-brand-600" /> : <UploadCloud className="size-8 text-brand-600" />}
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        className="mt-3 cursor-pointer font-semibold text-ink hover:text-brand-700 disabled:opacity-50"
      >
        {busy ? t.portfolio.uploading : t.portfolio.dropHere}
      </button>
      <p className="mt-1 text-xs text-ink-muted">{fmt(t.portfolio.uploadHint, { size: maxMb })}</p>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,audio/mpeg,audio/wav,audio/ogg"
        onChange={(e) => upload(e.target.files)}
      />
    </div>
  );
}
