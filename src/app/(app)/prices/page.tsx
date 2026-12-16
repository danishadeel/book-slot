import type { Metadata } from "next";
import { Tags } from "lucide-react";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/server/dal";

export const metadata: Metadata = { title: "Prices" };

export default async function Page() {
  await requireUser("admin");
  return (
    <>
      <PageHeader title="Prices" />
      <ComingSoon icon={Tags} title="Prices" phase={4}>
        Base price per court and peak prices by day and time.
      </ComingSoon>
    </>
  );
}
