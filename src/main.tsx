import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { getRouter } from "./router";
import { initAnalytics } from "./lib/gtag";
import "./styles.css";

initAnalytics();

const router = getRouter();

// Pages are prerendered at build time for search engines (scripts/prerender.js). The router's
// server and client output differ slightly, so instead of hydrating, the app renders fresh and
// replaces the prerendered markup.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
