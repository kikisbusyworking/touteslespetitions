// foodwatch France : page « Signez nos pétitions » (liens /fr/sinformer/…/petition-…). Pas de date ni de compteur publics.
import { get, meta, shorten, pool } from "./lib.mjs";
const BASE = "https://www.foodwatch.org";
export async function scrape() {
  const html = await get(`${BASE}/fr/agir/signez-nos-petitions`);
  const urls = [...new Set([...html.matchAll(/href="(\/fr\/sinformer\/[^"]*\/petition-[^"]+)"/g)].map((m) => BASE + m[1]))];
  if (!urls.length) throw new Error("Aucune pétition foodwatch");
  const items = await pool(urls, async (url) => {
    try {
      const page = await get(url);
      const title = meta(page, "og:title").replace(/\s*\|\s*foodwatch.*$/i, "");
      if (!title) return null;
      return { id: `foodwatch:${url.split("/").pop()}`, org: "foodwatch", title, url, date: null, summary: shorten(meta(page, "og:description") || title), signatures: null };
    } catch { return null; }
  });
  return items.filter(Boolean);
}
