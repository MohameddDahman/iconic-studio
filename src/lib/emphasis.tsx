import type { ReactNode } from "react";

/**
 * The desk's way of setting words in italics: "Everything *inside* the walls."
 * reads as Everything <em>inside</em> the walls. A lone star is left as it is.
 */
export function emphasis(text: string): ReactNode[] {
  return text
    .split(/\*([^*\n]+)\*/g)
    .map((part, i) => (i % 2 === 1 ? <em key={i}>{part}</em> : part))
    .filter((part) => part !== "");
}

/** The same words with the stars taken out, for page titles and descriptions. */
export const plain = (text: string) => text.replace(/\*([^*\n]+)\*/g, "$1");
