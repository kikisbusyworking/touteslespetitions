// L214 : la page « Pétitions à signer » liste les liens ; chaque page donne titre, résumé et date (balises meta).
import { get, meta, stripHtml, shorten, pool } from "./lib.mjs";

const LIST = "https://www.l214.com/agir/petitions-protection-animale/";

export async function scrape() {
  const html = await get(LIST);
  const block = (html.match(/toujours en cours[\s\S]*?<ul>([\s\S]*?)<\/ul>/) || [])[1];
  if (!block) throw new Error("Liste L214 introuvable : le format a probablement changé");
  const links = [...block.matchAll(/<a href="([^"]+)">([\s\S]*?)<\/a>/g)].map((m) => ({ url: m[1].split("#")[0], label: stripHtml(m[2]) }));
  const seen = new Set();
  const uniq = links.filter((l) => /^https:\/\/www\.l214\.com\//.test(l.url) && !seen.has(l.url) && seen.add(l.url));
  if (!uniq.length) throw new Error("Aucune pétition L214 trouvée");
  const items = await pool(uniq, async (l) => {
    try {
      const page = await get(l.url);
      const date = (meta(page, "article:published_time") || "").slice(0, 10);
      return {
        id: `l214:${l.url.replace(/^https:\/\/www\.l214\.com\//, "").replace(/\/$/, "").replace(/\//g, "-")}`,
        org: "l214",
        title: l.label,
        url: l.url,
        date: date || new Date().toISOString().slice(0, 10),
        summary: shorten(meta(page, "og:description") || meta(page, "description") || l.label),
        signatures: null,
      };
    } catch { return null; }
  });
  return items.filter(Boolean);
}
