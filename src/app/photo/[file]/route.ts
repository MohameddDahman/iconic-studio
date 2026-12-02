import { unstable_cache } from "next/cache";

/**
 * A photograph uploaded from the desk but not yet prepared as plain files
 * (scripts/bake-photos.mjs) is sized here instead: /photo/<id>.w400.webp,
 * .w800.webp, .full.webp, or .og.jpg for share previews. Each answer is cached
 * by the CDN for a year, and the stored file is fetched from Convex once into
 * the data cache, so visitors never count against Convex's download allowance
 * and nothing uses Vercel's image resizing.
 *
 * The CDN drops answers that are rarely asked for, and the desk's library asks
 * for hundreds of thumbnails at once. Sizing them all again was most of the
 * account's CPU time, so each result is also kept in the data cache, which
 * outlives both the CDN copy and a new deployment: a size is made once.
 */
const CONVEX = process.env.NEXT_PUBLIC_CONVEX_URL;
const NAME = /^([0-9a-f-]{36})\.(w400\.webp|w800\.webp|full\.webp|og\.jpg)$/;
const YEAR = 60 * 60 * 24 * 365;

const stored = (id: string) =>
  fetch(`${CONVEX}/api/storage/${id}`, { next: { revalidate: YEAR, tags: ["photo-files"] } });

/** The sized photograph as base64: the data cache keeps text. A failed download throws, so it is never kept. */
const sized = unstable_cache(
  async (id: string, size: string) => {
    const upstream = await stored(id);
    if (!upstream.ok) throw new Error(`stored file ${upstream.status}`);
    // Loaded only when there is something to size; a kept answer does not need it.
    const { default: sharp } = await import("sharp");
    const image = sharp(Buffer.from(await upstream.arrayBuffer())).rotate();
    const body =
      size === "w400.webp"
        ? await image.resize({ width: 400, withoutEnlargement: true }).webp({ quality: 62 }).toBuffer()
        : size === "w800.webp"
          ? await image.resize({ width: 800, withoutEnlargement: true }).webp({ quality: 66 }).toBuffer()
          : await image.resize({ width: 1200, height: 630, fit: "cover" }).jpeg({ quality: 80 }).toBuffer();
    return body.toString("base64");
  },
  ["photo-sized"],
  { revalidate: YEAR, tags: ["photo-files"] },
);

const answer = (body: BodyInit, type: string) =>
  new Response(body, {
    headers: { "Content-Type": type, "Cache-Control": `public, max-age=${YEAR}, s-maxage=${YEAR}, immutable` },
  });

export async function GET(_request: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  const match = NAME.exec(file);
  if (!match || !CONVEX) return new Response("Not found", { status: 404 });
  const [, id, size] = match;

  try {
    if (size === "full.webp") {
      // The desk already shrinks an upload to 1920px before sending it, so the
      // full size is the stored file as it is.
      const upstream = await stored(id);
      if (!upstream.ok) return new Response("Not found", { status: 404 });
      return answer(await upstream.arrayBuffer(), upstream.headers.get("content-type") ?? "image/webp");
    }
    const body = Buffer.from(await sized(id, size), "base64");
    return answer(new Uint8Array(body), size === "og.jpg" ? "image/jpeg" : "image/webp");
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
