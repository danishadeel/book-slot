import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/server/dal";

export const metadata: Metadata = { title: "Club settings" };

export default async function Page() {
  await requireUser("admin");
  return (
    <>
      <PageHeader title="Club settings" />
      <ComingSoon icon={Settings} title="Club settings" phase={4}>
        Contact details, cancellation cut-off, how far ahead players can book, and booking lengths.
      </ComingSoon>
    </>
  );
}
