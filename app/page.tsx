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
  Sparkles,
  Flower2,
  Link2,
  Circle,
  Watch,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTitle, DialogContent } from "@/components/ui/dialog";
import pieces from "@/lib/pieces.json";
import {
  battles,
  bracket,
  fieldIds,
  gamesFor,
  levels,
  pack,
  parseRoute,
  routeFor,
  sizes,
  styles,
  unpack,
} from "@/lib/battles";
import {
  draft,
  ensurePlaySession,
  record,
  sync,
  toggleSaved,
  usePlayer,
} from "@/lib/player";
import { refreshProgress, useProgress } from "@/lib/progress-client";
import { ar, materialLabel, pieceLabel } from "@/lib/ar";
import { isMuted, play, setMuted, subscribeMute } from "@/lib/sfx";
import { ProgressChip } from "@/components/progress-chip";
import { RewardBanner } from "@/components/reward-banner";
import { RaffleOptIn } from "@/components/raffle-optin";

const tabs = [
  { id: "Battles", label: ar.battles, Icon: Swords },
  { id: "Leaderboard", label: ar.leaderboard, Icon: Trophy },
  { id: "Saved", label: ar.saved, Icon: Bookmark },
] as const;

const styleIcons = [Sparkles, Flower2, Link2, Circle, Watch] as const;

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
  const parsed = parseRoute(route);
  const tab = "tab" in parsed && parsed.tab ? parsed.tab : "Battles";
  const sizeIndex = "size" in parsed ? parsed.size : undefined;
  const styleIndex = "style" in parsed ? parsed.style : undefined;
  const mode = "mode" in parsed ? parsed.mode : undefined;
  const { key: playerKey, saved, ballots, pending, seeds, drafts } =
    usePlayer();
  const [shared, setShared] = useState(false);
  const [detail, show] = useState<number | null>(null);
  const [burst, setBurst] = useState(false);
  const [error, failed] = useState(false);
  const [scores, setScores] = useState<{ pick: number; count: number }[]>();
  type RankRow = {
    rank: number;
    name: string;
    points: number;
    level: number;
    games: number;
  };
  const [ranks, setRanks] = useState<RankRow[] | null>(null);
  const [refresh, reload] = useState(0);
  const muted = useSyncExternalStore(subscribeMute, isMuted, () => false);
  const progress = useProgress();

  const picks = mode === undefined ? [] : (ballots[mode] ?? []);
  const game =
    mode === undefined ? null : bracket(mode, picks, seeds[mode] ?? 0);
  const pool = mode === undefined ? [] : (fieldIds(mode) ?? []);
  const battleSize = mode === undefined ? 0 : (unpack(mode)?.size ?? 0);
  const rounds = levels(pool.length, battleSize);
  const round = game?.history.length ?? 0;
  const complete = game?.field.length === 1;
  const final = game?.field.length === 2;
  const winner = picks[picks.length - 1];
  const selected = mode === undefined ? [] : (drafts[mode] ?? []);
  const ready = selected.length === game?.quota;
  const score = (i: number) => scores?.find((t) => t.pick === i)?.count ?? 0;
  const pickingStyle = sizeIndex !== undefined && styleIndex === undefined;
  const pickingGame =
    sizeIndex !== undefined && styleIndex !== undefined && mode === undefined;
  const playing = mode !== undefined && !!game;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);
  useEffect(() => {
    if (mode === undefined) return;
    let active = true;
    ensurePlaySession(mode, false)
      .then(() => {
        if (active) reload((n) => n + 1);
      })
      .catch(() => {
        /* sync/retry will surface errors */
      });
    return () => {
      active = false;
    };
  }, [mode]);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        await sync();
        const key = playerKey || undefined;
        if (key) await refreshProgress(key);
        if (tab === "Leaderboard") {
          const [votesRes, ranksRes] = await Promise.all([
            fetch("/api/votes", { cache: "no-store" }),
            fetch("/api/ranks", { cache: "no-store" }),
          ]);
          if (!votesRes.ok) throw Error();
          const data = await votesRes.json();
          const rankData = ranksRes.ok
            ? ((await ranksRes.json()) as { players?: RankRow[] })
            : { players: [] as RankRow[] };
          if (active) {
            setScores(data);
            setRanks(rankData.players ?? []);
          }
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
  }, [tab, refresh, playerKey]);

  function go(hash: string) {
    play("whoosh");
    const id = hash.replace(/^#/, "");
    window.history.pushState(null, "", `#${id}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
  function sizeProgress(size: number) {
    return styles.some((_, style) =>
      gamesFor(size, style).some((_, g) => {
        const id = pack(size, style, g);
        return (ballots[id]?.length ?? 0) > 0 || (drafts[id]?.length ?? 0) > 0;
      }),
    );
  }
  function styleStatus(size: number, style: number) {
    const list = gamesFor(size, style);
    const any = list.some((_, g) => {
      const id = pack(size, style, g);
      return (ballots[id]?.length ?? 0) > 0 || (drafts[id]?.length ?? 0) > 0;
    });
    return any ? ar.resume : `${list.length} ${ar.games}`;
  }
  function gameStatus(size: number, style: number, g: number) {
    const id = pack(size, style, g);
    const done =
      bracket(id, ballots[id] ?? [], seeds[id] ?? 0)?.field.length === 1;
    const count = ballots[id]?.length ?? 0;
    if (done) return ar.results;
    if (count || (drafts[id]?.length ?? 0)) return ar.resume;
    return ar.play;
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
    if (mode === undefined) return;
    record(mode, next, shuffle, selection);
    reload((n) => n + 1);
    window.scrollTo(0, 0);
  }
  function vote(id: number) {
    if (mode === undefined) return;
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
    if (!ready || mode === undefined) return;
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
          <ProgressChip />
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
        [
          ...sizes.flatMap((b, size) => [
            b.name,
            ...styles.flatMap((s, style) => [
              `${b.name}-${s.name}`,
              ...gamesFor(size, style).map(
                (_, g) => `${b.name}-${s.name}-G${g + 1}`,
              ),
            ]),
          ]),
          "Saved",
          "Leaderboard",
        ].map((name) => (
          <div className="opening" id={name} key={name} role="status">
            {ar.opening} {name}… <a href={`?retry=1#${name}`}>{ar.reload}</a>
          </div>
        ))}

      <main className={tab === "Battles" && playing ? "playing" : ""}>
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
            {tab === "Saved" ? (
              saved.length ? (
                list(saved)
              ) : (
                <p>{ar.emptySaved}</p>
              )
            ) : (
              <>
                <h2 className="board-sub">{ar.playersBoard}</h2>
                <p>{ar.playersHelp}</p>
                {progress.displayName && (
                  <p className="you-chip">
                    {ar.youLabel}: <strong>{progress.displayName}</strong>
                  </p>
                )}
                {!ranks ? (
                  !error && <p>{ar.loading}</p>
                ) : ranks.length ? (
                  <ol className="ranks">
                    {ranks.map((row) => (
                      <li
                        key={`${row.rank}-${row.name}`}
                        className={
                          progress.displayName === row.name ? "is-you" : undefined
                        }
                      >
                        <span className="ranks-pos">{row.rank}</span>
                        <div>
                          <strong>{row.name}</strong>
                          <small>
                            {ar.level} {row.level} · {row.games} {ar.games}
                          </small>
                        </div>
                        <em>
                          {row.points} {ar.pointsPlural}
                        </em>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p>{ar.emptyBoard}</p>
                )}
                <h2 className="board-sub">{ar.piecesBoard}</h2>
                <p>{ar.voteHelp}</p>
                {!scores ? (
                  !error && <p>{ar.loading}</p>
                ) : scores.length ? (
                  list(ids.filter(score).sort((a, b) => score(b) - score(a)))
                ) : (
                  <p>{ar.emptyBoard}</p>
                )}
              </>
            )}
            <Button className="vote back" onClick={() => go("Battles")}>
              {ar.backBattles} <ArrowLeft />
            </Button>
          </>
        ) : pickingStyle && sizeIndex !== undefined ? (
          <>
            <div className="controls">
              <Button variant="ghost" onClick={() => go("Battles")}>
                <ArrowRight />
                {ar.backSize}
              </Button>
              <strong>{ar.modes[sizeIndex]}</strong>
              <span />
            </div>
            <h1 className="logo">
              {ar.jewel} <em>{ar.modes[sizeIndex]}</em>
            </h1>
            <p className="intro">{ar.styleHelp}</p>
            <div className="eyebrow">{ar.chooseStyle}</div>
            <section className="styles">
              {styles.map((style, s) => {
                const list = gamesFor(sizeIndex, s);
                const poolSize = style.ids.length;
                const Icon = styleIcons[s];
                return (
                  <a
                    key={style.name}
                    className={`mode style tier${sizeIndex} rise`}
                    href={routeFor(sizeIndex, s)}
                    onClick={() => play("whoosh")}
                  >
                    <Icon className="style-icon float" strokeWidth={1.4} />
                    <span className="description">
                      <strong>{ar.styles[s]}</strong>
                      <span>
                        {poolSize} {ar.pieces} <b>•</b> {list.length} {ar.games}
                      </span>
                    </span>
                    <span className="launch">
                      <Play fill="currentColor" size={17} />
                      {styleStatus(sizeIndex, s)}
                    </span>
                  </a>
                );
              })}
            </section>
          </>
        ) : pickingGame &&
          sizeIndex !== undefined &&
          styleIndex !== undefined ? (
          <>
            <div className="controls">
              <Button variant="ghost" onClick={() => go(routeFor(sizeIndex))}>
                <ArrowRight />
                {ar.backStyle}
              </Button>
              <strong>
                {ar.modes[sizeIndex]} · {ar.styles[styleIndex]}
              </strong>
              <span />
            </div>
            <h1 className="logo">
              {ar.styles[styleIndex]} <em>{ar.games}</em>
            </h1>
            <p className="intro">{ar.gameHelp}</p>
            <div className="eyebrow">{ar.chooseGame}</div>
            <section className="games">
              {gamesFor(sizeIndex, styleIndex).map((batch, g) => (
                <a
                  key={g}
                  className={`mode game-card tier${sizeIndex} rise`}
                  href={routeFor(sizeIndex, styleIndex, g)}
                  onClick={() => play("whoosh")}
                  style={{ animationDelay: `${Math.min(g, 12) * 30}ms` }}
                >
                  <span className="game-num">{g + 1}</span>
                  <span className="description">
                    <strong>
                      {ar.game} {g + 1}
                    </strong>
                    <span>
                      {batch.length} {ar.pieces} <b>•</b>{" "}
                      {levels(batch.length, sizeIndex)} {ar.rounds}
                    </span>
                  </span>
                  <span className="launch">
                    <Play fill="currentColor" size={17} />
                    {gameStatus(sizeIndex, styleIndex, g)}
                  </span>
                </a>
              ))}
            </section>
          </>
        ) : !playing ? (
          <>
            <h1 className="logo">
              {ar.jewel} <em>{ar.battle}</em>
            </h1>
            <p className="intro">{ar.intro}</p>
            <div className="eyebrow">{ar.choose}</div>
            <section className="modes">
              {battles.map(({ name, target }, i) => {
                const gameCount = styles.reduce(
                  (n, _, style) => n + gamesFor(i, style).length,
                  0,
                );
                return (
                  <a
                    key={name}
                    className={`mode tier${i} rise`}
                    href={routeFor(i)}
                    onClick={() => play("whoosh")}
                  >
                    <Loot tier={i} />
                    <span className="description">
                      <strong>{ar.modes[i]}</strong>
                      <span>
                        {target} {ar.pieces} <b>•</b> {levels(target, i)}{" "}
                        {ar.rounds}
                      </span>
                      <span>
                        {gameCount} {ar.games}
                      </span>
                    </span>
                    <span className="launch">
                      <Play fill="currentColor" size={17} />
                      {sizeProgress(i) ? ar.resume : ar.play}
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
                  const parts = unpack(mode!);
                  go(routeFor(parts!.size, parts!.style));
                }}
              >
                <ArrowRight />
                {ar.backStyle}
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
                <RewardBanner active={complete} />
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
                <RaffleOptIn playerKey={playerKey} eligible={complete} />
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
