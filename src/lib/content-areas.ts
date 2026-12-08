/**
 * The parts of the public site that are read from Convex and kept in the data
 * cache, each under its own tag. A save in the desk refreshes only the parts it
 * can change: saving a review does not make every page read the projects again.
 */
export const CONTENT_AREAS = ["projects", "spreads", "testimonials", "videos", "settings", "pages"] as const;
export type ContentArea = (typeof CONTENT_AREAS)[number];

export const contentTag = (area: ContentArea) => `content:${area}`;
export const isContentArea = (value: unknown): value is ContentArea =>
  typeof value === "string" && (CONTENT_AREAS as readonly string[]).includes(value);

/**
 * What a save on each desk screen can change. Photographs appear in projects, in
 * the monograph and on the Services and Studio pages ("pages"); the Projects
 * screen also edits photographs and the count of completed projects, which lives
 * with the settings. Null means everything.
 */
export function areasForDeskPath(path: string): ContentArea[] | null {
  const screen = path.replace(/\/+$/, "").split("/")[2] ?? "";
  switch (screen) {
    case "projects":
      return ["projects", "spreads", "settings", "pages"];
    case "media":
      return ["projects", "spreads", "pages"];
    case "services":
    case "studio":
      return ["pages"];
    case "monograph":
      return ["spreads"];
    case "reviews":
      return ["testimonials"];
    case "videos":
      return ["videos"];
    case "settings":
      return ["settings"];
    default:
      return null;
  }
}
