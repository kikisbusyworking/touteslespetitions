// UFC-Que Choisir : pétitions listées dans le dossier « Pétitions » (date inconnue).
import { get, meta, shorten, pool } from "./lib.mjs";
export async function scrape() {
  const html = await get("https://www.quechoisir.org/dossier-petitions-t3706/");
  const urls = [...new Set([...html.matchAll(/href="(\/action-ufc-que-choisir-petition-[^"]+)"/g)].map((m) => "https://www.quechoisir.org" + m[1]))];
  const items = await pool(urls, async (url) => {
    try {
      const page = await get(url);
      const title = meta(page, "og:title").replace(/^Pétition\s*-\s*/i, "").replace(/\s*-\s*Action Que Choisir.*$/i, "").replace(/\s+/g, " ").trim();
      if (!title) return null;
      return { id: `quechoisir:${url.split("/").filter(Boolean).pop()}`, org: "quechoisir", title, url, date: null, summary: shorten(meta(page, "og:description") || title), signatures: null };
    } catch { return null; }
  });
  return items.filter(Boolean);
}
