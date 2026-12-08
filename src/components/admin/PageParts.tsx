"use client";

import { useCallback, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import type { PagePhoto } from "@/lib/page-defaults";
import MediaLibrary, { type MediaRow } from "./MediaLibrary";
import { Btn, Thumb } from "./ui";

/*
 * The pieces the Services and Studio screens share: a photograph slot that
 * opens the library under itself, and the controls for a list of items.
 */

export type Preview = { src: string; alt: string } | null;

/**
 * Which slot has the library open, and what the photographs picked here look
 * like. The library is read only while a slot has it open: it is the largest
 * thing the desk reads.
 */
export function usePhotoPicker(saved: Record<string, { src: string; alt: string }> | undefined) {
  const [open, setOpen] = useState<string | null>(null);
  const [picked, setPicked] = useState<Record<string, { src: string; alt: string }>>({});
  const library = useQuery(api.media.list, open ? {} : "skip") as MediaRow[] | undefined;

  const remember = useCallback(
    (id: string) => {
      const row = library?.find((photo) => photo._id === id);
      if (row) setPicked((all) => ({ ...all, [id]: { src: row.src, alt: row.alt } }));
    },
    [library],
  );

  /** What a slot shows: its library photograph, its bundled picture, or the fallback. */
  const preview = (photo: PagePhoto, fallback: Preview = null): Preview => {
    if (photo.mediaId) return picked[photo.mediaId] ?? saved?.[photo.mediaId] ?? null;
    if (photo.file) return { src: `/media/${photo.file}`, alt: photo.alt ?? "" };
    return fallback;
  };

  return { open, setOpen, remember, preview };
}

export function PhotoSlot({
  slot,
  label,
  hint,
  photo,
  preview,
  picker,
  onChange,
}: {
  slot: string;
  label: string;
  /** What shows when no library photograph is chosen. */
  hint?: string;
  photo: PagePhoto;
  preview: Preview;
  picker: ReturnType<typeof usePhotoPicker>;
  onChange: (photo: PagePhoto) => void;
}) {
  const open = picker.open === slot;
  return (
    <div className="flex flex-col gap-3">
      <p className="annotation text-on-surface-faint">{label}</p>
      <Thumb src={preview?.src} alt={preview?.alt} className="w-56 max-w-full" sizes="224px" />
      {hint && <p className="max-w-sm text-xs text-on-surface-faint">{hint}</p>}
      <div className="flex flex-wrap gap-2">
        <Btn type="button" onClick={() => picker.setOpen(open ? null : slot)}>
          {open ? "Close the library" : photo.mediaId ? "Change" : "Choose from the library"}
        </Btn>
        {photo.mediaId && (
          <Btn type="button" variant="danger" onClick={() => onChange({})}>
            Remove
          </Btn>
        )}
      </div>
      {open && (
        <div className="border-t border-rule pt-5">
          <MediaLibrary
            mode="select"
            selected={photo.mediaId ? [photo.mediaId as Id<"media">] : []}
            onToggle={(id) => {
              picker.remember(id);
              onChange(photo.mediaId === id ? {} : { mediaId: id });
              picker.setOpen(null);
            }}
          />
        </div>
      )}
    </div>
  );
}

/** Up, down and remove, for one item of a list. */
export function ItemControls({
  index,
  count,
  what,
  onMove,
  onRemove,
}: {
  index: number;
  count: number;
  what: string;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <Btn type="button" aria-label={`Move ${what} up`} disabled={index === 0} onClick={() => onMove(index, index - 1)}>
        ↑
      </Btn>
      <Btn
        type="button"
        aria-label={`Move ${what} down`}
        disabled={index === count - 1}
        onClick={() => onMove(index, index + 1)}
      >
        ↓
      </Btn>
      <Btn type="button" variant="danger" onClick={() => onRemove(index)}>
        Remove
      </Btn>
    </div>
  );
}

/** A list with one item moved. */
export const moved = <T,>(items: T[], from: number, to: number) => {
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

export const ITALICS_HINT = "Put a word between *stars* to set it in italics, like Everything *inside* the walls.";
