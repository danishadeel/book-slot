import type { Metadata } from "next";
import { ChartColumn } from "lucide-react";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/server/dal";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Page() {
  await requireUser("admin");
  return (
    <>
      <PageHeader title="Dashboard" />
      <ComingSoon icon={ChartColumn} title="Dashboard" phase={5}>
        Court usage, takings (paid and unpaid) and no-shows.
      </ComingSoon>
    </>
  );
}
