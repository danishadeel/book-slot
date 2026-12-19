import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { RegisterSW } from "@/components/pwa/RegisterSW";
import { CLUB_NAME } from "@/lib/club";
import { THEME_SCRIPT } from "@/lib/theme";
import "@/styles/theme.scss";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
// Condensed athletic display face for headings.
const display = Barlow_Condensed({ variable: "--font-display", subsets: ["latin"], weight: ["600", "700", "800", "900"] });

export const metadata: Metadata = {
  title: { default: `${CLUB_NAME}: book a padel court`, template: `%s · ${CLUB_NAME}` },
  description: `Book a padel court at ${CLUB_NAME} in under a minute.`,
  applicationName: CLUB_NAME,
  appleWebApp: { capable: true, title: CLUB_NAME, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#0a1b2e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below may switch data-bs-theme before React hydrates: let the DOM win.
    <html lang="en" className={`${inter.variable} ${display.variable}`} data-bs-theme="light" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        {children}
        <Toaster position="top-center" toastOptions={{ style: { borderRadius: "1rem", background: "var(--pc-surface)", color: "var(--bs-body-color)" } }} />
        <RegisterSW />
      </body>
    </html>
  );
}
