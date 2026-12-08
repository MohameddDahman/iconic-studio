import type { Metadata } from "next";
import Image from "next/image";
import PageHeader from "@/components/site/PageHeader";
import ProcessSteps from "@/components/site/ProcessSteps";
import CtaLink from "@/components/site/CtaLink";
import SplitHeading from "@/components/motion/SplitHeading";
import { Reveal, RevealImage } from "@/components/motion/Reveal";
import { STUDIO } from "@/lib/routes";
import credits from "@/lib/media-credits.json";
import { getPages, getSettings } from "@/lib/content";
import { emphasis } from "@/lib/emphasis";

// Content is read from the data cache, refreshed when the desk saves (app/api/refresh); this is only a backstop.
export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const { studio } = await getPages();
  return {
    title: "Studio",
    description: `${STUDIO.name} is an interior design and execution studio led by ${studio.principalName}.`,
  };
}

export default async function StudioPage() {
  const [settings, { studio: page, services }] = await Promise.all([getSettings(), getPages()]);
  const drawing = page.principalMedia;
  const board = page.quoteMedia;
  const [opening, ...rest] = page.principalText;
  const photographers = [...new Set(Object.values(credits as Record<string, { photographer: string }>).map((c) => c.photographer))]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  return (
    <>
      <PageHeader
        sheet="04"
        eyebrow="Studio"
        title={emphasis(page.title)}
        lead={page.lead || settings.intro}
        media={{ ...page.media, alt: "" }}
      />

      <section data-surface="day" className="bg-surface py-[var(--spacing-bay-lg)] text-on-surface">
        <div className="sheet grid gap-14 lg:grid-cols-12 lg:gap-10">
          <RevealImage className="relative aspect-[4/5] bg-plaster-2 lg:col-span-5">
            <div className="relative h-full w-full">
              <Image
                src={drawing.src}
                alt={drawing.alt}
                fill
                sizes="(min-width: 1024px) 42vw, 100vw"
                quality={72}
                placeholder={drawing.blurDataURL ? "blur" : "empty"}
                blurDataURL={drawing.blurDataURL}
                className="object-cover"
              />
            </div>
          </RevealImage>

          <div className="flex flex-col justify-center lg:col-span-6 lg:col-start-7">
            <p className="eyebrow mb-8 text-accent">(01) The principal</p>
            <SplitHeading className="inked text-d2 leading-[0.95] tracking-[-0.02em]">{page.principalName}</SplitHeading>
            {page.principalText.length > 0 && (
              <Reveal stagger className="mt-8 flex flex-col gap-5">
                {opening && (
                  <p dir="auto" className="text-lead leading-[1.55]">
                    {opening}
                  </p>
                )}
                {rest.map((paragraph, i) => (
                  <p key={i} dir="auto" className="text-on-surface-muted">
                    {paragraph}
                  </p>
                ))}
              </Reveal>
            )}
          </div>
        </div>
      </section>

      <section data-surface="night" className="bg-surface py-[var(--spacing-bay-lg)] text-on-surface">
        <div className="sheet">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="eyebrow mb-8 text-accent">(02) How we work</p>
              {page.principlesTitle && (
                <SplitHeading className="inked text-d2 leading-[0.95] tracking-[-0.02em]">
                  {emphasis(page.principlesTitle)}
                </SplitHeading>
              )}
            </div>
          </div>
          <Reveal stagger className="mt-16 grid border-t border-l border-rule md:grid-cols-3">
            {page.principles.map((principle) => (
              <div key={principle.n} className="flex flex-col gap-6 border-r border-b border-rule p-8 md:p-10">
                <span className="annotation text-accent">{principle.n}</span>
                <h3 className="inked text-d4 leading-[1.05]">{principle.title}</h3>
                <p className="text-on-surface-muted">{principle.body}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section data-surface="night" className="relative bg-surface text-on-surface">
        <RevealImage className="relative h-[70svh] min-h-[420px]">
          <div className="relative h-full w-full">
            <Image
              src={board.src}
              alt={board.alt}
              fill
              sizes="100vw"
              quality={72}
              placeholder={board.blurDataURL ? "blur" : "empty"}
              blurDataURL={board.blurDataURL}
              className="object-cover"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/20 to-transparent" />
          </div>
        </RevealImage>
        <div className="sheet absolute inset-x-0 bottom-0 pb-12">
          <p className="inked max-w-3xl text-d3 leading-[1.05] text-bone">
            {emphasis(page.quote)}
          </p>
        </div>
      </section>

      <ProcessSteps stages={services.stages} index="(03)" />

      <section data-surface="day" className="bg-surface pb-[var(--spacing-bay)] text-on-surface">
        <div className="sheet flex flex-col gap-10 border-t border-rule pt-12 md:flex-row md:items-end md:justify-between">
          <SplitHeading className="inked max-w-2xl text-d3 leading-[1] tracking-[-0.015em]">
            {emphasis(page.closingTitle)}
          </SplitHeading>
          <div className="flex flex-wrap gap-3">
            <CtaLink href="/projects">See the projects</CtaLink>
          </div>
        </div>

        <div className="sheet mt-16">
          <details className="group border-t border-rule pt-6">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 [&::-webkit-details-marker]:hidden">
              <span className="eyebrow text-on-surface-faint">Image &amp; model credits</span>
              <span aria-hidden="true" className="annotation transition-transform duration-500 group-open:rotate-45">
                +
              </span>
            </summary>
            <div className="mt-6 grid gap-6 text-sm text-on-surface-muted md:grid-cols-2">
              <p>Selected photography courtesy of Unsplash photographers: {photographers.join(", ")}.</p>
              <p>
                Furniture models, textures and lighting in the 3D house are from Poly Haven (CC0). Renders
                of the studio&rsquo;s own projects and the walkthrough films were supplied by the studio.
              </p>
            </div>
          </details>
        </div>
      </section>
    </>
  );
}
