# Site de pétitions

Agrégateur de pétitions (titre, court résumé, date, signatures, lien vers l'original).

- `scrapers/` : un fichier par source (`bloom.mjs`), lancés par `scrapers/run.mjs`.
- `src/data/orgs.json` : les sources. `overrides.json` : portée (France/Europe/International) par pétition.
- `npm run scrape` puis `npm run build`. Variables : `SITE_URL`, `PUBLIC_SITE_NAME`, `PUBLIC_CONTACT_EMAIL`, `PUBLIC_INDEXABLE=true` au lancement.
- GitHub Actions met à jour les données chaque jour ; Cloudflare Pages redéploie à chaque commit.

Ajouter une source : créer `scrapers/<id>.mjs` qui exporte `scrape()` et ajouter l'entrée dans `orgs.json`.
