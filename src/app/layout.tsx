import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { RegisterSW } from "@/components/pwa/RegisterSW";
import { CLUB_NAME } from "@/lib/club";
import "@/styles/theme.scss";

const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: `${CLUB_NAME}: book a padel court`, template: `%s · ${CLUB_NAME}` },
  description: `Book a padel court at ${CLUB_NAME} in under a minute.`,
  applicationName: CLUB_NAME,
  appleWebApp: { capable: true, title: CLUB_NAME, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#0c1b2e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={outfit.variable} data-scroll-behavior="smooth">
      <body>
        {children}
        <Toaster position="top-center" toastOptions={{ style: { borderRadius: "1rem" } }} />
        <RegisterSW />
      </body>
    </html>
  );
}
