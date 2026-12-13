# Mainpunkt jewelry vote

Arabic mobile game: pick a battle size (round depth), a jewelry type, then Game 1…N. Every game shows 20 products; extra catalog pieces go into more numbered games with no overlap. Source: [Mainpunkt](https://www.mainpunkt.com/kollektion/). Keep most of the field each round (more on Classic/Ultimate), lock in, and crown one winner. Admin analytics live at the secret path `/atelier-vault` on this same app (password via `ADMIN_PASSWORD` App Secret — never commit the password). Vault login creates an httpOnly session cookie; Bearer password auth is not accepted. A legacy Cursor-gated copy under `admin-site/` is retired for API proxying. The photos and product details are a curated snapshot from Mainpunkt, not a live inventory feed. Product links are in `lib/pieces.json`. Confirm rights to the photos before public distribution. Interface sounds in `public/sfx/` are CC0 from [SFX Kit](https://github.com/wyzowl/sfx-kit). The subtle loop is CC0 lo-fi from [OpenGameArt](https://opengameart.org/content/chill-lofi-inspired).

Use Node 22, `npm ci`, then `npm run dev`. Run `npm run lint` and `npm run build` for checks.

One editable ballot per browser and battle size counts toward the shared leaderboard. Play again resets that ballot; undo reopens the previous round. A random browser key, progress, unsynced picks and bookmarks use local storage or in-tab memory if blocked. Clearing storage or using a different browser allows a new ballot. This is a casual game, not a verified election. Previous game formats remain separate from the new rankings.

**Progression:** finishing a game awards points (more for Classic/Ultimate), levels, and achievements. Lifetime progress is stored in Postgres so play-again does not erase it. Votes require a server-issued player secret; each mode uses a server-owned seed and only accepts round-by-round ballot changes (no one-shot fake crowns).

**Raffle:** after the first completed game, a quiet opt-in on the results screen accepts email and/or phone. Contacts stay private (never returned by public APIs). Raffle weight equals the player’s points. The private admin app can list entrants and run a weighted draw.

**Leaderboard:** player standings use generated display names only (no email, phone, or player id). Jewelry piece votes remain a separate section.

Development uses PGlite in `.pglite/` by default. Hosting provisions Postgres via `migrations/`; the build applies migrations when `DATABASE_URL` is present. Without Postgres, local production-mode runs use memory only. Product array order identifies each ballot choice; don't reorder after collecting votes.
