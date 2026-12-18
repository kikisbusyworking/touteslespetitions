// 30 Millions d'Amis : sitemap des pétitions, compteur de signatures lu sur la page.
import { get, meta, shorten, pool, sitemapUrls, ldDate, stripHtml } from "./lib.mjs";
export async function scrape() {
  const rows = (await sitemapUrls("https://www.30millionsdamis.fr/petitions-sitemap.xml", /\/petition\/[^/]+\/?$/)).filter((r) => !/\/petition\/?$/.test(r.url));
  if (!rows.length) throw new Error("Aucune pétition 30 Millions d'Amis");
  const items = await pool(rows, async (r) => {
    try {
      const page = await get(r.url);
      const title = meta(page, "og:title").replace(/\s*[-|–]\s*30 Millions d.Amis.*$/, "");
      if (!title) return null;
      const m = stripHtml(page).match(/(\d[\d  \u202f]*)\s*Signatures/i);
      const sig = m ? parseInt(m[1].replace(/\D/g, ""), 10) : null;
      return { id: `trente-millions:${r.url.split("/").filter(Boolean).pop()}`, org: "trente-millions", title, url: r.url,
        date: ldDate(page) || r.lastmod, summary: shorten((meta(page, "og:description") || "").replace(/^La Fondation 30 Millions d.Amis se bat contre toutes les formes de maltraitance animale\.\s*Signez la pétition\s*:\s*/i, "") || title), signatures: Number.isFinite(sig) ? sig : null };
    } catch { return null; }
  });
  return items.filter(Boolean);
}
