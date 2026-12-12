import { requireUser } from "@/lib/auth/session";
import { t } from "@/lib/i18n";
import { PageHeader } from "@/components/shared";
import { BookingList } from "@/features/bookings/booking-list";

export default async function ClientBookingsPage() {
  const user = await requireUser("/app/bookings");
  return (
    <div>
      <PageHeader title={t.bookings.title} subtitle={t.bookings.subtitle} />
      <BookingList where={{ clientId: user.id }} perspective="client" emptyText={t.bookings.empty} />
    </div>
  );
}
