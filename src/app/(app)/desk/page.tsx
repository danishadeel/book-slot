import type { Metadata } from "next";
import { z } from "zod";
import { DeskView } from "@/components/desk/DeskView";
import { requireUser } from "@/server/dal";
import { getDeskDay } from "@/server/queries";

export const metadata: Metadata = { title: "Front desk" };
// Live, signed-in data: opening this page waits for the server.
export const instant = false;

export default async function DeskPage({ searchParams }: PageProps<"/desk">) {
  await requireUser("staff", "admin");
  const params = await searchParams;
  const now = new Date();
  const day = await getDeskDay(
    { date: z.iso.date().safeParse(params.date).data, bookingId: z.uuid().safeParse(params.booking).data },
    now,
  );
  return <DeskView day={day} now={now} />;
}
