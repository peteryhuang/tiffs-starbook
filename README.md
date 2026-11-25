# Tiff’s Starbook

An iPhone-friendly sticker-book app for Peter and Tiff.

- `/peter`: award positive whole numbers of stars, add/edit/hide rewards, reverse unused awards, fulfill or refund redemptions.
- `/tiff` (also `/`): see available and lifetime stars, browse the shop, redeem immediately, view history.
- Shared Cloudflare D1 storage; 20-second refresh plus refresh on browser focus.
- Reward pricing, descriptions, stickers, and optional remaining quantity are configurable. The production book starts empty.

## Access model

The user requested separate URLs without app login. These paths are convenience views, **not security boundaries**. Anyone with site access can open either view and use its controls. The hosting audience is independent: it remains owner-private until public hosting is approved.

## Development

Use Node 22.13+ and `npm run install:ci`. Run `npm run db:generate` after schema changes, then `npm run build`. Apply the generated SQL to local D1 using the starter command below, then `npm start`:

```
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_migration.sql
```

Use the actual generated migration filename. Local and production data are separate.

`node --test tests/starbook.test.mjs` tests business rules. `npx tsc --noEmit` checks types.

## Data consistency

The two-person book is a versioned JSON record. Every mutation uses a conditional update on its version, retries on contention, and remembers request IDs. A redemption validates current price, balance, availability, and stock before one atomic commit. History preserves redeemed names and prices. Refunds and fulfillment can each happen only once. The original award remains visible after reversal.

## Hosting

This project uses the Sites Vinext/Cloudflare Worker starter and one D1 binding, `DB`. Sites applies the checked-in Drizzle migration at deployment. It cannot run on GitHub Pages alone because shared data needs a backend.

## Firebase storage (prepared; activation requires a hosting secret)

Project: `tiffs-starbook-pyh`. Enterprise native-mode database: `starbook`, Oregon (`us-west1`). The server uses Firestore REST document reads and conditional atomic writes because Cloudflare Workers require HTTP rather than a gRPC connection. The record is `starbooks/peter-and-tiff`; `stateJson` contains all awards, rewards, redemptions, request IDs, and notes. Additional fields expose balance, lifetime stars, event count, and update time in Firebase. A 900 KB guard prevents overflowing a Firestore document; a future archive/sharding change is needed if this two-person history reaches that size.

Activation: set the server-only `FIREBASE_SERVICE_ACCOUNT_JSON` hosting secret and `STORAGE_BACKEND=firestore`, then redeploy. Without the flag the existing D1 backend remains active. No browser Firebase keys or account login are introduced. Firebase rules deny direct client access; the dedicated server service account uses the project's `roles/datastore.user` IAM role.

On first activation, the server imports the current D1 state with an atomic create-if-absent operation. D1 is retained as a backup and marked migrated; future reads and writes go only to Firebase. Firebase failures are surfaced to the user instead of silently falling back to D1. Do not switch back to D1 after accepting Firebase writes without reconciling the data first.

Validation: `node tests/firestore-integration.mjs` uses a short-lived token from the signed-in Google Cloud CLI, creates a uniquely named verification document, verifies persistence, duplicate-request handling and simultaneous redemptions, then removes the verification document. It does not modify the real starbook. Server private-key signing has not been tested with a real key; credential creation is pending explicit approval.
