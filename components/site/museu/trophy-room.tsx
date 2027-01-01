"use client";

import { ArrowRight, ArrowUpRight, ChevronDown, Star } from "lucide-react";
import { useId, useState } from "react";
import { FanFigure, Name } from "@/components/site/minigames/shared";
import {
  dayMonth,
  Moment,
  type Hung,
} from "@/components/site/museu/museu-wall";
import {
  Badge,
  Dialog,
  EmptyState,
  ErrorLine,
  Skeleton,
} from "@/components/site/ui";
import { MUSEU } from "@/content/museu";
import { ancora } from "@/lib/campeonatos";
import { livePath } from "@/lib/channel";
import {
  final,
  naLive,
  nomeDaPartida,
  nomeDe,
  serie,
  type Disputa,
  type Jogo,
  type Partida,
  type Titulo,
} from "@/lib/disputas";
import type { SavedFan } from "@/lib/profile";

const T = MUSEU.titulos;
const fill = (s: string, slots: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(slots[k] ?? ""));

/** Where the games are in their lives' videos (lib/disputas.ts, naLive). */
export interface LiveClock {
  gravacoes: Record<string, number>;
  lives: string[];
  /** The co-stream days' VOD edits, by day (Live.edicao). */
  edicoes?: Record<string, [number, number][]>;
}

/**
 * A trophy, drawn: the cup, its handles, the stem and a plinth cut at 45° (the identity's corner). Gold on the navy
 * wall, lit from above like the paintings' frames (`ouro`, a reward on a dark ground: brand/interface.md).
 */
function Trophy({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 84" aria-hidden className={className}>
      <defs>
        <linearGradient id={`${id}-o`} x1="0" y1="0" x2="1" y2="1">
          <stop
            offset="0"
            stopColor="color-mix(in oklab, var(--color-ouro) 70%, var(--color-paper))"
          />
          <stop offset="0.55" stopColor="var(--color-ouro)" />
          <stop
            offset="1"
            stopColor="color-mix(in oklab, var(--color-ouro) 60%, var(--color-navy))"
          />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${id}-o)`} strokeWidth="4">
        <path d="M15 14H6v7c0 8 5 13 12 13" />
        <path d="M49 14h9v7c0 8-5 13-12 13" />
      </g>
      <g fill={`url(#${id}-o)`}>
        <path d="M13 6h38v20c0 13-8 22-19 22S13 39 13 26Z" />
        <path d="M29 47h6v11h-6z" />
        <path d="M22 58h20l4 6H18z" />
        <path d="M14 64h36v10l-4 4H18l-4-4z" />
      </g>
      {/* the light on the cup's left */}
      <path
        d="M19 11v14c0 6 2 10 5 13"
        fill="none"
        stroke="color-mix(in oklab, var(--color-paper) 55%, transparent)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** The room: each title in its case on the navy wall, two a row, the newest first. */
export function TrophyRoom({
  titulos,
  fans,
  obras,
  clock,
  failed,
  onRetry,
}: {
  titulos: Titulo[] | null;
  fans: Record<string, SavedFan> | null;
  obras: Hung[];
  clock: LiveClock;
  failed: boolean;
  onRetry: () => void;
}) {
  const [open, setOpen] = useState<Titulo>();
  if (failed) return <ErrorLine onRetry={onRetry}>{T.error}</ErrorLine>;
  if (!titulos)
    return (
      <div className="-mx-6 grid gap-6 sm:grid-cols-2">
        <Skeleton className="cut h-[420px]" />
        <Skeleton className="cut h-[420px]" />
      </div>
    );
  if (!titulos.length) return <EmptyState>{T.none}</EmptyState>;
  const obraDe = (t: Titulo) => obras.find((o) => o.disputa === t.disputa.id);
  return (
    <>
      <section
        aria-label={T.label}
        className="cut relative -mx-6 overflow-hidden bg-navy px-6 pb-16 pt-14 sm:px-10"
      >
        <span
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-10 border-t border-klein-claro/25 bg-[color-mix(in_oklab,var(--color-navy)_70%,var(--color-klein))]"
        />
        <ul className="relative flex flex-wrap items-end justify-center gap-x-10 gap-y-14">
          {titulos.map((t) => (
            <li
              key={t.disputa.id}
              id={`titulo-${t.disputa.id.replace(/[^a-z0-9]/gi, "")}`}
              className="w-full scroll-mt-28 sm:w-[calc(50%-1.25rem)]"
            >
              <Case
                titulo={t}
                fans={fans}
                obra={obraDe(t)}
                onOpen={() => setOpen(t)}
              />
            </li>
          ))}
        </ul>
      </section>
      <Dialog
        open={open !== undefined}
        onClose={() => setOpen(undefined)}
        title={open ? `${open.time.nome} · ${T.champion}` : ""}
        width={56}
        flush
      >
        {open && <Series titulo={open} obra={obraDe(open)} clock={clock} />}
      </Dialog>
    </>
  );
}

/** One title: the trophy under its light, the team's fans by it on a strip of the stand, and its plaque. */
function Case({
  titulo: t,
  fans,
  obra,
  onOpen,
}: {
  titulo: Titulo;
  fans: Record<string, SavedFan> | null;
  obra?: Hung;
  onOpen: () => void;
}) {
  const d = t.disputa;
  const md = t.partida?.melhorDe ?? 1;
  return (
    <figure className="relative">
      <span
        aria-hidden
        className="pointer-events-none absolute -top-14 left-1/2 h-[calc(60%+3.5rem)] w-[120%] -translate-x-1/2"
        style={{
          clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)",
          background:
            "linear-gradient(to bottom, color-mix(in oklab, var(--color-klein-claro) 22%, transparent), transparent)",
        }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-x-8 -top-8 bottom-24"
        style={{
          background:
            "radial-gradient(closest-side, color-mix(in oklab, var(--color-klein) 55%, transparent), transparent)",
        }}
      />
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${T.series}: ${t.time.nome}, ${dayMonth(d.dia)}`}
        className="group relative mx-auto block w-full max-w-[24rem] transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-paper"
      >
        {/* the cup on top, the team in a row in front of its base: the champions' picture */}
        <Trophy className="relative mx-auto block h-[124px] w-[94px] drop-shadow-[0_14px_18px_var(--color-navy)]" />
        <span className="relative z-10 -mt-7 flex items-end justify-center gap-1 px-2">
          {t.time.logins.slice(0, 3).map((login) => (
            <span key={login} className="h-[96px] w-[72px]">
              <FanFigure fans={fans} login={login} />
            </span>
          ))}
        </span>
        {/* the stand's strip they stand on, its ends at 45° */}
        <span
          aria-hidden
          className="block h-2.5 bg-klein [clip-path:polygon(10px_0,calc(100%-10px)_0,100%_100%,0_100%)]"
        />
      </button>
      <figcaption className="cut-sm relative mx-auto mt-7 w-fit max-w-[21rem] bg-paper px-4 py-3 text-center">
        <p className="text-[12px] font-medium tracking-[0.08em] text-muted uppercase">
          {T.champion}
        </p>
        <h2 className="text-xl font-medium tracking-[-0.02em] text-klein">
          {t.time.nome}
        </h2>
        <p className="mt-1 text-[15px] text-ink tabular-nums">
          {md > 1 ? `MD${md} · ` : ""}
          {t.resumo} · {dayMonth(d.dia)}
        </p>
        {t.rival && (
          <p className="text-[13px] text-muted">
            {fill(T.against, { rival: t.rival.nome })}
          </p>
        )}
        <p className="mt-1 text-[13px] text-muted">
          {t.time.logins.map((login, i) => (
            <span key={login}>
              {i > 0 && ", "}
              <Name login={login}>{nomeDe(d, login)}</Name>
            </span>
          ))}
        </p>
        <span className="mt-2 flex justify-center gap-4">
          <button
            type="button"
            tabIndex={-1}
            onClick={onOpen}
            className="text-[13px] font-medium text-klein underline decoration-line-strong underline-offset-4 hover:decoration-klein"
          >
            {obra ? T.goal : T.series}
          </button>
        </span>
      </figcaption>
    </figure>
  );
}

/** The series in full: the title's play when it's a work, then every match of the draw with its games and numbers. */
function Series({
  titulo: t,
  obra,
  clock,
}: {
  titulo: Titulo;
  obra?: Hung;
  clock: LiveClock;
}) {
  const d = t.disputa;
  const partidas = [...d.partidas].sort(
    (x, y) => y.rodada - x.rodada || x.id.localeCompare(y.id),
  );
  return (
    <div className="flex min-h-0 flex-col overflow-y-auto">
      {/* its own size: the dialog scrolls the whole series, the work doesn't shrink to fit */}
      {obra && (
        <div className="shrink-0">
          <Moment obra={obra} />
        </div>
      )}
      <div className="space-y-8 px-5 py-5">
        <a
          href={`#${ancora(d)}`}
          className="inline-flex items-center gap-1.5 text-[15px] font-medium text-klein hover:underline"
        >
          {MUSEU.campeonatos.full}
          <ArrowRight aria-hidden className="h-4 w-4" />
        </a>
        {partidas.map((p) => (
          <Match
            key={p.id}
            d={d}
            p={p}
            decisive={p === final(d)}
            clock={clock}
          />
        ))}
      </div>
    </div>
  );
}

export function Match({
  d,
  p,
  decisive,
  clock,
}: {
  d: Disputa;
  p: Partida;
  decisive: boolean;
  clock: LiveClock;
}) {
  if (p.a === null || p.b === null) return null;
  const [wa, wb] = serie(p);
  const [ta, tb] = [d.times[p.a], d.times[p.b]];
  return (
    <section className="space-y-3">
      <h3 className="flex flex-wrap items-baseline gap-x-2 text-[17px] font-medium text-ink">
        <span className="text-[13px] font-medium tracking-[0.06em] text-muted uppercase">
          {nomeDaPartida(d, p)}
        </span>
        <span className={p.vencedor === p.a ? "text-klein" : undefined}>
          {ta.nome}
        </span>
        <span className="tabular-nums">
          {wa}–{wb}
        </span>
        <span className={p.vencedor === p.b ? "text-klein" : undefined}>
          {tb.nome}
        </span>
        {decisive && p.vencedor !== null && (
          <Badge tone="soft">{T.champion}</Badge>
        )}
      </h3>
      <ol className="space-y-4">
        {p.jogos.map((j, n) => (
          <Game
            key={n}
            d={d}
            p={p}
            j={j}
            n={n}
            clock={clock}
            open={decisive && n === p.jogos.length - 1}
          />
        ))}
      </ol>
    </section>
  );
}

/** A game: its score, its MVP and its moment in the live, and everyone's numbers folded under it (the decisive one open). */
function Game({
  d,
  p,
  j,
  n,
  clock,
  open,
}: {
  d: Disputa;
  p: Partida;
  j: Jogo;
  n: number;
  clock: LiveClock;
  open: boolean;
}) {
  const moment = naLive(j.em, clock.gravacoes, clock.lives, clock.edicoes);
  const [ta, tb] = [d.times[p.a!], d.times[p.b!]];
  const lado = (l: "a" | "b") =>
    (j.jogadores ?? [])
      .filter((x) => x.lado === l)
      .sort((x, y) => y.pontos - x.pontos);
  const C = T.columns;
  const mvp = j.jogadores?.find((x) => x.mvp);
  return (
    <li className="space-y-2">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-ink">
        <span className="font-medium">{fill(T.game, { n: n + 1 })}</span>
        <span className="tabular-nums">
          <span className={j.a > j.b ? "text-klein" : undefined}>
            {ta.nome}
          </span>{" "}
          {j.a}–{j.b}{" "}
          <span className={j.b > j.a ? "text-klein" : undefined}>
            {tb.nome}
          </span>
        </span>
        {mvp && (
          <span className="inline-flex items-center gap-1 text-[13px] text-muted">
            <Star aria-hidden className="h-3 w-3 fill-klein text-klein" />
            {T.mvp} {mvp.login ? nomeDe(d, mvp.login) : mvp.nome}
          </span>
        )}
        {moment && (
          <a
            href={`${livePath(moment.date)}#t=${moment.at}`}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-klein underline decoration-line-strong underline-offset-4 hover:decoration-klein"
          >
            {T.watch}
            <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
          </a>
        )}
      </p>
      {j.jogadores?.length ? (
        <details className="group" open={open}>
          <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-[13px] font-medium text-klein underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden">
            {T.numbers}
            <ChevronDown
              aria-hidden
              className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-[13px] sm:min-w-[26rem] tabular-nums">
              <thead className="text-muted">
                <tr className="border-b border-line">
                  <th className="py-1.5 text-left font-medium">{C.player}</th>
                  {(
                    ["goals", "assists", "saves", "shots", "points"] as const
                  ).map((k) => (
                    <th key={k} className="w-9 py-1.5 text-right sm:w-12 font-medium">
                      <abbr title={T.columnTitles[k]} className="no-underline">
                        {C[k]}
                      </abbr>
                    </th>
                  ))}
                </tr>
              </thead>
              {(["a", "b"] as const).map((l) => (
                <tbody key={l} className="border-b border-line">
                  {lado(l).map((x, i) => (
                    <tr key={`${x.nome}-${i}`}>
                      <td className="py-1.5 pr-2 text-ink">
                        <span className="inline-flex items-center gap-1.5">
                          {x.login ? (
                            <Name login={x.login}>{nomeDe(d, x.login)}</Name>
                          ) : (
                            x.nome
                          )}
                          {x.mvp && (
                            <span
                              className="inline-flex items-center gap-0.5 text-[12px] font-medium text-klein"
                              title={T.mvp}
                            >
                              <Star
                                aria-hidden
                                className="h-3 w-3 fill-current"
                              />
                              {T.mvp}
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="py-1.5 text-right">{x.gols}</td>
                      <td className="py-1.5 text-right">{x.assistencias}</td>
                      <td className="py-1.5 text-right">{x.defesas}</td>
                      <td className="py-1.5 text-right">{x.chutes}</td>
                      <td className="py-1.5 text-right text-muted">
                        {x.pontos}
                      </td>
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </details>
      ) : null}
    </li>
  );
}
