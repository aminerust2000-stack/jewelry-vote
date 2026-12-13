"use client";

import { ar } from "@/lib/ar";
import { clearAwardFlash, useProgress } from "@/lib/progress-client";
import { xpIntoLevel } from "@/lib/progress-shared";
import { useEffect } from "react";

export function RewardBanner({ active }: { active: boolean }) {
  const progress = useProgress();
  const awarded = progress.lastAwarded;
  const unlocked = progress.lastNewAchievements ?? [];
  const xp = xpIntoLevel(progress.points);

  useEffect(() => {
    if (!active || !awarded) return;
    const t = window.setTimeout(() => clearAwardFlash(), 8000);
    return () => window.clearTimeout(t);
  }, [active, awarded]);

  if (!active || progress.gamesCompleted < 1) return null;

  return (
    <div className="reward" aria-live="polite">
      {awarded ? (
        <p className="reward-gain">
          {ar.gained} <strong>+{awarded}</strong>{" "}
          {awarded === 1 ? ar.points : ar.pointsPlural}
        </p>
      ) : null}
      <div className="reward-level">
        <span>
          {ar.level} {xp.level}
        </span>
        <div className="reward-bar">
          <i style={{ width: `${Math.min(100, (xp.current / xp.need) * 100)}%` }} />
        </div>
        <small>
          {xp.current}/{xp.need}
        </small>
      </div>
      <p className="reward-meta">
        {progress.gamesCompleted} {ar.gamesPlayed} · {progress.points}{" "}
        {ar.pointsPlural}
      </p>
      {unlocked.length > 0 && (
        <ul className="reward-achs">
          {unlocked.map((id) => (
            <li key={id}>
              <span>{ar.achievementUnlocked}</span>{" "}
              {ar.achievements[id] ?? id}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
