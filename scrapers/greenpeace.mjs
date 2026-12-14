// Greenpeace France : pas de liste officielle des pétitions. On prend les pages « petition-… » du sitemap,
// et on ne garde celles modifiées depuis moins de 12 mois (les autres sont probablement closes).
import { get, meta, shorten, pool } from "./lib.mjs";

const MAX_AGE_DAYS = 365;

export async function scrape() {
  const xml = await get("https://www.greenpeace.fr/page-sitemap.xml");
  const rows = [...xml.matchAll(/<loc>(https:\/\/www\.greenpeace\.fr\/petition-[^<\/]+\/)<\/loc>\s*<lastmod>([^<]*)<\/lastmod>/g)]
    .map((m) => ({ url: m[1], lastmod: m[2].slice(0, 10) }));
  if (!rows.length) throw new Error("Aucune page petition- dans le sitemap Greenpeace");
  const limit = new Date(Date.now() - MAX_AGE_DAYS * 864e5).toISOString().slice(0, 10);
  const recent = rows.filter((r) => r.lastmod >= limit);
  const items = await pool(recent, async (r) => {
    try {
      const page = await get(r.url);
      const title = meta(page, "og:title").replace(/\s*[-–|]\s*Greenpeace France$/, "");
      if (!title) return null;
      return {
        id: `greenpeace:${r.url.split("/").filter(Boolean).pop()}`,
        org: "greenpeace",
        title,
        url: r.url,
        date: r.lastmod,
        summary: shorten(meta(page, "og:description") || title),
        signatures: null,
      };
    } catch { return null; }
  });
  return items.filter(Boolean);
}
