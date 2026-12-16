import type { Metadata } from "next";
import { LayoutGrid } from "lucide-react";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/server/dal";

export const metadata: Metadata = { title: "Front desk" };

export default async function Page() {
  await requireUser("staff", "admin");
  return (
    <>
      <PageHeader title="Front desk" />
      <ComingSoon icon={LayoutGrid} title="Front desk" phase={3}>
        Today&apos;s timeline with a column per court. Book walk-ins, move or cancel bookings, mark them paid or no-show, and block courts.
      </ComingSoon>
    </>
  );
}
