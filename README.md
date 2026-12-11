# Tiff’s Starbook

An iPhone-friendly sticker book for stars, rewards, and little moments.

- Tiff: https://peteryhuang.github.io/tiffs-starbook/tiff/
- Peter: https://peteryhuang.github.io/tiffs-starbook/peter/

Peter awards stars, manages configurable rewards, and fulfills or refunds redemptions. Tiff redeems immediately and sees her balance and history. Both URLs work without accounts.

## Hosting and data

GitHub Pages serves a static React/Vite app. Pushing `main` runs tests, builds the site, and deploys it through `.github/workflows/pages.yml`. Routes are real `peter/index.html` and `tiff/index.html` files, so direct visits and refreshes work. All links and assets include `/tiffs-starbook/`.

The browser talks directly to Firestore's HTTPS REST API. No ChatGPT Sites server, private service-account key, or GitHub secret is needed. Firebase project `tiffs-starbook-pyh`, Enterprise database `starbook`, Oregon (`us-west1`), document `starbooks/peter-and-tiff` is unchanged. Existing history remains in place. GitHub contains code only, not live records or credentials.

Each mutation reads the current record, applies the shared domain reducer, and commits with an `updateTime` precondition. Conflicts reload and retry; request IDs prevent duplicate application. Failures are shown instead of saving only on the device. The app refreshes every 20 seconds and on focus.

## Deliberately public access

The owner requested no login and separate convenience URLs. Anyone can read or edit this shared book; `/peter` and `/tiff` are not authentication boundaries. Do not put private information in notes. Rules allow only reads and validated updates of the one existing document; collection listing, document creation/deletion, and all other paths are denied. They validate the outer schema, numeric ranges, payload size, and server timestamp. They cannot parse the legacy `stateJson` string or enforce roles/business transitions inside it. Those checks run in the app and can be bypassed by a custom client. Add authentication and a structured data model if access restrictions are needed.

## Development

Node 22.13+:

```sh
npm ci
npm test
npm run dev
npm run build
npm run preview
```

Local preview uses the same live Firebase book. Use the unit tests for fake data; do not add demo activity to production.

```sh
npx -y firebase-tools@latest deploy --only firestore:rules --project tiffs-starbook-pyh
```

Rules are managed separately from the Pages workflow. The rule file is a prototype with the public-access limitations above. The 900 KB record limit remains; archive or split history before it reaches that size.

## Prior deployment

The earlier Sites implementation is retained in Git history at commit `6b2603a`. Its server adapter (`lib/firestore-store.mjs`) and isolated integration test remain for administrative verification, but are never imported into the browser build. The previous Sites link continues to use the same Firebase record; the primary links are now GitHub Pages. `.openai/hosting.json` records the old Site identity only and is not used by GitHub Pages. No automatic synchronization to Sites is configured.

The former D1 snapshot is a historical backup, not the live database. Never restore it over current Firebase activity without reconciliation.
