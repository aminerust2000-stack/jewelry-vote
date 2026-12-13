import { createHash, randomInt } from "node:crypto";
import { sql, withTransaction } from "@/lib/db";
import { bracket, unpack } from "@/lib/battles";
import { displayNameFor } from "@/lib/display-name";
import {
  ACHIEVEMENTS,
  SIZE_POINTS,
  levelFor,
  type AchievementId,
  type ProgressSnapshot,
} from "@/lib/progress-shared";

export {
  ACHIEVEMENTS,
  SIZE_POINTS,
  levelFor,
  xpIntoLevel,
  type AchievementId,
  type ProgressSnapshot,
} from "@/lib/progress-shared";


function isComplete(mode: number, picks: number[], seed: number) {
  const state = bracket(mode, picks, seed);
  return Boolean(state && state.field.length === 1);
}

function asAchievements(raw: string[] | null | undefined): AchievementId[] {
  const allowed = new Set<string>(ACHIEVEMENTS);
  return (raw ?? []).filter((id): id is AchievementId => allowed.has(id));
}

export async function loadProgress(
  player: string,
): Promise<ProgressSnapshot> {
  const [row] = await sql<{
    points: number;
    games_completed: number;
    achievements: string[];
  }>(
    `select points, games_completed, achievements
     from player_progress where player = $1`,
    [player],
  );
  const points = row?.points ?? 0;
  const gamesCompleted = row?.games_completed ?? 0;
  return {
    points,
    level: levelFor(points, gamesCompleted),
    gamesCompleted,
    achievements: asAchievements(row?.achievements),
  };
}

function picksHash(picks: number[]) {
  return createHash("sha256").update(JSON.stringify(picks)).digest("hex");
}

/**
 * Award progress when a ballot becomes complete.
 * Claim row + transaction: concurrent completes cannot double-award the same finish.
 * Re-awards after play-again (new seed) clears the ballot and the player crowns again.
 */
export async function maybeAwardCompletion(
  player: string,
  mode: number,
  picks: number[],
  seed: number,
  previousPicks: number[] | null,
): Promise<ProgressSnapshot | null> {
  if (!isComplete(mode, picks, seed)) return null;
  const parts = unpack(mode);
  if (!parts) return null;

  // Same complete ballot already stored → client retry, no new award.
  if (
    previousPicks &&
    previousPicks.length === picks.length &&
    previousPicks.every((id, i) => id === picks[i]) &&
    isComplete(mode, previousPicks, seed)
  ) {
    return loadProgress(player);
  }

  // Transition into complete (first finish or after play-again).
  const wasComplete =
    previousPicks !== null && isComplete(mode, previousPicks, seed);
  if (wasComplete) return loadProgress(player);

  const claim = picksHash(picks);
  const base = SIZE_POINTS[parts.size] ?? 10;

  return withTransaction(async (query) => {
    const claimed = await query<{ player: string }>(
      `insert into completion_awards(player, mode, seed, picks_hash)
       values ($1, $2, $3, $4)
       on conflict do nothing
       returning player`,
      [player, mode, seed, claim],
    );
    if (!claimed[0]) {
      // Another request already awarded this finish.
      const [row] = await query<{
        points: number;
        games_completed: number;
        achievements: string[];
      }>(
        `select points, games_completed, achievements
         from player_progress where player = $1`,
        [player],
      );
      const points = row?.points ?? 0;
      const gamesCompleted = row?.games_completed ?? 0;
      return {
        points,
        level: levelFor(points, gamesCompleted),
        gamesCompleted,
        achievements: asAchievements(row?.achievements),
      };
    }

    await query(
      `insert into player_progress(player, points, games_completed, achievements)
       values ($1, 0, 0, '{}')
       on conflict (player) do nothing`,
      [player],
    );

    const priorSizes = await query<{ size: number }>(
      `select distinct size from game_completions where player = $1`,
      [player],
    );
    const priorStyles = await query<{ style: number }>(
      `select distinct style from game_completions where player = $1`,
      [player],
    );

    let bonus = 0;
    if (!priorSizes.some((r) => r.size === parts.size)) bonus += 4;
    if (!priorStyles.some((r) => r.style === parts.style)) bonus += 3;
    const awarded = base + bonus;

    await query(
      `insert into game_completions(player, mode, size, style, points_awarded)
       values ($1, $2, $3, $4, $5)`,
      [player, mode, parts.size, parts.style, awarded],
    );

    const [before] = await query<{
      points: number;
      games_completed: number;
      achievements: string[];
    }>(
      `select points, games_completed, achievements
       from player_progress where player = $1`,
      [player],
    );

    const points = (before?.points ?? 0) + awarded;
    const gamesCompleted = (before?.games_completed ?? 0) + 1;
    const owned = new Set(asAchievements(before?.achievements));
    const newly: AchievementId[] = [];

    const unlock = (id: AchievementId, ok: boolean) => {
      if (ok && !owned.has(id)) {
        owned.add(id);
        newly.push(id);
      }
    };

    unlock("first_crown", gamesCompleted >= 1);
    unlock(
      "quick_star",
      parts.size === 0 || priorSizes.some((r) => r.size === 0),
    );
    unlock(
      "classic_gem",
      parts.size === 1 || priorSizes.some((r) => r.size === 1),
    );
    unlock(
      "ultimate_legend",
      parts.size === 2 || priorSizes.some((r) => r.size === 2),
    );
    const stylesDone = new Set([
      ...priorStyles.map((r) => r.style),
      parts.style,
    ]);
    unlock("style_trio", stylesDone.size >= 3);
    unlock("five_games", gamesCompleted >= 5);
    unlock("ten_games", gamesCompleted >= 10);
    unlock("level_five", levelFor(points, gamesCompleted) >= 5);

    const achievementBonus = newly.length * 5;
    const totalPoints = points + achievementBonus;
    const achievements = [...owned];
    const level = levelFor(totalPoints, gamesCompleted);

    await query(
      `update player_progress
       set points = $2,
           games_completed = $3,
           achievements = $4::text[],
           updated_at = now()
       where player = $1`,
      [player, totalPoints, gamesCompleted, achievements],
    );

    await query(
      `update raffle_entries
       set points = $2, updated_at = now()
       where player = $1`,
      [player, totalPoints],
    );

    return {
      points: totalPoints,
      level,
      gamesCompleted,
      achievements,
      awarded: awarded + achievementBonus,
      newAchievements: newly,
    };
  });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s()-]{8,20}$/;

export function normalizeEmail(value: unknown) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (!email || !EMAIL_RE.test(email) || email.length > 160) return null;
  return email;
}

export function normalizePhone(value: unknown) {
  if (typeof value !== "string") return null;
  const phone = value.trim().replace(/\s+/g, " ");
  if (!phone || !PHONE_RE.test(phone)) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  return phone;
}

export type RaffleEntry = {
  player: string;
  email: string | null;
  phone: string | null;
  points: number;
  createdAt: string;
};

/** Public check — does not read or return contact fields. */
export async function raffleJoinedFor(player: string) {
  const [row] = await sql<{ ok: number }>(
    `select 1::int as ok from raffle_entries where player = $1 limit 1`,
    [player],
  );
  return Boolean(row);
}

/** Admin / server-only — includes contact fields. Never wire to public routes. */
export async function getRaffleEntry(player: string) {
  const [row] = await sql<{
    player: string;
    email: string | null;
    phone: string | null;
    points: number;
    created_at: Date;
  }>(
    `select player, email, phone, points, created_at
     from raffle_entries where player = $1`,
    [player],
  );
  if (!row) return null;
  return {
    player: row.player,
    email: row.email,
    phone: row.phone,
    points: row.points,
    createdAt: row.created_at.toISOString?.() ?? String(row.created_at),
  } satisfies RaffleEntry;
}

export async function upsertRaffleEntry(
  player: string,
  email: string | null,
  phone: string | null,
) {
  if (!email && !phone) {
    return { error: "contact_required" as const };
  }
  const progress = await loadProgress(player);
  if (progress.gamesCompleted < 1) {
    return { error: "need_game" as const };
  }

  if (email) {
    const [taken] = await sql<{ player: string }>(
      `select player from raffle_entries
       where lower(email) = lower($1) and player <> $2
       limit 1`,
      [email, player],
    );
    if (taken) return { error: "contact_taken" as const };
  }
  if (phone) {
    const digits = phone.replace(/\D/g, "");
    const [taken] = await sql<{ player: string }>(
      `select player from raffle_entries
       where regexp_replace(phone, '\D', '', 'g') = $1 and player <> $2
       limit 1`,
      [digits, player],
    );
    if (taken) return { error: "contact_taken" as const };
  }

  await sql(
    `insert into player_progress(player, points, games_completed, achievements)
     values ($1, $2, $3, $4::text[])
     on conflict (player) do nothing`,
    [player, progress.points, progress.gamesCompleted, progress.achievements],
  );
  try {
    await sql(
      `insert into raffle_entries(player, email, phone, points)
       values ($1, $2, $3, $4)
       on conflict (player) do update
         set email = excluded.email,
             phone = excluded.phone,
             points = excluded.points,
             updated_at = now()`,
      [player, email, phone, progress.points],
    );
  } catch {
    return { error: "contact_taken" as const };
  }
  return { progress, joined: true as const };
}

function maskEmail(email: string | null) {
  if (!email) return null;
  const [user, domain] = email.split("@");
  if (!domain) return "***";
  const keep = user.slice(0, Math.min(2, user.length));
  return `${keep}***@${domain}`;
}

function maskPhone(phone: string | null) {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "****";
  return `****${digits.slice(-4)}`;
}

export async function listRaffleAdmin() {
  const entries = await sql<{
    player: string;
    email: string | null;
    phone: string | null;
    points: number;
    created_at: Date;
  }>(
    `select player, email, phone, points, created_at
     from raffle_entries
     order by points desc, created_at asc`,
  );
  const draws = await sql<{
    id: number;
    winner_player: string;
    winner_email: string | null;
    winner_phone: string | null;
    winner_points: number;
    entrants: number;
    total_weight: number;
    drawn_by: string | null;
    drawn_at: Date;
  }>(
    `select id, winner_player, winner_email, winner_phone, winner_points,
            entrants, total_weight, drawn_by, drawn_at
     from raffle_draws
     order by drawn_at desc
     limit 20`,
  );
  const totalWeight = entries.reduce((n, e) => n + Math.max(1, e.points), 0);
  return {
    entrants: entries.length,
    totalWeight,
    entries: entries.map((e) => ({
      name: displayNameFor(e.player),
      email: maskEmail(e.email),
      phone: maskPhone(e.phone),
      points: e.points,
      chance:
        totalWeight > 0
          ? Math.round((Math.max(1, e.points) / totalWeight) * 1000) / 10
          : 0,
      createdAt: e.created_at.toISOString?.() ?? String(e.created_at),
    })),
    draws: draws.map((d) => ({
      id: d.id,
      winnerName: displayNameFor(d.winner_player),
      winnerEmail: maskEmail(d.winner_email),
      winnerPhone: maskPhone(d.winner_phone),
      winnerPoints: d.winner_points,
      entrants: d.entrants,
      totalWeight: d.total_weight,
      drawnBy: d.drawn_by,
      drawnAt: d.drawn_at.toISOString?.() ?? String(d.drawn_at),
    })),
  };
}

export async function drawRaffleWinner(drawnBy: string | null) {
  const entries = await sql<{
    player: string;
    email: string | null;
    phone: string | null;
    points: number;
  }>(`select player, email, phone, points from raffle_entries`);
  if (entries.length === 0) {
    return { error: "empty" as const };
  }
  const weights = entries.map((e) => Math.max(1, e.points));
  const total = weights.reduce((n, w) => n + w, 0);
  let ticket = randomInt(total);
  let winner = entries[entries.length - 1];
  for (let i = 0; i < entries.length; i++) {
    ticket -= weights[i];
    if (ticket < 0) {
      winner = entries[i];
      break;
    }
  }
  const [row] = await sql<{ id: number; drawn_at: Date }>(
    `insert into raffle_draws(
       winner_player, winner_email, winner_phone, winner_points,
       entrants, total_weight, drawn_by
     ) values ($1,$2,$3,$4,$5,$6,$7)
     returning id, drawn_at`,
    [
      winner.player,
      winner.email,
      winner.phone,
      winner.points,
      entries.length,
      total,
      drawnBy,
    ],
  );
  return {
    winner: {
      name: displayNameFor(winner.player),
      email: winner.email,
      phone: winner.phone,
      emailMasked: maskEmail(winner.email),
      phoneMasked: maskPhone(winner.phone),
      points: winner.points,
      chance: Math.round((Math.max(1, winner.points) / total) * 1000) / 10,
    },
    draw: {
      id: row?.id ?? 0,
      entrants: entries.length,
      totalWeight: total,
      drawnBy,
      drawnAt: row?.drawn_at?.toISOString?.() ?? new Date().toISOString(),
    },
  };
}
