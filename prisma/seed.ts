// RISE demo seed. Run with `pnpm prisma db seed`.
// - Refuses to run in production unless SEED_DEMO=true.
// - Idempotent: deletes all prior demo rows (isDemo) first, upserts taxonomy by slug.
// - Images come from public/demo/manifest.json at runtime; missing manifest -> null image URLs.
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { PrismaClient, Prisma } from "../src/generated/prisma/client";
import { CATEGORIES, GENRES, SKILLS } from "./seed-data/taxonomy";
import { ARTISTS } from "./seed-data/artists";
import { DEMO_EVENT, DEMO_PASSWORD, INTENTS, ORGANIZATIONS, PLAIN_USERS } from "./seed-data/organizations";
import { APPLICATIONS, OPPORTUNITIES } from "./seed-data/opportunities";
import {
  BOOKINGS,
  CLIENT_FAVORITE_SERVICES,
  CLIENT_FAVORITE_TALENTS,
  CLIENT_FOLLOWS,
  FAN_FAVORITE_TALENTS,
  FAN_FOLLOWS,
  NOTIFICATIONS,
  ORG_POSTS,
} from "./seed-data/content";
import { createAvatarPicker, imageUrl, loadManifest, pickDistinct, pickImage, type ManifestImage } from "./seed-data/images";
import { seedExtras } from "./seed-extras";

// ───────────── Guard ─────────────
if (process.env.APP_ENV === "production" && process.env.SEED_DEMO !== "true") {
  console.error(
    "✖ Refusing to seed demo data: APP_ENV=production. Set SEED_DEMO=true to seed demo accounts in production explicitly.",
  );
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("✖ DATABASE_URL is not set.");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const DAY = 86_400_000;
const NOW = Date.now();
const ago = (days: number, hours = 0) => new Date(NOW - days * DAY - hours * 3_600_000);
const ron = (value: number | undefined | null) => (value == null ? null : Math.round(value * 100));
const id = () => randomUUID();

function must<T>(value: T | undefined, label: string): T {
  if (value === undefined) throw new Error(`Seed reference not found: ${label}`);
  return value;
}

async function cleanup() {
  // Organizations first: Organization.createdBy has no cascade, so it would block user deletion.
  const orgs = await prisma.organization.deleteMany({
    where: { OR: [{ isDemo: true }, { createdBy: { isDemo: true } }] },
  });
  // Demo media can also be referenced by non-demo rows only via cascading relations, so this is safe.
  await prisma.mediaAsset.deleteMany({ where: { isDemo: true } });
  await prisma.event.deleteMany({ where: { isDemo: true } });
  // Almost everything else cascades from User (profiles, posts, bookings, opportunities, notifications...).
  const users = await prisma.user.deleteMany({ where: { isDemo: true } });
  console.log(`🧹 Removed previous demo data: ${users.count} users, ${orgs.count} organizations.`);
}

async function seedTaxonomy() {
  const categoryIds = new Map<string, string>();
  for (const top of CATEGORIES) {
    const row = await prisma.category.upsert({
      where: { slug: top.slug },
      create: { slug: top.slug, name: top.name, nameEn: top.nameEn, kind: "CATEGORY", icon: top.icon, sortOrder: top.sortOrder },
      update: { name: top.name, nameEn: top.nameEn, kind: "CATEGORY", icon: top.icon, sortOrder: top.sortOrder, parentId: null },
    });
    categoryIds.set(top.slug, row.id);
  }
  const subOps = CATEGORIES.flatMap((top) =>
    top.subcategories.map((sub, i) => {
      const data = { name: sub.name, nameEn: sub.nameEn, kind: "SUBCATEGORY" as const, parentId: categoryIds.get(top.slug)!, sortOrder: i + 1 };
      return prisma.category.upsert({ where: { slug: sub.slug }, create: { slug: sub.slug, ...data }, update: data });
    }),
  );
  const genreOps = GENRES.map((g, i) => {
    const data = { name: g.name, nameEn: g.nameEn, kind: "GENRE" as const, parentId: null, sortOrder: i + 1 };
    return prisma.category.upsert({ where: { slug: g.slug }, create: { slug: g.slug, ...data }, update: data });
  });
  for (const row of await prisma.$transaction([...subOps, ...genreOps])) categoryIds.set(row.slug, row.id);

  const skillIds = new Map<string, string>();
  const skillOps = SKILLS.map((s) => {
    const data = { name: s.name, categoryId: must(categoryIds.get(s.category), `category ${s.category}`) };
    return prisma.skill.upsert({ where: { slug: s.slug }, create: { slug: s.slug, ...data }, update: data });
  });
  for (const row of await prisma.$transaction(skillOps)) skillIds.set(row.slug, row.id);
  return { categoryIds, skillIds };
}

async function main() {
  const started = Date.now();
  const manifest = loadManifest();
  console.log(
    manifest.exists
      ? `🖼  Image manifest found: ${manifest.images} images in ${manifest.topics.length} topics.`
      : `⚠ Image manifest not found at ${manifest.path} - image URLs will be null and portfolios empty.`,
  );

  await cleanup();
  const { categoryIds, skillIds } = await seedTaxonomy();
  const cat = (slug: string) => must(categoryIds.get(slug), `category ${slug}`);
  const skill = (slug: string) => must(skillIds.get(slug), `skill ${slug}`);

  // ───────────── Users, accounts, settings ─────────────
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const userIds = new Map<string, string>();
  const users: Prisma.UserCreateManyInput[] = [];
  const settings: Prisma.UserSettingsCreateManyInput[] = [];

  for (const u of PLAIN_USERS) {
    const userId = id();
    userIds.set(u.key, userId);
    users.push({ id: userId, name: u.name, email: u.email, emailVerified: true, role: u.role ?? "USER", isDemo: true });
    settings.push({ userId, intents: u.intents, onboardingCompleted: true, adultConfirmed: true, city: u.city ?? null });
  }
  const avatarFor = createAvatarPicker();
  ARTISTS.forEach((a, i) => {
    const userId = id();
    userIds.set(a.key, userId);
    users.push({
      id: userId,
      name: a.name,
      email: a.email,
      emailVerified: true,
      image: avatarFor(a.key, a.name),
      isDemo: true,
      createdAt: ago(60 + i * 3),
    });
    settings.push({
      userId,
      intents: [INTENTS.promote, INTENTS.findGigs],
      onboardingCompleted: true,
      adultConfirmed: true,
      city: a.city,
    });
  });
  userIds.set("talent", must(userIds.get("andrei"), "andrei"));
  const user = (key: string) => must(userIds.get(key), `user ${key}`);

  await prisma.user.createMany({ data: users });
  await prisma.account.createMany({
    data: users.map((u) => ({ id: id(), accountId: u.id, providerId: "credential", userId: u.id, password: passwordHash })),
  });
  await prisma.userSettings.createMany({ data: settings });

  // ───────────── Organizations, members, event ─────────────
  const orgIds = new Map<string, string>();
  await prisma.organization.createMany({
    data: ORGANIZATIONS.map((o) => {
      const orgId = id();
      orgIds.set(o.key, orgId);
      return {
        id: orgId,
        slug: o.slug,
        name: o.name,
        type: o.type,
        description: o.description,
        city: o.city,
        website: o.website ?? null,
        isVerified: o.isVerified,
        logoUrl: imageUrl(o.imageTopic, o.logoOffset + 1),
        coverUrl: imageUrl(o.imageTopic, o.logoOffset),
        createdById: user(o.ownerKey),
        isDemo: true,
      };
    }),
  });
  const org = (key: string) => must(orgIds.get(key), `org ${key}`);
  await prisma.organizationMember.createMany({
    data: ORGANIZATIONS.flatMap((o) => o.members.map((m) => ({ organizationId: org(o.key), userId: user(m.userKey), role: m.role }))),
  });

  const eventId = id();
  await prisma.event.create({
    data: {
      id: eventId,
      slug: DEMO_EVENT.slug,
      name: DEMO_EVENT.name,
      description: DEMO_EVENT.description,
      createdById: user(DEMO_EVENT.ownerKey),
      organizationId: org(DEMO_EVENT.orgKey),
      eventType: DEMO_EVENT.eventType,
      startDate: DEMO_EVENT.startDate,
      endDate: DEMO_EVENT.endDate,
      city: DEMO_EVENT.city,
      venue: DEMO_EVENT.venue,
      audienceSize: DEMO_EVENT.audienceSize,
      budgetMinor: DEMO_EVENT.budgetMinor,
      currency: "RON",
      visibility: "PRIVATE",
      coverUrl: imageUrl("festival", 0),
      isDemo: true,
    },
  });

  // ───────────── Talent profiles + taxonomy links ─────────────
  const profileIds = new Map<string, string>();
  const profiles: Prisma.TalentProfileCreateManyInput[] = [];
  const talentCategories: Prisma.TalentCategoryCreateManyInput[] = [];
  const talentSkills: Prisma.TalentSkillCreateManyInput[] = [];
  const mediaRows: Prisma.MediaAssetCreateManyInput[] = [];
  const portfolioRows: Prisma.PortfolioItemCreateManyInput[] = [];
  const collectionRows: Prisma.PortfolioCollectionCreateManyInput[] = [];
  const serviceRows: Prisma.ServiceCreateManyInput[] = [];
  const mediaByArtist = new Map<string, string[]>();
  const serviceIds = new Map<string, string[]>();

  const usedKeys = new Set<string>();
  const storageKeyFor = (file: string, ownerIndex: number) => {
    let key = `demo:${file}`;
    let n = 0;
    while (usedKeys.has(key)) key = `demo:${file}#${ownerIndex}${n++ ? `-${n}` : ""}`;
    usedKeys.add(key);
    return key;
  };
  const sizeFor = (i: number) => 180_000 + ((i * 7919) % 90_000);
  const topicCursor = new Map<string, number>();

  ARTISTS.forEach((a, i) => {
    const profileId = id();
    const userId = user(a.key);
    profileIds.set(a.key, profileId);

    const offset = topicCursor.get(a.imageTopic) ?? 0;
    const images: ManifestImage[] = pickDistinct(a.imageTopic, a.portfolio.length, offset);
    topicCursor.set(a.imageTopic, offset + a.portfolio.length);

    profiles.push({
      id: profileId,
      userId,
      slug: a.slug,
      displayName: a.displayName,
      headline: a.headline,
      bio: a.bio,
      city: a.city,
      country: "România",
      avatarUrl: avatarFor(a.key, a.name),
      coverUrl: images[0]?.file ?? imageUrl(a.imageTopic, offset),
      experienceYears: a.experienceYears,
      achievements: a.achievements ?? null,
      collaborations: a.collaborations ?? null,
      languages: a.languages,
      website: a.website ? `https://${a.website}` : null,
      instagram: a.instagram ?? null,
      youtube: a.youtube ?? null,
      spotify: a.spotify ?? null,
      tiktok: a.tiktok ?? null,
      remoteAvailable: a.remoteAvailable,
      travelAvailable: a.travelAvailable,
      travelRadiusKm: a.travelRadiusKm ?? null,
      availabilityNote: a.availabilityNote,
      preferredOpportunityTypes: a.preferredOpportunityTypes,
      isPublished: true,
      isDemo: true,
      lastActiveAt: ago(a.lastActiveDaysAgo, (i * 5) % 12),
      createdAt: ago(60 + i * 3),
    });

    talentCategories.push({ talentProfileId: profileId, categoryId: cat(a.primaryCategory), isPrimary: true });
    for (const slug of [...a.subcategories, ...(a.genres ?? [])]) {
      talentCategories.push({ talentProfileId: profileId, categoryId: cat(slug), isPrimary: false });
    }
    for (const slug of a.skills) talentSkills.push({ talentProfileId: profileId, skillId: skill(slug) });

    // Portfolio media (skipped entirely when no images are available).
    const collectionIds = (a.collections ?? []).map((c, ci) => {
      const collectionId = id();
      collectionRows.push({ id: collectionId, talentProfileId: profileId, title: c.title, description: c.description ?? null, sortOrder: ci });
      return { collectionId, items: new Set(c.items) };
    });
    const mediaIds: string[] = [];
    images.forEach((img, k) => {
      const [title, description] = a.portfolio[k];
      const mediaId = id();
      mediaIds.push(mediaId);
      mediaRows.push({
        id: mediaId,
        ownerId: userId,
        type: "IMAGE",
        mimeType: "image/webp",
        sizeBytes: sizeFor(i * 10 + k),
        storageKey: storageKeyFor(img.file, i),
        originalFilename: img.file.split("/").pop() ?? null,
        width: img.width ?? null,
        height: img.height ?? null,
        title,
        description,
        tags: a.mediaTags,
        visibility: "PUBLIC",
        status: "READY",
        isDemo: true,
        createdAt: ago(40 - k, i % 24),
      });
      portfolioRows.push({
        talentProfileId: profileId,
        mediaAssetId: mediaId,
        collectionId: collectionIds.find((c) => c.items.has(k))?.collectionId ?? null,
        title,
        description,
        isFeatured: k < 3,
        isPublished: true,
        sortOrder: k,
      });
    });
    mediaByArtist.set(a.key, mediaIds);

    const sIds: string[] = [];
    a.services.forEach((s, si) => {
      const serviceId = id();
      sIds.push(serviceId);
      serviceRows.push({
        id: serviceId,
        talentProfileId: profileId,
        categoryId: cat(s.categorySlug ?? a.subcategories[0] ?? a.primaryCategory),
        title: s.title,
        description: s.description,
        pricingType: s.pricingType,
        basePriceMinor: s.pricingType === "CUSTOM_QUOTE" ? null : ron(s.priceRon),
        currency: "RON",
        durationText: s.durationText ?? null,
        deliverables: s.deliverables,
        locationNote: s.locationNote ?? null,
        remoteAvailable: s.remoteAvailable ?? false,
        cancellationTerms: s.cancellationTerms ?? null,
        coverUrl: images.length ? images[(si + 1) % images.length].file : imageUrl(a.imageTopic, offset + si),
        status: s.draft ? "DRAFT" : "PUBLISHED",
        isDemo: true,
        createdAt: ago(45 - si, i % 24),
      });
    });
    serviceIds.set(a.key, sIds);
  });

  await prisma.talentProfile.createMany({ data: profiles });
  await prisma.talentCategory.createMany({ data: talentCategories });
  await prisma.talentSkill.createMany({ data: talentSkills });
  if (mediaRows.length) await prisma.mediaAsset.createMany({ data: mediaRows });
  if (collectionRows.length) await prisma.portfolioCollection.createMany({ data: collectionRows });
  if (portfolioRows.length) await prisma.portfolioItem.createMany({ data: portfolioRows });
  await prisma.service.createMany({ data: serviceRows });

  const profile = (key: string) => must(profileIds.get(key), `profile ${key}`);
  const service = (key: string, index: number) => must(serviceIds.get(key)?.[index], `service ${key}#${index}`);

  // ───────────── Posts, post media, likes ─────────────
  const postRows: Prisma.PostCreateManyInput[] = [];
  const postMediaRows: Prisma.PostMediaCreateManyInput[] = [];
  ARTISTS.forEach((a) => {
    const media = mediaByArtist.get(a.key) ?? [];
    a.posts.forEach((p, j) => {
      const postId = id();
      postRows.push({
        id: postId,
        authorId: user(a.key),
        talentProfileId: profile(a.key),
        kind: p.kind,
        body: p.body,
        visibility: "PUBLIC",
        isDemo: true,
        createdAt: ago(p.daysAgo, (j * 7) % 20),
      });
      const count = Math.min(p.mediaCount ?? 1, media.length);
      for (let m = 0; m < count; m++) {
        postMediaRows.push({ postId, mediaAssetId: media[(j * 2 + m) % media.length], sortOrder: m });
      }
    });
  });

  const orgPostMedia: Prisma.MediaAssetCreateManyInput[] = [];
  ORG_POSTS.forEach((p, i) => {
    const o = must(ORGANIZATIONS.find((x) => x.key === p.orgKey), `org ${p.orgKey}`);
    const postId = id();
    postRows.push({
      id: postId,
      authorId: user(o.ownerKey),
      organizationId: org(o.key),
      kind: "ANNOUNCEMENT",
      body: p.body,
      visibility: "PUBLIC",
      isDemo: true,
      createdAt: ago(p.daysAgo, 3),
    });
    const img = pickImage(p.imageTopic, p.imageOffset);
    if (img) {
      const mediaId = id();
      orgPostMedia.push({
        id: mediaId,
        ownerId: user(o.ownerKey),
        type: "IMAGE",
        mimeType: "image/webp",
        sizeBytes: sizeFor(500 + i),
        storageKey: storageKeyFor(img.file, 100 + i),
        originalFilename: img.file.split("/").pop() ?? null,
        width: img.width ?? null,
        height: img.height ?? null,
        title: o.name,
        description: p.body.slice(0, 120),
        tags: [o.city],
        visibility: "PUBLIC",
        status: "READY",
        isDemo: true,
      });
      postMediaRows.push({ postId, mediaAssetId: mediaId, sortOrder: 0 });
    }
  });
  if (orgPostMedia.length) await prisma.mediaAsset.createMany({ data: orgPostMedia });
  await prisma.post.createMany({ data: postRows });
  if (postMediaRows.length) await prisma.postMedia.createMany({ data: postMediaRows });

  const likers = ["client", "fan1", "fan2", "fan3", "fan4", "fan5", "fan6", "org", "brand", "andrei", "maria", "kris"];
  const likeRows: Prisma.LikeCreateManyInput[] = [];
  postRows.forEach((p, pi) => {
    likers.forEach((k, ki) => {
      const userId = user(k);
      if (userId !== p.authorId && (pi * 3 + ki * 5) % 4 === 0) {
        likeRows.push({ userId, postId: p.id!, createdAt: new Date((p.createdAt as Date).getTime() + (ki + 1) * 3_600_000) });
      }
    });
  });
  await prisma.like.createMany({ data: likeRows });

  // ───────────── Opportunities, applications ─────────────
  const oppIds = new Map<string, string>();
  const oppRows: Prisma.OpportunityCreateManyInput[] = [];
  const oppCats: Prisma.OpportunityCategoryCreateManyInput[] = [];
  const oppSkills: Prisma.OpportunitySkillCreateManyInput[] = [];
  for (const o of OPPORTUNITIES) {
    const oppId = id();
    oppIds.set(o.key, oppId);
    oppRows.push({
      id: oppId,
      createdById: user(o.creatorKey),
      organizationId: o.orgKey ? org(o.orgKey) : null,
      eventId: o.linkToEvent ? eventId : null,
      title: o.title,
      description: o.description,
      type: o.type,
      workMode: o.workMode,
      city: o.city ?? null,
      startDate: o.startDate ? new Date(o.startDate) : null,
      endDate: o.endDate ? new Date(o.endDate) : null,
      durationText: o.durationText ?? null,
      recurrence: o.recurrence ?? null,
      artistsNeeded: o.artistsNeeded,
      applicationDeadline: o.applicationDeadline ? new Date(o.applicationDeadline) : null,
      budgetType: o.budgetType,
      budgetMinMinor: ron(o.budgetMinRon),
      budgetMaxMinor: ron(o.budgetMaxRon),
      currency: "RON",
      requirements: o.requirements,
      applicationInstructions: o.applicationInstructions,
      coverUrl: imageUrl(o.imageTopic, o.imageOffset),
      status: o.status,
      isDemo: true,
      createdAt: ago(o.createdDaysAgo, 2),
    });
    for (const slug of o.categories) oppCats.push({ opportunityId: oppId, categoryId: cat(slug) });
    for (const slug of o.skills) oppSkills.push({ opportunityId: oppId, skillId: skill(slug) });
  }
  await prisma.opportunity.createMany({ data: oppRows });
  await prisma.opportunityCategory.createMany({ data: oppCats });
  await prisma.opportunitySkill.createMany({ data: oppSkills });
  const opp = (key: string) => must(oppIds.get(key), `opportunity ${key}`);

  const appRows: Prisma.ApplicationCreateManyInput[] = [];
  const appItems: Prisma.ApplicationPortfolioItemCreateManyInput[] = [];
  for (const a of APPLICATIONS) {
    const appId = id();
    appRows.push({
      id: appId,
      opportunityId: opp(a.opportunityKey),
      talentProfileId: profile(a.artistKey),
      message: a.message,
      proposedPriceMinor: ron(a.proposedPriceRon),
      currency: "RON",
      notes: a.notes ?? null,
      status: a.status,
      isSaved: a.isSaved ?? false,
      isDemo: true,
      submittedAt: ago(a.daysAgo, 5),
    });
    const media = mediaByArtist.get(a.artistKey) ?? [];
    for (const mediaAssetId of media.slice(0, a.portfolioCount)) appItems.push({ applicationId: appId, mediaAssetId });
  }
  await prisma.application.createMany({ data: appRows });
  if (appItems.length) await prisma.applicationPortfolioItem.createMany({ data: appItems });

  // ───────────── Bookings & offers ─────────────
  const bookingRows: Prisma.BookingCreateManyInput[] = [];
  const offerRows: Prisma.OfferCreateManyInput[] = [];
  for (const b of BOOKINGS) {
    const bookingId = id();
    bookingRows.push({
      id: bookingId,
      clientId: user(b.clientKey),
      organizationId: b.orgKey ? org(b.orgKey) : null,
      talentProfileId: profile(b.artistKey),
      serviceId: b.serviceIndex != null ? service(b.artistKey, b.serviceIndex) : null,
      eventDate: new Date(b.eventDate),
      city: b.city,
      requirements: b.requirements,
      budgetMinor: ron(b.budgetRon),
      currency: "RON",
      status: b.status,
      isDemo: true,
      createdAt: ago(b.daysAgo, 4),
    });
    for (const o of b.offers ?? []) {
      offerRows.push({
        id: id(),
        bookingId,
        createdById: o.by === "artist" ? user(b.artistKey) : user(b.clientKey),
        priceMinor: ron(o.priceRon)!,
        currency: "RON",
        message: o.message,
        status: o.status,
        createdAt: ago(o.daysAgo, 1),
      });
    }
  }
  await prisma.booking.createMany({ data: bookingRows });
  if (offerRows.length) await prisma.offer.createMany({ data: offerRows });

  // ───────────── Follows & favorites ─────────────
  const followRows: Prisma.FollowCreateManyInput[] = [];
  const addFollows = (userKey: string, artistKeys: string[]) =>
    artistKeys.forEach((k, i) => followRows.push({ followerId: user(userKey), talentProfileId: profile(k), createdAt: ago(20 - i) }));
  addFollows("client", CLIENT_FOLLOWS);
  for (const [userKey, keys] of Object.entries(FAN_FOLLOWS)) addFollows(userKey, keys);
  await prisma.follow.createMany({ data: followRows, skipDuplicates: true });

  const favoriteRows: Prisma.FavoriteCreateManyInput[] = [];
  for (const k of CLIENT_FAVORITE_TALENTS) favoriteRows.push({ id: id(), userId: user("client"), talentProfileId: profile(k) });
  for (const [k, si] of CLIENT_FAVORITE_SERVICES) favoriteRows.push({ id: id(), userId: user("client"), serviceId: service(k, si) });
  for (const [userKey, keys] of Object.entries(FAN_FAVORITE_TALENTS)) {
    for (const k of keys) favoriteRows.push({ id: id(), userId: user(userKey), talentProfileId: profile(k) });
  }
  await prisma.favorite.createMany({ data: favoriteRows });

  // ───────────── Notifications ─────────────
  await prisma.notification.createMany({
    data: NOTIFICATIONS.map((n, i) => ({
      id: id(),
      userId: user(n.userKey),
      type: n.type,
      title: n.title,
      body: n.body,
      link: n.link.replace(/\{opp:([\w-]+)\}/g, (_, key: string) => opp(key)),
      dedupeKey: `demo:${n.userKey}:${n.type}:${i}`,
      readAt: n.read ? ago(Math.max(n.daysAgo - 1, 0)) : null,
      createdAt: ago(n.daysAgo, i % 6),
    })),
  });

  // ───────────── Extra activity (payments, reviews, messages, comments, events, campaign) ─────────────
  const extras = await seedExtras({
    prisma,
    user,
    profile,
    org,
    service,
    opp,
    mainEventId: eventId,
    mediaByArtist,
    posts: postRows.map((p) => ({ id: p.id!, talentProfileId: p.talentProfileId, organizationId: p.organizationId, createdAt: p.createdAt as Date })),
  });
  console.log("➕ Extra demo activity:", extras);

  // ───────────── Summary ─────────────
  const demo = { isDemo: true };
  const [
    userCount,
    orgCount,
    memberCount,
    eventCount,
    profileCount,
    mediaCount,
    portfolioCount,
    collectionCount,
    serviceCount,
    postCount,
    postMediaCount,
    likeCount,
    oppCount,
    appCount,
    bookingCount,
    offerCount,
    followCount,
    favoriteCount,
    notificationCount,
    categoryCount,
    skillCount,
  ] = await Promise.all([
    prisma.user.count({ where: demo }),
    prisma.organization.count({ where: demo }),
    prisma.organizationMember.count({ where: { organization: demo } }),
    prisma.event.count({ where: demo }),
    prisma.talentProfile.count({ where: demo }),
    prisma.mediaAsset.count({ where: demo }),
    prisma.portfolioItem.count({ where: { talentProfile: demo } }),
    prisma.portfolioCollection.count({ where: { talentProfile: demo } }),
    prisma.service.count({ where: demo }),
    prisma.post.count({ where: demo }),
    prisma.postMedia.count({ where: { post: demo } }),
    prisma.like.count({ where: { post: demo } }),
    prisma.opportunity.count({ where: demo }),
    prisma.application.count({ where: demo }),
    prisma.booking.count({ where: demo }),
    prisma.offer.count({ where: { booking: demo } }),
    prisma.follow.count({ where: { follower: demo } }),
    prisma.favorite.count({ where: { user: demo } }),
    prisma.notification.count({ where: { user: demo } }),
    prisma.category.count(),
    prisma.skill.count(),
  ]);

  console.table({
    users: userCount,
    organizations: orgCount,
    memberships: memberCount,
    events: eventCount,
    talentProfiles: profileCount,
    mediaAssets: mediaCount,
    portfolioItems: portfolioCount,
    portfolioCollections: collectionCount,
    services: serviceCount,
    posts: postCount,
    postMedia: postMediaCount,
    likes: likeCount,
    opportunities: oppCount,
    applications: appCount,
    bookings: bookingCount,
    offers: offerCount,
    follows: followCount,
    favorites: favoriteCount,
    notifications: notificationCount,
    categories: categoryCount,
    skills: skillCount,
  });
  console.log(`✔ Demo seed finished in ${((Date.now() - started) / 1000).toFixed(1)}s.`);
  console.log(`  Demo accounts (password "${DEMO_PASSWORD}"): client@rise.demo, talent@rise.demo, org@rise.demo, brand@rise.demo, admin@rise.demo`);
}

main()
  .catch((err) => {
    console.error("✖ Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
