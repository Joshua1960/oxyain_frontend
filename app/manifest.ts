import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OXYAIN — Educational Gaming Platform",
    short_name: "OXYAIN",
    description:
      "3D racing arenas, logic & memory drills, and subject quests built for fast mobile play.",
    id: "/",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
    orientation: "any",
    lang: "en",
    dir: "ltr",
    prefer_related_applications: false,
    background_color: "#000000",
    theme_color: "#000000",
    categories: ["education", "games"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "3D Racing",
        short_name: "3D Race",
        description: "Car racing, sprint, and bike racing arenas",
        url: "/play",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Logic & Memory",
        short_name: "Logic",
        description: "12 brain drills and 3D memory games",
        url: "/games/logic-memory",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Subject Games",
        short_name: "Subjects",
        description: "Science, word, geography, and math quests",
        url: "/games/subject",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Profile & Streaks",
        short_name: "Profile",
        description: "View streaks, XP, and friend groups",
        url: "/profile",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
