// One Voice : pétitions listées sur la page « Pétitions » ; dates lues dans le flux RSS.
import { get, stripHtml } from "./lib.mjs";
export async function scrape() {
  const dates = {}, titles = {};
  for (let p = 1; p <= 3; p++) {
    let xml;
    try { xml = await get(`https://one-voice.fr/petition/feed/?paged=${p}`); } catch { break; }
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
    if (!items.length) break;
    for (const [, b] of items) {
      const url = ((b.match(/<link>([^<]+)<\/link>/) || [])[1] || "").trim();
      const d = (b.match(/<pubDate>([^<]+)<\/pubDate>/) || [])[1];
      titles[url] = stripHtml((b.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "");
      if (d) dates[url] = new Date(d).toISOString().slice(0, 10);
    }
  }
  const html = await get("https://one-voice.fr/petition/");
  const urls = [...new Set([...html.matchAll(/href="(https:\/\/one-voice\.fr\/petition\/[a-z0-9-]+\/)"/g)].map((m) => m[1]))].filter((u) => titles[u]);
  return urls.map((url) => ({ id: `one-voice:${url.split("/").filter(Boolean).pop()}`, org: "one-voice", title: titles[url], url, date: dates[url] || null, summary: titles[url], signatures: null }));
}
