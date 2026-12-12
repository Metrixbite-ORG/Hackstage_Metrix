import "server-only";
import { db } from "@/lib/db";
import { UserFacingError } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { ForbiddenError, NotFoundError } from "@/server/permissions";
import { bookingRole } from "./bookings";
import { notify } from "./notifications";

/** Finds the 1:1 conversation between two users (optionally scoped to a booking) or creates it. */
export async function getOrCreateConversation(userId: string, otherUserId: string, opts: { bookingId?: string | null; subject?: string | null } = {}) {
  if (userId === otherUserId) throw new UserFacingError(t.messages.cannotMessageSelf);
  const other = await db.user.findUnique({ where: { id: otherUserId }, select: { id: true, isSuspended: true } });
  if (!other || other.isSuspended) throw new NotFoundError();
  if (opts.bookingId) {
    const booking = await db.booking.findUnique({ where: { id: opts.bookingId }, include: { talentProfile: { select: { userId: true } } } });
    if (!booking || !(await bookingRole(userId, booking))) throw new ForbiddenError();
  }
  const existing = await db.conversation.findFirst({
    where: {
      bookingId: opts.bookingId ?? null,
      AND: [{ participants: { some: { userId } } }, { participants: { some: { userId: otherUserId } } }],
    },
    select: { id: true },
  });
  if (existing) return existing;
  return db.conversation.create({
    data: {
      bookingId: opts.bookingId ?? null,
      subject: opts.subject ?? null,
      participants: { create: [{ userId, lastReadAt: new Date() }, { userId: otherUserId }] },
    },
    select: { id: true },
  });
}

export async function assertParticipant(userId: string, conversationId: string) {
  const p = await db.conversationParticipant.findUnique({ where: { conversationId_userId: { conversationId, userId } } });
  // Non-participants get a 404-equivalent: conversations are never exposed by ID guessing.
  if (!p) throw new NotFoundError();
  return p;
}

export async function sendMessage(userId: string, conversationId: string, body: string) {
  await assertParticipant(userId, conversationId);
  const now = new Date();
  const [message] = await db.$transaction([
    db.message.create({ data: { conversationId, senderId: userId, body } }),
    db.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: now } }),
    db.conversationParticipant.update({ where: { conversationId_userId: { conversationId, userId } }, data: { lastReadAt: now } }),
  ]);
  const [sender, others] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { name: true } }),
    db.conversationParticipant.findMany({ where: { conversationId, userId: { not: userId } }, select: { userId: true } }),
  ]);
  // One notification per conversation per recipient per hour avoids flooding.
  const hour = now.toISOString().slice(0, 13);
  for (const o of others) {
    await notify(o.userId, {
      type: "message.new",
      title: `${t.messages.newFrom} ${sender?.name ?? ""}`.trim(),
      body: body.slice(0, 120),
      link: `/app/messages/${conversationId}`,
      dedupeKey: `message:${conversationId}:${o.userId}:${hour}`,
    });
  }
  return message;
}

export async function markConversationRead(userId: string, conversationId: string) {
  await db.conversationParticipant.updateMany({ where: { conversationId, userId }, data: { lastReadAt: new Date() } });
}

export async function unreadConversationCount(userId: string) {
  const parts = await db.conversationParticipant.findMany({
    where: { userId },
    select: { lastReadAt: true, conversation: { select: { lastMessageAt: true, messages: { where: { senderId: { not: userId } }, orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } } } } },
  });
  return parts.filter((p) => {
    const last = p.conversation.messages[0]?.createdAt;
    return last && (!p.lastReadAt || last > p.lastReadAt);
  }).length;
}
