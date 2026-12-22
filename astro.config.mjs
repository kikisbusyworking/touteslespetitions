import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: process.env.SITE_URL || "https://touteslespetitions.fr",
  integrations: [sitemap({ filter: (page) => !page.includes("/mon-espace") })],
});
