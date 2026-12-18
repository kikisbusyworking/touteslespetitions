// Sea Shepherd France : page « Nos pétitions », section « Pétitions en cours » (titre + compteur). Pas de date publique.
import { get, stripHtml } from "./lib.mjs";
const BASE = "https://seashepherd.fr";
export async function scrape() {
  const html = await get(`${BASE}/petitions`);
  const start = html.indexOf("Pétitions en cours");
  const end = html.indexOf("Pétitions closes");
  if (start < 0) throw new Error("Section « Pétitions en cours » introuvable");
  const seg = html.slice(start, end > start ? end : undefined);
  const out = [];
  let last = 0;
  for (const m of seg.matchAll(/<a [^>]*href="((?:https:\/\/seashepherd\.fr)?\/petitions\/petition\/(\d+))"[^>]*>/g)) {
    const chunk = stripHtml(seg.slice(last, m.index));
    last = m.index + m[0].length;
    const c = chunk.match(/Déjà\s+([\d\s\u202f\u00a0]+?)\s+signatures\s+(.+)$/i);
    if (!c) continue;
    const title = c[2].replace(/\s*Voir plus et signer\s*$/i, "").trim();
    if (/Rugy|S.engager pour nos Valeurs/i.test(title)) continue; // pétition ancienne (2019) ou sans sujet précis
    out.push({ id: `sea-shepherd:${m[2]}`, org: "sea-shepherd", title, url: `${BASE}/petitions/petition/${m[2]}`, date: null, summary: "", signatures: parseInt(c[1].replace(/\D/g, ""), 10) });
  }
  if (!out.length) throw new Error("Aucune pétition Sea Shepherd lue");
  return out;
}
