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

export function levelFor(points: number) {
  return 1 + Math.floor(Math.max(0, points) / 20);
}

export function xpIntoLevel(points: number) {
  const level = levelFor(points);
  const floor = (level - 1) * 20;
  return { level, current: points - floor, need: 20 };
}
