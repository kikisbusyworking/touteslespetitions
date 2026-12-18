// Médecins du Monde : pages /petition/… (sitemap dédié), on ne garde que les récentes.
import { get, meta, shorten, pool, sitemapUrls, ldDate, recent } from "./lib.mjs";
export async function scrape() {
  const rows = recent(await sitemapUrls("https://www.medecinsdumonde.org/petition-sitemap.xml", /\/petition\/[^/]+\/?$/));
  const items = await pool(rows, async (r) => {
    try {
      const page = await get(r.url);
      let title = meta(page, "og:title").replace(/^Pétition\s*:\s*/i, "").replace(/\s*\|\s*Médecins du Monde$/, ""); title = title.charAt(0).toUpperCase() + title.slice(1);
      if (!title) return null;
      return { id: `medecins-du-monde:${r.url.split("/").filter(Boolean).pop()}`, org: "medecins-du-monde", title, url: r.url,
        date: ldDate(page) || r.lastmod, summary: shorten(meta(page, "og:description") || title), signatures: null };
    } catch { return null; }
  });
  return items.filter(Boolean);
}
