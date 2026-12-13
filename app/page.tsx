"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Loot } from "./loot";
import Image from "next/image";
import {
  Bookmark,
  Swords,
  Trophy,
  Play,
  Undo2,
  ArrowRight,
  Expand,
  ArrowUpRight,
  Check,
  Crown,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTitle, DialogContent } from "@/components/ui/dialog";
import pieces from "@/lib/pieces.json";

import { battles, bracket } from "@/lib/battles";
import { draft, record, sync, toggleSaved, usePlayer } from "@/lib/player";
const tabs = ["Battles", "Leaderboard", "Saved"] as const;
const icons = [Swords, Trophy, Bookmark];
const ids = pieces.map((_, i) => i);

function subscribeRoute(update: () => void) {
  window.addEventListener("hashchange", update);
  return () => window.removeEventListener("hashchange", update);
}

export default function Poll() {
  // Native links remember taps made before React has loaded.
  const route = useSyncExternalStore(
    subscribeRoute,
    () => location.hash,
    () => "",
  );
  const tab = tabs.find((name) => route === `#${name}`) ?? "Battles";
  const mode = battles.findIndex(({ name }) => route === `#${name}`);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);
  const { saved, ballots, pending, seeds, drafts } = usePlayer();
  const [detail, show] = useState<number | null>(null);

  const [error, failed] = useState(false);
  const [scores, setScores] = useState<{ pick: number; count: number }[]>();
  const [refresh, reload] = useState(0);

  const battle = battles[mode];
  const picks = ballots[mode] ?? [];

  const game = bracket(mode, picks, seeds[mode]);
  const rounds = Math.ceil(Math.log2((battle?.groups.length ?? 1) * 10));
  const round = game?.history.length ?? 0;
  const complete = game?.field.length === 1;
  const final = game?.field.length === 2;
  const winner = picks[picks.length - 1];
  const selected = drafts[mode] ?? [];
  const ready = selected.length === game?.quota;
  const score = (i: number) => scores?.find((t) => t.pick === i)?.count ?? 0;

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        await sync();
        if (tab === "Leaderboard") {
          const res = await fetch("/api/votes", { cache: "no-store" });
          if (!res.ok) throw Error();
          const data = await res.json();
          if (active) setScores(data);
        }
        if (active) failed(false);
      } catch {
        if (active) failed(true);
      }
    }
    load();
    window.addEventListener("online", load);
    return () => {
      active = false;
      window.removeEventListener("online", load);
    };
  }, [tab, refresh]);
  function change(next: number[], shuffle = false, selection: number[] = []) {
    record(mode, next, shuffle, selection);
    reload((n) => n + 1);
    window.scrollTo(0, 0);
  }
  function vote(id: number) {
    if (selected.includes(id))
      draft(
        mode,
        selected.filter((i) => i !== id),
      );
    else if (!ready || final) draft(mode, final ? [id] : [...selected, id]);
  }
  function advance() {
    if (!ready) return;
    change([...picks, ...selected]);
    if (final)
      void import("canvas-confetti").then(({ default: confetti }) =>
        confetti({
          particleCount: 145,
          spread: 110,
          origin: { y: 0.64 },
          disableForReducedMotion: true,
        }),
      );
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
          toggleSaved(i);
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
              <a
                href={`#${name}`}
                key={name}
                className={`tab t${i}`}
                aria-current={tab === name ? "page" : undefined}
                onClick={() => {
                  if (name === "Leaderboard") reload((n) => n + 1);
                }}
              >
                <Icon />
                {name}
                {i === 2 && <b>{saved.length}</b>}
              </a>
            );
          })}
        </div>
      </header>

      {!route &&
        [...battles.map((b) => b.name), "Saved", "Leaderboard"].map((name) => (
          <div className="opening" id={name} key={name} role="status">
            Opening {name}… <a href={`?retry=1#${name}`}>Reload</a>
          </div>
        ))}
      <main className={tab === "Battles" && battle ? "playing" : ""}>
        {error && (
          <div role="alert">
            {pending.length
              ? "Playing locally. Votes haven’t synced yet."
              : "Couldn’t load rankings."}{" "}
            <button onClick={() => reload((n) => n + 1)}>Retry</button>
          </div>
        )}
        {tab !== "Battles" ? (
          <>
            <div className="eyebrow">
              {tab === "Saved" ? "Your collection" : "Community votes"}
            </div>
            <h1>{tab === "Saved" ? "Saved pieces" : "Leaderboard"}</h1>
            {tab === "Leaderboard" && (
              <p>Every time a piece advances, it earns one vote.</p>
            )}
            {tab === "Saved" ? (
              saved.length ? (
                list(saved)
              ) : (
                <p>Open a piece and tap the bookmark to save it here.</p>
              )
            ) : !scores ? (
              !error && <p>Loading rankings…</p>
            ) : scores.length ? (
              list(ids.filter(score).sort((a, b) => score(b) - score(a)))
            ) : (
              <p>No votes yet. Play a battle to start the rankings.</p>
            )}
            <Button
              className="vote back"
              onClick={() => {
                location.hash = "Battles";
              }}
            >
              Back to battles <ArrowRight />
            </Button>
          </>
        ) : !battle || !game ? (
          <>
            <h1 className="logo">
              Jewel <em>Battle</em>
            </h1>
            <p className="intro">
              Keep half the jewels each round. Crown one winner.
            </p>
            <div className="eyebrow">Choose your battle</div>
            <section className="modes">
              {battles.map(({ name, groups }, i) => {
                const size = groups.length * 10,
                  count = ballots[i].length;
                return (
                  <a key={name} className={`mode tier${i}`} href={`#${name}`}>
                    <Loot tier={i} />
                    <span className="description">
                      <strong>{name}</strong>
                      <span>
                        {size} pieces <b>•</b> {Math.ceil(Math.log2(size))}{" "}
                        rounds
                      </span>
                    </span>
                    <span className="launch">
                      <Play fill="currentColor" size={17} />
                      {bracket(i, ballots[i], seeds[i])?.field.length === 1
                        ? "Results"
                        : count || drafts[i].length
                          ? "Resume"
                          : "Play"}
                    </span>
                  </a>
                );
              })}
            </section>
          </>
        ) : (
          <>
            <div className="controls">
              <Button
                variant="ghost"
                onClick={() => {
                  location.hash = "Battles";
                }}
              >
                <ArrowLeft />
                Battles
              </Button>
              <strong aria-live="polite">
                {complete
                  ? "Battle complete"
                  : `Round ${round + 1} / ${rounds}`}
              </strong>
              <Button
                disabled={!round}
                variant="ghost"
                onClick={() =>
                  change(
                    game.history.slice(0, -1).flat(),
                    false,
                    game.history[round - 1],
                  )
                }
              >
                <Undo2 />
                Undo
              </Button>
            </div>
            {complete ? (
              <section className="champ">
                <Crown />
                <h1>
                  Your <em>winner</em>
                </h1>
                <button onClick={() => show(winner)}>
                  <Image
                    unoptimized
                    width={320}
                    height={320}
                    alt=""
                    src={pieces[winner].image}
                  />
                  <h2>{pieces[winner].name}</h2>
                </button>
                <div className="actions">
                  <Button className="vote" onClick={() => change([], true)}>
                    Play again
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      location.hash = "Leaderboard";
                    }}
                  >
                    Leaderboard <ArrowRight />
                  </Button>
                </div>
                <div className="eyebrow">Finalists</div>
                {list(game.history[round - 2])}
              </section>
            ) : (
              <>
                <div className="track">
                  <div style={{ width: `${((round + 1) / rounds) * 100}%` }} />
                </div>

                <h1>
                  {final ? (
                    "Crown your winner"
                  ) : (
                    <>
                      Keep <em>{game.quota}</em> of {game.field.length}
                    </>
                  )}
                </h1>
                <p className="intro">
                  {final
                    ? "Tap your champion."
                    : `Tap to select or remove.${game.field.length % 2 ? " Half rounds up." : ""}`}
                </p>
                <section className="gridplay" key={round}>
                  {game.field.map((i) => (
                    <article
                      key={i}
                      className={selected.includes(i) ? "chosen" : ""}
                    >
                      <button
                        className="pick"
                        aria-pressed={selected.includes(i)}
                        aria-label={pieces[i].name}
                        disabled={ready && !selected.includes(i) && !final}
                        onClick={() => vote(i)}
                      >
                        <Image
                          unoptimized
                          width={600}
                          height={600}
                          src={pieces[i].image}
                          alt=""
                        />
                        <span>{pieces[i].name}</span>
                        <b>{selected.includes(i) && <Check />}</b>
                      </button>
                      <Button
                        className="inspect"
                        variant="ghost"
                        aria-label={`View ${pieces[i].name}`}
                        onClick={() => show(i)}
                      >
                        <Expand />
                      </Button>
                    </article>
                  ))}
                </section>
                <div className="dock">
                  <div aria-live="polite">
                    <strong>
                      {selected.length} / {game.quota}
                    </strong>{" "}
                    selected
                  </div>
                  <Button className="vote" disabled={!ready} onClick={advance}>
                    {ready
                      ? final
                        ? "Crown winner"
                        : "Lock in picks"
                      : `Pick ${game.quota - selected.length} more`}
                    <ArrowRight />
                  </Button>
                </div>
              </>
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
