import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

export const typology = v.union(
  v.literal("Apartment"),
  v.literal("Villa"),
  v.literal("Duplex"),
  v.literal("Penthouse"),
  v.literal("Chalet"),
  v.literal("Office"),
  v.literal("Hospitality"),
  v.literal("Retail"),
  v.literal("Healthcare"),
  v.literal("Commercial"),
  v.literal("Mosque"),
);

/** Iconic designs and executes, so a project's stage is real information. */
export const projectStage = v.union(
  v.literal("Built"),
  v.literal("On site"),
  v.literal("Design stage"),
);

/**
 * A photograph on the Services or Studio page: one from the library, or one of
 * the pictures bundled with the site (the file under public/media/), which is
 * what each slot shows until the studio picks its own.
 */
export const pagePhoto = v.object({
  mediaId: v.optional(v.id("media")),
  file: v.optional(v.string()),
  alt: v.optional(v.string()),
});

/** The Services page, and the work stages it shares with the home page and the Studio page. */
export const servicesPageFields = {
  title: v.string(),
  lead: v.string(),
  photo: pagePhoto,
  services: v.array(
    v.object({
      name: v.string(),
      line: v.string(),
      body: v.string(),
      includes: v.array(v.string()),
      photo: pagePhoto,
    }),
  ),
  steps: v.array(v.object({ name: v.string(), note: v.string() })),
  questionsTitle: v.string(),
  questions: v.array(v.object({ q: v.string(), a: v.string() })),
  closingTitle: v.string(),
  closingText: v.string(),
};

/** The Studio page. An empty lead shows the introduction from Settings. */
export const studioPageFields = {
  title: v.string(),
  lead: v.string(),
  photo: pagePhoto,
  principalName: v.string(),
  principalText: v.array(v.string()),
  principalPhoto: pagePhoto,
  principlesTitle: v.string(),
  principles: v.array(v.object({ title: v.string(), body: v.string() })),
  quote: v.string(),
  quotePhoto: pagePhoto,
  closingTitle: v.string(),
};

export default defineSchema({
  ...authTables,

  /** Every uploaded file, with the intrinsic size the site needs to reserve space. */
  media: defineTable({
    storageId: v.id("_storage"),
    alt: v.string(),
    caption: v.optional(v.string()),
    width: v.number(),
    height: v.number(),
    blurDataURL: v.optional(v.string()),
    bytes: v.optional(v.number()),
    contentType: v.optional(v.string()),
    /**
     * The same view rendered after dark. Wherever the photograph appears, the
     * site adds a lamp switch that reveals this one.
     */
    nightId: v.optional(v.id("media")),
    createdAt: v.number(),
  })
    .index("by_created", ["createdAt"])
    // Deleting a photograph finds the ones it was the evening version of without reading the library.
    .index("by_night", ["nightId"]),

  projects: defineTable({
    slug: v.string(),
    title: v.string(),
    reference: v.string(),
    year: v.number(),
    location: v.string(),
    typology,
    stage: projectStage,
    brief: v.string(),
    statement: v.array(v.string()),
    materials: v.array(v.string()),
    facts: v.array(v.object({ label: v.string(), value: v.string() })),
    coverId: v.optional(v.id("media")),
    galleryIds: v.array(v.id("media")),
    featured: v.boolean(),
    published: v.boolean(),
    /** Built from stock photography to show a project type — replace or remove before launch. */
    placeholder: v.optional(v.boolean()),
    order: v.number(),
    updatedAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_order", ["order"])
    .index("by_published_order", ["published", "order"]),

  testimonials: defineTable({
    quote: v.string(),
    author: v.string(),
    role: v.string(),
    /** Arabic reviews are shown as written, with a translation beneath. */
    lang: v.optional(v.union(v.literal("en"), v.literal("ar"))),
    translation: v.optional(v.string()),
    source: v.optional(v.string()),
    date: v.optional(v.string()),
    projectSlug: v.optional(v.string()),
    published: v.boolean(),
    order: v.number(),
  }).index("by_published_order", ["published", "order"]),

  /** Spreads in the bound volume at /monograph. */
  spreads: defineTable({
    folio: v.number(),
    kicker: v.string(),
    title: v.string(),
    body: v.string(),
    mediaId: v.optional(v.id("media")),
    mediaBId: v.optional(v.id("media")),
    projectSlug: v.optional(v.string()),
    published: v.boolean(),
    order: v.number(),
  }).index("by_published_order", ["published", "order"]),

  /**
   * Short films. The files live on Cloudinary (folder iconic/videos), which makes
   * the web copy and the poster when a clip is uploaded; only the id is kept here.
   */
  videos: defineTable({
    publicId: v.string(),
    title: v.string(),
    /** The project the film belongs to, shown on its case study too. */
    projectSlug: v.optional(v.string()),
    duration: v.number(),
    width: v.number(),
    height: v.number(),
    bytes: v.number(),
    /** Compressed in the browser before upload, so the stored file is the web copy. */
    compressed: v.optional(v.boolean()),
    /** What the film shows, in the studio's words — Arabic or English. */
    description: v.optional(v.string()),
    published: v.boolean(),
    order: v.number(),
    createdAt: v.number(),
  })
    .index("by_order", ["order"])
    .index("by_published_order", ["published", "order"]),

  /** Singleton — there is only ever one row, fetched with .first(). */
  settings: defineTable({
    name: v.string(),
    tagline: v.string(),
    intro: v.string(),
    email: v.string(),
    phone: v.string(),
    address: v.array(v.string()),
    instagram: v.string(),
    instagramUrl: v.string(),
    whatsapp: v.optional(v.string()),
    mapUrl: v.optional(v.string()),
    links: v.optional(v.array(v.object({ label: v.string(), url: v.string() }))),
    /** Every project the studio has finished, shown on the home page — published or not. */
    completedProjects: v.optional(v.number()),
  }),

  /** Singletons, like the settings: the words and pictures of /services and /studio. Until saved, the site shows its own. */
  servicesPage: defineTable({ ...servicesPageFields, updatedAt: v.number() }),
  studioPage: defineTable({ ...studioPageFields, updatedAt: v.number() }),
});
