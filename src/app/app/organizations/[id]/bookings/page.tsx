import { requireOrgMember } from "@/lib/auth/org";
import { t } from "@/lib/i18n";
import { PageHeader } from "@/components/shared";
import { BookingList } from "@/features/bookings/booking-list";

export default async function OrgBookingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { organization } = await requireOrgMember(id);
  return (
    <div>
      <PageHeader title={`${t.bookings.title} · ${organization.name}`} subtitle={t.bookings.subtitle} />
      <BookingList where={{ organizationId: id }} perspective="client" emptyText={t.bookings.empty} />
    </div>
  );
}
