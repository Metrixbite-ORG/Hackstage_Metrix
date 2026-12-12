// Reads public/demo/manifest.json at runtime and hands out image entries deterministically.
// Missing manifest -> every helper returns empty/null (the UI renders placeholders).
// Missing topic -> falls back to related topics, then to any non-avatar image.
import fs from "node:fs";
import path from "node:path";

export interface ManifestImage {
  file: string;
  width?: number;
  height?: number;
  author?: string;
  authorUrl?: string;
  source?: string;
  alt?: string;
}

type Manifest = Record<string, ManifestImage[]>;

const RELATED: Record<string, string[]> = {
  singer: ["guitarist", "concert", "jazz"],
  band: ["concert", "festival", "singer"],
  dj: ["festival", "concert", "event"],
  guitarist: ["singer", "concert"],
  pianist: ["classical", "jazz"],
  classical: ["pianist", "concert"],
  jazz: ["pianist", "singer", "restaurant"],
  producer: ["dj", "concert"],
  photographer: ["wedding", "event"],
  wedding: ["photographer", "event"],
  videographer: ["photographer", "event"],
  painter: ["gallery", "illustrator"],
  illustrator: ["painter", "digital"],
  dancer: ["theater", "event"],
  theater: ["dancer", "comedy"],
  street: ["festival", "event"],
  comedy: ["host", "theater"],
  host: ["event", "comedy"],
  digital: ["illustrator", "producer"],
  festival: ["concert", "event"],
  concert: ["festival", "band"],
  event: ["festival", "restaurant"],
  restaurant: ["event", "jazz"],
  gallery: ["painter"],
  hero: ["festival", "concert"],
  avatars: [],
};

let manifest: Manifest | null = null;
let pool: ManifestImage[] = [];

export interface ManifestStatus {
  exists: boolean;
  path: string;
  topics: string[];
  images: number;
}

export function loadManifest(): ManifestStatus {
  const manifestPath = path.resolve(process.cwd(), process.env.SEED_MANIFEST_PATH ?? "public/demo/manifest.json");
  manifest = null;
  pool = [];
  if (!fs.existsSync(manifestPath)) {
    return { exists: false, path: manifestPath, topics: [], images: 0 };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as Manifest;
    const publicDir = path.resolve(process.cwd(), "public");
    const cleaned: Manifest = {};
    for (const [topic, list] of Object.entries(raw ?? {})) {
      if (!Array.isArray(list)) continue;
      // Keep only entries whose file is actually on disk (the download may be partial).
      const ok = list.filter(
        (img) => img && typeof img.file === "string" && fs.existsSync(path.join(publicDir, img.file.replace(/^\//, ""))),
      );
      if (ok.length) cleaned[topic] = ok;
    }
    manifest = cleaned;
    pool = Object.entries(cleaned)
      .filter(([topic]) => topic !== "avatars")
      .flatMap(([, list]) => list);
    return { exists: true, path: manifestPath, topics: Object.keys(cleaned), images: pool.length + (cleaned.avatars?.length ?? 0) };
  } catch (err) {
    console.warn(`⚠ Could not parse image manifest (${manifestPath}):`, err);
    return { exists: false, path: manifestPath, topics: [], images: 0 };
  }
}

function listFor(topic: string): ManifestImage[] {
  if (!manifest) return [];
  if (manifest[topic]?.length) return manifest[topic];
  for (const alt of RELATED[topic] ?? []) {
    if (manifest[alt]?.length) return manifest[alt];
  }
  return pool;
}

/** Returns `n` images for a topic starting at `offset`, cycling deterministically. */
export function pickImages(topic: string, n: number, offset = 0): ManifestImage[] {
  const list = listFor(topic);
  if (!list.length || n <= 0) return [];
  return Array.from({ length: n }, (_, i) => list[(offset + i) % list.length]);
}

export function pickImage(topic: string, offset = 0): ManifestImage | null {
  return pickImages(topic, 1, offset)[0] ?? null;
}

export function imageUrl(topic: string, offset = 0): string | null {
  return pickImage(topic, offset)?.file ?? null;
}

/** Number of distinct images available for a topic (after fallbacks). */
export function topicSize(topic: string): number {
  return listFor(topic).length;
}

/**
 * Like pickImages, but when the topic has fewer than `n` images it tops up from related topics
 * (then the general pool) so one owner's portfolio does not repeat the same photo.
 */
export function pickDistinct(topic: string, n: number, offset = 0): ManifestImage[] {
  const primary = listFor(topic);
  if (!primary.length || n <= 0) return [];
  if (primary.length >= n) return pickImages(topic, n, offset);
  const result = pickImages(topic, primary.length, offset);
  const seen = new Set(result.map((img) => img.file));
  const extras = [...(RELATED[topic] ?? []).flatMap((t) => manifest?.[t] ?? []), ...pool].filter((img) => !seen.has(img.file));
  for (let i = 0; result.length < n && i < extras.length; i++) {
    const img = extras[(offset + i) % extras.length];
    if (seen.has(img.file)) continue;
    seen.add(img.file);
    result.push(img);
  }
  while (result.length < n) result.push(primary[result.length % primary.length]);
  return result;
}

// ---------------------------------------------------------------------------
// Gender-consistent avatars. Avatar numbers were classified by hand from the
// CC0 set (see public/demo/avatars); names are matched by Romanian first name.
const MALE_AVATARS = [2, 4, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 6, 8];
const FEMALE_AVATARS = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35, 36, 37, 38, 39, 40];
const FEMALE_EXCEPTIONS = new Set(["carmen", "ingrid", "beatrice", "alice", "iris", "lili"]);
const MALE_EXCEPTIONS = new Set(["luca", "horia", "mircea", "mihnea", "toma", "sava", "costea", "nicola"]);

export function isFemaleName(fullName: string): boolean {
  const first = fullName.trim().split(/\s+/)[0]!.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (FEMALE_EXCEPTIONS.has(first)) return true;
  if (MALE_EXCEPTIONS.has(first)) return false;
  return first.endsWith("a");
}

/** Returns a stateful picker that hands out avatars matching the person's name, cycling per gender. */
export function createAvatarPicker() {
  const used = new Map<string, string>();
  let m = 0;
  let f = 0;
  return (personKey: string, fullName: string): string | null => {
    const cached = used.get(personKey);
    if (cached) return cached;
    const female = isFemaleName(fullName);
    const pool = female ? FEMALE_AVATARS : MALE_AVATARS;
    const n = pool[(female ? f++ : m++) % pool.length]!;
    const file = pickImage("avatars", n - 1)?.file ?? null;
    if (file) used.set(personKey, file);
    return file;
  };
}
