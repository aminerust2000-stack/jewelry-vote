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
  ArrowLeft,
  Expand,
  ArrowUpRight,
  Check,
  Crown,
  ArrowRight,
  Volume2,
  VolumeX,
  Share2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTitle, DialogContent } from "@/components/ui/dialog";
import pieces from "@/lib/pieces.json";
import { battles, bracket, levels } from "@/lib/battles";
import { draft, record, sync, toggleSaved, usePlayer } from "@/lib/player";
import { ar, materialLabel, pieceLabel } from "@/lib/ar";
import { isMuted, play, setMuted, subscribeMute } from "@/lib/sfx";

const tabs = [
  { id: "Battles", label: ar.battles, Icon: Swords },
  { id: "Leaderboard", label: ar.leaderboard, Icon: Trophy },
  { id: "Saved", label: ar.saved, Icon: Bookmark },
] as const;

const ids = pieces.map((_, i) => i);

function subscribeRoute(update: () => void) {
  window.addEventListener("hashchange", update);
  return () => window.removeEventListener("hashchange", update);
}

export default function Poll() {
  const route = useSyncExternalStore(
    subscribeRoute,
    () => location.hash,
    () => "",
  );
  const tab = tabs.find(({ id }) => route === `#${id}`)?.id ?? "Battles";
  const mode = battles.findIndex(({ name }) => route === `#${name}`);
  const { saved, ballots, pending, seeds, drafts } = usePlayer();
  const [shared, setShared] = useState(false);
  const [detail, show] = useState<number | null>(null);
  const [burst, setBurst] = useState(false);
  const [error, failed] = useState(false);
  const [scores, setScores] = useState<{ pick: number; count: number }[]>();
  const [refresh, reload] = useState(0);
  const muted = useSyncExternalStore(subscribeMute, isMuted, () => false);

  const battle = battles[mode];
  const picks = ballots[mode] ?? [];
  const game = bracket(mode, picks, seeds[mode]);
  const rounds = levels((battle?.groups.length ?? 1) * 10);
  const round = game?.history.length ?? 0;
  const complete = game?.field.length === 1;
  const final = game?.field.length === 2;
  const winner = picks[picks.length - 1];
  const selected = drafts[mode] ?? [];
  const ready = selected.length === game?.quota;
  const score = (i: number) => scores?.find((t) => t.pick === i)?.count ?? 0;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);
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

  function go(hash: string) {
    play("whoosh");
    location.hash = hash;
  }
  async function shareGame() {
    const url = `${location.origin}${location.pathname}`;
    const payload = {
      title: "MAINPUNKT · معركة الجواهر",
      text: ar.shareText,
      url,
    };
    try {
      if (navigator.share) {
        await navigator.share(payload);
        play("tap");
        return;
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      play("select");
      setShared(true);
      window.setTimeout(() => setShared(false), 1600);
    } catch {
      /* clipboard blocked in this browser */
    }
  }
  function change(next: number[], shuffle = false, selection: number[] = []) {
    record(mode, next, shuffle, selection);
    reload((n) => n + 1);
    window.scrollTo(0, 0);
  }
  function vote(id: number) {
    if (selected.includes(id)) {
      play("tap");
      draft(
        mode,
        selected.filter((i) => i !== id),
      );
    } else if (!ready || final) {
      play("select");
      draft(mode, final ? [id] : [...selected, id]);
    }
  }
  function advance() {
    if (!ready) return;
    play(final ? "win" : "lock");
    change([...picks, ...selected]);
    if (final) {
      setBurst(true);
      void import("canvas-confetti").then(({ default: confetti }) =>
        confetti({
          particleCount: 180,
          spread: 120,
          origin: { y: 0.62 },
          disableForReducedMotion: true,
        }),
      );
      window.setTimeout(() => setBurst(false), 1400);
    }
  }
  function bookmark(i: number) {
    const active = saved.includes(i);
    return (
      <Button
        variant="ghost"
        className="save"
        aria-pressed={active}
        aria-label={`${active ? ar.remove : ar.save} ${pieceLabel(pieces[i].name)}`}
        onClick={() => {
          play("tap");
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
          <article key={i} className="rise">
            {tab === "Leaderboard" && (
              <span>
                {score(i)
                  ? 1 + items.filter((j) => score(j) > score(i)).length
                  : "–"}
              </span>
            )}
            <button
              onClick={() => {
                play("tap");
                show(i);
              }}
            >
              <Image
                unoptimized
                width={96}
                height={96}
                alt=""
                src={pieces[i].image}
              />
              <div>
                <h2>{pieceLabel(pieces[i].name)}</h2>
                <p>{materialLabel(pieces[i].material)}</p>
              </div>
            </button>
            {tab === "Leaderboard" && (
              <small>
                {score(i)} {score(i) === 1 ? ar.vote : ar.votes}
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
          <a
            className="brand"
            href="#Battles"
            onClick={() => play("whoosh")}
            aria-label={ar.battles}
          >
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
          </a>
          <nav className="nav" aria-label="القائمة">
            {tabs.map(({ id, label, Icon }, i) => (
              <a
                href={`#${id}`}
                key={id}
                className="tab"
                aria-current={tab === id ? "page" : undefined}
                onClick={() => {
                  play("tap");
                  if (id === "Leaderboard") reload((n) => n + 1);
                }}
              >
                <Icon />
                <span className="tab-label">{label}</span>
                {i === 2 && <b>{saved.length}</b>}
              </a>
            ))}
            <Button
              variant="ghost"
              className="icon-btn"
              aria-pressed={muted}
              aria-label={muted ? ar.unmute : ar.mute}
              onClick={() => {
                const next = !isMuted();
                setMuted(next);
                if (!next) play("tap");
              }}
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </Button>
            <Button
              variant="ghost"
              className="icon-btn share"
              aria-label={ar.share}
              onClick={() => void shareGame()}
            >
              <Share2 />
              <span className="tab-label">{shared ? ar.shared : ar.share}</span>
            </Button>
          </nav>
        </div>
      </header>

      {!route &&
        [...battles.map((b) => b.name), "Saved", "Leaderboard"].map((name) => (
          <div className="opening" id={name} key={name} role="status">
            {ar.opening} {name}… <a href={`?retry=1#${name}`}>{ar.reload}</a>
          </div>
        ))}

      <main className={tab === "Battles" && battle ? "playing" : ""}>
        {error && (
          <div role="alert">
            {pending.length ? ar.syncLocal : ar.syncFail}{" "}
            <button onClick={() => reload((n) => n + 1)}>{ar.retry}</button>
          </div>
        )}
        {tab !== "Battles" ? (
          <>
            <div className="eyebrow">
              {tab === "Saved" ? ar.collection : ar.community}
            </div>
            <h1>{tab === "Saved" ? ar.savedTitle : ar.boardTitle}</h1>
            {tab === "Leaderboard" && <p>{ar.voteHelp}</p>}
            {tab === "Saved" ? (
              saved.length ? (
                list(saved)
              ) : (
                <p>{ar.emptySaved}</p>
              )
            ) : !scores ? (
              !error && <p>{ar.loading}</p>
            ) : scores.length ? (
              list(ids.filter(score).sort((a, b) => score(b) - score(a)))
            ) : (
              <p>{ar.emptyBoard}</p>
            )}
            <Button className="vote back" onClick={() => go("Battles")}>
              {ar.backBattles} <ArrowLeft />
            </Button>
          </>
        ) : !battle || !game ? (
          <>
            <h1 className="logo">
              {ar.jewel} <em>{ar.battle}</em>
            </h1>
            <p className="intro">{ar.intro}</p>
            <div className="eyebrow">{ar.choose}</div>
            <section className="modes">
              {battles.map(({ name, groups }, i) => {
                const size = groups.length * 10;
                const count = ballots[i].length;
                return (
                  <a
                    key={name}
                    className={`mode tier${i} rise`}
                    href={`#${name}`}
                    onClick={() => play("whoosh")}
                  >
                    <Loot tier={i} />
                    <span className="description">
                      <strong>{ar.modes[i]}</strong>
                      <span>
                        {size} {ar.pieces} <b>•</b> {levels(size)} {ar.rounds}
                      </span>
                    </span>
                    <span className="launch">
                      <Play fill="currentColor" size={17} />
                      {bracket(i, ballots[i], seeds[i])?.field.length === 1
                        ? ar.results
                        : count || drafts[i].length
                          ? ar.resume
                          : ar.play}
                    </span>
                  </a>
                );
              })}
            </section>
          </>
        ) : (
          <>
            <div className="controls">
              <Button variant="ghost" onClick={() => go("Battles")}>
                <ArrowRight />
                {ar.battles}
              </Button>
              <strong aria-live="polite">
                {complete
                  ? ar.battleDone
                  : `${ar.round} ${round + 1} / ${rounds}`}
              </strong>
              <Button
                disabled={!round}
                variant="ghost"
                onClick={() => {
                  play("whoosh");
                  change(
                    game.history.slice(0, -1).flat(),
                    false,
                    game.history[round - 1],
                  );
                }}
              >
                <Undo2 />
                {ar.undo}
              </Button>
            </div>
            {complete ? (
              <section className={`champ ${burst ? "burst" : ""}`}>
                <Crown />
                <h1>
                  <em>{ar.winnerTitle}</em>
                </h1>
                <button
                  onClick={() => {
                    play("tap");
                    show(winner);
                  }}
                >
                  <Image
                    unoptimized
                    width={560}
                    height={560}
                    alt=""
                    src={pieces[winner].image}
                  />
                  <h2>{pieceLabel(pieces[winner].name)}</h2>
                </button>
                <div className="actions">
                  <Button
                    className="vote"
                    onClick={() => {
                      play("whoosh");
                      change([], true);
                    }}
                  >
                    {ar.playAgain}
                  </Button>
                  <Button variant="ghost" onClick={() => go("Leaderboard")}>
                    {ar.leaderboard} <ArrowLeft />
                  </Button>
                </div>
                <div className="eyebrow">{ar.finalists}</div>
                {list(game.history[round - 2])}
              </section>
            ) : (
              <>
                <div className="track">
                  <div style={{ width: `${((round + 1) / rounds) * 100}%` }} />
                </div>
                <h1>
                  {final ? (
                    ar.crownTitle
                  ) : (
                    <>
                      {ar.keep} <em>{game.quota}</em> {ar.of}{" "}
                      {game.field.length}
                    </>
                  )}
                </h1>
                <p className="intro">
                  {final
                    ? ar.tapChampion
                    : `${ar.tapSelect}${game.field.length % 2 ? ` ${ar.halfUp}` : ""}`}
                </p>
                <section className="gridplay" key={round}>
                  {game.field.map((i, index) => (
                    <article
                      key={i}
                      className={`rise ${selected.includes(i) ? "chosen" : ""}`}
                      style={{
                        animationDelay: `${Math.min(index, 11) * 35}ms`,
                      }}
                    >
                      <button
                        className="pick"
                        aria-pressed={selected.includes(i)}
                        aria-label={pieceLabel(pieces[i].name)}
                        disabled={ready && !selected.includes(i) && !final}
                        onClick={() => vote(i)}
                      >
                        <Image
                          unoptimized
                          width={900}
                          height={900}
                          src={pieces[i].image}
                          alt=""
                        />
                        <span>{pieceLabel(pieces[i].name)}</span>
                        <b>{selected.includes(i) && <Check />}</b>
                      </button>
                      <Button
                        className="inspect"
                        variant="ghost"
                        aria-label={`${ar.view} ${pieceLabel(pieces[i].name)}`}
                        onClick={() => {
                          play("tap");
                          show(i);
                        }}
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
                    {ar.selected}
                  </div>
                  <Button className="vote" disabled={!ready} onClick={advance}>
                    {ready
                      ? final
                        ? ar.crown
                        : ar.lock
                      : `${ar.pickMore} ${game.quota - selected.length} ${ar.more}`}
                    <ArrowLeft />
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
              alt={pieceLabel(pieces[detail].name)}
              width={900}
              height={900}
            />
            <DialogTitle>{pieceLabel(pieces[detail].name)}</DialogTitle>
            <p>{materialLabel(pieces[detail].material)}</p>
            <div>
              {bookmark(detail)}
              <a
                href={pieces[detail].url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {ar.mainpunkt} <ArrowUpRight size={16} />
              </a>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
