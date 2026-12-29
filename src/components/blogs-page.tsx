import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { SiteHeader } from "./site-header";
import { Footer } from "./footer";
import { SEOHead } from "./seo-head";
import { SubmitBlogModal } from "./submit-blog-modal";
import { embeddedBlogs, fetchPublishedBlogs, type BlogData } from "@/lib/blogs";
import { toast } from "sonner";
import {
  FileText,
  Plus,
  Calendar,
  User,
  ArrowRight,
  BookOpen,
  Share2,
} from "lucide-react";

export function BlogsPage() {
  const [blogs, setBlogs] = useState<BlogData[]>(() => embeddedBlogs() || []);
  const [isBlogModalOpen, setIsBlogModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBlogs();
  }, []);

  async function loadBlogs() {
    const data = await fetchPublishedBlogs();
    setBlogs(data);
    setLoading(false);
  }

  async function handleShare(e: React.MouseEvent, blog: BlogData) {
    e.preventDefault();
    e.stopPropagation();
    const shareUrl = `${window.location.origin}/blogs/${blog.slug}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: blog.title,
          text: blog.description,
          url: shareUrl,
        });
        return;
      } catch (err) {
        // User cancelled native share sheet
      }
    }

    if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl);
      toast.success(`Blog link for "${blog.title}" copied to clipboard!`);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEOHead
        title="Blog: Dairy Software, Billing & Tech Careers | Prowexa"
        description="Practical guides from Prowexa Technologies, Pune: running a dairy or milk delivery business with software, billing systems, and Python and DevOps careers."
        canonicalPath="/blogs"
      />
      <SiteHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative py-16 md:py-20 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/10 via-transparent to-transparent opacity-50" />
          <div className="relative z-10 mx-auto max-w-7xl px-6 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/10 px-4 py-1.5 text-xs text-brand backdrop-blur-sm animate-fade-up">
              <FileText className="h-3.5 w-3.5" />
              Technical Blog & Community Articles
            </div>
            <h1 className="mt-8 text-4xl font-bold tracking-tight md:text-5xl animate-fade-up">
              Prowexa <span className="text-gradient-purple">Blogs & Insights</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground leading-relaxed animate-fade-up">
              Practical guides on running a dairy or milk delivery business with software, choosing billing systems, and building a career in Python and DevOps.
            </p>

            <div className="mt-8 flex justify-center gap-4">
              <button
                onClick={() => setIsBlogModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-8 py-3.5 text-sm font-semibold text-primary-foreground shadow-glow hover:opacity-90 transition animate-fade-up"
              >
                <Plus className="h-4 w-4" />
                Write & Submit a Blog Post
              </button>
            </div>
          </div>
        </section>

        {/* Blogs Grid */}
        <section className="py-12 md:py-16 bg-surface/30">
          <div className="mx-auto max-w-7xl px-6">
            {!loading && blogs.length === 0 && (
              <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-border p-10 text-center">
                <h2 className="text-xl font-bold">Articles are on the way</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Our engineers are writing the first posts. Have something to share? Submit a post above.
                </p>
              </div>
            )}
            <div data-blog-list="" className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {blogs.map((b) => (
                <div
                  key={b.id || b.slug}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-8 shadow-card hover:border-purple-500/40 transition-all duration-300 animate-fade-up text-left"
                >
                  <Link to="/blogs/$slug" params={{ slug: b.slug }} className="block flex-1">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
                      <span className="flex items-center gap-1.5 text-brand font-semibold">
                        <User className="h-3.5 w-3.5" />
                        {b.author}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(b.published_at || b.created_at || Date.now()).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>

                    <h2 className="text-xl font-bold tracking-tight group-hover:text-brand transition-colors">
                      {b.title}
                    </h2>

                    <p className="mt-3 text-sm text-muted-foreground leading-relaxed line-clamp-3">
                      {b.description}
                    </p>
                  </Link>

                  <div className="mt-8 border-t border-border pt-6 flex items-center justify-between">
                    <Link
                      to="/blogs/$slug"
                      params={{ slug: b.slug }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand group-hover:underline"
                    >
                      Read Full Article <ArrowRight className="h-3.5 w-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={(e) => handleShare(e, b)}
                      className="relative z-10 p-2 text-muted-foreground hover:text-brand transition rounded-lg hover:bg-surface"
                      title="Share Article"
                    >
                      <Share2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SubmitBlogModal
        isOpen={isBlogModalOpen}
        onClose={() => setIsBlogModalOpen(false)}
        onSuccess={loadBlogs}
      />

      <Footer />
    </div>
  );
}
