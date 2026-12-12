import { requireTalent } from "@/lib/auth/talent";
import { t } from "@/lib/i18n";
import { PageHeader } from "@/components/shared";
import { BookingList } from "@/features/bookings/booking-list";

export default async function TalentBookingsPage() {
  const { profile } = await requireTalent("/app/talent/bookings");
  return (
    <div>
      <PageHeader title={t.bookings.talentTitle} subtitle={t.bookings.talentSubtitle} />
      <BookingList where={{ talentProfileId: profile.id }} perspective="talent" emptyText={t.bookings.talentEmpty} />
    </div>
  );
}
