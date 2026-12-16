import type { Metadata } from "next";
import { LandPlot } from "lucide-react";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/server/dal";

export const metadata: Metadata = { title: "Courts & hours" };

export default async function Page() {
  await requireUser("admin");
  return (
    <>
      <PageHeader title="Courts & hours" />
      <ComingSoon icon={LandPlot} title="Courts & hours" phase={4}>
        Add and edit courts, switch them off, and set the club&apos;s opening hours.
      </ComingSoon>
    </>
  );
}
