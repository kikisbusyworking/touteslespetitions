// LPO : articles « signez la pétition » du sitemap des 12 derniers mois.
import { get, meta, shorten, pool, sitemapUrls, recent } from "./lib.mjs";
export async function scrape() {
  const rows = recent(await sitemapUrls("https://www.lpo.fr/sitemap.xml", /(petition|signez)/i)).filter((r) => r.lastmod);
  const items = await pool(rows, async (r) => {
    try {
      const page = await get(r.url);
      const title = meta(page, "og:title").replace(/\s*[|–-]\s*LPO.*$/i, "");
      if (!title || /^signez la pétition ?!?$/i.test(title)) return null; // titre trop vague (sujet non précisé)
      return { id: `lpo:${r.url.split("/").filter(Boolean).pop()}`, org: "lpo", title, url: r.url, date: r.lastmod, summary: shorten(meta(page, "og:description") || title), signatures: null };
    } catch { return null; }
  });
  return items.filter(Boolean);
}
