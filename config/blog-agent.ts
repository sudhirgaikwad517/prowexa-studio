// Default settings of the SEO blog agent. Edit here, or change them in Admin -> Blog Agent:
// values saved in the admin panel (table `settings`, key `blog_agent`) win over these defaults.
// Secrets never go here. They are read from the server environment (see .env.example).

export const BLOG_CATEGORIES = ["dairy", "academy", "billing"] as const;
export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export interface ProductConfig {
  label: string;
  /** Page every article of this category links to. */
  page: string;
  /** Who the articles are for. */
  audience: string;
  /** The only things the agent may say about our own product. One fact per line. */
  facts: string;
}

export interface BlogAgentSettings {
  enabled: boolean;
  intervalDays: number;
  /** Earliest hour (India time) at which the scheduled run starts. */
  runHour: number;
  /** "mix" follows the percentages below; a category writes only about that product. */
  focus: "mix" | BlogCategory;
  mix: Record<BlogCategory, number>;
  /** Optional keywords, e.g. copied from Google Trends. One per line. */
  trendingKeywords: string;
  language: "English" | "Hinglish";
  author: string;
  /** Leave empty to never mention our price. */
  publicPrice: string;
  /** Digits only, with country code. */
  whatsappNumber: string;
  /** New runs stop for the month once this much has been spent. */
  monthlyBudgetUsd: number;
  products: Record<BlogCategory, ProductConfig>;
}

export const DEFAULT_BLOG_AGENT_SETTINGS: BlogAgentSettings = {
  enabled: false,
  intervalDays: 2,
  runHour: 9,
  focus: "mix",
  mix: { dairy: 50, academy: 30, billing: 20 },
  trendingKeywords: "",
  language: "English",
  author: "Prowexa Team",
  publicPrice: "",
  whatsappNumber: "917030347209",
  monthlyBudgetUsd: 10,
  products: {
    dairy: {
      label: "Dairy ERP",
      page: "/dairy-erp",
      audience: "Owners of dairies and milk delivery businesses in India",
      facts: [
        "Prowexa Dairy ERP is one system for dairy and milk delivery businesses.",
        "It includes a customer application.",
        "It includes a central admin panel.",
        "It includes a delivery boy panel.",
        "It includes billing.",
        "It includes a website for marketing and brand presence.",
        "All of these parts work together in one system.",
      ].join("\n"),
    },
    academy: {
      label: "Python FastAPI & DevOps course with internship",
      page: "/python-fastapi-devops-course",
      audience: "Students, fresh graduates and early-career developers in India looking for practical training and internships",
      facts: [
        "Prowexa Academy teaches Python with FastAPI, Docker, Nginx, CI/CD, Jenkins and PostgreSQL.",
        "Prowexa Academy is part of Prowexa Technologies, a software company in Balewadi, Pune.",
        "Training is practical, with projects, and is followed by an internship at Prowexa.",
        "Interns work on Prowexa projects alongside the engineering team.",
      ].join("\n"),
    },
    billing: {
      label: "Custom billing software",
      page: "/custom-billing-software",
      audience: "Owners of small and medium businesses in India that bill customers regularly",
      facts: [
        "Prowexa builds custom billing software around how a business already works.",
        "Prowexa's Billing CRM combines customer records, invoicing and payment tracking in one application.",
        "Billing, customer history and pending payments are available in one place.",
      ].join("\n"),
    },
  },
};

/** Hard limits per run; deliberately not editable from the browser. */
export const BLOG_AGENT_LIMITS = {
  maxSearches: 5,
  researchMaxTokens: 10_000,
  writeMaxTokens: 20_000,
  /** The article is not written if research alone already cost more than this. */
  maxResearchCostUsd: 1,
  maxRewritesPerDraft: 8,
} as const;

/** USD per million tokens. An unlisted model is charged at the fallback rate so the budget errs high. */
export const MODEL_PRICES: Record<string, { input: number; output: number; cacheRead: number }> = {
  "claude-sonnet-5-6": { input: 2, output: 10, cacheRead: 0.1 },
  "claude-opus-5-6": { input: 4, output: 20, cacheRead: 0.2 },
};
export const FALLBACK_PRICE = { input: 10, output: 50, cacheRead: 1 };
export const WEB_SEARCH_PRICE_USD = 0.01;
