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

const ENT = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'", "&nbsp;": " " };
export function decode(s) {
  return s.replace(/&(amp|lt|gt|quot|apos|nbsp|#39);/g, (m) => ENT[m] ?? m);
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
