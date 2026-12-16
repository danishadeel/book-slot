import type { MetadataRoute } from "next";
import { CLUB_NAME } from "@/lib/club";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: CLUB_NAME,
    short_name: CLUB_NAME.length > 12 ? "Padel" : CLUB_NAME,
    description: `Book a padel court at ${CLUB_NAME}.`,
    start_url: "/book",
    scope: "/",
    display: "standalone",
    background_color: "#0c1b2e",
    theme_color: "#0c1b2e",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
