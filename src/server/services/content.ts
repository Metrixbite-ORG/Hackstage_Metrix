import "server-only";
import { randomBytes } from "node:crypto";
import type { ContentVisibility } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { UserFacingError } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { NotFoundError, assertOrgPermission, getMembership } from "@/server/permissions";
import { notify } from "./notifications";

/** Creates the random submission code for an event (organizers only). */
export async function ensureSubmissionCode(userId: string, eventId: string) {
  const event = await db.event.findUnique({ where: { id: eventId } });
  if (!event || !event.organizationId) throw new NotFoundError();
  await assertOrgPermission(userId, event.organizationId, "manageEvents");
  if (event.submissionCode) return event.submissionCode;
  const code = randomBytes(9).toString("base64url");
  await db.event.update({ where: { id: event.id }, data: { submissionCode: code } });
  return code;
}

/**
 * Stores an attendee's submission. Media stays private unless the contributor explicitly
 * chooses PUBLIC; organizers get preview access only through the submission's visibility.
 */
export async function submitEventContent(
  userId: string,
  input: { code: string; mediaIds: string[]; description: string | null; visibility: ContentVisibility; openToLicensing: boolean; declarationsAccepted: boolean },
) {
  if (!input.declarationsAccepted) throw new UserFacingError(t.content.needDeclaration);
  const event = await db.event.findUnique({ where: { submissionCode: input.code }, include: { organization: { select: { id: true } } } });
  if (!event) throw new NotFoundError();
  const media = await db.mediaAsset.findMany({ where: { id: { in: input.mediaIds.slice(0, 20) }, ownerId: userId }, select: { id: true } });
  if (!media.length) throw new UserFacingError(t.content.needMedia);
  await db.$transaction([
    db.mediaAsset.updateMany({ where: { id: { in: media.map((m) => m.id) } }, data: { visibility: input.visibility === "PUBLIC" ? "PUBLIC" : "PRIVATE" } }),
    db.contentSubmission.createMany({
      data: media.map((m) => ({
        eventId: event.id,
        contributorId: userId,
        mediaAssetId: m.id,
        description: input.description,
        visibility: input.visibility,
        openToLicensing: input.openToLicensing,
        declarationsAccepted: true,
      })),
    }),
  ]);
  if (event.organizationId && input.visibility !== "PRIVATE") {
    const owners = await db.organizationMember.findMany({ where: { organizationId: event.organizationId, role: { in: ["OWNER", "ADMIN", "CAMPAIGN_MANAGER"] } }, select: { userId: true } });
    const hour = new Date().toISOString().slice(0, 13);
    for (const o of owners) {
      await notify(o.userId, {
        type: "content.submitted",
        title: `${t.content.library}: ${event.name}`,
        body: `${media.length} ${media.length === 1 ? "fișier nou" : "fișiere noi"}`,
        link: `/app/organizations/${event.organizationId}/events/${event.id}`,
        dedupeKey: `content:${event.id}:${o.userId}:${hour}`,
      });
    }
  }
  return { count: media.length, eventName: event.name };
}

/** May this user preview a private asset because it was submitted to their organization's event? */
export async function canPreviewSubmittedAsset(userId: string, mediaAssetId: string) {
  const subs = await db.contentSubmission.findMany({
    where: { mediaAssetId, visibility: { in: ["EVENT_ORGANIZERS", "CAMPAIGNS"] } },
    select: { event: { select: { organizationId: true } } },
  });
  for (const s of subs) {
    if (s.event.organizationId && (await getMembership(userId, s.event.organizationId))) return true;
  }
  return false;
}

/** Original-quality download: only the owner, or members of an org holding an ACTIVE, unexpired license. */
export async function canDownloadOriginal(userId: string, mediaAssetId: string) {
  const asset = await db.mediaAsset.findUnique({ where: { id: mediaAssetId }, select: { ownerId: true } });
  if (asset?.ownerId === userId) return true;
  const licenses = await db.licenseRequest.findMany({
    where: { licenseStatus: "ACTIVE", submission: { mediaAssetId } },
    select: { organizationId: true, terms: { where: { status: "ACCEPTED" }, select: { endDate: true }, take: 1 } },
  });
  const now = new Date();
  for (const l of licenses) {
    const end = l.terms[0]?.endDate;
    if (end && end >= now && (await getMembership(userId, l.organizationId))) return true;
  }
  return false;
}
