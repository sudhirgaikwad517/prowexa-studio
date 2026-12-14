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
