# Mainpunkt jewelry vote

Choose a battle of 20, 40 or 60 pieces from [Mainpunkt's women's catalog](https://www.mainpunkt.com/kollektion/). Pick one of ten per category, then one winner among those picks. Each tap awards a vote, including the final. The photos and product details are a curated snapshot from Mainpunkt, not a live inventory feed. Product links are in `lib/pieces.json`. Confirm rights to the photos before public distribution.

Use Node 22, `npm ci`, then `npm run dev`. Run `npm run lint` and `npm run build` for checks.

One editable ballot per browser and battle size counts toward the shared leaderboard. Play again resets that ballot; undo removes just the last vote. A random browser key, progress, unsynced picks and bookmarks use local storage or in-tab memory if blocked. Clearing storage or using a different browser allows a new ballot. This is a casual game, not a verified election. Previous pairwise ballots remain separate from the new rankings.

Development uses PGlite in `.pglite/` by default. Hosting provisions Postgres via `migrations/`; the build applies migrations when `DATABASE_URL` is present. Without Postgres, local production-mode runs use memory only. Product array order identifies each ballot choice; don't reorder after collecting votes.
