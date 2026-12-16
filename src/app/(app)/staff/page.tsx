import type { Metadata } from "next";
import { UserCog } from "lucide-react";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/server/dal";

export const metadata: Metadata = { title: "Staff" };

export default async function Page() {
  await requireUser("admin");
  return (
    <>
      <PageHeader title="Staff" />
      <ComingSoon icon={UserCog} title="Staff" phase={4}>
        Front-desk and admin accounts: add, switch off, reset passwords.
      </ComingSoon>
    </>
  );
}
