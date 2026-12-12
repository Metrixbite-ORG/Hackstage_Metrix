/** Public URL for a media asset. Demo assets are served statically; uploads via the guarded route. */
export function mediaUrl(asset: { id: string; storageKey: string }, variant: "original" | "thumb" = "original"): string {
  if (asset.storageKey.startsWith("demo:")) return asset.storageKey.slice(5).split("#")[0]!;
  return variant === "thumb" ? `/api/media/${asset.id}?variant=thumb` : `/api/media/${asset.id}`;
}
