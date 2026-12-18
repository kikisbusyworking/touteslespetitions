// WWF France : pages /petition/… du sitemap, date = publication.
import { get, meta, shorten, pool, sitemapUrls } from "./lib.mjs";
export async function scrape() {
  const rows = await sitemapUrls("https://www.wwf.fr/sitemap.xml", /wwf\.fr\/petition\/[^/]+$/);
  if (!rows.length) throw new Error("Aucune pétition WWF dans le sitemap");
  const items = await pool(rows, async (r) => {
    try {
      const page = await get(r.url);
      const title = meta(page, "og:title").replace(/\s*[|–-]\s*WWF.*$/, "");
      if (!title) return null;
      return { id: `wwf:${r.url.split("/").pop()}`, org: "wwf", title, url: r.url,
        date: (meta(page, "article:published_time") || r.lastmod).slice(0, 10),
        summary: shorten(meta(page, "og:description") || meta(page, "description") || title), signatures: null };
    } catch { return null; }
  });
  return items.filter(Boolean);
}
