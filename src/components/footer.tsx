import type { MouseEvent, ReactNode } from "react";
import { usePublishedCounts, visibleContentLinks } from "@/lib/content-counts";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Award, BadgeCheck, Clock, Facebook, Instagram, Linkedin, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import logo from "@/assets/prowexa-logo.webp";
import { scrollToSection } from "@/utils/scroll";

const MAPS_URL = "https://www.google.com/maps/search/?api=1&query=Prowexa+Technologies+Balewadi+Pune";
const WHATSAPP_URL = "https://wa.me/917030347209?text=Hi%20Prowexa%2C%20I%20would%20like%20to%20discuss%20a%20project";

export const SOCIAL_LINKS = [
  { label: "LinkedIn", href: "https://www.linkedin.com/company/prowexa-technologies/", icon: Linkedin },
  { label: "Instagram", href: "https://www.instagram.com/prowexa_technologies/", icon: Instagram },
  { label: "Facebook", href: "https://www.facebook.com/profile.php?id=61597387650104", icon: Facebook },
  { label: "Clutch", href: "https://clutch.co/profile/prowexa-technologies-private", icon: Award },
];

const services = [
  "Custom Software Development",
  "Web Development",
  "Mobile App Development",
  "AI Solutions",
  "Cloud & DevOps",
  "IT Consulting",
];

const products = [
  { label: "Dairy ERP", to: "/dairy-erp" as const },
  { label: "Custom Billing Software", to: "/custom-billing-software" as const },
  { label: "Wabtic WhatsApp CRM", to: "/portfolio" as const },
  { label: "Hospital CRM", to: "/portfolio" as const },
];

const industries = ["Banking & Finance", "Healthcare", "Education", "Retail & E-commerce", "Logistics", "Startups"];

const companyLinks = [
  { label: "Portfolio", to: "/portfolio" as const },
  { label: "Case Studies", to: "/case-studies" as const },
  { label: "Testimonials", to: "/testimonials" as const },
  { label: "Blogs", to: "/blogs" as const },
  { label: "Academy", to: "/academy" as const },
  { label: "Python & DevOps Course", to: "/python-fastapi-devops-course" as const },
  { label: "Careers", to: "/careers" as const },
  { label: "Contact Us", to: "/contact" as const },
];

const linkClass = "hover:text-ink-foreground transition-colors";

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-foreground">{title}</h4>
      <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">{children}</ul>
    </div>
  );
}

/** Link to a section of the home page that also works from other pages. */
function SectionLink({ target, children }: { target: string; children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();

  function onClick(event: MouseEvent) {
    event.preventDefault();
    if (location.pathname === "/") return scrollToSection(target);
    navigate({ to: "/" }).then(() => setTimeout(() => scrollToSection(target), 150));
  }

  return (
    <a href={`/#${target}`} onClick={onClick} className={linkClass}>
      {children}
    </a>
  );
}

export function Footer() {
  const counts = usePublishedCounts();
  return (
    <footer className="bg-ink text-ink-foreground">
      <div className="h-1 bg-gradient-brand" />

      {/* Call to action */}
      <div className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-2xl font-bold tracking-tight">Have a project in mind?</h3>
            <p className="mt-2 text-sm text-ink-muted">
              Tell us what you want to build and our team will get back to you.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-90"
            >
              Get a Free Consultation <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm font-semibold transition hover:bg-white/10"
            >
              <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>

      {/* Link columns */}
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-6 py-14 lg:grid-cols-12">
        <div className="col-span-2 lg:col-span-4">
          <img src={logo} alt="Prowexa Technologies" width={132} height={52} className="h-11 w-auto" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-muted">
            Prowexa Technologies Pvt. Ltd. is a Pune-based software company building custom software, web and
            mobile apps, AI solutions and ERP/CRM systems for businesses in India and worldwide.
          </p>
          <ul className="mt-6 space-y-3 text-sm text-ink-muted">
            <li className="flex gap-3">
              <MapPin className="mt-0.5 h-4 w-4 flex-none text-brand" />
              <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className={`${linkClass} leading-relaxed`}>
                Survey No. 44, H. No. 8/1 (P), Plot A, Opp. Bhartiya Vidyapeeth School, Balewadi, Pune,
                Maharashtra 411045
              </a>
            </li>
            <li className="flex gap-3">
              <Phone className="mt-0.5 h-4 w-4 flex-none text-brand" />
              <a href="tel:+917030347209" className={linkClass}>
                +91 70303 47209
              </a>
            </li>
            <li className="flex gap-3">
              <Mail className="mt-0.5 h-4 w-4 flex-none text-brand" />
              <a href="mailto:info@prowexa.com" className={linkClass}>
                info@prowexa.com
              </a>
            </li>
            <li className="flex gap-3">
              <Clock className="mt-0.5 h-4 w-4 flex-none text-brand" />
              <span>Mon – Fri, 10:00 AM – 7:00 PM IST</span>
            </li>
          </ul>
          <div className="mt-6 flex gap-3">
            {SOCIAL_LINKS.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Prowexa Technologies on ${s.label}`}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-ink-muted transition hover:border-transparent hover:bg-gradient-brand hover:text-primary-foreground"
              >
                <s.icon className="h-4 w-4" />
              </a>
            ))}
          </div>
          {/* Verified business identifiers */}
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="https://clutch.co/profile/prowexa-technologies-private"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 rounded-xl border border-white/15 px-3.5 py-2 transition hover:border-brand"
            >
              <Award className="h-5 w-5 flex-none text-brand" />
              <span className="leading-tight">
                <span className="block text-[10px] uppercase tracking-wider text-ink-muted">Reviewed on</span>
                <span className="block text-sm font-semibold text-ink-foreground">Clutch</span>
              </span>
            </a>
            <div
              className="inline-flex items-center gap-2.5 rounded-xl border border-white/15 px-3.5 py-2"
              title="Dun & Bradstreet D-U-N-S Number: PROWEXA TECHNOLOGIES PRIVATE LIMITED"
            >
              <BadgeCheck className="h-5 w-5 flex-none text-brand" />
              <span className="leading-tight">
                <span className="block text-[10px] uppercase tracking-wider text-ink-muted">D&amp;B D-U-N-S® Registered</span>
                <span className="block text-sm font-semibold tabular-nums text-ink-foreground">771963934</span>
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3">
          <Column title="Services">
            {services.map((s) => (
              <li key={s}>
                <SectionLink target="services">{s}</SectionLink>
              </li>
            ))}
          </Column>
        </div>

        <div className="lg:col-span-2">
          <Column title="Company">
            <li>
              <SectionLink target="about">About Us</SectionLink>
            </li>
            {visibleContentLinks(companyLinks, counts).map((l) => (
              <li key={l.to}>
                <Link to={l.to} className={linkClass}>
                  {l.label}
                </Link>
              </li>
            ))}
          </Column>
        </div>

        <div className="col-span-2 grid grid-cols-2 gap-x-6 lg:col-span-3 lg:block lg:space-y-10">
          <Column title="Products">
            {products.map((p) => (
              <li key={p.label}>
                <Link to={p.to} className={linkClass}>
                  {p.label}
                </Link>
              </li>
            ))}
          </Column>
          <Column title="Industries">
            {industries.map((i) => (
              <li key={i}>
                <SectionLink target="industries">{i}</SectionLink>
              </li>
            ))}
          </Column>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-6 text-xs text-ink-muted md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Prowexa Technologies Pvt. Ltd. All rights reserved. · D-U-N-S® 771963934</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {SOCIAL_LINKS.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {s.label}
              </a>
            ))}
            <span>Made with care in Pune, India</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
