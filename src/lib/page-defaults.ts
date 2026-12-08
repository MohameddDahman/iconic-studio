/**
 * The Services and Studio pages as the site was built with them. The site shows
 * these until the studio saves its own from the desk (convex/pages.ts), and the
 * desk opens on them. Plain data, so the desk can import it too.
 *
 * In any title, a word between *stars* is set in italics.
 */

/** A library photograph (mediaId), or one of the pictures bundled with the site (file under /media/). */
export interface PagePhoto {
  mediaId?: string;
  file?: string;
  alt?: string;
}

export interface ServicesPageData {
  title: string;
  lead: string;
  photo: PagePhoto;
  services: { name: string; line: string; body: string; includes: string[]; photo: PagePhoto }[];
  /** The work stages, also shown on the home page and the Studio page. */
  steps: { name: string; note: string }[];
  questionsTitle: string;
  questions: { q: string; a: string }[];
  closingTitle: string;
  closingText: string;
}

export interface StudioPageData {
  title: string;
  /** Empty shows the introduction from Settings. */
  lead: string;
  photo: PagePhoto;
  principalName: string;
  principalText: string[];
  principalPhoto: PagePhoto;
  principlesTitle: string;
  principles: { title: string; body: string }[];
  quote: string;
  quotePhoto: PagePhoto;
  closingTitle: string;
}

export const SERVICES_DEFAULTS: ServicesPageData = {
  title: "Everything *inside* the walls.",
  lead: "One studio for every layer of an interior — the plan, the ceiling and the light, the joinery and the stone, the furniture and the last cushion — and the team that builds it.",
  photo: { file: "stock/detail-16.jpg", alt: "" },
  services: [
    {
      name: "Residential interiors",
      line: "Apartments, villas, duplexes and penthouses.",
      body: "Whole homes, planned around how you actually live in them — layouts, ceilings, lighting, joinery and every finish, through to the last cushion.",
      includes: ["Space planning", "Ceilings & lighting", "Joinery & wardrobes", "Furniture & styling"],
      photo: { file: "client/boho-living-day.jpg", alt: "A family living room with a timber-panelled wall and a bouclé armchair" },
    },
    {
      name: "Workplaces",
      line: "Offices, headquarters and showrooms.",
      body: "Offices that clients remember and teams want to come back to — reception, meeting rooms, open floors and executive suites, with acoustics and services designed in rather than added on.",
      includes: ["Reception & brand walls", "Meeting & focus rooms", "Acoustic design", "Fit-out management"],
      photo: { file: "stock/office-03.jpg", alt: "An executive office with a sculptural desk and curved lounge chairs" },
    },
    {
      name: "Hospitality",
      line: "Restaurants, cafés, lounges and hotels.",
      body: "Rooms that are judged at night and still have to work at noon — lighting scenes, seating plans, bars and back-of-house flow, designed together.",
      includes: ["Concept & identity", "Lighting scenes", "Bars & counters", "Custom furniture"],
      photo: { file: "stock/hospitality-07.jpg", alt: "A dark lounge bar with a timber counter and a round bronze mirror" },
    },
    {
      name: "Retail & clinics",
      line: "Boutiques, showrooms, clinics and spas.",
      body: "Spaces that have to sell or to reassure: display joinery that lights the product from inside, and clinic interiors that feel calm while meeting every hygiene requirement.",
      includes: ["Display joinery", "Customer journey", "Clinical finishes", "Wayfinding"],
      photo: { file: "stock/retail-14.jpg", alt: "A boutique lined with sculptural timber shelving" },
    },
    {
      name: "Kitchens & bathrooms",
      line: "The rooms with the most joints per square metre.",
      body: "Stone set out before a single fitting is chosen, kitchens drawn to the centimetre, and brassware specified to suit — the rooms where detail shows first.",
      includes: ["Stone setting-out", "Kitchen design", "Vanities & showers", "Brassware selection"],
      photo: { file: "client/marble-bath-01.jpg", alt: "A walk-in shower and vanity wrapped in veined onyx with a walnut screen" },
    },
    {
      name: "Lighting & ceilings",
      line: "Gypsum coves, hidden profiles and statement pendants.",
      body: "Most of our rooms are lit from their edges. The ceiling and the lighting layout are designed together, so every light has a reason to be there — and the room works in daylight and after dark.",
      includes: ["Gypsum ceilings & coves", "Lighting layouts", "Decorative pendants", "Scenes & dimming"],
      photo: { file: "client/guest-bath-mirror-night.jpg", alt: "Porcelain petal pendants glowing beside a backlit mirror after dark" },
    },
    {
      name: "Decor & styling",
      line: "Furniture, fabrics, curtains, art and objects.",
      body: "The layer that makes a room feel finished — furniture selected or made to measure, curtains and upholstery, rugs, art and the objects on the shelves.",
      includes: ["Furniture sourcing", "Curtains & upholstery", "Art & accessories", "Final styling"],
      photo: { file: "stock/detail-34.jpg", alt: "Dried flowers in a ceramic vase with late light across the wall" },
    },
    {
      name: "Turnkey execution",
      line: "One team from the empty shell to handover.",
      body: "Our own site team builds what we draw: gypsum, joinery, marble, electrics, paint and installation — scheduled, supervised and snagged by the people who designed it.",
      includes: ["Site supervision", "Gypsum & joinery works", "Marble & tiling", "Snagging & handover"],
      photo: { file: "stock/drafting-05.jpg", alt: "Construction drawings laid out with pens and a scale ruler" },
    },
  ],
  steps: [
    {
      name: "Brief & survey",
      note: "We visit, measure and listen: how you live or work in the space, what the shell allows, and the budget it has to respect.",
    },
    {
      name: "Concept & moodboard",
      note: "Layout options, a material and colour direction, and the lighting idea — the three decisions everything else follows.",
    },
    {
      name: "3D visualisation",
      note: "Photoreal renders of every key room, by daylight and after dark, so you see the finished space before anything is ordered.",
    },
    {
      name: "Technical drawings",
      note: "Plans, ceiling and lighting layouts, elevations and joinery details — complete enough to price once and build right.",
    },
    {
      name: "Selection & procurement",
      note: "Stone, timber, fabrics and fittings, chosen with samples in the room they are going into.",
    },
    {
      name: "Execution & handover",
      note: "Our site team builds, supervises and snags. You receive a finished, cleaned and styled space.",
    },
  ],
  questionsTitle: "Before you *ask.*",
  questions: [
    {
      q: "Do you design only, or build as well?",
      a: "Both. We can deliver the design on its own — drawings, 3D renders and specifications for your contractor — or take the project all the way through execution with our own site team, from the empty shell to the final styling.",
    },
    {
      q: "What kinds of spaces do you work on?",
      a: "Apartments, villas, duplexes and penthouses, as well as offices, restaurants and cafés, hotel lobbies, boutiques and clinics. If it has an interior, we can design it.",
    },
    {
      q: "Will I see the project before anything is built?",
      a: "Yes. Every key room is modelled and rendered, by daylight and after dark, and signed off by you before a single material is ordered.",
    },
    {
      q: "Can you work with furniture I already own?",
      a: "Of course. We survey and measure the pieces you want to keep and design around them, then source or make the rest.",
    },
    {
      q: "I live abroad — can we still work together?",
      a: "Yes. Many clients follow their project remotely: drawings, renders, samples and site progress are shared online, and we attend the site on your behalf.",
    },
    {
      q: "How long does a project take?",
      a: "It depends on the scope. A single room can be designed in weeks; a full home or a commercial fit-out is planned with you as a programme at the first meeting, so you know the timeline before you commit.",
    },
  ],
  closingTitle: "Tell us what you are *planning.*",
  closingText:
    "A single room or a whole building, designed and built by one studio. The projects show what that looks like once it is finished.",
};

export const STUDIO_DEFAULTS: StudioPageData = {
  title: "One studio, from drawing *to handover.*",
  lead: "",
  photo: { file: "stock/drafting-26.jpg", alt: "" },
  principalName: "Eng. Ahmed Fawzy",
  principalText: [
    "Iconic is led by an engineer, and it shows in the drawings. Every project gets a complete set before anything is ordered — plans, ceiling and lighting layouts, elevations and joinery details — and then the same studio builds it.",
    "That is unusual. Most studios hand a set of renders to a contractor and hope. We would rather be the ones who make the shadow gap work on a wall that is not quite straight.",
    "Clients who followed their whole project from abroad are among the ones we are proudest of — their words are further down this page.",
  ],
  principalPhoto: { file: "stock/drafting-00.jpg", alt: "Hands drawing a floor plan with a scale ruler" },
  principlesTitle: "Three things we *never skip.*",
  principles: [
    {
      title: "Drawn before it is built",
      body: "Every decision is made on paper and on screen first — plans, ceiling and lighting layouts, elevations and 3D — so the site builds exactly what you approved.",
    },
    {
      title: "Lit for day and night",
      body: "Key rooms are designed and rendered twice, because a room that works at noon can still fail at nine in the evening.",
    },
    {
      title: "One team, one standard",
      body: "The people who design your space supervise its execution — from the empty shell to the last object on the shelf.",
    },
  ],
  quote: "Samples are chosen in the room they are *going into.*",
  quotePhoto: { file: "stock/material-29.jpg", alt: "A material board with fabric swatches, a book and a glass vase" },
  closingTitle: "The work is the *argument.*",
};
