import "server-only";
import { cache } from "react";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../convex/_generated/api";
import { SEED_SETTINGS } from "./seed";
import snapshot from "./snapshot.json";
import baked from "./baked-photos.json";
import type { Media, Project, Spread, StudioLink, StudioSettings, Testimonial } from "./types";
import type { Video } from "./video";
import { CONTENT_AREAS, contentTag, type ContentArea } from "./content-areas";
import { img } from "./media";
import { anchorIds, numbered, type Discipline, type Stage } from "./practice";
import {
  SERVICES_DEFAULTS,
  STUDIO_DEFAULTS,
  type PagePhoto,
  type ServicesPageData,
  type StudioPageData,
} from "./page-defaults";

/**
 * The public site reads from Convex on the server, so pages arrive complete
 * with no client-side loading state. If Convex is not configured yet, or a
 * collection is still empty, the seed set stands in — the site is never blank
 * and never half-rendered.
 */

const CONVEX_URL = process.env.NEXT_PUBLIC_CONVEX_URL;
/**
 * Every read is kept in the data cache until the desk says something changed
 * (app/api/refresh), so ordinary visits cost Convex nothing. Each part of the
 * site has its own tag, so a save refreshes only the part it touched.
 */
const clientFor = (area: ContentArea) =>
  CONVEX_URL
    ? new ConvexHttpClient(CONVEX_URL, {
        fetch: (input, init) =>
          fetch(input, {
            ...init,
            cache: "force-cache",
            next: { revalidate: 60 * 60 * 24, tags: ["content", contentTag(area)] },
          }),
      })
    : null;
const clients = Object.fromEntries(CONTENT_AREAS.map((area) => [area, clientFor(area)])) as Record<
  ContentArea,
  ConvexHttpClient | null
>;

/**
 * The studio's published records as last saved from Convex (scripts/bake-photos.mjs).
 * If Convex cannot be reached, these stand in: the studio's own work, never samples.
 */
type Rows = Record<string, unknown>[];
const SAVED = snapshot as unknown as {
  projects: Rows;
  spreads: Rows;
  testimonials: Rows;
  videos?: Rows;
  settings: Record<string, unknown> | null;
};

/**
 * Photographs prepared as plain files are served from those; any other stored
 * photograph is sized once by /photo/ and cached (see image-loader.ts).
 */
const PREPARED = baked as { uuids: Record<string, string>; shown: string[] };
const SHOWN = new Set(PREPARED.shown);
const prepared = (src: string) => {
  const uuid = src.match(/\/api\/storage\/([0-9a-f-]{36})/)?.[1];
  if (!uuid) return src;
  const id = PREPARED.uuids[uuid];
  return id && SHOWN.has(id) ? `/media/live/${id}.webp` : `/photo/${uuid}.webp`;
};

export const isConvexConfigured = Boolean(CONVEX_URL);

type RemoteMedia = {
  src: string;
  alt: string;
  caption?: string;
  width: number;
  height: number;
  blurDataURL?: string;
  night?: { src: string; width: number; height: number; blurDataURL?: string };
} | null;

const toMedia = (m: RemoteMedia, fallbackAlt = ""): Media | null =>
  m
    ? {
        src: prepared(m.src),
        // A file called 16.jpg leaves its number as the description; that helps nobody.
        alt: /\p{L}/u.test(m.alt) ? m.alt : fallbackAlt,
        caption: m.caption,
        width: m.width,
        height: m.height,
        blurDataURL: m.blurDataURL,
        // The evening version set in the studio desk gives the photograph its lamp switch.
        ...(m.night
          ? {
              night: {
                src: prepared(m.night.src),
                width: m.night.width,
                height: m.night.height,
                blurDataURL: m.night.blurDataURL,
              },
            }
          : {}),
      }
    : null;

async function fromConvex<T>(run: () => Promise<T>, label: string): Promise<T | null> {
  if (!CONVEX_URL) return null;
  try {
    return await run();
  } catch (error) {
    console.warn(`[content] Convex query "${label}" failed, using the saved copy.`, error);
    return null;
  }
}

/* ---- Projects ------------------------------------------------------------ */

/**
 * Every published project, read in parts: one query may read only 4,096
 * records, and the projects' photographs alone take more than that. Each part
 * is cached like any other read. If any part fails, the saved copy stands in
 * whole, never a half list.
 */
async function readProjects(): Promise<Rows> {
  const rows: Rows = [];
  for (let start: number | null = 0, parts = 0; start !== null && parts < 50; parts++) {
    const part = (await clients.projects!.query(api.projects.listPublishedPart, { start })) as {
      projects: Rows;
      next: number | null;
    };
    rows.push(...part.projects);
    start = part.next;
  }
  return rows;
}

async function loadProjects(): Promise<Project[]> {
  const rows = ((await fromConvex(readProjects, "projects.listPublishedPart")) ?? SAVED.projects) as Rows;

  const projects = rows.flatMap((r: Record<string, unknown>): Project[] => {
    const gallery = ((r.gallery ?? []) as RemoteMedia[])
      .map((g, i) => toMedia(g, `${r.title}, photograph ${i + 1}`))
      .filter((m): m is Media => Boolean(m));
    // Without a single photograph a project would leave a hole in every layout,
    // so it stays off the site until it has one.
    const cover = toMedia(r.cover as RemoteMedia, String(r.title)) ?? gallery[0];
    if (!cover) return [];

    return [{
      slug: String(r.slug),
      title: String(r.title),
      reference: String(r.reference),
      year: Number(r.year),
      location: String(r.location),
      typology: r.typology as Project["typology"],
      stage: r.stage as Project["stage"],
      brief: String(r.brief),
      statement: (r.statement ?? []) as string[],
      materials: (r.materials ?? []) as string[],
      facts: (r.facts ?? []) as Project["facts"],
      cover,
      gallery,
      featured: Boolean(r.featured),
      placeholder: Boolean(r.placeholder),
      order: Number(r.order ?? 0),
    } satisfies Project];
  });
  return projects;
}

/** Read once per page, however many parts of the page ask. */
export const getProjects = cache(loadProjects);

export async function getProject(slug: string): Promise<Project | null> {
  const all = await getProjects();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function getFeaturedProjects(limit = 3): Promise<Project[]> {
  const all = await getProjects();
  const featured = all.filter((p) => p.featured);
  return (featured.length ? featured : all).slice(0, limit);
}

/* ---- Testimonials -------------------------------------------------------- */

async function loadTestimonials(): Promise<Testimonial[]> {
  const rows = ((await fromConvex(
    () => clients.testimonials!.query(api.testimonials.listPublished, {}),
    "testimonials.listPublished",
  )) ?? SAVED.testimonials) as Rows;

  return rows.map((r: Record<string, unknown>) => ({
    id: String(r._id),
    quote: String(r.quote),
    author: String(r.author),
    role: String(r.role),
    lang: (r.lang as "en" | "ar" | undefined) ?? "en",
    translation: r.translation ? String(r.translation) : undefined,
    source: r.source ? String(r.source) : undefined,
    date: r.date ? String(r.date) : undefined,
    projectSlug: r.projectSlug ? String(r.projectSlug) : undefined,
  }));
}

export const getTestimonials = cache(loadTestimonials);

/* ---- Monograph spreads --------------------------------------------------- */

async function loadSpreads(): Promise<Spread[]> {
  const rows = ((await fromConvex(() => clients.spreads!.query(api.spreads.listPublished, {}), "spreads.listPublished")) ??
    SAVED.spreads) as Rows;

  return rows
    .map((r: Record<string, unknown>): Spread | null => {
      const media = toMedia(r.media as RemoteMedia, String(r.title));
      if (!media) return null;
      return {
        id: String(r._id),
        folio: Number(r.folio),
        kicker: String(r.kicker),
        title: String(r.title),
        body: String(r.body),
        media,
        mediaB: toMedia(r.mediaB as RemoteMedia, String(r.title)) ?? undefined,
        projectSlug: r.projectSlug ? String(r.projectSlug) : undefined,
      };
    })
    .filter((s): s is Spread => Boolean(s));
}

export const getSpreads = cache(loadSpreads);

/* ---- Films --------------------------------------------------------------- */

async function loadVideos(): Promise<Video[]> {
  const rows = ((await fromConvex(() => clients.videos!.query(api.videos.listPublished, {}), "videos.listPublished")) ??
    SAVED.videos ??
    []) as Rows;
  return rows.map((r) => ({
    id: String(r._id),
    publicId: String(r.publicId),
    title: String(r.title),
    projectSlug: r.projectSlug ? String(r.projectSlug) : undefined,
    duration: Number(r.duration ?? 0),
    width: Number(r.width ?? 0),
    height: Number(r.height ?? 0),
    compressed: Boolean(r.compressed),
    description: r.description ? String(r.description) : undefined,
  }));
}

export const getVideos = cache(loadVideos);

/* ---- Settings ------------------------------------------------------------ */

async function loadSettings(): Promise<StudioSettings> {
  const row = (await fromConvex(() => clients.settings!.query(api.settings.get, {}), "settings.get")) ?? SAVED.settings;
  if (!row) return SEED_SETTINGS;
  const r = row as Record<string, unknown>;
  return {
    name: String(r.name),
    tagline: String(r.tagline),
    intro: String(r.intro),
    email: String(r.email),
    phone: String(r.phone),
    whatsapp: String(r.whatsapp ?? ""),
    address: (r.address ?? []) as string[],
    instagram: String(r.instagram),
    instagramUrl: String(r.instagramUrl),
    mapUrl: String(r.mapUrl ?? ""),
    links: (r.links ?? []) as StudioLink[],
    completedProjects:
      typeof r.completedProjects === "number" && r.completedProjects > 0 ? r.completedProjects : null,
  };
}

export const getSettings = cache(loadSettings);

/* ---- Services and Studio pages -------------------------------------------- */

export interface ServicesContent {
  /** A word between *stars* is set in italics: render with emphasis(). */
  title: string;
  lead: string;
  media: Media;
  disciplines: Discipline[];
  /** The work stages, also on the home page and the Studio page. */
  stages: Stage[];
  questionsTitle: string;
  questions: { q: string; a: string }[];
  closingTitle: string;
  closingText: string;
}

export interface StudioContent {
  title: string;
  /** Empty: the page shows the introduction from Settings. */
  lead: string;
  media: Media;
  principalName: string;
  principalText: string[];
  principalMedia: Media;
  principlesTitle: string;
  principles: { n: string; title: string; body: string }[];
  quote: string;
  quoteMedia: Media;
  closingTitle: string;
}

/** As convex/pages.ts:get sends a photograph: its library copy looked up, or a bundled file. */
type SentPhoto = PagePhoto & { media?: RemoteMedia };
type SentServices = Omit<ServicesPageData, "photo" | "services"> & {
  photo: SentPhoto;
  services: (Omit<ServicesPageData["services"][number], "photo"> & { photo: SentPhoto })[];
};
type SentStudio = Omit<StudioPageData, "photo" | "principalPhoto" | "quotePhoto"> & {
  photo: SentPhoto;
  principalPhoto: SentPhoto;
  quotePhoto: SentPhoto;
};

/** A library photograph that still exists (looked up as media), or a bundled picture. */
const hasPhoto = (photo: SentPhoto) => Boolean(photo.media || photo.file);

/** The photograph a slot shows: the studio's own pick, else the bundled picture, else the slot's default. */
function photoFor(photo: SentPhoto, fallback: PagePhoto): Media {
  const picked = photo.media ? toMedia(photo.media, photo.alt ?? "") : null;
  if (picked) return picked;
  return photo.file ? img(photo.file, photo.alt ?? "") : img(fallback.file!, fallback.alt ?? "");
}

async function loadPages(): Promise<{ services: ServicesContent; studio: StudioContent }> {
  const sent = (await fromConvex(() => clients.pages!.query(api.pages.get, {}), "pages.get")) as {
    services: SentServices | null;
    studio: SentStudio | null;
  } | null;

  const s: SentServices = sent?.services ?? SERVICES_DEFAULTS;
  const header = photoFor(s.photo, SERVICES_DEFAULTS.photo);
  const ids = anchorIds(s.services.map((service) => service.name));
  const services: ServicesContent = {
    title: s.title,
    lead: s.lead,
    media: header,
    disciplines: s.services.map((service, i) => ({
      id: ids[i],
      n: numbered(i),
      name: service.name,
      line: service.line,
      body: service.body,
      includes: service.includes,
      // A service without a photograph of its own shows the page's.
      media: hasPhoto(service.photo) ? photoFor(service.photo, SERVICES_DEFAULTS.photo) : header,
    })),
    stages: s.steps.map((step, i) => ({ n: numbered(i), name: step.name, note: step.note })),
    questionsTitle: s.questionsTitle,
    questions: s.questions,
    closingTitle: s.closingTitle,
    closingText: s.closingText,
  };

  const t: SentStudio = sent?.studio ?? STUDIO_DEFAULTS;
  const studio: StudioContent = {
    title: t.title,
    lead: t.lead,
    media: photoFor(t.photo, STUDIO_DEFAULTS.photo),
    principalName: t.principalName,
    principalText: t.principalText,
    principalMedia: photoFor(t.principalPhoto, STUDIO_DEFAULTS.principalPhoto),
    principlesTitle: t.principlesTitle,
    principles: t.principles.map((principle, i) => ({ n: numbered(i), ...principle })),
    quote: t.quote,
    quoteMedia: photoFor(t.quotePhoto, STUDIO_DEFAULTS.quotePhoto),
    closingTitle: t.closingTitle,
  };

  return { services, studio };
}

/** The Services and Studio pages, as saved from the desk or as the site was built. */
export const getPages = cache(loadPages);
