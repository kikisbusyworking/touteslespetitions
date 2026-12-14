import data from "../data/petitions.json";
import orgs from "../data/orgs.json";
import overrides from "../data/overrides.json";
import themeList from "../data/themes.json";

// Seuil à partir duquel le compteur « preuve sociale » s'affiche sur l'accueil.
export const COUNTER_MIN_PETITIONS = 100;
export const COUNTER_MIN_SOURCES = 10;

export const themeBySlug = Object.fromEntries(themeList.map((t) => [t.slug, t]));
export const orgById = Object.fromEntries(orgs.map((o) => [o.id, o]));

export const petitions = data.petitions.map((raw) => ({ ...raw, ...(overrides[raw.id] || {}) })).map((p) => ({
  ...p,
  slug: p.id.replace(":", "-"),
  orgName: orgById[p.org]?.name ?? p.org,
  orgUrl: orgById[p.org]?.url,
  orgSlug: p.org,
  scope: p.scope ?? orgById[p.org]?.defaultScope,
  themes: (p.themes ?? orgById[p.org]?.defaultThemes ?? []).map((s) => themeBySlug[s]).filter(Boolean),
}));

// Seuls les thèmes qui ont au moins une pétition ont une page (pas de page vide).
export const themes = themeList
  .map((t) => ({ ...t, petitions: petitions.filter((p) => p.themes.some((x) => x.slug === t.slug)) }))
  .filter((t) => t.petitions.length > 0);

export const sources = orgs.filter((o) => petitions.some((p) => p.org === o.id));
export const generatedAt = data.generatedAt;
export const totalSignatures = petitions.reduce((n, p) => n + (p.signatures ?? 0), 0);
export const showCounter = petitions.length >= COUNTER_MIN_PETITIONS && sources.length >= COUNTER_MIN_SOURCES;

export const nf = new Intl.NumberFormat("fr-FR");
export const fmtDate = (d) => new Date(d).toLocaleDateString("fr-FR", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
