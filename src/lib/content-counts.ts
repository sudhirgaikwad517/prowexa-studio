import { useEffect, useState } from "react";
import { apiFetch } from "./http";

export interface PublishedCounts {
  blogs: number;
  testimonials: number;
  caseStudies: number;
}

let pending: Promise<PublishedCounts | null> | null = null;

function loadCounts() {
  if (!pending) {
    pending = apiFetch<PublishedCounts>("/api/content?type=summary").then((r) => (r.success && r.data ? r.data : null));
  }
  return pending;
}

/**
 * Which content sections have published items. Until known (and in prerendered HTML) the sections
 * count as empty, so menus never link to pages that have nothing on them.
 */
export function usePublishedCounts(): PublishedCounts {
  const [counts, setCounts] = useState<PublishedCounts>({ blogs: 0, testimonials: 0, caseStudies: 0 });
  useEffect(() => {
    let alive = true;
    loadCounts().then((c) => alive && c && setCounts(c));
    return () => {
      alive = false;
    };
  }, []);
  return counts;
}

/** Filter nav links to sections that have content. */
export function visibleContentLinks<T extends { to: string }>(links: T[], counts: PublishedCounts): T[] {
  return links.filter((l) => {
    if (l.to === "/blogs") return counts.blogs > 0;
    if (l.to === "/testimonials") return counts.testimonials > 0;
    if (l.to === "/case-studies") return counts.caseStudies > 0;
    return true;
  });
}
