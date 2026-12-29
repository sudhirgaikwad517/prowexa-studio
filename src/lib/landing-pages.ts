// Content of the product and course pages. Only facts confirmed by the company belong here:
// no prices, client names, numbers or features that do not exist.
import type { ArticleFaq } from "./blog-article";

export interface LandingPage {
  path: "/dairy-erp" | "/custom-billing-software" | "/python-fastapi-devops-course";
  kind: "software" | "course";
  /** Short name used in schema, buttons and the enquiry. */
  name: string;
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  h1: string;
  /** Two or three sentences that answer "what is this" on their own. */
  answer: string;
  partsTitle: string;
  parts: { title: string; text: string }[];
  compareTitle: string;
  compare: { head: [string, string, string]; rows: [string, string, string][] };
  stepsTitle: string;
  steps: { title: string; text: string }[];
  forTitle: string;
  forWho: string[];
  faq: ArticleFaq[];
  ctaTitle: string;
  ctaText: string;
}

export const dairyErp: LandingPage = {
  path: "/dairy-erp",
  kind: "software",
  name: "Prowexa Dairy ERP",
  seoTitle: "Dairy ERP Software for Milk Delivery Business | Prowexa",
  seoDescription:
    "One system for your dairy: customer app, central admin panel, delivery boy panel, billing and marketing website. Built by Prowexa Technologies, Pune.",
  eyebrow: "Dairy ERP",
  h1: "Dairy ERP software that runs your whole dairy from one system",
  answer:
    "Prowexa Dairy ERP is software for dairies and milk delivery businesses in India. It brings a customer application, a central admin panel, a delivery boy panel, billing and a marketing website together in one system. It is built by Prowexa Technologies, a software company in Balewadi, Pune.",
  partsTitle: "What is included in the Dairy ERP?",
  parts: [
    { title: "Customer application", text: "Your customers get an application of their own to deal with your dairy, instead of depending on calls and paper slips." },
    { title: "Central admin panel", text: "You and your office team manage the business from one central place." },
    { title: "Delivery boy panel", text: "Delivery staff have their own panel for their daily work, connected to the same system as the office." },
    { title: "Billing", text: "Billing is part of the same system, so it does not need a separate register or a second software." },
    { title: "Marketing website", text: "A website for your dairy brand, so new customers can find you and see what you offer." },
  ],
  compareTitle: "Registers, separate apps or one Dairy ERP?",
  compare: {
    head: ["", "Registers and separate tools", "One Dairy ERP"],
    rows: [
      ["Records", "Spread over notebooks, phones and sheets", "Kept in one system"],
      ["Delivery staff", "Instructions by call or paper", "Their own panel"],
      ["Billing", "Entries copied from one place to another", "Part of the same system"],
      ["Customers", "Call the office for everything", "Have a customer application"],
      ["New customers", "Depend on word of mouth", "Can also find your website"],
    ],
  },
  stepsTitle: "How do we start?",
  steps: [
    { title: "Free demo", text: "Tell us how your dairy works today and see the system." },
    { title: "Your requirements", text: "We note down what your dairy needs, from products and routes to the way you bill." },
    { title: "Setup and training", text: "We prepare the system for your business and show your team how to use it." },
  ],
  forTitle: "Who is it for?",
  forWho: [
    "Dairies that deliver milk and dairy products to homes",
    "Milk delivery businesses that work with delivery staff",
    "Dairy brands that want their own customer application and website",
    "Owners who want to move from registers to software",
  ],
  faq: [
    { question: "What is a dairy ERP?", answer: "A dairy ERP is one software system for the daily work of a dairy business. Prowexa Dairy ERP covers the customer application, central admin panel, delivery boy panel, billing and a marketing website." },
    { question: "How much does dairy ERP software cost?", answer: "The cost depends on the size of your dairy and what you need. Contact Prowexa on WhatsApp for a free demo and a quote for your business." },
    { question: "Do I need separate software for billing or a website?", answer: "No. Billing and a marketing website are both part of Prowexa Dairy ERP." },
    { question: "Can the system be adapted to my dairy?", answer: "Prowexa is a custom software company, so discuss your way of working in the demo. We will tell you clearly what is included and what would be extra work." },
    { question: "Where is Prowexa based?", answer: "Prowexa Technologies Pvt. Ltd. is based in Balewadi, Pune, Maharashtra, and works with businesses across India." },
  ],
  ctaTitle: "See the Dairy ERP for your business",
  ctaText: "Book a free demo on WhatsApp. Tell us how your dairy works today and we will show you the system.",
};

export const billingSoftware: LandingPage = {
  path: "/custom-billing-software",
  kind: "software",
  name: "Custom billing software",
  seoTitle: "Custom Billing Software Development in Pune | Prowexa",
  seoDescription:
    "Billing software built around how your business works: customer records, invoicing and payment tracking in one place. Book a free demo with Prowexa, Pune.",
  eyebrow: "Custom billing software",
  h1: "Custom billing software built around the way you work",
  answer:
    "Prowexa Technologies builds custom billing software for small and medium businesses in India. It keeps customer records, invoicing and payment tracking in one application, and is shaped around your own billing process instead of a fixed template.",
  partsTitle: "What can the billing software do?",
  parts: [
    { title: "Customer records", text: "Every customer and their history in one place, instead of in different files and notebooks." },
    { title: "Invoicing", text: "Create invoices in the same application where your customer details are kept." },
    { title: "Payment tracking", text: "See which payments are pending without checking registers and spreadsheets." },
    { title: "Your own process", text: "Screens and steps follow the way your business bills, because the software is made for you." },
  ],
  compareTitle: "Ready-made or custom billing software?",
  compare: {
    head: ["", "Ready-made software", "Custom software"],
    rows: [
      ["Start", "Usually quick to begin", "Takes time to plan and build"],
      ["Fit", "You adjust to its steps", "It follows your steps"],
      ["Changes", "Depend on the vendor", "Can be planned as your business grows"],
      ["Best when", "Your billing is simple and standard", "Your billing has its own rules, or must connect with other work"],
    ],
  },
  stepsTitle: "How do we build it?",
  steps: [
    { title: "Understand", text: "You show us how you bill today and where time or money is lost." },
    { title: "Plan", text: "We agree on what the software must do, and give you a scope and quote." },
    { title: "Build and hand over", text: "We build it, take your feedback and train your team." },
  ],
  forTitle: "Who is it for?",
  forWho: [
    "Businesses that invoice the same customers regularly",
    "Owners who follow up pending payments from registers or spreadsheets",
    "Businesses whose billing does not fit ready-made software",
    "Dairy businesses that need billing as part of a complete Dairy ERP",
  ],
  faq: [
    { question: "What is custom billing software?", answer: "It is billing software made for one business. Instead of a fixed product for everyone, the invoices, customer records and payment steps follow how that business works." },
    { question: "How much does custom billing software cost?", answer: "It depends on what the software has to do. Share your requirements with Prowexa on WhatsApp and we will give you a scope and quote." },
    { question: "Should I choose ready-made or custom billing software?", answer: "If your billing is simple and standard, ready-made software is usually enough. Custom software makes sense when your billing has its own rules or must work together with other parts of your business." },
    { question: "Do you have billing software for dairies?", answer: "Yes. Billing is part of [Prowexa Dairy ERP](/dairy-erp), together with a customer application, admin panel and delivery boy panel." },
  ],
  ctaTitle: "Discuss your billing software",
  ctaText: "Send us a WhatsApp message with how you bill today. The first demo is free.",
};

export const pythonCourse: LandingPage = {
  path: "/python-fastapi-devops-course",
  kind: "course",
  name: "Python FastAPI & DevOps with Internship",
  seoTitle: "Python FastAPI & DevOps Course + Internship Pune | Prowexa",
  seoDescription:
    "Learn Python, FastAPI, PostgreSQL, Docker, Nginx, CI/CD and Jenkins with practical projects and an internship at Prowexa Technologies, Balewadi, Pune.",
  eyebrow: "Prowexa Academy",
  h1: "Python FastAPI and DevOps course with internship in Pune",
  answer:
    "Prowexa Academy in Balewadi, Pune teaches Python backend development with FastAPI and PostgreSQL, and the DevOps tools used to run it: Docker, Nginx, CI/CD and Jenkins. Training is practical and is followed by an internship at Prowexa Technologies, where you work on projects with our engineering team.",
  partsTitle: "What will you learn?",
  parts: [
    { title: "Python", text: "The language itself, written the way it is used in real backend projects." },
    { title: "FastAPI", text: "Build web APIs that websites and mobile apps can use." },
    { title: "PostgreSQL", text: "Design tables, write queries and connect a database to your API." },
    { title: "Docker", text: "Package an application so that it runs the same on every machine." },
    { title: "Nginx", text: "Put a web server in front of your application and serve it to users." },
    { title: "CI/CD and Jenkins", text: "Test and release your code automatically with a pipeline." },
  ],
  compareTitle: "Backend only, or backend with DevOps?",
  compare: {
    head: ["", "Backend only", "Backend with DevOps"],
    rows: [
      ["You can build", "An API on your own computer", "An API that is live on a server"],
      ["Tools", "Python, FastAPI, PostgreSQL", "The same, plus Docker, Nginx, CI/CD and Jenkins"],
      ["Project to show", "Source code", "Source code and a running application"],
    ],
  },
  stepsTitle: "How does the program work?",
  steps: [
    { title: "Register", text: "Send your details. Our team calls you about batch timing, duration, fees and certificates." },
    { title: "Training with projects", text: "Learn each tool and use it in practical work." },
    { title: "Internship at Prowexa", text: "Work on Prowexa projects alongside our engineering team." },
  ],
  forTitle: "Who can join?",
  forWho: [
    "Students who want practical training and an internship",
    "Fresh graduates preparing for backend or DevOps roles",
    "Developers who know some programming and want to learn deployment",
  ],
  faq: [
    { question: "Is an internship included?", answer: "Yes. Training at Prowexa Academy is followed by an internship at Prowexa Technologies, where you work on projects with the engineering team." },
    { question: "Which tools are covered?", answer: "Python, FastAPI, PostgreSQL, Docker, Nginx, CI/CD and Jenkins." },
    { question: "What are the fees, duration and certificate?", answer: "Register with your phone number and our team will share the current batch, duration, fees and certificate details with you before you decide." },
    { question: "Where is the training held?", answer: "Prowexa Academy is at the Prowexa Technologies office in Balewadi, Pune. Ask our team about the options for your batch." },
    { question: "Do you promise a job after the course?", answer: "No. We teach practical skills and give you project experience through the internship, but nobody can honestly promise a job." },
  ],
  ctaTitle: "Register for training and internship",
  ctaText: "Send your details and our team will contact you with batch, fee and certificate information.",
};
