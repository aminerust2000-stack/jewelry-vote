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
      <div className="reward-glow" aria-hidden />
      {awarded ? (
        <p className="reward-gain">
          <span>{ar.gained}</span>
          <strong>+{awarded}</strong>
          <em>{awarded === 1 ? ar.points : ar.pointsPlural}</em>
        </p>
      ) : (
        <p className="reward-gain quiet">
          <strong>{progress.points}</strong>
          <em>{ar.pointsPlural}</em>
        </p>
      )}
      <div className="reward-level">
        <span className="reward-level-tag">
          {ar.level} {xp.level}
        </span>
        <div className="reward-bar">
          <i
            style={{ width: `${Math.min(100, (xp.current / xp.need) * 100)}%` }}
          />
        </div>
        <small>
          {xp.current}/{xp.need}
        </small>
      </div>
      {progress.leveledUp && (
        <p className="reward-levelup">
          {ar.levelUp}
          {progress.previousLevel
            ? ` ${progress.previousLevel} → ${xp.level}`
            : ""}
        </p>
      )}
      <p className="reward-meta">
        {progress.displayName && <b>{progress.displayName}</b>}
        {progress.displayName ? " · " : ""}
        {progress.gamesCompleted} {ar.gamesPlayed}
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
