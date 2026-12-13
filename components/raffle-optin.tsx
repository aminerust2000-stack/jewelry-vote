"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ar } from "@/lib/ar";
import {
  markRaffleJoined,
  useProgress,
} from "@/lib/progress-client";
import { play } from "@/lib/sfx";

type Props = {
  playerKey: string;
  eligible: boolean;
};

export function RaffleOptIn({ playerKey, eligible }: Props) {
  const progress = useProgress();
  const [email, setEmail] = useState(progress.raffleEmail ?? "");
  const [phone, setPhone] = useState(progress.rafflePhone ?? "");
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(progress.raffleJoined);

  const serverReady =
    progress.gamesCompleted >= 1 || Boolean(progress.lastAwarded);

  if (!eligible || hidden) return null;
  if (!serverReady) {
    return (
      <aside className="raffle soft">
        <p className="raffle-meta">{ar.raffleSaving}</p>
      </aside>
    );
  }

  if (done || progress.raffleJoined) {
    return (
      <aside className="raffle soft">
        <p className="raffle-title">{ar.raffleJoined}</p>
        <p className="raffle-meta">
          {progress.points} {ar.pointsPlural} · {ar.raffleThanks}
        </p>
      </aside>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!playerKey || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/raffle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          player: playerKey,
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (body.error === "bad_email") setError(ar.raffleBadEmail);
        else if (body.error === "bad_phone") setError(ar.raffleBadPhone);
        else if (body.error === "need_game") setError(ar.raffleNeedOne);
        else setError(ar.raffleError);
        return;
      }
      play("win");
      const nextEmail =
        (typeof body.entry?.email === "string" && body.entry.email) ||
        email.trim() ||
        null;
      const nextPhone =
        (typeof body.entry?.phone === "string" && body.entry.phone) ||
        phone.trim() ||
        null;
      markRaffleJoined(nextEmail, nextPhone);
      setDone(true);
    } catch {
      setError(ar.raffleError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="raffle">
      <p className="raffle-title">{ar.raffleTitle}</p>
      <p className="raffle-hint">{ar.raffleHint}</p>
      <form className="raffle-form" onSubmit={(e) => void submit(e)}>
        <label>
          <span>{ar.raffleEmail}</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder="name@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          <span>{ar.rafflePhone}</span>
          <input
            type="tel"
            name="phone"
            autoComplete="tel"
            inputMode="tel"
            placeholder="+966…"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </label>
        {error && (
          <p className="raffle-error" role="alert">
            {error}
          </p>
        )}
        <div className="raffle-actions">
          <Button className="vote" type="submit" disabled={busy}>
            {ar.raffleJoin}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              play("tap");
              setHidden(true);
            }}
          >
            {ar.raffleLater}
          </Button>
        </div>
      </form>
    </aside>
  );
}
