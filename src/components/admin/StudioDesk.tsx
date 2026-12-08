"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { STUDIO_DEFAULTS, type PagePhoto, type StudioPageData } from "@/lib/page-defaults";
import { Btn, DeskHeader, Field, Notice, Panel, inputClass, useLeaveWarning, useRun } from "./ui";
import { ITALICS_HINT, ItemControls, PhotoSlot, moved, usePhotoPicker } from "./PageParts";

/** What the form holds: the principal's paragraphs as typed, a blank line between each. */
type Draft = Omit<StudioPageData, "principalText"> & { principalText: string };

const draftFrom = (page: StudioPageData): Draft => ({ ...page, principalText: page.principalText.join("\n\n") });

const photoArg = (photo: PagePhoto) =>
  photo.mediaId ? { mediaId: photo.mediaId as Id<"media"> } : photo.file ? { file: photo.file, alt: photo.alt ?? "" } : {};

export default function StudioDesk() {
  const data = useQuery(api.pages.forDesk);
  const settings = useQuery(api.settings.get);
  const save = useMutation(api.pages.saveStudio);
  const saving = useRun();
  const picker = usePhotoPicker(data?.thumbs);

  const [draft, setDraft] = useState<Draft>(() => draftFrom(STUDIO_DEFAULTS));
  const [initial, setInitial] = useState(() => JSON.stringify(draftFrom(STUDIO_DEFAULTS)));

  // Seed from the saved page once it arrives, never on later live updates.
  const [seeded, setSeeded] = useState(false);
  if (data !== undefined && !seeded) {
    setSeeded(true);
    const next = draftFrom((data.studio as StudioPageData | null) ?? STUDIO_DEFAULTS);
    setDraft(next);
    setInitial(JSON.stringify(next));
  }

  const dirty = JSON.stringify(draft) !== initial;
  useLeaveWarning(dirty);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setPrinciple = (i: number, patch: Partial<Draft["principles"][number]>) =>
    set("principles", draft.principles.map((item, k) => (k === i ? { ...item, ...patch } : item)));

  const header = (
    <DeskHeader
      sheet="X-960"
      title="Studio"
      lead="The Studio page. The principal's name also appears in the footer and on the contact page."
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

  return (
    <>
      {header}

      {data.studio === null && (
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
              principalPhoto: photoArg(draft.principalPhoto),
              quotePhoto: photoArg(draft.quotePhoto),
              principalText: draft.principalText
                .split(/\n\s*\n/)
                .map((paragraph) => paragraph.trim())
                .filter(Boolean),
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
          <Field
            label="Introduction"
            hint="The paragraph under the title. Leave it empty to use the introduction from Settings."
          >
            <textarea
              rows={3}
              className={inputClass}
              value={draft.lead}
              placeholder={settings?.intro ?? ""}
              onChange={(e) => set("lead", e.target.value)}
            />
          </Field>
          <PhotoSlot
            slot="header"
            label="Photograph behind the title"
            hint="Without one from the library, the page keeps its own."
            photo={draft.photo}
            preview={picker.preview(draft.photo, picker.preview(STUDIO_DEFAULTS.photo))}
            picker={picker}
            onChange={(photo) => set("photo", photo)}
          />
        </Panel>

        <Panel className="flex flex-col gap-5">
          <p className="annotation text-accent">The principal</p>
          <Field label="Name" hint="Also in the footer and on the contact page.">
            <input
              className={inputClass}
              value={draft.principalName}
              onChange={(e) => set("principalName", e.target.value)}
            />
          </Field>
          <Field label="About the principal" hint="Leave a blank line between paragraphs. The first is set larger.">
            <textarea
              dir="auto"
              rows={9}
              className={inputClass}
              value={draft.principalText}
              onChange={(e) => set("principalText", e.target.value)}
            />
          </Field>
          <PhotoSlot
            slot="principal"
            label="Photograph"
            hint="Without one from the library, the page keeps its own."
            photo={draft.principalPhoto}
            preview={picker.preview(draft.principalPhoto, picker.preview(STUDIO_DEFAULTS.principalPhoto))}
            picker={picker}
            onChange={(photo) => set("principalPhoto", photo)}
          />
        </Panel>

        <section className="flex flex-col gap-4">
          <p className="annotation text-accent">How we work — {draft.principles.length} principles</p>
          <Panel>
            <Field label="Heading" hint={ITALICS_HINT}>
              <input
                className={inputClass}
                value={draft.principlesTitle}
                onChange={(e) => set("principlesTitle", e.target.value)}
              />
            </Field>
          </Panel>
          {draft.principles.map((item, i) => (
            <Panel key={i} className="flex flex-col gap-4">
              <Field label={`Principle ${i + 1}`}>
                <input className={inputClass} value={item.title} onChange={(e) => setPrinciple(i, { title: e.target.value })} />
              </Field>
              <Field label="In a sentence or two">
                <textarea
                  rows={3}
                  className={inputClass}
                  value={item.body}
                  onChange={(e) => setPrinciple(i, { body: e.target.value })}
                />
              </Field>
              <ItemControls
                index={i}
                count={draft.principles.length}
                what={item.title || `principle ${i + 1}`}
                onMove={(from, to) => set("principles", moved(draft.principles, from, to))}
                onRemove={(k) => set("principles", draft.principles.filter((_, n) => n !== k))}
              />
            </Panel>
          ))}
          <div>
            <Btn type="button" onClick={() => set("principles", [...draft.principles, { title: "", body: "" }])}>
              Add a principle
            </Btn>
          </div>
        </section>

        <Panel className="flex flex-col gap-5">
          <p className="annotation text-accent">The wide photograph</p>
          <Field label="The line over it" hint={ITALICS_HINT}>
            <input className={inputClass} value={draft.quote} onChange={(e) => set("quote", e.target.value)} />
          </Field>
          <PhotoSlot
            slot="quote"
            label="Photograph"
            hint="Without one from the library, the page keeps its own."
            photo={draft.quotePhoto}
            preview={picker.preview(draft.quotePhoto, picker.preview(STUDIO_DEFAULTS.quotePhoto))}
            picker={picker}
            onChange={(photo) => set("quotePhoto", photo)}
          />
        </Panel>

        <Panel className="flex flex-col gap-5">
          <p className="annotation text-accent">The end of the page</p>
          <Field label="Heading" hint={`Beside the “See the projects” button. ${ITALICS_HINT}`}>
            <input className={inputClass} value={draft.closingTitle} onChange={(e) => set("closingTitle", e.target.value)} />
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
