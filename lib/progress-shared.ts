/** Shared client/server types — no Node or DB imports. */

export const SIZE_POINTS = [10, 16, 24] as const;

export const ACHIEVEMENTS = [
  "first_crown",
  "quick_star",
  "classic_gem",
  "ultimate_legend",
  "style_trio",
  "five_games",
  "ten_games",
  "level_five",
] as const;

export type AchievementId = (typeof ACHIEVEMENTS)[number];

export type ProgressSnapshot = {
  points: number;
  level: number;
  gamesCompleted: number;
  achievements: AchievementId[];
  awarded?: number;
  newAchievements?: AchievementId[];
};

/** Points needed for one XP step. Bigger battles still grant more points. */
export const XP_PER_LEVEL = 10;

/**
 * Level always rises with each finished game, and also with XP from harder sizes.
 * So crowning a winner never leaves you on the same level.
 */
export function levelFor(points: number, gamesCompleted = 0) {
  const fromXp = 1 + Math.floor(Math.max(0, points) / XP_PER_LEVEL);
  const fromGames = 1 + Math.max(0, gamesCompleted);
  return Math.max(fromXp, fromGames);
}

export function xpIntoLevel(points: number, gamesCompleted = 0) {
  const level = levelFor(points, gamesCompleted);
  const floor = (level - 1) * XP_PER_LEVEL;
  if (points <= floor) {
    // Game-count pushed the level ahead of raw XP — show a filled bar.
    return { level, current: XP_PER_LEVEL, need: XP_PER_LEVEL };
  }
  return {
    level,
    current: Math.min(XP_PER_LEVEL, points - floor),
    need: XP_PER_LEVEL,
  };
}
