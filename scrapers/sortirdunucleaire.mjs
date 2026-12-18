// Sortir du nucléaire : page « Pétitions », on garde les pétitions du site (pas de date ni de compteur publics).
import { get, meta, shorten, pool } from "./lib.mjs";
const BASE = "https://www.sortirdunucleaire.org";
const OLD = /Photo-contre-CIGEO|Petitions-865/i;
export async function scrape() {
  const html = await get(`${BASE}/Petitions-865`);
  const slugs = [...new Set([...html.matchAll(/href="((?:P|p)etition-[^"#?]+)"/g)].map((m) => m[1]))].filter((s) => !OLD.test(s));
  slugs.push("petition-hecatombe-invisible");
  const urls = [...new Set(slugs)].map((s) => `${BASE}/${s}`);
  const items = await pool(urls, async (url) => {
    try {
      const page = await get(url);
      const title = meta(page, "og:title").replace(/^Pétition\s*(?:[:\-–]\s*)?/i, "").replace(/^[«"“]\s*|\s*[»"”]$/g, "").replace(/\s*[-|–]\s*Sortir du nucléaire.*$/i, "");
      if (!title) return null;
      const cap = title.charAt(0).toUpperCase() + title.slice(1);
      return { id: `sortir-du-nucleaire:${url.split("/").pop().toLowerCase()}`, org: "sortir-du-nucleaire", title: cap, url, date: null, summary: shorten(meta(page, "og:description") || meta(page, "description") || ""), signatures: null };
    } catch { return null; }
  });
  return items.filter(Boolean);
}
