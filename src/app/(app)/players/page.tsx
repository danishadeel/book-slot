import type { Metadata } from "next";
import { Users } from "lucide-react";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/server/dal";

export const metadata: Metadata = { title: "Players" };

export default async function Page() {
  await requireUser("staff", "admin");
  return (
    <>
      <PageHeader title="Players" />
      <ComingSoon icon={Users} title="Players" phase={4}>
        Every player with their phone number and booking history.
      </ComingSoon>
    </>
  );
}
