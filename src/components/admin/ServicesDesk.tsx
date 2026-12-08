"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { SERVICES_DEFAULTS, type PagePhoto, type ServicesPageData } from "@/lib/page-defaults";
import { Btn, DeskHeader, Field, Notice, Panel, inputClass, useLeaveWarning, useRun } from "./ui";
import { ITALICS_HINT, ItemControls, PhotoSlot, moved, usePhotoPicker } from "./PageParts";

/** What the form holds: each service's list of inclusions as typed, one per line. */
type Draft = Omit<ServicesPageData, "services"> & {
  services: (Omit<ServicesPageData["services"][number], "includes"> & { includes: string })[];
};

const draftFrom = (page: ServicesPageData): Draft => ({
  ...page,
  services: page.services.map((service) => ({ ...service, includes: service.includes.join("\n") })),
});

const photoArg = (photo: PagePhoto) =>
  photo.mediaId ? { mediaId: photo.mediaId as Id<"media"> } : photo.file ? { file: photo.file, alt: photo.alt ?? "" } : {};

const BLANK_SERVICE = { name: "", line: "", body: "", includes: "", photo: {} };

export default function ServicesDesk() {
  const data = useQuery(api.pages.forDesk);
  const save = useMutation(api.pages.saveServices);
  const saving = useRun();
  const picker = usePhotoPicker(data?.thumbs);

  const [draft, setDraft] = useState<Draft>(() => draftFrom(SERVICES_DEFAULTS));
  const [initial, setInitial] = useState(() => JSON.stringify(draftFrom(SERVICES_DEFAULTS)));

  // Seed from the saved page once it arrives, never on later live updates,
  // which would overwrite edits in progress.
  const [seeded, setSeeded] = useState(false);
  if (data !== undefined && !seeded) {
    setSeeded(true);
    const next = draftFrom((data.services as ServicesPageData | null) ?? SERVICES_DEFAULTS);
    setDraft(next);
    setInitial(JSON.stringify(next));
  }

  const dirty = JSON.stringify(draft) !== initial;
  useLeaveWarning(dirty);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setService = (i: number, patch: Partial<Draft["services"][number]>) =>
    set("services", draft.services.map((service, k) => (k === i ? { ...service, ...patch } : service)));
  const setStep = (i: number, patch: Partial<Draft["steps"][number]>) =>
    set("steps", draft.steps.map((step, k) => (k === i ? { ...step, ...patch } : step)));
  const setQuestion = (i: number, patch: Partial<Draft["questions"][number]>) =>
    set("questions", draft.questions.map((item, k) => (k === i ? { ...item, ...patch } : item)));

  const header = (
    <DeskHeader
      sheet="X-950"
      title="Services"
      lead="The Services page. The services and the steps of the process also appear on the home page, the steps on the Studio page, and the service names in the footer."
    />
  );

  if (data === undefined) {
    return (
      <>
        {header}
        <p className="annotation text-on-surface-faint">Loading…</p>
      </>
    );
  }

  const headerPreview = picker.preview(draft.photo, picker.preview(SERVICES_DEFAULTS.photo));

  return (
    <>
      {header}

      {data.services === null && (
        <Notice className="mb-6 max-w-3xl">
          This is the page as the site shows it now. Change anything and save; until then, nothing changes on the site.
        </Notice>
      )}

      <form
        className="flex max-w-4xl flex-col gap-8"
        onSubmit={(e) => {
          e.preventDefault();
          void saving.run(async () => {
            await save({
              ...draft,
              photo: photoArg(draft.photo),
              services: draft.services.map((service) => ({
                ...service,
                includes: service.includes.split("\n").map((line) => line.trim()).filter(Boolean),
                photo: photoArg(service.photo),
              })),
            });
            setInitial(JSON.stringify(draft));
          });
        }}
      >
        <Panel className="flex flex-col gap-5">
          <p className="annotation text-accent">The top of the page</p>
          <Field label="Title" hint={ITALICS_HINT}>
            <input className={inputClass} value={draft.title} onChange={(e) => set("title", e.target.value)} />
          </Field>
          <Field label="Introduction" hint="The paragraph under the title.">
            <textarea rows={3} className={inputClass} value={draft.lead} onChange={(e) => set("lead", e.target.value)} />
          </Field>
          <PhotoSlot
            slot="header"
            label="Photograph behind the title"
            hint="Without one from the library, the page keeps its own."
            photo={draft.photo}
            preview={headerPreview}
            picker={picker}
            onChange={(photo) => set("photo", photo)}
          />
        </Panel>

        <section className="flex flex-col gap-4">
          <div>
            <p className="annotation text-accent">Services — {draft.services.length}</p>
            <p className="mt-1.5 text-sm text-on-surface-muted">In the order they appear on the site.</p>
          </div>
          {draft.services.map((service, i) => (
            <Panel key={i} className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="annotation text-on-surface-faint">{String(i + 1).padStart(2, "0")}</p>
                <ItemControls
                  index={i}
                  count={draft.services.length}
                  what={service.name || `service ${i + 1}`}
                  onMove={(from, to) => set("services", moved(draft.services, from, to))}
                  onRemove={(k) => set("services", draft.services.filter((_, n) => n !== k))}
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Name">
                  <input className={inputClass} value={service.name} onChange={(e) => setService(i, { name: e.target.value })} />
                </Field>
                <Field label="One line" hint="Shown in the lists.">
                  <input className={inputClass} value={service.line} onChange={(e) => setService(i, { line: e.target.value })} />
                </Field>
                <Field label="Description" className="sm:col-span-2">
                  <textarea
                    rows={3}
                    className={inputClass}
                    value={service.body}
                    onChange={(e) => setService(i, { body: e.target.value })}
                  />
                </Field>
                <Field label="What it includes" hint="One per line." className="sm:col-span-2">
                  <textarea
                    rows={4}
                    className={inputClass}
                    value={service.includes}
                    onChange={(e) => setService(i, { includes: e.target.value })}
                  />
                </Field>
              </div>
              <PhotoSlot
                slot={`service-${i}`}
                label="Photograph"
                hint="Without one, the service shows the page's photograph."
                photo={service.photo}
                preview={picker.preview(service.photo, headerPreview)}
                picker={picker}
                onChange={(photo) => setService(i, { photo })}
              />
            </Panel>
          ))}
          <div>
            <Btn type="button" onClick={() => set("services", [...draft.services, { ...BLANK_SERVICE }])}>
              Add a service
            </Btn>
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <div>
            <p className="annotation text-accent">How we work — {draft.steps.length} steps</p>
            <p className="mt-1.5 text-sm text-on-surface-muted">
              Also on the home page and the Studio page, numbered in this order.
            </p>
          </div>
          {draft.steps.map((step, i) => (
            <Panel key={i} className="grid gap-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
              <Field label={`Step ${i + 1}`}>
                <input className={inputClass} value={step.name} onChange={(e) => setStep(i, { name: e.target.value })} />
              </Field>
              <Field label="What happens">
                <textarea rows={2} className={inputClass} value={step.note} onChange={(e) => setStep(i, { note: e.target.value })} />
              </Field>
              <div className="sm:col-span-2">
                <ItemControls
                  index={i}
                  count={draft.steps.length}
                  what={step.name || `step ${i + 1}`}
                  onMove={(from, to) => set("steps", moved(draft.steps, from, to))}
                  onRemove={(k) => set("steps", draft.steps.filter((_, n) => n !== k))}
                />
              </div>
            </Panel>
          ))}
          <div>
            <Btn type="button" onClick={() => set("steps", [...draft.steps, { name: "", note: "" }])}>
              Add a step
            </Btn>
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <p className="annotation text-accent">Questions — {draft.questions.length}</p>
          <Panel>
            <Field label="Heading" hint={ITALICS_HINT}>
              <input
                className={inputClass}
                value={draft.questionsTitle}
                onChange={(e) => set("questionsTitle", e.target.value)}
              />
            </Field>
          </Panel>
          {draft.questions.map((item, i) => (
            <Panel key={i} className="flex flex-col gap-4">
              <Field label={`Question ${i + 1}`}>
                <input dir="auto" className={inputClass} value={item.q} onChange={(e) => setQuestion(i, { q: e.target.value })} />
              </Field>
              <Field label="Answer">
                <textarea
                  dir="auto"
                  rows={3}
                  className={inputClass}
                  value={item.a}
                  onChange={(e) => setQuestion(i, { a: e.target.value })}
                />
              </Field>
              <ItemControls
                index={i}
                count={draft.questions.length}
                what={`question ${i + 1}`}
                onMove={(from, to) => set("questions", moved(draft.questions, from, to))}
                onRemove={(k) => set("questions", draft.questions.filter((_, n) => n !== k))}
              />
            </Panel>
          ))}
          <div>
            <Btn type="button" onClick={() => set("questions", [...draft.questions, { q: "", a: "" }])}>
              Add a question
            </Btn>
          </div>
          {draft.questions.length === 0 && (
            <p className="text-sm text-on-surface-faint">With no questions, the page leaves this section out.</p>
          )}
        </section>

        <Panel className="flex flex-col gap-5">
          <p className="annotation text-accent">The end of the page</p>
          <Field label="Heading" hint={ITALICS_HINT}>
            <input className={inputClass} value={draft.closingTitle} onChange={(e) => set("closingTitle", e.target.value)} />
          </Field>
          <Field label="Paragraph" hint="Beside the “See the work” button.">
            <textarea
              rows={3}
              className={inputClass}
              value={draft.closingText}
              onChange={(e) => set("closingText", e.target.value)}
            />
          </Field>
        </Panel>

        {saving.error && <Notice tone="error">{saving.error}</Notice>}

        <div className="sticky bottom-0 z-10 flex items-center gap-4 border-t border-rule bg-surface py-4">
          <Btn type="submit" variant="primary" disabled={saving.busy || !dirty}>
            {saving.busy ? "Saving" : "Save the page"}
          </Btn>
          <p role="status" className="annotation text-on-surface-faint">
            {saving.done && !dirty ? (
              <span className="text-accent">Saved — it shows on the site within a minute</span>
            ) : dirty ? (
              "Unsaved changes"
            ) : null}
          </p>
        </div>
      </form>
    </>
  );
}
