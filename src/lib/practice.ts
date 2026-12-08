import type { Media } from "./types";
import { slugify } from "./utils";

/**
 * What the studio does, in the shape the site's sections draw it. The words and
 * pictures come from the desk's Services screen, or from page-defaults.ts until
 * that is saved (see getPages in content.ts), so the home page, /services, /studio
 * and the footer can never drift apart.
 */

export interface Discipline {
  /** The anchor on /services, made from the name. */
  id: string;
  n: string;
  name: string;
  /** One line for lists. */
  line: string;
  body: string;
  includes: string[];
  media: Media;
}

/**
 * Work stages are a genuine sequence — you cannot detail a room you have not
 * agreed a layout for — so numbering them carries information.
 */
export interface Stage {
  n: string;
  name: string;
  note: string;
}

/** 01, 02, 03… */
export const numbered = (index: number) => String(index + 1).padStart(2, "0");

/** An anchor for each name, unique even if two services share a name. */
export function anchorIds(names: string[]) {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const base = slugify(name) || "service";
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  });
}
