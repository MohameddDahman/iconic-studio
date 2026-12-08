import { ConvexError, type Infer, type ObjectType } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { pagePhoto, servicesPageFields, studioPageFields } from "./schema";
import { resolveMediaId } from "./media";
import { clean, now, requireStudio } from "./lib";

/*
 * The words and pictures of /services and /studio. Each page is one row, like
 * the settings; until the studio saves one, the site shows the copy it was
 * built with (src/lib/page-defaults.ts), which is also what the desk opens on.
 */

type Photo = Infer<typeof pagePhoto>;

/** A photograph with its library copy looked up, for the public pages. */
async function resolvePhoto(ctx: QueryCtx, photo: Photo) {
  const media = photo.mediaId ? await resolveMediaId(ctx, photo.mediaId) : null;
  return { mediaId: photo.mediaId, file: photo.file, alt: photo.alt, media };
}

const strip = <T extends { _id: unknown; _creationTime: unknown; updatedAt: unknown }>(doc: T) => {
  const { _id, _creationTime, updatedAt, ...rest } = doc;
  void _id;
  void _creationTime;
  void updatedAt;
  return rest;
};

/** Both pages, as the site renders them. Null for a page the studio has not saved yet. */
export const get = query({
  args: {},
  handler: async (ctx) => {
    const [services, studio] = await Promise.all([
      ctx.db.query("servicesPage").first(),
      ctx.db.query("studioPage").first(),
    ]);
    return {
      services: services && {
        ...strip(services),
        photo: await resolvePhoto(ctx, services.photo),
        services: await Promise.all(
          services.services.map(async (service) => ({ ...service, photo: await resolvePhoto(ctx, service.photo) })),
        ),
      },
      studio: studio && {
        ...strip(studio),
        photo: await resolvePhoto(ctx, studio.photo),
        principalPhoto: await resolvePhoto(ctx, studio.principalPhoto),
        quotePhoto: await resolvePhoto(ctx, studio.quotePhoto),
      },
    };
  },
});

/** Every library photograph a page uses. */
function photosOf(services: Doc<"servicesPage"> | null, studio: Doc<"studioPage"> | null) {
  const photos: Photo[] = [
    ...(services ? [services.photo, ...services.services.map((service) => service.photo)] : []),
    ...(studio ? [studio.photo, studio.principalPhoto, studio.quotePhoto] : []),
  ];
  return [...new Set(photos.flatMap((photo) => (photo.mediaId ? [photo.mediaId] : [])))];
}

/** Both pages as saved, with a thumbnail for each library photograph they use. Desk only. */
export const forDesk = query({
  args: {},
  handler: async (ctx) => {
    await requireStudio(ctx);
    const [services, studio] = await Promise.all([
      ctx.db.query("servicesPage").first(),
      ctx.db.query("studioPage").first(),
    ]);
    const thumbs: Record<string, { src: string; alt: string }> = {};
    for (const id of photosOf(services, studio)) {
      const media = await ctx.db.get(id);
      const src = media ? await ctx.storage.getUrl(media.storageId) : null;
      if (media && src) thumbs[id] = { src, alt: media.alt };
    }
    return { services: services && strip(services), studio: studio && strip(studio), thumbs };
  },
});

/** Where each library photograph appears on the two pages, for the library's "used in". */
export async function pageUses(ctx: QueryCtx) {
  const [services, studio] = await Promise.all([
    ctx.db.query("servicesPage").first(),
    ctx.db.query("studioPage").first(),
  ]);
  const uses: { id: Id<"media">; label: string }[] = [];
  const add = (photo: Photo, label: string) => photo.mediaId && uses.push({ id: photo.mediaId, label });
  if (services) {
    add(services.photo, "Services page — header");
    for (const service of services.services) add(service.photo, `Services page — ${service.name}`);
  }
  if (studio) {
    add(studio.photo, "Studio page — header");
    add(studio.principalPhoto, "Studio page — principal");
    add(studio.quotePhoto, "Studio page — samples");
  }
  return uses;
}

/** Before a library photograph is deleted: take it off both pages, which then show their own pictures there. */
export async function dropFromPages(ctx: MutationCtx, id: Id<"media">) {
  const off = (photo: Photo): Photo => (photo.mediaId === id ? {} : photo);
  const services = await ctx.db.query("servicesPage").first();
  if (services && photosOf(services, null).includes(id)) {
    await ctx.db.patch(services._id, {
      photo: off(services.photo),
      services: services.services.map((service) => ({ ...service, photo: off(service.photo) })),
    });
  }
  const studio = await ctx.db.query("studioPage").first();
  if (studio && photosOf(null, studio).includes(id)) {
    await ctx.db.patch(studio._id, {
      photo: off(studio.photo),
      principalPhoto: off(studio.principalPhoto),
      quotePhoto: off(studio.quotePhoto),
    });
  }
}

/* ---- Saving ---------------------------------------------------------------- */

/** A library photograph that still exists, or one of the site's own pictures, or none. */
async function checkPhoto(ctx: MutationCtx, photo: Photo): Promise<Photo> {
  if (photo.mediaId) {
    if (!(await ctx.db.get(photo.mediaId))) {
      throw new ConvexError("One of the photographs was deleted from the library. Choose another and save again.");
    }
    return { mediaId: photo.mediaId };
  }
  const file = photo.file?.trim();
  if (file) {
    if (file.includes("..") || !/^[a-z0-9][\w./-]*\.(jpe?g|png|webp)$/i.test(file)) {
      throw new ConvexError("That picture is not one of the site's own.");
    }
    return { file, alt: clean(photo.alt ?? "", 300) };
  }
  return {};
}

const list = (items: string[], max: number, each: number) =>
  items.map((item) => clean(item, each)).filter(Boolean).slice(0, max);

async function upsert<T extends "servicesPage" | "studioPage">(
  ctx: MutationCtx,
  table: T,
  doc: Omit<Doc<T>, "_id" | "_creationTime">,
) {
  const existing = await ctx.db.query(table).first();
  if (existing) {
    await ctx.db.replace(existing._id, doc as never);
    return existing._id;
  }
  return await ctx.db.insert(table, doc as never);
}

export const saveServices = mutation({
  args: servicesPageFields,
  handler: async (ctx, args: ObjectType<typeof servicesPageFields>) => {
    await requireStudio(ctx);

    const services = [];
    for (const [i, service] of args.services.entries()) {
      const name = clean(service.name, 80);
      const line = clean(service.line, 160);
      const body = clean(service.body, 1200);
      const includes = list(service.includes, 12, 80);
      if (!name && !line && !body && includes.length === 0 && !service.photo.mediaId) continue;
      if (!name) throw new ConvexError(`Service ${i + 1} needs a name.`);
      services.push({ name, line, body, includes, photo: await checkPhoto(ctx, service.photo) });
    }
    if (services.length === 0) throw new ConvexError("Keep at least one service.");
    if (services.length > 16) throw new ConvexError("Sixteen services at most.");

    const steps = [];
    for (const [i, step] of args.steps.entries()) {
      const name = clean(step.name, 80);
      const note = clean(step.note, 600);
      if (!name && !note) continue;
      if (!name) throw new ConvexError(`Step ${i + 1} needs a name.`);
      steps.push({ name, note });
    }
    if (steps.length === 0) throw new ConvexError("Keep at least one step of the process.");
    if (steps.length > 12) throw new ConvexError("Twelve steps at most.");

    const questions = [];
    for (const [i, item] of args.questions.entries()) {
      const q = clean(item.q, 200);
      const a = clean(item.a, 1500);
      if (!q && !a) continue;
      if (!q || !a) throw new ConvexError(`Question ${i + 1} needs both the question and its answer.`);
      questions.push({ q, a });
    }
    if (questions.length > 30) throw new ConvexError("Thirty questions at most.");

    const title = clean(args.title, 120);
    if (!title) throw new ConvexError("The page needs a title.");

    return await upsert(ctx, "servicesPage", {
      title,
      lead: clean(args.lead, 600),
      photo: await checkPhoto(ctx, args.photo),
      services,
      steps,
      questionsTitle: clean(args.questionsTitle, 120),
      questions,
      closingTitle: clean(args.closingTitle, 120),
      closingText: clean(args.closingText, 600),
      updatedAt: now(),
    });
  },
});

export const saveStudio = mutation({
  args: studioPageFields,
  handler: async (ctx, args: ObjectType<typeof studioPageFields>) => {
    await requireStudio(ctx);

    const principles = [];
    for (const [i, principle] of args.principles.entries()) {
      const title = clean(principle.title, 80);
      const body = clean(principle.body, 600);
      if (!title && !body) continue;
      if (!title) throw new ConvexError(`Principle ${i + 1} needs a title.`);
      principles.push({ title, body });
    }
    if (principles.length > 9) throw new ConvexError("Nine principles at most.");

    const title = clean(args.title, 120);
    if (!title) throw new ConvexError("The page needs a title.");
    const principalName = clean(args.principalName, 80);
    if (!principalName) throw new ConvexError("Give the principal's name.");

    return await upsert(ctx, "studioPage", {
      title,
      lead: clean(args.lead, 600),
      photo: await checkPhoto(ctx, args.photo),
      principalName,
      principalText: list(args.principalText, 8, 1500),
      principalPhoto: await checkPhoto(ctx, args.principalPhoto),
      principlesTitle: clean(args.principlesTitle, 120),
      principles,
      quote: clean(args.quote, 200),
      quotePhoto: await checkPhoto(ctx, args.quotePhoto),
      closingTitle: clean(args.closingTitle, 120),
      updatedAt: now(),
    });
  },
});
