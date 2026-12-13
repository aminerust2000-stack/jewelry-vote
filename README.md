# Mainpunkt jewelry vote

Eight head-to-head rounds featuring 16 pieces from [Mainpunkt's women's catalog](https://www.mainpunkt.com/kollektion/). The photos and product details are a curated snapshot from Mainpunkt, not a live inventory feed. Product links are in `lib/pieces.json`. Confirm rights to the photos before public distribution.

Use Node 22, `npm ci`, then `npm run dev`. Run `npm run lint` and `npm run build` for checks.

Votes and skips persist by anonymous browser cookie. One row per browser and round counts toward the shared leaderboard; clearing cookies or using a different browser allows a new ballot. This is a casual poll, not a verified election. Bookmarks stay in local storage.

Development uses PGlite in `.pglite/` by default. Hosting provisions Postgres via `migrations/`; the build applies migrations when `DATABASE_URL` is present. Without Postgres, local production-mode runs use memory only. Product array order identifies each ballot choice; don't reorder after collecting votes.
