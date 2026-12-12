import "server-only";
import sharp from "sharp";
import { fileTypeFromBuffer } from "file-type";
import type { MediaType, Visibility } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { UserFacingError } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { newStorageKey, storage } from "./local";

/** Allowed formats, detected from file contents (magic bytes) - never from the extension. */
const ALLOWED: Record<string, MediaType> = {
  "image/jpeg": "IMAGE",
  "image/png": "IMAGE",
  "image/webp": "IMAGE",
  "image/gif": "IMAGE",
  "video/mp4": "VIDEO",
  "video/webm": "VIDEO",
  "video/quicktime": "VIDEO",
  "audio/mpeg": "AUDIO",
  "audio/wav": "AUDIO",
  "audio/x-wav": "AUDIO",
  "audio/ogg": "AUDIO",
  "audio/mp4": "AUDIO",
};

export async function storeUpload(opts: {
  ownerId: string;
  buffer: Buffer;
  originalFilename: string;
  visibility?: Visibility;
  title?: string | null;
}) {
  const maxBytes = env.MAX_UPLOAD_SIZE_MB * 1024 * 1024;
  if (opts.buffer.byteLength > maxBytes) throw new UserFacingError(t.portfolio.tooLarge);
  const detected = await fileTypeFromBuffer(opts.buffer);
  const type = detected ? ALLOWED[detected.mime] : undefined;
  if (!detected || !type) throw new UserFacingError(t.portfolio.invalidType);

  let data = opts.buffer;
  let mime = detected.mime;
  let ext = detected.ext;
  let width: number | undefined;
  let height: number | undefined;
  let thumbnailKey: string | null = null;

  if (type === "IMAGE" && mime !== "image/gif") {
    // Normalize: strip metadata (EXIF/GPS), bound dimensions, re-encode as WebP.
    const img = sharp(opts.buffer, { failOn: "error" }).rotate();
    const out = await img.resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
    data = out.data;
    width = out.info.width;
    height = out.info.height;
    mime = "image/webp";
    ext = "webp";
    const thumb = await sharp(data).resize({ width: 480, height: 480, fit: "cover" }).webp({ quality: 75 }).toBuffer();
    thumbnailKey = newStorageKey("webp");
    await storage.put(thumbnailKey, thumb);
  }

  const storageKey = newStorageKey(ext);
  await storage.put(storageKey, data);
  return db.mediaAsset.create({
    data: {
      ownerId: opts.ownerId,
      type,
      mimeType: mime,
      sizeBytes: data.byteLength,
      storageKey,
      thumbnailKey,
      originalFilename: opts.originalFilename.slice(0, 200),
      width,
      height,
      title: opts.title ?? opts.originalFilename.replace(/\.[^.]+$/, "").slice(0, 120),
      visibility: opts.visibility ?? "PUBLIC",
      status: "READY",
    },
  });
}

export async function deleteStoredMedia(asset: { storageKey: string; thumbnailKey: string | null }) {
  if (asset.storageKey.startsWith("demo:")) return;
  await storage.remove(asset.storageKey).catch(() => undefined);
  if (asset.thumbnailKey) await storage.remove(asset.thumbnailKey).catch(() => undefined);
}
