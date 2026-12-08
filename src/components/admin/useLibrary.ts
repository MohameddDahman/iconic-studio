"use client";

import { useEffect } from "react";
import { usePaginatedQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { MediaRow } from "./MediaLibrary";

/** Photographs per page: at most four reads each, well under Convex's 4,096 a query. */
const PAGE = 700;

/**
 * The whole photograph library, newest first, read a page at a time — the
 * library is too large for one query. Undefined until the first page arrives,
 * then it fills in as the rest load. Pass false to read nothing.
 */
export function useLibrary(enabled = true): MediaRow[] | undefined {
  const { results, status, loadMore } = usePaginatedQuery(api.media.listPage, enabled ? {} : "skip", {
    initialNumItems: PAGE,
  });
  useEffect(() => {
    if (status === "CanLoadMore") loadMore(PAGE);
  }, [status, loadMore]);
  if (!enabled || status === "LoadingFirstPage") return undefined;
  return results as MediaRow[];
}
