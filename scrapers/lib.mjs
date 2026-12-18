// Utilitaires partagés par les scrapers.
export const UA = "Mozilla/5.0 (compatible; PetitionsBot/0.1)";

export async function get(url, { json = false } = {}) {
  const res = await fetch(url, {
    headers: { "user-agent": UA, accept: json ? "application/json" : "*/*" },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return json ? res.json() : res.text();
}

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", hellip: "…", laquo: "«", raquo: "»", ndash: "–", mdash: "—", eacute: "é", egrave: "è", agrave: "à" };
export function decode(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
}

export function stripHtml(s) {
  return decode(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

// Résumé court (on ne republie pas les textes en entier).
export function shorten(s, max = 240) {
  const t = stripHtml(s);
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[ ,;:.\-–—]+$/, "") + "…";
}

function tag(block, name) {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  if (!m) return "";
  return m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1").trim();
}

// Parse minimal d'un flux Atom (suffisant pour les flux générés par Astro).
export function parseAtom(xml) {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => {
    const b = m[1];
    const link = (b.match(/<link[^>]*href="([^"]+)"/) || [])[1] || "";
    return {
      id: tag(b, "id"),
      title: stripHtml(tag(b, "title")),
      url: link || tag(b, "id"),
      updated: tag(b, "updated"),
      summary: tag(b, "summary"),
    };
  });
}

// Lit une balise <meta> (property ou name) dans du HTML.
export function meta(html, key) {
  const re = new RegExp(`<meta[^>]*(?:property|name)="${key}"[^>]*content="([^"]*)"|<meta[^>]*content="([^"]*)"[^>]*(?:property|name)="${key}"`, "i");
  const m = html.match(re);
  return m ? decode(m[1] ?? m[2] ?? "").trim() : "";
}

// Exécute fn sur chaque élément, 4 requêtes en parallèle au maximum.
export async function pool(items, fn, size = 4) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k]); }
  }));
  return out;
}

// Pages de pétition d'après un sitemap : [{ url, lastmod }]
export async function sitemapUrls(sitemapUrl, pattern) {
  const xml = await get(sitemapUrl);
  return [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]*)<\/lastmod>)?/g)]
    .map((m) => ({ url: m[1].trim(), lastmod: (m[2] || "").slice(0, 10) }))
    .filter((r) => pattern.test(r.url));
}

export function ldDate(html, kind = "datePublished") {
  const m = html.match(new RegExp(`"${kind}":"([^"]*)"`));
  return m ? m[1].slice(0, 10) : "";
}
export const recent = (rows, days = 365) => { const l = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10); return rows.filter((r) => !r.lastmod || r.lastmod >= l); };
