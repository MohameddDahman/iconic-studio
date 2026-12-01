/**
 * Every photograph the site shows comes in three widths, as files named after
 * it: name.w400.webp, name.w800.webp and name.full.webp. Most are prepared
 * ahead of time under /media/ (scripts/bake-photos.mjs); a photograph uploaded
 * since is sized once by /photo/ and cached. Nothing is resized per visit, so
 * nothing counts against Vercel's image quota. Anything else is used as it is.
 *
 * The full size of an uploaded photograph is the stored upload itself (the
 * desk already shrinks it to 1920px before it is sent), fetched through
 * /files/ - a rewrite to Convex storage that Vercel's CDN keeps (next.config.ts).
 * So it is neither baked into the deployment nor sized by /photo/. Its storage
 * id rides on the photograph's address after a "#" (see lib/content.ts).
 */
export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }) {
  if (!src.startsWith("/media/") && !src.startsWith("/photo/")) return src;
  const [path, storageId] = src.split("#");
  const size = width <= 400 ? "w400" : width <= 800 ? "w800" : "full";
  if (size === "full") {
    const stored = storageId ?? path.match(/^\/photo\/([0-9a-f-]{36})\./)?.[1];
    if (stored && /^[0-9a-f-]{36}$/.test(stored)) return `/files/${stored}`;
  }
  return path.replace(/\.(jpe?g|png|webp)$/i, `.${size}.webp`);
}
