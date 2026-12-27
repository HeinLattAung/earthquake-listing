# The notification server

A small program on Cloudflare. Every minute it asks USGS for new earthquakes of the whole world and tells the people who chose that place and that magnitude: browsers through web push, the Android app through Google's Firebase Cloud Messaging. The [plan](../docs/mobile-app.md) says what it costs (nothing) and where the free limits are.

- `src/watch.ts`: finds what is new, and tells people in small groups. `src/subscribers.ts`: the list. `src/deliver.ts`: one message. `src/index.ts`: the addresses `GET /status`, `GET /country`, `PUT` and `DELETE /subscription`. `/country` tells the app the country of its IP address and stores nothing.
- `src/countries.ts`: which countries list an earthquake. Its two files in `src/world` are written by `node scripts/update-areas.ts` in the folder above, after the borders change.
- The sentences and distances are those of the website, in `../src`.
- It stores what `schema.sql` lists: an address made by the browser or by Google, the country, the town and where the town is, and the choices. No name, and not where the person is.

## On this computer

```sh
npm install
node scripts/make-keys.ts > .dev.vars
npx wrangler d1 execute myanmarquakes --local --file schema.sql
npm run dev
npm test
```

`curl "localhost:8787/__scheduled?cron=*+*+*+*+*"` runs the check at once. For an earthquake that did not happen, add `USGS_URL=http://localhost:5210/strong` to `.dev.vars` and run `node ../e2e/fake-usgs.ts`. The website asks this server when it is built with `NEXT_PUBLIC_ALERTS_URL=http://localhost:8787`.

## Online

It runs at `https://myanmarquakes.heinlattaung-dev.workers.dev` since 2026-12-27. `/status` says when it last read USGS. After a change here, run `npm run deploy`. `npx wrangler tail` shows what it does.

The keys for browsers are secrets at Cloudflare, which never shows them again. The only copy is `.dev.vars.online` on the computer that made them, and git ignores it. **Keep it:** with new keys, every browser has to subscribe again.

**The version online is still the one for Myanmar only.** Its table has no country, so before the next `npm run deploy` it has to be made again. That deletes everybody in it, so look first (it was empty on 2026-12-27):

```sh
npx wrangler d1 execute myanmarquakes --remote --command "SELECT COUNT(*) FROM subscribers"
npx wrangler d1 execute myanmarquakes --remote --command "DROP TABLE subscribers"
npx wrangler d1 execute myanmarquakes --remote --file schema.sql
```

## The first time on Cloudflare

This is done, except for Android. It is here in case the server has to move.

1. `npx wrangler d1 create myanmarquakes`, and write the id into `wrangler.jsonc`.
2. `npx wrangler queues create myanmarquakes`
3. `npx wrangler d1 execute myanmarquakes --remote --file schema.sql`
4. `node scripts/make-keys.ts > .dev.vars.online`
5. `npx wrangler deploy --secrets-file .dev.vars.online`. The check every minute can take 15 minutes to start.
6. For Android: `npx wrangler secret put FIREBASE < the-service-account-file.json`

Keys never go into the repository.
