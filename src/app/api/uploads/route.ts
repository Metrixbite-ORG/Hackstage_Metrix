import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { UserFacingError } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { storeUpload } from "@/server/storage/media";
import { mediaUrl } from "@/server/storage/urls";

export const dynamic = "force-dynamic";

/** Multipart upload. Optionally attaches uploaded images/videos/audio to the caller's portfolio. */
export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: t.auth.loginRequired }, { status: 401 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: t.common.error }, { status: 400 });
  }
  const files = form.getAll("files").filter((f): f is File => f instanceof File).slice(0, 10);
  if (!files.length) return NextResponse.json({ error: t.validation.required }, { status: 400 });
  const addToPortfolio = form.get("portfolio") === "1";
  const profile = addToPortfolio ? await db.talentProfile.findUnique({ where: { userId: session.user.id } }) : null;
  if (addToPortfolio && !profile) return NextResponse.json({ error: t.common.forbidden }, { status: 403 });

  const results: { id: string; url: string; type: string }[] = [];
  const errors: string[] = [];
  let order = profile ? await db.portfolioItem.count({ where: { talentProfileId: profile.id } }) : 0;
  for (const file of files) {
    try {
      const asset = await storeUpload({
        ownerId: session.user.id,
        buffer: Buffer.from(await file.arrayBuffer()),
        originalFilename: file.name,
      });
      if (profile) {
        await db.portfolioItem.create({
          data: { talentProfileId: profile.id, mediaAssetId: asset.id, title: asset.title, sortOrder: order++ },
        });
      }
      results.push({ id: asset.id, url: mediaUrl(asset), type: asset.type });
    } catch (err) {
      errors.push(`${file.name}: ${err instanceof UserFacingError ? err.message : t.common.error}`);
      if (!(err instanceof UserFacingError)) console.error("[upload] failed", err);
    }
  }
  return NextResponse.json({ uploaded: results, errors }, { status: results.length ? 200 : 400 });
}
