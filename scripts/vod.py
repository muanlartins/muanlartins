"""A live's VOD edited down to Luan's own stretches, for a co-stream day (2026-12-12, the RLCS Club Kick-Off: Luan,
"Só as partidas": nothing of the official broadcast goes on YouTube, since it's the organizers'; the VOD is his ranked
matches, the viewers' matches and the talk, and the live's page keeps its chapters and transcript on that video).

    scripts/.venv/bin/python scripts/vod.py scripts/roteiros/vod/<date>.json            # the plan: edges, length, chapters
    scripts/.venv/bin/python scripts/vod.py scripts/roteiros/vod/<date>.json --apply    # render Lives\\<date>\\<date> VOD.mp4
    scripts/.venv/bin/python scripts/vod.py scripts/roteiros/vod/<date>.json --pagina   # the live's page on the edit's clock

The roteiro lists the stretches to keep, in Live.mp4's seconds, in order:

    {
      "data": "2026-12-12",
      "trechos": [
        ["1:15:20", "1:23:53", "2v2 com o Duolingo"],   # from, to, a note for the plan (not shown anywhere)
        …
      ]
    }

Each edge moves onto a pause of his microphone, never outside its stretch (an edge is where the broadcast leaves or
comes back on screen: OBS's log has the scene switches, and the game scene's own capture showed the broadcast too, so
check the frames). The stretches are joined by the live's stinger, each levelled on its own, as partidas.py does.

`--pagina` rewrites content/lives/<date>.json's chapters and <date>.transcript.json onto the edited video's clock (a
chapter or line outside the stretches goes; a match chapter keeps its id, so the ranked page's "na live" links follow),
keeping the Live.mp4 originals in Lives\\<date>\\vod-original.json, from which it always starts (run it again after
changing the stretches), and writes the stretches as the page's `edicao` (Live.mp4 seconds), so the Museu's "Ver na
live" maps a viewers' game onto the edit. Run it last: partidas.py, gancho.py, momentos.py and thumb.py read the transcript on
Live.mp4's clock. youtube.py live uploads `<date> VOD.mp4` in the place of Live.mp4 when it's there. `length` stays
the live's own (the hours streamed).
"""

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from content import LIVES  # noqa: E402
from partidas import STINGER_POINT, clock, duration, level_at, pauses, render, seconds, stamp  # noqa: E402
from publicar import fora_do_ar  # noqa: E402
from windows import VIDEOS  # noqa: E402

SLACK = 4.0  # s: how far inside its stretch an edge may move to find a pause


def edges(gaps, a, b):
    """The stretch [a, b] with each edge on a pause inside it: in, just before he speaks again; out, just after he
    stops. None where there's no pause within SLACK s."""
    ins = [min(max(max(x + 0.1, y - 0.25), a), a + SLACK) for x, y in gaps if x < a + SLACK and y > a]
    outs = [min(max(min(y - 0.1, x + 0.3), b - SLACK), b) for x, y in gaps if x < b and y > b - SLACK]
    start = min(ins, key=lambda s: abs(s - a)) if ins else None
    end = min(outs, key=lambda s: abs(s - b)) if outs else None
    return start, end


def plan(roteiro):
    gaps = pauses(roteiro["data"])
    parts, problems = [], []
    for a, b, note in roteiro["trechos"]:
        a, b = seconds(a), seconds(b)
        start, end = edges(gaps, a, b)
        if start is None:
            problems.append(f"{note}: sem pausa no microfone até {SLACK:.0f} s depois de {stamp(a)}")
        if end is None:
            problems.append(f"{note}: sem pausa no microfone até {SLACK:.0f} s antes de {stamp(b)}")
        parts.append({"kind": "partida", "label": note, "from": start or a, "to": end or b})
    return parts, problems


def clock_of(parts):
    """Live.mp4 second → the edited video's, or None outside the stretches."""
    starts, at = [], 0.0
    for p in parts:
        starts.append(at)
        at += p["to"] - p["from"]

    def to_edit(t):
        for p, s in zip(parts, starts):
            if p["from"] - 0.5 <= t < p["to"]:
                return max(s + t - p["from"], s)
        return None
    return to_edit, at


def remap(roteiro, parts, write):
    date = roteiro["data"]
    page, said = LIVES / f"{date}.json", LIVES / f"{date}.transcript.json"
    backup = VIDEOS / "Lives" / date / "vod-original.json"
    if backup.exists():
        original = json.loads(backup.read_text())
    else:
        original = {"chapters": json.loads(page.read_text())["chapters"], "transcript": json.loads(said.read_text())}
    to_edit, total = clock_of(parts)
    chapters = []
    for c in original["chapters"]:
        t = to_edit(seconds(c["at"]))
        if t is None:
            # a chapter that opens just before a stretch (its first seconds cut) starts with it
            t = next((to_edit(p["from"]) for p in parts if 0 <= p["from"] - seconds(c["at"]) < 120), None)
        if t is not None and not any(abs(t - seconds(k["at"])) < 1 for k in chapters):
            chapters.append({**c, "at": clock(round(t))})
    lines = [[round(t, 1), text] for t, text in
             ((to_edit(t), text) for t, text in original["transcript"]) if t is not None]
    print(f"\nPágina no relógio da edição ({clock(total)}): {len(chapters)} de {len(original['chapters'])} capítulos, "
          f"{len(lines)} de {len(original['transcript'])} falas")
    for c in chapters:
        print(f"  {c['at']:>8} {c.get('match') or c['title']['pt']}")
    if not write:
        return
    if not backup.exists():
        backup.write_text(json.dumps(original, ensure_ascii=False), encoding="utf-8")
    record = json.loads(page.read_text())
    record["chapters"] = chapters
    # Live.mp4's stretches, in the edit's order: the Museu's "Ver na live" (lib/disputas.ts, naLive) keeps a viewers'
    # game by wall clock, so it maps that second onto the edit through these.
    record["edicao"] = [[round(p["from"], 1), round(p["to"], 1)] for p in parts]
    page.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    said.write_text(json.dumps(lines, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"escrito: {page.name}, {said.name} (originais em {backup})")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("roteiro", type=Path)
    parser.add_argument("--apply", action="store_true", help="render the edited VOD")
    parser.add_argument("--pagina", action="store_true", help="put the live's page on the edited video's clock")
    args = parser.parse_args()
    roteiro = json.loads(args.roteiro.read_text())
    date = roteiro["data"]
    parts, problems = plan(roteiro)
    for p in parts:
        print(f"{p['label'][:34]:34} {stamp(p['from'])}–{stamp(p['to'])}  {(p['to'] - p['from']) / 60:5.1f} min  "
              f"mic {level_at(date, p['from']):4.0f}/{level_at(date, p['to']):4.0f} dB")
    to_edit, total = clock_of(parts)
    print(f"\ntotal {clock(total)} ({len(parts) - 1} transições)")
    for problem in problems:
        print(f"! {problem}")
    remap(roteiro, parts, args.pagina)
    out = VIDEOS / "Lives" / date / f"{date} VOD.mp4"
    if not args.apply:
        print(f"\n→ {out} ({'' if args.pagina else 'nada foi renderizado: '}--apply renderiza)")
        return
    fora_do_ar()
    render(roteiro, parts, out)
    print(f"feito: {out} ({duration(out) / 60:.1f} min; esperado {total / 60:.1f}, o stinger cobre "
          f"{STINGER_POINT} s de cada lado das {len(parts) - 1} junções)")


if __name__ == "__main__":
    main()
