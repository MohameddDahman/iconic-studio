import { revalidateTag } from "next/cache";
import { isStudioRequest } from "@/lib/studio-auth";
import { contentTag, isContentArea } from "@/lib/content-areas";

/**
 * Called by the desk after a change is saved. The public pages read Convex
 * once and keep the answer; this tells them to read it again, so a change shows
 * straight away while ordinary visits cost Convex nothing. Only a signed-in
 * studio account may ask. The desk names the parts it changed; a request that
 * names none (from a desk opened before this) refreshes everything.
 */
export async function POST(request: Request) {
  if (!(await isStudioRequest(request))) return Response.json({ ok: false }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { areas?: unknown } | null;
  const areas = Array.isArray(body?.areas) ? body.areas.filter(isContentArea) : [];

  if (areas.length === 0) revalidateTag("content", { expire: 0 });
  else for (const area of new Set(areas)) revalidateTag(contentTag(area), { expire: 0 });

  return Response.json({ ok: true, refreshed: areas.length ? areas : ["everything"] });
}
