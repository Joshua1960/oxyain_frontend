import { getGameBySlug, getGameGroup } from "@/lib/oxyain-data";

/**
 * Determines whether a primary navigation item should appear active for the current path.
 * Properly maps `/games/[slug]` routes back to their parent group (`/play`, `/games/logic-memory`, or `/games/subject`).
 */
export function isNavHrefActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;

  if (pathname.startsWith("/games/")) {
    const rest = pathname.slice("/games/".length);
    const slug = rest.split("/")[0];
    if (slug && slug !== "logic-memory" && slug !== "subject") {
      const game = getGameBySlug(slug);
      if (game) {
        const group = getGameGroup(game);
        if (group === "racing") return href === "/play";
        if (group === "subject") return href === "/games/subject";
        return href === "/games/logic-memory";
      }
    }
  }

  return pathname.startsWith(`${href}/`);
}
