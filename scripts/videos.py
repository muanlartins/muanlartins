"""Files each live's material in Videos\\Lives\\<date>\\: OBS's recordings, named for when they started and what
they are, and a copy of each ranked match's replay, named for its number in the day and its result.

    python3 scripts/videos.py            # what it would do
    python3 scripts/videos.py --apply    # do it
    python3 scripts/videos.py 2026-11-09 --apply    # only that day's material
    scripts/.venv/bin/python scripts/videos.py --clean            # what it would delete, to free the disk
    scripts/.venv/bin/python scripts/videos.py --clean --apply    # delete it
    python3 scripts/videos.py --done <date>                        # that day's material is used up

OBS leaves "2026-11-05 14-10-55.mp4" (and the Source Record filters' "… câmera.mkv" and "… jogo.mkv", the game's on
the SSD since 2027-01-01: windows.py's JOGO) in Videos; they become Lives\\2026-11-05\\14-10-55 Live.mp4, 14-10-56 Câmera.mkv and 14-10-56 Jogo.mp4 (the game
alone, no camera or overlays). The filter writes MKV, which survives OBS crashing or the disk filling up; the game's
is remuxed to MP4 (no re-encoding, the same pictures) because RLR's studio plays it in the browser. The start time
stays in the name: live.py reads it when the dock didn't log the recording. When OBS restarted mid-live (a crash,
a relaunch), the day has several recordings of a kind: they're joined end to end, still without re-encoding, under
the first one's name, and Lives\\<date>\\partes.json says where each piece starts, in the day's clock and in the
joined file (live.py places the chapters with it; the minutes OBS was down aren't in the file). The VAR's clips (saved by the Efeitos dock:
OBS's Replay Buffer, "Replay 2026-11-05 14-32-10.mp4", and the game alone from Source Record's, "Replay … jogo.mkv")
go to Lives\\<date>\\VAR\\14-32-10 VAR.mp4 and 14-32-10 VAR jogo.mkv, material for shorts like the Jogo recording, and
the post-credits' plays (since 2026-12-03, saved by the Partidas dock: "Lance 2026-12-03 15-47-01 jogo.mkv", the game
alone) to Lives\\<date>\\Lances\\15-47-01 Lance.mkv, only those the plays' server (lances.py) never got to: it deletes
each one once its copies are made (since 2026-12-13). Replays stay in the game's folder (it lists them from there) and are copied to
Lives\\<date>\\Replays\\, matched to the dock's matches by score and time. Then `replays.py <date> --apply` puts them
on the site for RLR ("Ver no RLR" on each match).

Lives come every day and an hour of them is tens of GB, so the material goes once it has done its job:
- the stream's (Live), Jogo and Câmera recordings and the VAR's and the post-credits' clips once the day is marked done (--done, after its
  thumbnail, shorts and commented videos), or, oldest day first, when the disk would otherwise have less than FREE_GB
  free: kept as long as there's room. The Live recording only once its YouTube video (content/lives/<date>.json) is
  processed and as long as the file, never before.
- the videos of a live's matches (Lives\\<date>\\Cortes\\<date> <nome>.mp4, partidas.py) once their YouTube video
  (content/videos/<date>-<nome>.json's id) is processed and as long as the file: they're only the upload.
Replays are small and stay, and so do the live's reels (Lives\\<date>\\Shorts) and thumbnails. Deleting is for good (no
Recycle Bin): --clean alone only lists.

Since 2026-11-26 everything of a live is in its folder (the map is in windows.py and the `faxina` skill); a run also
files what's still in the old places (Videos\\Partidas, Shorts\\prontos's reels, Shorts\\candidatos, Shorts\\Partes and
Comentados\\Partes) into the new ones, leaving alone anything changed in the last ten minutes.
"""

import argparse
import json
import re
import shutil
import struct
import subprocess
import time
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from content import LIVES as PAGES, sessions
from windows import JOGO, LIVES, PARTES, VIDEOS, cortes_dir, home, shorts_dir

TIME_ZONE = ZoneInfo("America/Sao_Paulo")

# Where things went before 2026-11-26, when the Videos folder became one folder per live (windows.py has the map):
# files left there (another branch's scripts, an old render) are filed into the new places by a normal run.
OLD_CUTS = VIDEOS / "Partidas"
OLD_READY = VIDEOS / "Shorts" / "prontos"
OLD_CANDIDATES = VIDEOS / "Shorts" / "candidatos"
OLD_PARTS = {VIDEOS / "Shorts" / "Partes": PARTES / "Shorts", VIDEOS / "Comentados" / "Partes": PARTES / "Vídeos"}
LIVE_SHORT = re.compile(r"^(\d{4}-\d{2}-\d{2}) (?:destaque|clipe|live) - ")  # not a studio take ("<date> <time> - …")
DATED = re.compile(r"^(\d{4}-\d{2}-\d{2})[ -]")
IN_USE = 600  # s: a file changed this recently may still be written (a render, an agent's assets)
DEMOS = [home() / "OneDrive" / "Documents" / "My Games" / "Rocket League" / "TAGame" / folder for folder in ("DemosEpic", "Demos")]
LOOSE = re.compile(r"^(\d{4}-\d{2}-\d{2}) (\d{2}-\d{2}-\d{2})(?: (câmera|jogo))?\.(mp4|mkv|mov)$")
KINDS = {None: "Live", "câmera": "Câmera", "jogo": "Jogo"}
VAR_CLIP = re.compile(r"^Replay (\d{4}-\d{2}-\d{2}) (\d{2}-\d{2}-\d{2})( jogo)?\.(mp4|mkv|mov)$")
LANCE_CLIP = re.compile(r"^Lance (\d{4}-\d{2}-\d{2}) (\d{2}-\d{2}-\d{2}) jogo\.(mp4|mkv)$")
# Clip folders in a live's folder: each clip on its own, never joined like the recordings.
CLIP_DIRS = {"VAR", "Lances"}
# What a live needs free before it starts (about 3 hours of the three recordings at ~50 GB/h, and a margin): the
# Jogo and Câmera recordings wait for their shorts and commented videos as long as this much stays free.
FREE_GB = 200
DONE = ".feito"
PIECES = "partes.json"
# How long OBS can be down between two pieces of one live (a crash, a relaunch).
RESTART = timedelta(minutes=15)


def loose():
    """The files still loose where OBS leaves them, by name (so by date): Videos on the HD, and the game's folder on
    the SSD (JOGO, since 2027-01-01)."""
    return sorted((f for folder in (VIDEOS, JOGO) if folder.exists() for f in folder.iterdir()), key=lambda f: f.name)


def recordings():
    """(file, where it goes) for each OBS recording still loose."""
    for file in loose():
        found = LOOSE.match(file.name)
        # Source Record leaves an empty file when OBS opens a scene after recording stops: not a recording (main() deletes it).
        if file.is_file() and found and file.stat().st_size > 1_000_000:
            day, time, kind, ext = found.groups()
            yield file, LIVES / day / f"{time} {KINDS[kind]}.{ext}"
        clip = VAR_CLIP.match(file.name)
        if file.is_file() and clip:
            day, time, game, ext = clip.groups()
            yield file, LIVES / day / "VAR" / f"{time} VAR{' jogo' if game else ''}.{ext}"
        lance = LANCE_CLIP.match(file.name)
        if file.is_file() and lance:
            day, time, ext = lance.groups()
            yield file, LIVES / day / "Lances" / f"{time} Lance.{ext}"


def header(path):
    """The replay's Date and the two teams' goals, from its header."""
    data = path.read_bytes()[:30000]

    def prop(name, kind):
        at = data.find(name.encode() + b"\0")
        if at < 0:
            return None
        at = data.find(kind.encode() + b"\0", at) + len(kind) + 1 + 8
        if kind == "IntProperty":
            return struct.unpack_from("<i", data, at)[0]
        size = struct.unpack_from("<i", data, at)[0]
        return data[at + 4:at + 3 + size].decode(errors="replace")

    return prop("Date", "StrProperty"), {prop("Team0Score", "IntProperty") or 0, prop("Team1Score", "IntProperty") or 0}


def matches_by_day():
    """The dock's matches, by the local day they were played."""
    days = {}
    for session in sessions():
        # Matches played off the stream (since 2026-11-20) have no recording, so no place in Lives: their sessions
        # have no outputs, and numbering them in would shift the live's matches (11-20: its first was "Partida 05").
        if not session.get("outputs"):
            continue
        for match in session["matches"]:
            day = datetime.fromisoformat((match.get("start") or match["at"]).replace("Z", "+00:00")).astimezone(TIME_ZONE).date().isoformat()
            days.setdefault(day, []).append(match)
    return days


def saved_replay(path):
    """A replay as the matching reads it: (path, the moments its Date may mean, the two teams' goals), or None when
    it has no Date."""
    date, goals = header(path)
    if not date:
        return None
    # The game writes the date in local time or in UTC, depending on how the replay was saved.
    clock = datetime.strptime(date, "%Y-%m-%d %H-%M-%S")
    return path, [clock.replace(tzinfo=TIME_ZONE), clock.replace(tzinfo=timezone.utc)], goals


def replay_of(match, saved):
    """Which of the saved replays (saved_replay's) is the match's: the same goals, saved within 3 minutes of its end,
    the nearest; None when none is. replays.py matches the filed copies this way too."""
    end = datetime.fromisoformat(match["at"].replace("Z", "+00:00"))
    fits = [(path, min(abs(when - end) for when in whens)) for path, whens, goals in saved
            if match.get("score") and goals == set(match["score"]) and min(abs(when - end) for when in whens) < timedelta(minutes=3)]
    return min(fits, key=lambda fit: fit[1])[0] if fits else None


def replays():
    """(replay, where its copy goes) for each match the dock logged that has a replay saved."""
    saved = [found for folder in DEMOS for path in (folder.glob("*.replay") if folder.exists() else [])
             if (found := saved_replay(path))]
    for day, matches in matches_by_day().items():
        for number, match in enumerate(sorted(matches, key=lambda m: m.get("start") or m["at"]), 1):
            path = replay_of(match, saved)
            if not path:
                continue
            result = {"win": "Vitória", "loss": "Derrota"}.get(match["result"], match["result"])
            name = f"Partida {number:02d} - {result} {match['score'][0]}-{match['score'][1]}{' (prorrogação)' if match.get('overtime') else ''}.replay"
            yield path, LIVES / day / "Replays" / name


def length(file):
    from windows import PROGRAMS, run, to_windows
    out = run(PROGRAMS / "ffmpeg" / "ffprobe.exe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
              to_windows(file), capture_output=True, text=True).stdout
    return float(out.strip())


def expendable():
    """(file, why) for each recording that has done its job, or that has to go to keep FREE_GB free."""
    gone = []
    material = []  # (day, files) of the days not done, oldest first: what goes when space runs short
    for folder in sorted(LIVES.iterdir()) if LIVES.exists() else []:
        try:
            date.fromisoformat(folder.name)
        except ValueError:
            continue
        page = PAGES / f"{folder.name}.json"
        video = json.loads(page.read_text()).get("video") if page.exists() else None
        done = (folder / DONE).exists()
        kept = [*folder.glob("??-??-?? Jogo.*"), *folder.glob("??-??-?? Câmera.*"), *folder.glob("VAR/??-??-?? VAR*"), *folder.glob("Lances/??-??-?? Lance.*")]
        # A co-stream day's YouTube VOD is an edit of Live.mp4 (scripts/vod.py, "<date> VOD.mp4"): YouTube is checked
        # against the edit, and Live.mp4 goes with it once the edit is whole there.
        edit = folder / f"{folder.name} VOD.mp4"
        for file in sorted(folder.glob("??-??-?? Live.*")):
            if not video:
                continue
            uploaded = edit if edit.exists() else file
            # Imported here: it needs the venv, and only this check does.
            from youtube import processed
            online = processed(video)
            if online is None:
                print(f"keep  {file.relative_to(VIDEOS)}: o vídeo {video} ainda não terminou de processar no YouTube")
            elif abs(online - length(uploaded)) > 5:
                print(f"keep  {file.relative_to(VIDEOS)}: o vídeo {video} tem {online} s e o arquivo {length(uploaded):.0f} s")
            else:
                # Safe on YouTube, but still the day's material: thumb.py reads his microphone off it, the shorts'
                # tools take it as their clock (Luan, 2026-11-12: "vamos esperar os shorts"), and before 11-06 it's
                # the studio's only copy of the matches. It goes with the Jogo and Câmera recordings.
                kept += [file, edit] if edit.exists() else [file]
        if done:
            gone += [(file, "dia marcado como feito") for file in sorted(kept)]
        elif kept:
            material.append((folder.name, sorted(kept)))
    # The videos of a live's matches (partidas.py, capitulos.py): only the upload, once YouTube has each whole.
    for file in sorted(LIVES.glob("????-??-??/Cortes/????-??-?? *.mp4")) if LIVES.exists() else []:
        if file.stem.endswith("(renderizando)"):
            continue
        record = PAGES.parent / "videos" / f"{file.stem[:10]}-{file.stem[11:]}.json"
        video = json.loads(record.read_text()).get("id") if record.exists() else None
        if not video:
            print(f"keep  {file.relative_to(VIDEOS)}: ainda sem id do YouTube ({record.name})")
            continue
        from youtube import processed
        online = processed(video)
        if online is None or abs(online - length(file)) > 5:
            print(f"keep  {file.relative_to(VIDEOS)}: o vídeo {video} ainda não está inteiro no YouTube")
        else:
            gone.append((file, "no YouTube, inteiro"))
    # Measured before handing them out: with --apply, clean() deletes each one as it comes.
    free = shutil.disk_usage(VIDEOS).free + sum(file.stat().st_size for file, _ in gone)
    yield from gone
    while material and free < FREE_GB * 1e9:
        _, files = material.pop(0)
        for file in files:
            free += file.stat().st_size
            yield file, f"o mais antigo, para manter {FREE_GB} GB livres"
    if material:
        days = [day for day, _ in material]
        print(f"keep  o material de {len(days)} dia(s), {days[0]} a {days[-1]}: cabe com {FREE_GB} GB livres")


def clean(apply):
    freed = 0
    for file, why in expendable():
        size = file.stat().st_size
        freed += size
        print(f"{'delete' if apply else 'would delete'}  {file.relative_to(VIDEOS)}  ({size / 1e9:.1f} GB, {why})")
        if apply:
            file.unlink()
    print(f"{'Liberados' if apply else 'Liberaria'} {freed / 1e9:.1f} GB. Livre agora: {shutil.disk_usage(VIDEOS).free / 1e9:.0f} GB.")
    if not apply:
        print("(nada foi apagado: rode com --apply)")


def remux(source, target):
    """MKV to MP4 with the same streams (no re-encoding), the index up front for seeking; the MKV goes once the MP4
    is as long."""
    from windows import PROGRAMS, run, to_windows
    run(PROGRAMS / "ffmpeg" / "ffmpeg.exe", "-hide_banner", "-loglevel", "error", "-y", "-i", to_windows(source),
        "-map", "0", "-c", "copy", "-movflags", "+faststart", to_windows(target))
    if abs(length(target) - length(source)) > 1:
        raise SystemExit(f"{target.name} saiu com {length(target):.0f} s e {source.name} tem {length(source):.0f} s: fiquei com os dois")
    source.unlink()


def started(file):
    """When OBS started a loose recording, from its name (local time, to the second)."""
    day, time = LOOSE.match(file.name).groups()[:2]
    return datetime.strptime(f"{day} {time}", "%Y-%m-%d %H-%M-%S")


def join(sources, target):
    """Several recordings of one kind end to end, with the same streams (no re-encoding: they come from the same OBS
    profile), into target; the pieces go once it's as long as all of them together. Each piece's start, in the
    day's clock (from its name) and in the joined file, goes into the day's PIECES under the kind."""
    from windows import PROGRAMS, TEMP, run, to_windows
    lengths = [length(source) for source in sources]
    listing = TEMP / f"muanlartins-{target.parent.name}-{target.stem.replace(' ', '_')}.txt"
    listing.write_text("".join(f"file '{to_windows(source).replace(chr(92), '/')}'\n" for source in sources), encoding="utf-8")
    try:
        run(PROGRAMS / "ffmpeg" / "ffmpeg.exe", "-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0",
            "-i", to_windows(listing), "-map", "0", "-c", "copy", *(["-movflags", "+faststart"] if target.suffix == ".mp4" else []),
            to_windows(target))
    finally:
        listing.unlink(missing_ok=True)
    if abs(length(target) - sum(lengths)) > 2:
        raise SystemExit(f"{target.name} saiu com {length(target):.0f} s e as partes somam {sum(lengths):.0f} s: fiquei com tudo")
    # A piece OBS left cut short (it crashed) can put a packet with an impossible size in the index, and nothing after it
    # opens (2026-12-15): the length still matches, only ffprobe's complaint shows it.
    probe = subprocess.run(["ffprobe", "-v", "error", str(target)], capture_output=True, text=True)
    if probe.returncode or probe.stderr.strip():
        raise SystemExit(f"{target.name} saiu com defeito ({probe.stderr.strip()[:200]}): fiquei com tudo")
    pieces_file = target.parent / PIECES
    pieces = json.loads(pieces_file.read_text()) if pieces_file.exists() else {}
    kind = target.stem.split(" ", 1)[1]
    pieces[kind] = []
    at = 0.0
    for source, seconds in zip(sources, lengths):
        pieces[kind].append({"inicio": started(source).isoformat(), "em": round(at, 3), "segundos": round(seconds, 3)})
        at += seconds
    pieces_file.write_text(json.dumps(pieces, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for source in sources:
        source.unlink()


def old_layout():
    """(source, target) for what still sits where the Videos folder kept it before 2026-11-26."""
    def busy(path):
        times = [path.stat().st_mtime, *(f.stat().st_mtime for f in path.rglob("*"))] if path.is_dir() else \
            [path.stat().st_mtime]
        return time.time() - max(times) < IN_USE

    found = []
    if OLD_CUTS.exists():
        for file in sorted(OLD_CUTS.iterdir()):
            if (day := DATED.match(file.name)) and "(renderizando)" not in file.name:
                found.append((file, cortes_dir(day.group(1)) / file.name))
    if OLD_READY.exists():
        for file in sorted(OLD_READY.iterdir()):
            if day := LIVE_SHORT.match(file.name):
                found.append((file, shorts_dir(day.group(1)) / file.name))
    if OLD_CANDIDATES.exists():
        for file in sorted(OLD_CANDIDATES.iterdir()):
            if day := DATED.match(file.name):
                found.append((file, shorts_dir(day.group(1)) / file.name))
    for old, new in OLD_PARTS.items():
        for path in sorted(old.iterdir()) if old.exists() else []:
            day = re.match(r"^(\d{4}-\d{2}-\d{2})-(.+)$", path.name) if path.is_dir() else None
            # a reel's own folder (named for its roteiro) goes to its live; the shared pieces to Videos\Partes
            found.append((path, shorts_dir(day.group(1)) / "Partes" / day.group(2) if day else new / path.name))
    return [(s, t) for s, t in found if not busy(s)]


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--apply", action="store_true", help="move and copy, or delete (without it, only show)")
    parser.add_argument("--clean", action="store_true", help="delete recordings that have done their job")
    parser.add_argument("--done", metavar="DATE", help="mark a day's material as used up (its shorts and videos made)")
    parser.add_argument("day", nargs="?", help="YYYY-MM-DD: file only that day's material")
    args = parser.parse_args()

    if args.done:
        (LIVES / args.done).mkdir(parents=True, exist_ok=True)
        (LIVES / args.done / DONE).touch()
        print(f"{args.done} marcado como feito: as gravações dele saem no próximo --clean.")
        return
    if args.clean:
        clean(args.apply)
        return

    day_of = lambda target: target.parent.parent.name if target.parent.name in CLIP_DIRS else target.parent.name  # noqa: E731
    found = [(source, target) for source, target in recordings() if not args.day or day_of(target) == args.day]
    # A day's recordings of one kind, oldest first, each starting at most RESTART after the one before ended: the
    # pieces of one live that OBS restarted in the middle of (a test recorded hours before stays apart).
    kinds = {}
    for source, target in found:
        if target.parent.name not in CLIP_DIRS:
            kinds.setdefault((target.parent, target.stem.split(" ", 1)[1]), []).append((source, target))
    groups = []
    for pieces in kinds.values():
        if len(pieces) < 2:
            continue
        groups.append([pieces[0]])
        for previous, piece in zip(pieces, pieces[1:]):
            if started(piece[0]) - started(previous[0]) - timedelta(seconds=length(previous[0])) > RESTART:
                groups.append([])
            groups[-1].append(piece)
    for group in groups:
        if len(group) < 2:
            continue
        target = group[0][1].with_suffix(".mp4") if group[0][1].name.endswith(" Jogo.mkv") else group[0][1]
        print(f"join  {' + '.join(source.name for source, _ in group)}  →  {target.relative_to(VIDEOS)}")
        if args.apply:
            target.parent.mkdir(parents=True, exist_ok=True)
            join([source for source, _ in group], target)
    joined = {source for group in groups if len(group) > 1 for source, _ in group}

    for source, target in found:
        if source in joined:
            continue
        if target.name.endswith(" Jogo.mkv"):
            target = target.with_suffix(".mp4")
            print(f"remux {source.name}  →  {target.relative_to(VIDEOS)}")
            if args.apply:
                target.parent.mkdir(parents=True, exist_ok=True)
                remux(source, target)
            continue
        print(f"move  {source.name}  →  {target.relative_to(VIDEOS)}")
        if args.apply:
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(source, target)  # from the SSD it's a copy, then the original goes
    # Source Record's near-empty files (OBS opening a scene after the recording stopped) are nothing: they go once
    # an hour old, so one OBS may still be writing stays.
    for file in loose():
        found = LOOSE.match(file.name)
        if found and file.is_file() and file.stat().st_size <= 1_000_000 and time.time() - file.stat().st_mtime > 3600 \
                and (not args.day or found.group(1) == args.day):
            print(f"delete  {file.name}  (vazio)")
            if args.apply:
                file.unlink(missing_ok=True)
    for source, target in replays():
        if target.exists() or (args.day and target.parent.parent.name != args.day):
            continue
        print(f"copy  {source.name}  →  {target.relative_to(VIDEOS)}")
        if args.apply:
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target)
    for source, target in old_layout():
        if args.day and args.day not in str(target.relative_to(VIDEOS)):
            continue
        if target.exists():
            print(f"keep  {source.relative_to(VIDEOS)}: já existe {target.relative_to(VIDEOS)}")
            continue
        print(f"move  {source.relative_to(VIDEOS)}  →  {target.relative_to(VIDEOS)}")
        if args.apply:
            target.parent.mkdir(parents=True, exist_ok=True)
            source.rename(target)
    if args.apply:
        for old in (OLD_CUTS, OLD_CANDIDATES, *OLD_PARTS):
            if old.exists() and not any(old.iterdir()):
                old.rmdir()
    if not args.apply:
        print("(nada mudou: rode com --apply)")


if __name__ == "__main__":
    main()
