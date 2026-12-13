"use client";

import { xpIntoLevel } from "@/lib/progress-shared";
import { useProgress } from "@/lib/progress-client";
import { ar } from "@/lib/ar";

export function ProgressChip() {
  const progress = useProgress();
  if (progress.gamesCompleted < 1 && progress.points < 1) return null;
  const xp = xpIntoLevel(progress.points, progress.gamesCompleted);
  const level = Math.max(progress.level || 1, xp.level);
  return (
    <div className="progress-chip" title={`${progress.points} ${ar.pointsPlural}`}>
      <span className="progress-chip-level">
        {ar.level} {level}
      </span>
      <span className="progress-chip-bar" aria-hidden>
        <i style={{ width: `${Math.min(100, (xp.current / xp.need) * 100)}%` }} />
      </span>
      <span className="progress-chip-pts">
        {progress.points} {progress.points === 1 ? ar.points : ar.pointsPlural}
      </span>
    </div>
  );
}
