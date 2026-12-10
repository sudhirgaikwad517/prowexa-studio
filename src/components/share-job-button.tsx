import { useState } from "react";
import { toast } from "sonner";
import { Check, Copy, Facebook, Linkedin, Mail, MessageCircle, Share2, Twitter } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function jobShareUrl(jobId: string) {
  const origin = typeof window !== "undefined" ? window.location.origin : "https://www.prowexa.com";
  return `${origin}/careers?job=${encodeURIComponent(jobId)}`;
}

interface ShareJobButtonProps {
  job: { id: string; title: string; location: string };
  className?: string;
  compact?: boolean;
}

/** Lets visitors pass an opening on to a friend: native share sheet on phones, links elsewhere. */
export function ShareJobButton({ job, className = "", compact = false }: ShareJobButtonProps) {
  const [copied, setCopied] = useState(false);
  const url = jobShareUrl(job.id);
  const text = `Prowexa Technologies is hiring: ${job.title} (${job.location}). Know someone who fits? Apply here:`;
  const enc = encodeURIComponent;

  const targets = [
    { label: "WhatsApp", icon: MessageCircle, href: `https://wa.me/?text=${enc(`${text} ${url}`)}`, tone: "text-emerald-600" },
    { label: "LinkedIn", icon: Linkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`, tone: "text-sky-700" },
    { label: "Facebook", icon: Facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`, tone: "text-blue-600" },
    { label: "X (Twitter)", icon: Twitter, href: `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}`, tone: "text-foreground" },
    {
      label: "Email",
      icon: Mail,
      href: `mailto:?subject=${enc(`Job opening: ${job.title} at Prowexa Technologies`)}&body=${enc(`Hi,\n\nI came across this opening and thought of you:\n\n${job.title} (${job.location})\n${url}\n`)}`,
      tone: "text-brand",
    },
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copied. Paste it anywhere to share.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  async function onTriggerClick(e: React.MouseEvent) {
    // Phones: open the system share sheet (WhatsApp, Instagram, Telegram...) directly.
    if (typeof navigator !== "undefined" && navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      e.preventDefault();
      try {
        await navigator.share({ title: `${job.title} at Prowexa Technologies`, text, url });
      } catch {
        /* user closed the share sheet */
      }
    }
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={onTriggerClick}
          aria-label={`Share the ${job.title} opening`}
          className={
            className ||
            "inline-flex items-center justify-center gap-1.5 rounded-full border border-border px-6 py-3 text-sm font-semibold transition hover:border-brand"
          }
        >
          <Share2 className="h-4 w-4" />
          {!compact && "Share"}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-60 p-2">
        <p className="px-2 pb-2 pt-1 text-xs text-muted-foreground">Not for you? Share it with someone who fits.</p>
        {targets.map((t) => (
          <a
            key={t.label}
            href={t.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm font-medium transition hover:bg-surface"
          >
            <t.icon className={`h-4 w-4 ${t.tone}`} /> {t.label}
          </a>
        ))}
        <button
          type="button"
          onClick={copy}
          className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-sm font-medium transition hover:bg-surface"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4 text-muted-foreground" />}
          {copied ? "Copied" : "Copy link"}
        </button>
      </PopoverContent>
    </Popover>
  );
}
