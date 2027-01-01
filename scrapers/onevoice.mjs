// One Voice : page « Signer une pétition » (première page de la liste) sur agir.one-voice.fr.
import { get, stripHtml } from "./lib.mjs";
const BASE = "https://agir.one-voice.fr";
// Deux fiches affichent un titre générique dans la liste : on garde leur vrai titre.
const TITRES = {
  "stop-a-lutilisation-des-primates-dans-les-laboratoires-francais": "Stop à l’utilisation des primates dans les laboratoires français",
  "pour-la-fermeture-de-lelevage-qui-fournit-le-cice-en-cochons-pour-lexperimentation": "Pour la fermeture de l’élevage qui fournit le CICE en cochons pour l’expérimentation",
};
export async function scrape() {
  const html = await get(`${BASE}/fr/petition.html`);
  const cards = [...html.matchAll(/<article class='petition-index__card'>([\s\S]*?)<\/article>/g)].map((m) => m[1]);
  const items = [];
  for (const b of cards) {
    const href = (b.match(/href="(\/fr\/petition\/[a-z0-9-]+)\.html"/) || [])[1];
    const slug = href ? href.split("/").pop() : "";
    const title = TITRES[slug] || stripHtml((b.match(/<h3>([\s\S]*?)<\/h3>/) || [])[1] || "");
    if (!href || !title) continue;
    const sig = (b.match(/petition-index__signatures'>([\d\s  ]+)\s*signatures?/) || [])[1];
    const d = (b.match(/petition-index__date'>(\d{2})\/(\d{2})\/(\d{4})</) || []).slice(1);
    const sub = stripHtml((b.match(/petition-index__subtitle'>([\s\S]*?)<\/p>/) || [])[1] || "");
    items.push({
      id: `one-voice:${href.split("/").pop()}`,
      org: "one-voice",
      title,
      url: `${BASE}${href}.html`,
      date: d.length === 3 ? `${d[2]}-${d[1]}-${d[0]}` : null,
      summary: sub || title,
      signatures: sig ? Number(sig.replace(/\D/g, "")) : null,
    });
  }
  return items;
}
