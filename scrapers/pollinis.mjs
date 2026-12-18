// Pollinis : pages de campagne qui mentionnent une pétition (date inconnue : les dates de modification du site ne sont pas fiables).
import { get, meta, shorten, pool, decode } from "./lib.mjs";
const SKIP = new Set(["secret-des-affaires-et-lanceurs-d-alerte", "sauvons-les-abeilles-locales"]); // anciennes campagnes
export async function scrape() {
  const list = await get("https://www.pollinis.org/nos-campagnes/");
  const urls = [...new Set([...list.matchAll(/href="(https:\/\/www\.pollinis\.org\/nos-campagnes\/([a-z0-9-]+)\/?)"/g)].map((m) => m[1]))]
    .filter((u) => !SKIP.has(u.split("/").filter(Boolean).pop()));
  const items = await pool(urls, async (url) => {
    try {
      const page = await get(url);
      const body = page.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<nav[\s\S]*?<\/nav>|<header[\s\S]*?<\/header>|<footer[\s\S]*?<\/footer>/g, "");
      const n = (body.match(/pétition/gi) || []).length;
      if (n < 2 && !/pétition/i.test(meta(page, "og:description"))) return null;
      const title = decode((page.match(/<title>([^<]*)<\/title>/) || [])[1] || "").replace(/\s*[-–|]\s*Pollinis\s*$/i, "").trim();
      if (!title) return null;
      return { id: `pollinis:${url.split("/").filter(Boolean).pop()}`, org: "pollinis", title, url, date: null, summary: shorten(meta(page, "og:description") || title), signatures: null };
    } catch { return null; }
  });
  return items.filter(Boolean);
}
