// Lance tous les scrapers, fusionne, écrit src/data/petitions.json.
// Si une source échoue, on garde ses anciennes données et on signale l'erreur.
import { readFile, writeFile } from "node:fs/promises";

const read = async (p, fallback) => { try { return JSON.parse(await readFile(p, "utf8")); } catch { return fallback; } };

const orgs = await read("src/data/orgs.json", []);
const manual = await read("src/data/manual.json", []);
const overrides = await read("src/data/overrides.json", {});
const previous = await read("src/data/petitions.json", { petitions: [], status: {} });

let all = [];
const status = {};
let ok = 0;
for (const org of orgs.filter((o) => o.scraper)) {
  try {
    const { scrape } = await import(`./${org.scraper}.mjs`);
    const items = await scrape();
    if (!items.length && previous.petitions.some((p) => p.org === org.id)) throw new Error("aucune pétition trouvée (le site a peut-être changé)");
    all.push(...items);
    status[org.id] = { ok: true, count: items.length, at: new Date().toISOString() };
    ok++;
    console.log(`✓ ${org.name}: ${items.length} pétitions`);
  } catch (err) {
    const kept = previous.petitions.filter((p) => p.org === org.id);
    all.push(...kept);
    status[org.id] = { ok: false, error: String(err.message || err), kept: kept.length, at: previous.status?.[org.id]?.at ?? null };
    console.error(`✗ ${org.name}: ${err.message} (anciennes données conservées : ${kept.length})`);
  }
}

all.push(...manual);
all = all.map((p) => ({ ...p, dateUnknown: !p.date || undefined, date: p.date || "1970-01-01", summary: p.summary === p.title ? "" : p.summary }));
all = all.map((p) => ({ ...p, ...(overrides[p.id] || {}) }));
all.sort((a, b) => (b.date || "").localeCompare(a.date || ""));

await writeFile("src/data/petitions.json", JSON.stringify({ generatedAt: new Date().toISOString(), status, petitions: all }, null, 2) + "\n");
if (!ok) { console.error("Toutes les sources ont échoué."); process.exit(1); }
