"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  Bookmark,
  Heart,
  ChartNoAxesColumn,
  Undo2,
  ArrowRight,
  Expand,
  ArrowUpRight,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTitle, DialogContent } from "@/components/ui/dialog";
import pieces from "@/lib/pieces.json";

const rounds = pieces.length / 2;
type Vote = { round: number; pick: number | null };
type Results = { votes: Vote[]; totals: { pick: number; count: number }[] };
const tabs = ["Vote", "Leaderboard", "Saved"] as const;
const icons = [Heart, ChartNoAxesColumn, Bookmark];
const ids = pieces.map((_, i) => i);
function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  return () => window.removeEventListener("storage", update);
}

export default function Poll() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Vote");
  const stored = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem("mainpunkt-saved") ?? "",
    () => "",
  );
  const saved = ids.filter((i) => stored.split(",").includes(String(i)));
  const [detail, show] = useState<number | null>(null);
  const [data, setData] = useState<Results>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [refresh, reload] = useState(0);
  const votes = data?.votes ?? [];
  const round =
    Array.from({ length: rounds }, (_, i) => i).find(
      (i) => !votes.some((v) => v.round === i),
    ) ?? rounds;
  const complete = round === rounds;
  const score = (i: number) =>
    data?.totals.find((t) => t.pick === i)?.count ?? 0;
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/votes", { signal: controller.signal, cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw Error();
        const next = await res.json();
        if (!controller.signal.aborted) {
          setData(next);
          setError(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [refresh]);
  async function submit(pick: number | null, undo = false) {
    if (!data || busy || error) return;
    setBusy(true);
    const target = undo ? round - 1 : round;
    try {
      const res = await fetch("/api/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ round: target, pick, undo }),
      });
      if (!res.ok) throw Error();
      setData({
        ...data,
        votes: undo
          ? votes.filter((v) => v.round !== target)
          : [...votes, { round, pick }],
      });
      if (round === rounds - 1 && !undo) reload((n) => n + 1);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  function bookmark(i: number) {
    const active = saved.includes(i);
    return (
      <Button
        variant="ghost"
        className="save"
        aria-pressed={active}
        aria-label={`${active ? "Remove" : "Save"} ${pieces[i].name}`}
        onClick={() => {
          const next = active ? saved.filter((n) => n !== i) : [...saved, i];
          localStorage.setItem("mainpunkt-saved", next.join(","));
          window.dispatchEvent(new Event("storage"));
        }}
      >
        <Bookmark fill={active ? "currentColor" : "none"} />
      </Button>
    );
  }
  function list(items: number[]) {
    return (
      <section className="list">
        {items.map((i) => (
          <article key={i}>
            {tab === "Leaderboard" && (
              <span>
                {score(i)
                  ? 1 + items.filter((j) => score(j) > score(i)).length
                  : "–"}
              </span>
            )}
            <button onClick={() => show(i)}>
              <Image
                unoptimized
                width={72}
                height={72}
                alt=""
                src={pieces[i].image}
              />
              <div>
                <h2>{pieces[i].name}</h2>
                <p>{pieces[i].material}</p>
              </div>
            </button>
            {tab === "Leaderboard" && (
              <small>
                {score(i)} {score(i) === 1 ? "vote" : "votes"}
              </small>
            )}
            {bookmark(i)}
          </article>
        ))}
      </section>
    );
  }
  const disabled = !data || busy || error;
  return (
    <>
      <header>
        <div className="bar">
          <div className="brand">
            <svg
              width="35"
              height="36"
              viewBox="0 0 36 36"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            >
              <path d="M18 1 33 17 18 35 3 17Z M3 17H33 M18 1 11 17 18 35 25 17Z M10 10H26L18 17 10 10Z" />
            </svg>
            MAINPUNKT
          </div>
          {tabs.map((name, i) => {
            const Icon = icons[i];
            return (
              <Button
                variant="ghost"
                key={name}
                className={`tab t${i}`}
                aria-pressed={tab === name}
                disabled={busy}
                onClick={() => {
                  setTab(name);
                  if (name === "Leaderboard") reload((n) => n + 1);
                }}
              >
                <Icon />
                {name}
                {i === 2 && <b>{saved.length}</b>}
              </Button>
            );
          })}
        </div>
      </header>
      <main>
        {error && (
          <div role="alert">
            Couldn’t sync votes.{" "}
            <button onClick={() => reload((n) => n + 1)}>Retry</button>
          </div>
        )}
        {tab === "Vote" && !complete ? (
          <>
            <div className="eyebrow" aria-live="polite">
              Round {String(round + 1).padStart(2, "0")} of{" "}
              {String(rounds).padStart(2, "0")}
            </div>
            <h1>
              Which would you <em>wear?</em>
            </h1>
            <div className="progress">
              {Array.from({ length: rounds }, (_, n) => (
                <i key={n} className={n <= round ? "on" : ""} />
              ))}
            </div>
            <section className="pair" key={round}>
              {[2 * round, 2 * round + 1].map((i) => (
                <article key={i}>
                  <div className="photo">
                    <button
                      className="zoom"
                      onClick={() => show(i)}
                      aria-label={`View ${pieces[i].name}`}
                    >
                      <Image
                        unoptimized
                        fill
                        loading="eager"
                        src={pieces[i].image}
                        alt={pieces[i].name}
                      />
                      <span>
                        <Expand size={18} />
                      </span>
                    </button>
                    {bookmark(i)}
                  </div>
                  <div className="info">
                    <div>
                      <h2>{pieces[i].name}</h2>
                      <p>{pieces[i].material}</p>
                    </div>
                    <Button
                      className="vote"
                      disabled={disabled}
                      onClick={() => submit(i)}
                      aria-label={`Vote for ${pieces[i].name}`}
                    >
                      <Heart /> Vote
                    </Button>
                  </div>
                </article>
              ))}
              <em className="versus">vs</em>
            </section>
            <div className="actions">
              <Button
                variant="ghost"
                disabled={disabled || !round}
                onClick={() => submit(null, true)}
              >
                <Undo2 />
                Undo
              </Button>
              <span />
              <Button
                variant="ghost"
                disabled={disabled}
                onClick={() => submit(null)}
              >
                Skip pair
                <ArrowRight />
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="eyebrow">
              {tab === "Vote"
                ? "All rounds complete"
                : tab === "Saved"
                  ? "Your collection"
                  : "Community votes"}
            </div>
            <h1>
              {tab === "Vote"
                ? "Your picks"
                : tab === "Saved"
                  ? "Saved pieces"
                  : "Leaderboard"}
            </h1>
            {tab === "Saved" &&
              (saved.length ? (
                list(saved)
              ) : (
                <p>Use the bookmark on a piece to save it here.</p>
              ))}
            {tab === "Leaderboard" &&
              (!data ? (
                <p>Loading votes…</p>
              ) : data.totals.length ? (
                list([...ids].sort((a, b) => score(b) - score(a)))
              ) : (
                <p>No votes yet. Choose a piece to start the rankings.</p>
              ))}
            {tab === "Vote" && (
              <>
                <div className="actions">
                  <Button
                    variant="ghost"
                    disabled={disabled}
                    onClick={() => submit(null, true)}
                  >
                    <Undo2 />
                    Undo last round
                  </Button>
                  <Button
                    className="vote"
                    onClick={() => {
                      setTab("Leaderboard");
                      reload((n) => n + 1);
                    }}
                  >
                    <Check />
                    View leaderboard
                  </Button>
                </div>
                {list(votes.flatMap((v) => (v.pick === null ? [] : [v.pick])))}
              </>
            )}
            {tab !== "Vote" && (
              <Button className="vote back" onClick={() => setTab("Vote")}>
                {complete ? "See your picks" : "Back to voting"}
                <ArrowRight />
              </Button>
            )}
          </>
        )}
      </main>
      <Dialog
        open={detail !== null}
        onOpenChange={(open) => {
          if (!open) show(null);
        }}
      >
        {detail !== null && (
          <DialogContent className="detail" aria-describedby={undefined}>
            <Image
              unoptimized
              src={pieces[detail].image}
              alt={pieces[detail].name}
              width={600}
              height={600}
            />
            <DialogTitle>{pieces[detail].name}</DialogTitle>
            <p>{pieces[detail].material}</p>
            <div>
              {bookmark(detail)}
              <a
                href={pieces[detail].url}
                target="_blank"
                rel="noopener noreferrer"
              >
                View on Mainpunkt <ArrowUpRight size={16} />
              </a>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
