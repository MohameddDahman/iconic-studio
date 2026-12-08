import type { Metadata } from "next";
import PageHeader from "@/components/site/PageHeader";
import ServicesIndex from "@/components/site/ServicesIndex";
import ProcessSteps from "@/components/site/ProcessSteps";
import CtaLink from "@/components/site/CtaLink";
import SplitHeading from "@/components/motion/SplitHeading";
import { Reveal } from "@/components/motion/Reveal";
import { getPages } from "@/lib/content";
import { emphasis } from "@/lib/emphasis";

// The words and pictures come from the desk's Services screen, kept in the data
// cache and refreshed when it saves (app/api/refresh); this is only a backstop.
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Services",
  description:
    "Interior design, decor and turnkey execution for homes, workplaces, restaurants, hotels, retail and clinics — from the first survey to the final styling.",
};

export default async function ServicesPage() {
  const { services: page } = await getPages();

  return (
    <>
      <PageHeader
        sheet="02"
        eyebrow="Services"
        title={emphasis(page.title)}
        lead={page.lead || undefined}
        media={{ ...page.media, alt: "" }}
      />

      <ServicesIndex items={page.disciplines} />

      <ProcessSteps stages={page.stages} index="(02)" />

      {page.questions.length > 0 && (
        <section data-surface="day" className="bg-surface py-[var(--spacing-bay-lg)] text-on-surface">
          <div className="sheet grid gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-4">
              <p className="eyebrow mb-8 text-accent">(03) Questions</p>
              {page.questionsTitle && (
                <SplitHeading className="inked text-d2 leading-[0.95] tracking-[-0.02em]">
                  {emphasis(page.questionsTitle)}
                </SplitHeading>
              )}
            </div>
            <Reveal className="border-t border-rule lg:col-span-7 lg:col-start-6">
              {page.questions.map(({ q, a }, i) => (
                <details key={`${i}-${q}`} className="group border-b border-rule">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 [&::-webkit-details-marker]:hidden">
                    <span dir="auto" className="inked text-[clamp(1.35rem,1.1rem+0.8vw,1.85rem)] leading-tight">
                      {q}
                    </span>
                    <span
                      aria-hidden="true"
                      className="grid size-10 shrink-0 place-items-center rounded-full border border-rule-strong text-lg transition-transform duration-500 ease-cut group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p dir="auto" className="max-w-2xl pb-8 whitespace-pre-line text-on-surface-muted">
                    {a}
                  </p>
                </details>
              ))}
            </Reveal>
          </div>
        </section>
      )}

      <section data-surface="night" className="cove bg-surface py-[var(--spacing-bay-lg)] text-on-surface">
        <div className="sheet grid gap-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="eyebrow mb-8 text-accent">Next step</p>
            {page.closingTitle && (
              <SplitHeading className="inked text-d2 leading-[0.95] tracking-[-0.02em]">
                {emphasis(page.closingTitle)}
              </SplitHeading>
            )}
          </div>
          <Reveal className="flex flex-col items-start gap-8 lg:col-span-4 lg:col-start-9">
            {page.closingText && <p className="text-on-surface-muted">{page.closingText}</p>}
            <div className="flex flex-wrap gap-3">
              <CtaLink href="/projects">See the work</CtaLink>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
