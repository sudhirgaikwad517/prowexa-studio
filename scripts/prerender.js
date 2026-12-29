import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

// Writes dist/<route>/index.html with the page content rendered at build time, so search engines
// and AI crawlers get real HTML. The browser then hydrates it. dist/_shell.html (empty #root) is
// what the server sends for client-only and unknown paths.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, "../dist");
const ssrEntry = path.resolve(__dirname, "../dist-ssr/entry-prerender.js");

const routes = [
  {
    path: "/",
    title: "Prowexa Technologies | Software Development Company in Pune",
    description: "Prowexa Technologies Pvt. Ltd. is a software development company in Pune building custom software, web and mobile apps, AI solutions and ERP/CRM systems.",
    canonical: "https://www.prowexa.com"
  },
  {
    path: "/portfolio",
    title: "Our Portfolio & Case Projects | Prowexa Technologies Pune",
    description: "Explore Prowexa Technologies' portfolio: Wabtic WhatsApp CRM, Billing CRM, Dairy ERP and Hospital CRM built for real businesses.",
    canonical: "https://www.prowexa.com/portfolio"
  },
  {
    path: "/dairy-erp",
    title: "Dairy ERP Software for Milk Delivery Business | Prowexa",
    description: "One system for your dairy: customer app, central admin panel, delivery boy panel, billing and marketing website. Built by Prowexa Technologies, Pune.",
    canonical: "https://www.prowexa.com/dairy-erp"
  },
  {
    path: "/custom-billing-software",
    title: "Custom Billing Software Development in Pune | Prowexa",
    description: "Billing software built around how your business works: customer records, invoicing and payment tracking in one place. Book a free demo with Prowexa, Pune.",
    canonical: "https://www.prowexa.com/custom-billing-software"
  },
  {
    path: "/python-fastapi-devops-course",
    title: "Python FastAPI & DevOps Course + Internship Pune | Prowexa",
    description: "Learn Python, FastAPI, PostgreSQL, Docker, Nginx, CI/CD and Jenkins with practical projects and an internship at Prowexa Technologies, Balewadi, Pune.",
    canonical: "https://www.prowexa.com/python-fastapi-devops-course"
  },
  {
    path: "/case-studies",
    title: "Client Case Studies & Success Stories | Prowexa Technologies",
    description: "See how Prowexa Technologies approaches real business problems with custom software, web and mobile apps, AI and cloud engineering.",
    canonical: "https://www.prowexa.com/case-studies"
  },
  {
    path: "/blogs",
    title: "Blog: Dairy Software, Billing & Tech Careers | Prowexa",
    description: "Practical guides from Prowexa Technologies, Pune: running a dairy or milk delivery business with software, billing systems, and Python and DevOps careers.",
    canonical: "https://www.prowexa.com/blogs"
  },
  {
    path: "/academy",
    title: "Prowexa Academy | Software Courses & Internships in Pune",
    description: "Bridge academia and industry with Prowexa Academy. Practical training in Java Full Stack, MERN Stack, React Native, AI & Data Science in Pune.",
    canonical: "https://www.prowexa.com/academy"
  },
  {
    path: "/testimonials",
    title: "Client Reviews & Student Testimonials | Prowexa Technologies",
    description: "Read genuine reviews and success stories from CTOs, founders, product managers, and academy graduates who worked with Prowexa Technologies.",
    canonical: "https://www.prowexa.com/testimonials"
  },
  {
    path: "/careers",
    title: "Careers & Open Tech Roles | Prowexa Technologies Pune",
    description: "Join Prowexa Technologies. We are hiring Senior Full Stack Engineers, UI/UX Designers, React/Flutter Developers, and AI Engineers in Pune & Remote.",
    canonical: "https://www.prowexa.com/careers"
  },
  {
    path: "/contact",
    title: "Contact Us & Get a Quote | Prowexa Technologies Pune",
    description: "Get in touch with Prowexa Technologies in Balewadi, Pune. Schedule a project consultation for web, mobile app, AI, or enterprise software development.",
    canonical: "https://www.prowexa.com/contact"
  }
];

if (!fs.existsSync(distDir) || !fs.existsSync(ssrEntry)) {
  console.error("Run `vite build` and `vite build --ssr src/entry-prerender.tsx --outDir dist-ssr` first.");
  process.exit(1);
}

const { render } = await import(pathToFileURL(ssrEntry).href);

const templatePath = path.join(distDir, "index.html");
const templateHtml = fs.readFileSync(templatePath, "utf-8");
fs.writeFileSync(path.join(distDir, "_shell.html"), templateHtml, "utf-8");

const attr = (v) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const setTag = (html, pattern, replacement) => {
  if (!pattern.test(html)) throw new Error(`Template tag not found: ${pattern}`);
  return html.replace(pattern, replacement);
};

for (const route of routes) {
  const title = attr(route.title);
  const description = attr(route.description);
  let html = templateHtml;
  html = setTag(html, /<title>.*?<\/title>/, `<title>${title}</title>`);
  html = setTag(html, /<meta name="description" content=".*?" \/>/, `<meta name="description" content="${description}" />`);
  html = setTag(html, /<link rel="canonical" href=".*?" \/>/, `<link rel="canonical" href="${route.canonical}" />`);
  html = setTag(html, /<meta property="og:title" content=".*?" \/>/, `<meta property="og:title" content="${title}" />`);
  html = setTag(html, /<meta property="og:description" content=".*?" \/>/, `<meta property="og:description" content="${description}" />`);
  html = setTag(html, /<meta property="og:url" content=".*?" \/>/, `<meta property="og:url" content="${route.canonical}" />`);
  html = setTag(html, /<meta name="twitter:title" content=".*?" \/>/, `<meta name="twitter:title" content="${title}" />`);
  html = setTag(html, /<meta name="twitter:description" content=".*?" \/>/, `<meta name="twitter:description" content="${description}" />`);
  html = setTag(html, /<meta name="twitter:url" content=".*?" \/>/, `<meta name="twitter:url" content="${route.canonical}" />`);

  const body = await render(route.path);
  html = setTag(html, /<div id="root"><\/div>/, () => `<div id="root">${body}</div>`);

  const outDir = route.path === "/" ? distDir : path.join(distDir, route.path.slice(1));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), html, "utf-8");
  console.log(`Prerendered ${route.path} (${body.length} chars of HTML)`);
}

// Header and footer around an empty slot; the server fills it with a blog post (server/blog-pages.tsx).
const slot = /<main data-blog-slot="[^"]*"[^>]*>[\s\S]*?<\/main>/;
const blogShell = await render("/blogs/template");
if (!slot.test(blogShell)) throw new Error("Blog slot not found in the prerendered blog page");
fs.writeFileSync(
  path.join(distDir, "_blog.html"),
  templateHtml.replace('<div id="root"></div>', () => `<div id="root">${blogShell.replace(slot, "<!--BLOG_SLOT-->")}</div>`),
  "utf-8",
);
if (!/data-blog-list="/.test(fs.readFileSync(path.join(distDir, "blogs/index.html"), "utf-8"))) throw new Error("Blog list slot not found");

console.log("Prerendering complete.");
