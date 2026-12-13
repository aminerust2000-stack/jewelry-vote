import { useSyncExternalStore } from "react";
import type { AchievementId, ProgressSnapshot } from "./progress-shared";

export type ClientProgress = ProgressSnapshot & {
  displayName?: string;
  raffleJoined: boolean;
  raffleEmail?: string | null;
  rafflePhone?: string | null;
  lastAwarded?: number;
  lastNewAchievements?: AchievementId[];
  leveledUp?: boolean;
  previousLevel?: number;
};

const empty: ClientProgress = {
  points: 0,
  level: 1,
  gamesCompleted: 0,
  achievements: [],
  raffleJoined: false,
};

let current: ClientProgress = { ...empty };
let hydrated = false;
const subscribers = new Set<() => void>();

function emit() {
  subscribers.forEach((fn) => fn());
}

function readCache(): ClientProgress {
  try {
    const raw = localStorage.getItem("jewelry-progress");
    if (!raw) return { ...empty };
    const parsed = JSON.parse(raw) as ClientProgress;
    return {
      ...empty,
      ...parsed,
      achievements: Array.isArray(parsed.achievements)
        ? parsed.achievements
        : [],
    };
  } catch {
    return { ...empty };
  }
}

function writeCache(next: ClientProgress) {
  current = next;
  try {
    localStorage.setItem("jewelry-progress", JSON.stringify(next));
  } catch {
    /* session only */
  }
  emit();
}

export function snapshotProgress() {
  if (typeof window === "undefined") return empty;
  if (!hydrated) {
    current = readCache();
    hydrated = true;
  }
  return current;
}

function subscribe(fn: () => void) {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}

export function useProgress() {
  return useSyncExternalStore(subscribe, snapshotProgress, () => empty);
}

export function applyProgress(
  patch: Partial<ClientProgress> & ProgressSnapshot,
) {
  const prev = snapshotProgress();
  const leveledUp =
    typeof patch.level === "number" && patch.level > prev.level;
  writeCache({
    ...prev,
    ...patch,
    lastAwarded: patch.awarded ?? prev.lastAwarded,
    lastNewAchievements: patch.newAchievements ?? prev.lastNewAchievements,
    leveledUp: leveledUp || (patch.awarded ? false : prev.leveledUp),
    previousLevel: leveledUp ? prev.level : prev.previousLevel,
  });
}

export function clearAwardFlash() {
  const prev = snapshotProgress();
  if (
    !prev.lastAwarded &&
    !prev.lastNewAchievements?.length &&
    !prev.leveledUp
  ) {
    return;
  }
  writeCache({
    ...prev,
    lastAwarded: undefined,
    lastNewAchievements: undefined,
    leveledUp: undefined,
    previousLevel: undefined,
  });
}

export function markRaffleJoined(email: string | null, phone: string | null) {
  const prev = snapshotProgress();
  writeCache({
    ...prev,
    raffleJoined: true,
    // Contacts stay on this device only — never re-fetched from the server.
    raffleEmail: email,
    rafflePhone: phone,
  });
}

export async function refreshProgress(player: string) {
  if (!player) return;
  const res = await fetch(`/api/progress?player=${encodeURIComponent(player)}`, {
    cache: "no-store",
  });
  if (!res.ok) return;
  const data = (await res.json()) as ProgressSnapshot & {
    displayName?: string;
    raffleJoined?: boolean;
  };
  const prev = snapshotProgress();
  applyProgress({
    points: data.points,
    level: data.level,
    gamesCompleted: data.gamesCompleted,
    achievements: data.achievements,
    displayName: data.displayName,
    raffleJoined: Boolean(data.raffleJoined) || prev.raffleJoined,
  });
}
