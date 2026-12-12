-- AlterTable
ALTER TABLE "TalentProfile" ADD COLUMN     "accentTheme" TEXT NOT NULL DEFAULT 'violet',
ADD COLUMN     "showcaseEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "showcaseSlides" JSONB,
ADD COLUMN     "showcaseTitle" TEXT;

