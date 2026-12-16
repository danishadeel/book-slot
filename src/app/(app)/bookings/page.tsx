import type { Metadata } from "next";
import { CalendarCheck } from "lucide-react";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/server/dal";

export const metadata: Metadata = { title: "Bookings" };

export default async function Page() {
  await requireUser();
  return (
    <>
      <PageHeader title="Bookings" />
      <ComingSoon icon={CalendarCheck} title="Bookings" phase={2}>
        Upcoming and past bookings. Players see their own and can cancel before the cut-off; the desk sees everyone&apos;s.
      </ComingSoon>
    </>
  );
}
