import type { Article, BlogCta } from "./blog-article";
import { apiFetch, jsonBody } from "./http";

export interface BlogData {
  id?: string;
  title: string;
  slug: string;
  description: string;
  content: string;
  cover_image?: string;
  author: string;
  is_published?: boolean;
  published_at?: string;
  created_at?: string;
  updated_at?: string | null;
  article?: Article | null;
  cta?: BlogCta | null;
}

/** Data the server embedded in the page it just sent, so the first render needs no request. */
function embedded<T>(id: string): T | null {
  if (typeof document === "undefined") return null;
  try {
    return JSON.parse(document.getElementById(id)?.textContent || "null");
  } catch {
    return null;
  }
}

export const embeddedBlogs = () => embedded<BlogData[]>("blog-list-data");
export function embeddedBlog(slug?: string) {
  const post = embedded<BlogData>("blog-post-data");
  return post && post.slug === slug ? post : null;
}

export async function fetchBlog(slug: string): Promise<BlogData | null> {
  const result = await apiFetch<BlogData>(`/api/content?type=blogs&slug=${encodeURIComponent(slug)}`);
  return result.success && result.data ? result.data : null;
}

/** Anonymous daily counters shown in the admin panel. */
export function trackBlog(slug: string, kind: "view" | "cta") {
  fetch("/api/track", {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: jsonBody({ slug, kind }),
  }).catch(() => {});
}


export async function fetchPublishedBlogs(): Promise<BlogData[]> {
  const result = await apiFetch<BlogData[]>("/api/content?type=blogs");
  return result.data || [];
}

export async function fetchAllBlogsAdmin(): Promise<BlogData[]> {
  const result = await apiFetch<BlogData[]>("/api/admin?resource=blogs");
  return result.data || [];
}

// Submitted articles stay hidden until an admin approves them.
export async function submitBlog(data: Omit<BlogData, "id" | "created_at" | "is_published" | "published_at">) {
  return apiFetch("/api/content?type=blogs", { method: "POST", body: jsonBody(data) });
}

export async function updateBlogStatus(id: string, is_published: boolean) {
  return apiFetch(`/api/admin?resource=blogs&id=${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: jsonBody({ is_published }),
  });
}

export async function deleteBlog(id: string) {
  return apiFetch(`/api/admin?resource=blogs&id=${encodeURIComponent(id)}`, { method: "DELETE" });
}
