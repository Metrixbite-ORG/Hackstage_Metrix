import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { storage } from "@/server/storage/local";
import { canDownloadOriginal, canPreviewSubmittedAsset } from "@/server/services/content";

export const dynamic = "force-dynamic";

/** Serves uploaded media with visibility checks. Private assets are only readable by their owner. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const asset = await db.mediaAsset.findUnique({ where: { id } });
  if (!asset || asset.storageKey.startsWith("demo:")) return new NextResponse(null, { status: 404 });

  const download = new URL(request.url).searchParams.get("download") === "1";
  if (download) {
    // Commercial original download is separate from preview access.
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || !(await canDownloadOriginal(session.user.id, asset.id))) return new NextResponse(null, { status: 403 });
  } else if (asset.visibility !== "PUBLIC") {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return new NextResponse(null, { status: 404 });
    // Owner, or an organizer previewing content explicitly shared with their event.
    const allowed = session.user.id === asset.ownerId || (await canPreviewSubmittedAsset(session.user.id, asset.id));
    if (!allowed) return new NextResponse(null, { status: 404 });
  }

  const wantsThumb = new URL(request.url).searchParams.get("variant") === "thumb" && asset.thumbnailKey;
  try {
    const data = await storage.get(wantsThumb ? asset.thumbnailKey! : asset.storageKey);
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": wantsThumb ? "image/webp" : asset.mimeType,
        "Content-Length": String(data.byteLength),
        "Cache-Control": asset.visibility === "PUBLIC" && !download ? "public, max-age=86400" : "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": download ? `attachment; filename="rise-${asset.id}.${asset.mimeType.split("/")[1] ?? "bin"}"` : "inline",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
