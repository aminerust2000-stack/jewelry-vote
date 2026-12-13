"use client";

import { useEffect, useState } from "react";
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
  Crown,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTitle, DialogContent } from "@/components/ui/dialog";
import pieces from "@/lib/pieces.json";

import { battles, categories } from "@/lib/battles";
import { record, sync, toggleSaved, usePlayer } from "@/lib/player";
const tabs = ["Battles", "Leaderboard", "Saved"] as const;
const icons = [Heart, ChartNoAxesColumn, Bookmark];
const ids = pieces.map((_, i) => i);

export default function Poll() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Battles");
  const [mode, choose] = useState(-1);
  const { saved, ballots, pending } = usePlayer();
  const [detail, show] = useState<number | null>(null);
  const [picked, highlight] = useState<number | null>(null);
  const [error, failed] = useState(false);
  const [scores, setScores] = useState<{ pick: number; count: number }[]>();
  const [refresh, reload] = useState(0);
  const busy = picked !== null;
  const battle = battles[mode];
  const picks = ballots[mode] ?? [];
  const round = picks.length;
  const rounds = battle?.groups.length ?? 0;
  const final = round === rounds;
  const complete = round > rounds;
  const category = categories[battle?.groups[round]];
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
  function change(next: number[]) {
    record(mode, next);
    reload((n) => n + 1);
    window.scrollTo(0, 0);
  }
  function vote(id: number) {
    if (busy) return;
    highlight(id);
    window.setTimeout(() => {
      change([...picks, id]);
      highlight(null);
    }, 380);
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
              <Button
                variant="ghost"
                key={name}
                className={`tab t${i}`}
                aria-pressed={tab === name}
                disabled={busy}
                onClick={() => {
                  if (name === "Battles") choose(-1);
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
              <p>
                Each round pick earns one vote. The winner earns one more in the
                final.
              </p>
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
                choose(-1);
                setTab("Battles");
              }}
            >
              Back to battles <ArrowRight />
            </Button>
          </>
        ) : !battle ? (
          <>
            <div className="eyebrow">The jewelry game</div>
            <h1>
              Choose your <em>battle</em>
            </h1>
            <p className="intro">
              Pick one piece from every ten. Then crown your favorite.
            </p>
            <section className="modes">
              {battles.map(({ cover, name, groups }, i) => {
                const count = ballots[i].length;
                return (
                  <button className="mode" key={name} onClick={() => choose(i)}>
                    <Image
                      unoptimized
                      fill
                      src={pieces[cover].image}
                      alt=""
                      loading="eager"
                    />
                    <span className="badge">{name}</span>
                    <span className="caption">
                      <strong>{groups.length * 10} pieces</strong>
                      <span>
                        {count > groups.length
                          ? "See winner"
                          : count
                            ? "Resume battle"
                            : `${groups.length} rounds + final`}
                      </span>
                    </span>
                    <span className="go">
                      <ArrowRight />
                    </span>
                  </button>
                );
              })}
            </section>
          </>
        ) : (
          <>
            <div className="controls">
              <Button
                disabled={busy}
                variant="ghost"
                onClick={() => choose(-1)}
              >
                <ArrowLeft />
                Battles
              </Button>
              <strong aria-live="polite">
                {complete
                  ? "Battle complete"
                  : final
                    ? "Final"
                    : `Round ${round + 1} of ${rounds}`}
              </strong>
              <Button
                disabled={busy || !round}
                variant="ghost"
                onClick={() => change(picks.slice(0, -1))}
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
                <button onClick={() => show(picks[rounds])}>
                  <Image
                    unoptimized
                    width={320}
                    height={320}
                    alt=""
                    src={pieces[picks[rounds]].image}
                  />
                  <h2>{pieces[picks[rounds]].name}</h2>
                </button>
                <div className="actions">
                  <Button className="vote" onClick={() => change([])}>
                    Play again
                  </Button>
                  <Button variant="ghost" onClick={() => setTab("Leaderboard")}>
                    Leaderboard <ArrowRight />
                  </Button>
                </div>
                <div className="eyebrow">Round winners</div>
                {list(picks.slice(0, -1))}
              </section>
            ) : (
              <>
                <h1>
                  {final ? (
                    <>
                      Crown your <em>favorite</em>
                    </>
                  ) : (
                    category.name
                  )}
                </h1>
                <p className="intro">
                  Tap a piece to vote. Tap the expand icon for details.
                </p>
                <section className="tiles" key={round}>
                  {(final ? picks : category.ids).map((i) => (
                    <article key={i} className={picked === i ? "chosen" : ""}>
                      <button
                        className="pick"
                        aria-label={`Vote for ${pieces[i].name}`}
                        disabled={busy}
                        onClick={() => vote(i)}
                      >
                        <Image
                          unoptimized
                          width={320}
                          height={320}
                          src={pieces[i].image}
                          alt=""
                        />
                        <span>
                          {pieces[i].name.split(" ").slice(0, -1).join(" ")}
                        </span>
                        {picked === i && (
                          <b>
                            <Check />
                          </b>
                        )}
                      </button>
                      <Button
                        className="inspect"
                        variant="ghost"
                        aria-label={`View ${pieces[i].name}`}
                        disabled={busy}
                        onClick={() => show(i)}
                      >
                        <Expand />
                      </Button>
                    </article>
                  ))}
                </section>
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
