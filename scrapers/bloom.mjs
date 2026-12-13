// Bloom : flux Atom (titres, dates, résumés) + API publique de leur site (signatures).
import { get, parseAtom, shorten } from "./lib.mjs";

const BASE = "https://petitions.bloomassociation.org";

export async function scrape() {
  const [xml, counts] = await Promise.all([
    get(`${BASE}/fr/atom.xml`),
    get(`${BASE}/api/petitions`, { json: true }),
  ]);
  const entries = parseAtom(xml);
  if (!entries.length) throw new Error("Flux Bloom vide : le format a probablement changé");
  const sig = counts.petitions || {};
  return entries.map((e) => {
    const slug = e.url.split("/").filter(Boolean).pop();
    return {
      id: `bloom:${slug}`,
      org: "bloom",
      title: e.title,
      url: e.url,
      date: e.updated.slice(0, 10),
      summary: shorten(e.summary),
      signatures: typeof sig[slug] === "number" ? sig[slug] : null,
    };
  });
}
