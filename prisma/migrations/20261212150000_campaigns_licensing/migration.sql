-- CreateEnum
CREATE TYPE "CampaignStatus" AS ENUM ('DRAFT', 'ACTIVE', 'CLOSED');

-- CreateEnum
CREATE TYPE "LicenseRequestStatus" AS ENUM ('AWAITING_CREATOR', 'COUNTER_PROPOSED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "LicenseStatus" AS ENUM ('AWAITING_CREATOR_PERMISSION', 'AWAITING_VERIFICATION', 'READY_FOR_ACTIVATION', 'ACTIVE', 'EXPIRED', 'REVOKED', 'REJECTED');

-- CreateEnum
CREATE TYPE "CompensationStatus" AS ENUM ('NOT_REQUIRED', 'PENDING', 'PAID_SIMULATED');

-- CreateEnum
CREATE TYPE "TermsVersionStatus" AS ENUM ('PROPOSED', 'ACCEPTED', 'SUPERSEDED', 'REJECTED');

-- CreateEnum
CREATE TYPE "RightsCategory" AS ENUM ('COPYRIGHT', 'MUSIC', 'PERFORMER', 'IMAGE_PRIVACY', 'EVENT_RESTRICTIONS', 'THIRD_PARTY');

-- CreateEnum
CREATE TYPE "RightsCheckStatus" AS ENUM ('NOT_ASSESSED', 'REVIEW_REQUIRED', 'EVIDENCE_REQUESTED', 'UNDER_REVIEW', 'VERIFIED', 'NOT_APPLICABLE', 'REJECTED');

-- CreateTable
CREATE TABLE "Campaign" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "eventId" TEXT,
    "createdById" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "objective" TEXT,
    "brief" TEXT,
    "requiredScenes" TEXT[],
    "mediaTypes" TEXT[],
    "platforms" TEXT[],
    "paidAdvertising" BOOLEAN NOT NULL DEFAULT false,
    "usageDurationMonths" INTEGER,
    "territory" TEXT,
    "compensationModel" TEXT,
    "budgetMinor" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'RON',
    "deadline" TIMESTAMP(3),
    "status" "CampaignStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignCandidate" (
    "campaignId" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CampaignCandidate_pkey" PRIMARY KEY ("campaignId","submissionId")
);

-- CreateTable
CREATE TABLE "LicenseRequest" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "status" "LicenseRequestStatus" NOT NULL DEFAULT 'AWAITING_CREATOR',
    "licenseStatus" "LicenseStatus" NOT NULL DEFAULT 'AWAITING_CREATOR_PERMISSION',
    "compensationStatus" "CompensationStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
    "activatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LicenseRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LicenseTermsVersion" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "proposedById" TEXT NOT NULL,
    "proposedBySide" TEXT NOT NULL,
    "intendedUsage" TEXT NOT NULL,
    "platforms" TEXT[],
    "paidAdvertising" BOOLEAN NOT NULL DEFAULT false,
    "territory" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "editingAllowed" BOOLEAN NOT NULL DEFAULT false,
    "attribution" TEXT,
    "compensationMinor" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'RON',
    "additionalTerms" TEXT,
    "status" "TermsVersionStatus" NOT NULL DEFAULT 'PROPOSED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LicenseTermsVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RightsCheck" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "category" "RightsCategory" NOT NULL,
    "status" "RightsCheckStatus" NOT NULL DEFAULT 'NOT_ASSESSED',
    "note" TEXT,
    "evidenceRef" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RightsCheck_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Campaign_organizationId_createdAt_idx" ON "Campaign"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "LicenseRequest_recipientId_status_idx" ON "LicenseRequest"("recipientId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "LicenseRequest_campaignId_submissionId_key" ON "LicenseRequest"("campaignId", "submissionId");

-- CreateIndex
CREATE UNIQUE INDEX "LicenseTermsVersion_requestId_version_key" ON "LicenseTermsVersion"("requestId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "RightsCheck_requestId_category_key" ON "RightsCheck"("requestId", "category");

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignCandidate" ADD CONSTRAINT "CampaignCandidate_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignCandidate" ADD CONSTRAINT "CampaignCandidate_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "ContentSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LicenseRequest" ADD CONSTRAINT "LicenseRequest_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LicenseRequest" ADD CONSTRAINT "LicenseRequest_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LicenseRequest" ADD CONSTRAINT "LicenseRequest_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "ContentSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LicenseRequest" ADD CONSTRAINT "LicenseRequest_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LicenseTermsVersion" ADD CONSTRAINT "LicenseTermsVersion_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "LicenseRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LicenseTermsVersion" ADD CONSTRAINT "LicenseTermsVersion_proposedById_fkey" FOREIGN KEY ("proposedById") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RightsCheck" ADD CONSTRAINT "RightsCheck_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "LicenseRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RightsCheck" ADD CONSTRAINT "RightsCheck_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

