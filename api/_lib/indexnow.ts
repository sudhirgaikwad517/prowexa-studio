import crypto from "crypto";
import { query } from "./db.js";

const SITE = "https://www.prowexa.com";
export const indexNowEnabled = () => process.env.INDEXNOW_ENABLED === "true";

/** The IndexNow key is public by design: search engines read it from /<key>.txt to confirm ownership. */
export async function indexNowKey(): Promise<string> {
  const [row] = await query<{ value: string }>(
    `INSERT INTO settings (key, value) VALUES ('indexnow_key', $1)
     ON CONFLICT (key) DO UPDATE SET key = EXCLUDED.key RETURNING value`,
    [JSON.stringify(crypto.randomBytes(16).toString("hex"))],
  );
  return row.value;
}

/** Tells Bing and other IndexNow engines about new or changed pages. Never throws. */
export async function notifySearchEngines(paths: string[]) {
  if (!indexNowEnabled()) return;
  try {
    const key = await indexNowKey();
    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${key}.txt`, urlList: paths.map((p) => SITE + p) }),
      signal: AbortSignal.timeout(10_000),
    });
    console.log(`[indexnow] ${response.status} for ${paths.join(", ")}`);
  } catch (err: any) {
    console.warn("[indexnow] failed:", err?.message);
  }
}
