// Amnesty France : flux RSS WordPress (titres, dates, résumés) + page liste (soutiens, date de fin).
import { get, stripHtml, shorten, decode, meta, pool } from "./lib.mjs";

const BASE = "https://www.amnesty.fr/petitions";
const norm = (u) => u.replace(/^http:/, "https:").replace(/\/?$/, "/");

async function feedPages() {
  const items = [];
  for (let page = 1; page <= 10; page++) {
    let xml;
    try { xml = await get(`${BASE}/feed/?paged=${page}`); } catch { break; }
    const blocks = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
    if (!blocks.length) break;
    for (const b of blocks) {
      const g = (t) => (b.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`)) || [])[1] || "";
      const url = norm(stripHtml(g("link")));
      if (!/\/petitions\/[^/]+\/$/.test(url) || /\/page\/\d+\/$/.test(url)) continue;
      const desc = g("description").replace(/^<!\[CDATA\[|\]\]>$/g, "").replace(/<p>The post[\s\S]*$/, "");
      items.push({ url, title: stripHtml(g("title")), date: new Date(stripHtml(g("pubDate"))).toISOString().slice(0, 10), summary: stripHtml(desc).replace(/\s*\[…\]$/, "…") });
    }
  }
  return items;
}

async function listing() {
  const info = {};
  for (let page = 1; page <= 10; page++) {
    let html;
    try { html = await get(page === 1 ? `${BASE}/` : `${BASE}/page/${page}/`); } catch { break; }
    const cards = html.split('class="petition-content"').slice(1);
    if (!cards.length) break;
    for (const c of cards) {
      const url = (c.match(/class="as-h5" href="([^"]+)"/) || [])[1];
      if (!url) continue;
      const sup = (c.match(/([\d  \s]+)\s*soutiens/) || [])[1];
      const end = (c.match(/Jusqu(?:&#039;|')au (\d\d)\.(\d\d)\.(\d{4})/) || []);
      const kind = (c.match(/chip-label">([^<]*)</) || [])[1] || "";
      info[norm(url)] = {
        kind: decode(kind).trim(),
        signatures: sup ? parseInt(sup.replace(/\D/g, ""), 10) : null,
        endDate: end[3] ? `${end[3]}-${end[2]}-${end[1]}` : null,
      };
    }
  }
  return info;
}

export async function scrape() {
  const [items, info] = await Promise.all([feedPages(), listing()]);
  if (!items.length) throw new Error("Flux Amnesty vide : le format a probablement changé");
  const today = new Date().toISOString().slice(0, 10);
  const seen = new Set();
  const kept = items
    // Les pétitions terminées ne sont plus listées sur la page : on ne garde que celles encore affichées.
    // Les « actions de soutien » (adhésion, dons…) ne sont pas des pétitions.
    .filter((p) => info[p.url] && !/soutien/i.test(info[p.url].kind) && !(info[p.url].endDate && info[p.url].endDate < today))
    .filter((p) => !seen.has(p.url) && seen.add(p.url));
  // Le résumé du flux est souvent un texte générique : on préfère la description de la page.
  const descs = await pool(kept, async (p) => { try { return meta(await get(p.url), "og:description"); } catch { return ""; } });
  return kept.map((p, i) => ({
      id: `amnesty:${p.url.split("/").filter(Boolean).pop()}`,
      org: "amnesty",
      title: decode(p.title),
      url: p.url,
      date: p.date,
      summary: shorten(descs[i] || p.summary),
      signatures: info[p.url].signatures,
    }));
}
