// Fondation Brigitte Bardot : pétitions actives listées sur /je-signe-une-petition/ (3-4 pages, date inconnue).
import { get, meta, shorten, pool } from "./lib.mjs";
const BASE = "https://www.fondationbrigittebardot.fr";
export async function scrape() {
  const urls = new Set();
  for (let n = 1; n <= 5; n++) {
    try {
      const html = await get(`${BASE}/je-signe-une-petition/?jsf=jet-engine:listing-petition-active&pagenum=${n}`);
      const found = [...html.matchAll(/fondationbrigittebardot\.fr\/petition\/([a-z0-9-]+)\//g)].map((m) => m[1]).filter((s) => !/^\d+$/.test(s));
      if (!found.length) break;
      found.forEach((s) => urls.add(s));
    } catch { break; }
  }
  const items = await pool([...urls], async (slug) => {
    try {
      const url = `${BASE}/petition/${slug}/`;
      const page = await get(url);
      let title = meta(page, "og:title").replace(/^Pétition\s*:\s*/i, "").replace(/\s+/g, " ").trim();
      if (!title) return null;
      title = title.charAt(0).toUpperCase() + title.slice(1);
      return { id: `fbb:${slug}`, org: "fondation-brigitte-bardot", title, url, date: null, summary: shorten(meta(page, "og:description") || title), signatures: null };
    } catch { return null; }
  });
  return items.filter(Boolean);
}
