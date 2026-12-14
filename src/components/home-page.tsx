import officeTeam from "@/assets/office-team.webp";
import officeWorkspace from "@/assets/office-workspace.webp";
import officeReception from "@/assets/office-reception.webp";
import officeNight from "@/assets/office-night.webp";
import officeCoding from "@/assets/office-coding.webp";
import heroImage from "@/assets/office-coding.webp";
import { SEOHead, defaultOrganizationSchema, defaultLocalBusinessSchema, defaultWebSiteSchema } from "./seo-head";
import { trackWhatsAppClick, trackContactFormSubmit, trackPhoneClick, trackEmailClick } from "@/lib/gtag";
import {
  ArrowRight,
  Lightbulb,
  Rocket,
  TrendingUp,
  Code2,
  Smartphone,
  Cloud,
  Cpu,
  Server,
  Zap,
  Target,
  HandshakeIcon,
  Layers,
  Sparkles,
  GraduationCap,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  Users,
  BriefcaseBusiness,
  ShoppingCart,
  Truck,
  HeartPulse,
  BookOpen,
  Banknote,
  Globe2,
  MonitorSmartphone,
  LifeBuoy,
} from "lucide-react";

import { Link } from "@tanstack/react-router";
import { scrollToSection } from "@/utils/scroll";
import { Footer } from "./footer";
import { PlatformShowcase } from "./platform-showcase";

export function HomePage() {
  return (
    <main id="top">
      <SEOHead
        title="Prowexa Technologies | Software Development Company in Pune"
        description="Prowexa Technologies Pvt. Ltd. is a software development company in Pune building custom software, web and mobile apps, AI solutions and ERP/CRM systems."
        structuredData={[defaultOrganizationSchema, defaultLocalBusinessSchema, defaultWebSiteSchema]}
      />
      <Hero />
      <TechStrip />
      <About />
      <PlatformShowcase />
      <InsideProwexa />
      <MissionVision />
      <Services />
      <WhyUs />
      <Industries />
      <Locations />
      <EdTech />
      <Contact />
      <WhatsAppButton />
      <Footer />
    </main>
  );
}

/* ─────────────────────── WhatsApp Floating Button ─────────────────────── */
function WhatsAppButton() {
  return (
    <a
      href="https://wa.me/917030347209?text=Hi%20Prowexa%2C%20I%20would%20like%20to%20discuss%20a%20project"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      onClick={trackWhatsAppClick}
      className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full shadow-2xl transition-transform hover:scale-110"
      style={{ background: "#25D366" }}
    >
      <svg viewBox="0 0 32 32" className="h-7 w-7 fill-white" xmlns="http://www.w3.org/2000/svg">
        <path d="M16 0C7.163 0 0 7.163 0 16c0 2.824.737 5.478 2.027 7.789L0 32l8.454-2.217A15.94 15.94 0 0016 32c8.837 0 16-7.163 16-16S24.837 0 16 0zm8.066 22.064c-.334.94-1.957 1.797-2.69 1.857-.733.061-1.43.366-4.822-1.004-4.074-1.651-6.677-5.804-6.878-6.07-.2-.267-1.63-2.168-1.63-4.135s1.03-2.934 1.396-3.334c.366-.4.8-.5 1.067-.5l.767.014c.247.01.578-.094.906.693.334.8 1.134 2.767 1.234 2.968.1.2.167.434.033.7-.133.267-.2.434-.4.667-.2.234-.42.523-.6.7-.2.2-.407.416-.175.816.234.4 1.04 1.716 2.234 2.78 1.534 1.366 2.826 1.79 3.226 1.99.4.2.633.167.867-.1.233-.267 1-.1 1.166.3.167.4.167 2.1-.5 2.898z"/>
      </svg>
    </a>
  );
}

/* ─────────────────────── Hero ─────────────────────── */
function Hero() {
  return (
    <section className="relative overflow-hidden min-h-[560px] md:min-h-[calc(86vh-72px)] flex items-center">
      <div className="absolute inset-0">
        <img
          src={heroImage}
          alt="Prowexa engineers collaborating at the Pune office"
          className="h-full w-full object-cover object-[80%_center] md:object-right"
          width={1280}
          height={698}
          loading="eager"
          decoding="async"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[oklch(0.26_0.14_298/0.92)] via-[oklch(0.3_0.15_300/0.6)] to-[oklch(0.3_0.15_300/0.15)]" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 py-12 md:py-16">
        <div className="max-w-3xl animate-fade-up">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs text-white/90 backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-brand-glow" />
            Software development company in Pune
          </div>
          <h1 className="mt-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl text-white">
            Transforming Ideas into<br />
            <span className="text-[oklch(0.82_0.12_305)]">Scalable Digital Solutions</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base md:text-lg text-white/90 leading-relaxed">
            Custom Software Development, AI Solutions, Web Applications, Mobile Apps &amp; Technology Consulting.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3 text-sm">
            {[
              { icon: Lightbulb, label: "Idea → MVP" },
              { icon: Rocket, label: "MVP → Scale" },
              { icon: TrendingUp, label: "Business → Success" },
            ].map((step, i) => (
              <div key={step.label} className="flex items-center gap-3">
                <div className="flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 backdrop-blur">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-brand text-primary-foreground">
                    <step.icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="font-medium text-white">{step.label}</span>
                </div>
                {i < 2 && <ArrowRight className="h-4 w-4 text-white/60" />}
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-4">
            <a
              href="#contact"
              onClick={(event) => {
                event.preventDefault();
                scrollToSection("contact");
              }}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-glow hover:opacity-90 transition"
            >
              Get a Free Consultation <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#contact"
              onClick={(event) => {
                event.preventDefault();
                scrollToSection("contact");
              }}
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur hover:bg-white/20 transition"
            >
              Request a Quote
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-glow">{eyebrow}</span>
      <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">{title}</h2>
      {subtitle && <p className="mt-3 text-base md:text-lg text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

/* ─────────────────────── About ─────────────────────── */
function About() {
  const highlights = [
    {
      icon: HandshakeIcon,
      title: "Client-First Partnership",
      body: "An extension of your team, with transparent communication and clear ownership.",
    },
    {
      icon: Layers,
      title: "Product Engineering",
      body: "SaaS platforms, CRMs, ERPs and digital products built to scale.",
    },
    {
      icon: Target,
      title: "Real Problem Solvers",
      body: "Software designed around the business problem, not just the feature list.",
    },
    {
      icon: LifeBuoy,
      title: "Long-Term Support",
      body: "We stay on after launch to maintain, improve and scale what we build.",
    },
  ];
  return (
    <section id="about" className="py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-6 grid gap-10 lg:grid-cols-2 lg:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-glow">About Prowexa</span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
            A product engineering partner for <span className="text-gradient-brand">growing businesses</span>
          </h2>
          <p className="mt-4 text-muted-foreground md:text-lg leading-relaxed">
            Prowexa Technologies is a Pune-based software company that designs, builds and supports custom software,
            web and mobile apps, AI solutions and industry ERP/CRM systems for clients in India and worldwide.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {highlights.map((h) => (
              <div key={h.title} className="flex gap-3 rounded-2xl border border-border bg-card p-4 shadow-card">
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-gradient-brand text-primary-foreground">
                  <h.icon className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold">{h.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{h.body}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="#services"
              onClick={(event) => {
                event.preventDefault();
                scrollToSection("services");
              }}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow hover:opacity-90 transition"
            >
              Explore Our Services <ArrowRight className="h-4 w-4" />
            </a>
            <Link
              to="/portfolio"
              className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-card px-6 py-3 text-sm font-semibold text-brand hover:bg-brand-soft transition"
            >
              View Our Work
            </Link>
          </div>
        </div>

        <div className="relative">
          <img
            src={officeTeam}
            alt="The Prowexa team at the Pune office"
            width={1280}
            height={698}
            loading="lazy"
            className="aspect-[4/3] w-full rounded-2xl object-cover shadow-card"
          />
          <div className="absolute -bottom-5 left-4 right-4 sm:left-6 sm:right-auto flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-gradient-brand text-primary-foreground">
              <MapPin className="h-4 w-4" />
            </span>
            <div>
              <div className="text-sm font-semibold">Headquartered in Pune, India</div>
              <div className="text-xs text-muted-foreground">Serving clients across India and worldwide</div>
            </div>
          </div>
          <div className="absolute -top-4 right-4 hidden sm:flex items-center gap-2 rounded-full bg-gradient-brand px-4 py-2 text-xs font-semibold text-primary-foreground shadow-glow">
            <Sparkles className="h-3.5 w-3.5" /> SaaS · ERP · CRM · AI
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────── Technology Strip ─────────────────────── */
function TechStrip() {
  const tech = [
    "React",
    "Next.js",
    "Node.js",
    "TypeScript",
    "Flutter",
    "React Native",
    "Java Spring Boot",
    "Python",
    "PostgreSQL",
    "AWS",
    "Docker",
    "WhatsApp Cloud API",
  ];
  return (
    <section aria-label="Technologies we work with" className="border-b border-border bg-card py-5">
      <div className="mx-auto max-w-7xl px-6 flex flex-col gap-3 md:flex-row md:items-center md:gap-8">
        <span className="flex-none text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Technologies we work with
        </span>
        <div className="tech-marquee relative flex-1 overflow-hidden">
          <div className="tech-marquee-track flex w-max gap-3">
            {[...tech, ...tech].map((t, i) => (
              <span
                key={`${t}-${i}`}
                aria-hidden={i >= tech.length}
                className="rounded-full border border-border bg-surface px-4 py-1.5 text-sm font-medium whitespace-nowrap"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────── Inside Prowexa ─────────────────────── */
function InsideProwexa() {
  const images = [
    { src: officeReception, label: "Reception", span: "md:col-span-2 md:row-span-2", w: 1280, h: 748 },
    { src: officeTeam, label: "Team Collaboration", span: "", w: 1280, h: 698 },
    { src: officeWorkspace, label: "Workspace", span: "", w: 882, h: 1106 },
    { src: officeCoding, label: "Engineering", span: "", w: 1280, h: 698 },
    { src: officeNight, label: "Always-on Culture", span: "", w: 1280, h: 698 },
  ];
  return (
    <section className="py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading
          eyebrow="Our space"
          title="Inside Prowexa"
          subtitle="A glimpse of where our ideas, code and culture come to life."
        />
        <div className="mt-8 grid grid-cols-1 md:grid-cols-4 md:auto-rows-[220px] gap-4">
          {images.map((img) => (
            <div
              key={img.label}
              className={`group relative overflow-hidden rounded-3xl border border-border shadow-card hover-lift hover:-translate-y-1 animate-fade-up ${img.span}`}
            >
              <img
                src={img.src}
                alt={`Prowexa office: ${img.label}`}
                width={img.w}
                height={img.h}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />
              <span className="absolute bottom-4 left-4 rounded-full bg-background/70 backdrop-blur px-3 py-1 text-xs font-medium">
                {img.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────── Mission & Vision ─────────────────────── */
function MissionVision() {
  return (
    <section className="py-12 md:py-16 bg-surface">
      <div className="mx-auto max-w-7xl px-6 grid gap-6 md:grid-cols-2">
        {[
          {
            icon: Target,
            tag: "Mission",
            title: "Empower founders to ship",
            body: "To empower businesses and founders by transforming ideas into scalable digital products.",
          },
          {
            icon: Sparkles,
            tag: "Vision",
            title: "A trusted global product partner",
            body: "To become a trusted global product engineering partner known for innovation, quality, and results.",
          },
        ].map((c) => (
          <div
            key={c.tag}
            className="relative overflow-hidden rounded-2xl border border-border bg-gradient-hero p-7 shadow-card hover-lift hover:-translate-y-1 animate-fade-up"
          >
            <div className="absolute -top-20 -right-20 h-60 w-60 rounded-full bg-gradient-brand opacity-20 blur-3xl" />
            <div className="relative">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-brand text-primary-foreground shadow-glow">
                  <c.icon className="h-5 w-5" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-glow">{c.tag}</span>
              </div>
              <h3 className="mt-4 text-2xl font-bold tracking-tight">{c.title}</h3>
              <p className="mt-3 text-muted-foreground leading-relaxed">{c.body}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─────────────────────── Services ─────────────────────── */
function Services() {
  const services = [
    {
      icon: Code2,
      title: "Custom Software Development",
      body: "Tailor-made enterprise-grade software built for your unique business requirements and built to scale.",
      points: ["Business workflow automation", "ERP, CRM & internal tools", "Legacy system modernisation"],
    },
    {
      icon: MonitorSmartphone,
      title: "Web Development",
      body: "High-performance, responsive web applications crafted with modern frameworks and best practices.",
      points: ["Corporate websites & portals", "SaaS web applications", "Dashboards & admin panels"],
    },
    {
      icon: Smartphone,
      title: "Mobile App Development",
      body: "Native and cross-platform mobile apps for iOS and Android with delightful user experiences.",
      points: ["Android & iOS apps", "Flutter & React Native", "App store launch & updates"],
    },
    {
      icon: Cpu,
      title: "AI Solutions",
      body: "AI-powered features, automation, and intelligent workflows that move the needle for your business.",
      points: ["Chatbots & assistants", "Document & data automation", "AI features in existing apps"],
    },
    {
      icon: Cloud,
      title: "Cloud & DevOps",
      body: "Scalable cloud infrastructure, CI/CD pipelines, and DevOps practices for reliable, fast delivery.",
      points: ["Cloud setup & migration", "CI/CD pipelines", "Monitoring & backups"],
    },
    {
      icon: BriefcaseBusiness,
      title: "IT Consulting",
      body: "Strategic technology consulting to help you make the right architectural and business decisions.",
      points: ["Technology roadmap", "Architecture reviews", "Build vs buy decisions"],
    },
  ];
  return (
    <section id="services" className="py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading
          eyebrow="Services"
          title="What We Build"
          subtitle="A full-stack technology partner for software development, AI, cloud and consulting — all under one roof."
        />
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <div
              key={s.title}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card hover-lift hover:-translate-y-1 hover:border-brand animate-fade-up"
            >
              <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-brand opacity-0 blur-3xl group-hover:opacity-30 transition" />
              <div className="relative">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-brand text-primary-foreground shadow-glow">
                  <s.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{s.body}</p>
                <ul className="mt-4 space-y-1.5 border-t border-border pt-4">
                  {s.points.map((point) => (
                    <li key={point} className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 flex-none text-brand-glow" />
                      {point}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/contact"
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:gap-2.5 transition-all"
                >
                  Discuss your project <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────── Why Choose Prowexa ─────────────────────── */
function WhyUs() {
  const items = [
    { icon: Users, text: "Experienced Technology Professionals" },
    { icon: Zap, text: "Agile Development Process" },
    { icon: TrendingUp, text: "Scalable Solutions" },
    { icon: Layers, text: "End-to-End Project Delivery" },
    { icon: LifeBuoy, text: "Dedicated Support" },
    { icon: Globe2, text: "Industry Expertise" },
  ];
  return (
    <section className="py-12 md:py-16 bg-surface">
      <div className="mx-auto max-w-7xl px-6 grid gap-12 lg:grid-cols-2 lg:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-glow">Why choose us</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">
            A technology partner built for <span className="text-gradient-brand">growth &amp; scale</span>
          </h2>
          <p className="mt-4 text-muted-foreground text-lg">
            We blend deep technical expertise with agile delivery so you can build faster, scale smarter and achieve
            your business goals with confidence.
          </p>
          <a
            href="#contact"
            onClick={(event) => {
              event.preventDefault();
              scrollToSection("contact");
            }}
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-brand px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-glow hover:opacity-90 transition"
          >
            Get a Free Consultation <ArrowRight className="h-4 w-4" />
          </a>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((item) => (
            <div
              key={item.text}
              className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-card hover-lift hover:-translate-y-1 animate-fade-up"
            >
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-gradient-brand text-primary-foreground shadow-glow">
                <item.icon className="h-4 w-4" />
              </span>
              <span className="font-medium text-sm">{item.text}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────── Industries ─────────────────────── */
function Industries() {
  const industries = [
    { icon: Banknote, name: "Banking & Finance", desc: "Secure fintech platforms and financial software." },
    { icon: HeartPulse, name: "Healthcare", desc: "Digital health solutions and patient management systems." },
    { icon: BookOpen, name: "Education", desc: "EdTech platforms and learning management systems." },
    { icon: ShoppingCart, name: "Retail & E-commerce", desc: "Scalable storefronts and commerce automation." },
    { icon: Truck, name: "Logistics", desc: "Fleet management and supply chain software." },
    { icon: Rocket, name: "Startups", desc: "MVP development and growth engineering for startups." },
  ];
  return (
    <section id="industries" className="py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading
          eyebrow="Industries"
          title="Industries We Serve"
          subtitle="We build technology solutions across diverse sectors — from regulated industries to high-growth startups."
        />
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {industries.map((ind) => (
            <div
              key={ind.name}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card hover-lift hover:-translate-y-1 hover:border-brand animate-fade-up"
            >
              <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-brand opacity-0 blur-3xl group-hover:opacity-30 transition" />
              <div className="relative flex items-start gap-4">
                <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-gradient-brand text-primary-foreground shadow-glow">
                  <ind.icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-lg font-semibold">{ind.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{ind.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────── Locations We Serve ─────────────────────── */
function Locations() {
  const regions = [
    {
      icon: MapPin,
      name: "India",
      desc: "Serving businesses across India's leading technology hubs.",
      places: ["Pune", "Hyderabad", "Bengaluru"],
    },
    {
      icon: Globe2,
      name: "Global",
      desc: "Remote-first engagements for international businesses and startups.",
      places: ["USA", "UAE", "Germany", "UK", "& other countries worldwide"],
    },
  ];
  return (
    <section id="locations" className="py-12 md:py-16 bg-surface">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading
          eyebrow="Locations"
          title="Where We Serve"
          subtitle="We deliver software development services to clients across India and around the globe."
        />
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {regions.map((region) => (
            <div
              key={region.name}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card hover-lift hover:-translate-y-1 hover:border-brand animate-fade-up"
            >
              <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-brand opacity-0 blur-3xl group-hover:opacity-30 transition" />
              <div className="relative">
                <div className="flex items-center gap-4">
                  <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-gradient-brand text-primary-foreground shadow-glow">
                    <region.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold">{region.name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{region.desc}</p>
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  {region.places.map((place) => (
                    <span
                      key={place}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/60 px-4 py-1.5 text-sm font-medium"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-brand-glow" />
                      {place}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────── EdTech / Academy ─────────────────────── */
function EdTech() {
  const programs = [
    "Java Full Stack",
    "Python + AI",
    "Data Analytics",
    "Live Project Internship",
    "Corporate Training",
  ];
  return (
    <section id="academy" className="py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="relative overflow-hidden rounded-[2rem] border border-border bg-gradient-hero p-10 md:p-14 shadow-card animate-fade-up">
          <div className="absolute -top-32 -left-20 h-80 w-80 rounded-full bg-gradient-brand opacity-20 blur-3xl" />
          <div className="relative grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-4 py-1.5 text-xs text-muted-foreground backdrop-blur">
                <GraduationCap className="h-3.5 w-3.5 text-brand-glow" />
                Prowexa Academy
              </span>
              <h2 className="mt-5 text-3xl font-bold tracking-tight md:text-4xl">Education &amp; Training</h2>
              <p className="mt-4 text-muted-foreground text-lg">
                Practical programs where students learn on real Prowexa projects and grow into our engineering team.
              </p>
              <a
                href="#contact"
                onClick={(event) => {
                  event.preventDefault();
                  scrollToSection("contact");
                }}
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-gradient-brand px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow hover:opacity-90 transition"
              >
                Explore Programs <ArrowRight className="h-4 w-4" />
              </a>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {programs.map((t) => (
                <div key={t} className="flex items-center gap-3 rounded-2xl border border-border bg-card/80 backdrop-blur p-4">
                  <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-gradient-brand text-primary-foreground shadow-glow">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <span className="font-medium text-sm">{t}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────── Contact ─────────────────────── */
function Contact() {
  return (
    <section id="contact" className="py-12 md:py-16 bg-surface">
      <div className="mx-auto max-w-5xl px-6">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-hero p-8 md:p-12 shadow-glow text-center animate-fade-up">
          <div className="absolute -top-32 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-gradient-brand opacity-30 blur-3xl" />
          <div className="relative">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
              Let's Build Your Next Digital Product
            </h2>
            <p className="mt-4 text-muted-foreground text-lg">
              Tell us about your vision. We'll help you turn it into a world-class digital product.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                { icon: Mail, label: "Email", value: "info@prowexa.com", href: "mailto:info@prowexa.com" },
                { icon: Phone, label: "Phone", value: "+91 70303 47209", href: "tel:+917030347209" },
                {
                  icon: MapPin,
                  label: "Office",
                  value: "Balewadi, Pune",
                  href: "https://www.google.com/maps/search/?api=1&query=Prowexa+Technologies+Balewadi+Pune",
                },
              ].map((c) => (
                <a
                  key={c.label}
                  href={c.href}
                  {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="group rounded-2xl border border-border bg-card/80 backdrop-blur p-5 hover:border-brand transition"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-brand text-primary-foreground shadow-glow mx-auto">
                    <c.icon className="h-4 w-4" />
                  </span>
                  <div className="mt-3 text-xs uppercase tracking-wider text-muted-foreground">{c.label}</div>
                  <div className="mt-1 font-semibold">{c.value}</div>
                </a>
              ))}
            </div>
            <Link
              to="/contact"
              className="mt-10 inline-flex items-center gap-2 rounded-full bg-gradient-brand px-8 py-3.5 text-sm font-semibold text-primary-foreground shadow-glow hover:opacity-90 transition"
            >
              Start a Conversation <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
