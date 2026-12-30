"""Luan's points as Rocket League itself writes them in its log, for rocket_league.py.

Each time he queues, the game logs his rating in the first playlist asked for and the moment (UTC):

    Matchmaking: Pre-divide PartyLeaderMMR: 51.1652
    Matchmaking: StartMatchmaking at 2026-12-23 12:06:46 in SAM1 for playlists 11 on game server
    Matchmaking: PreferredRegions.Length=(1) … Party.GetOrderedPartyMemberIDs().Length=(2)

The points the game shows are that ×20 + 100 (51.1652 → 1123). Checked on 2026-12-25 against the 59 queues of 12-21 to
12-23 with a match before them: 55 the same as the scoreboard's total, 2 where the scoreboard hadn't been read, 1 queued
before the server had counted the match (the rating comes the same as the queue's before, to the last digit: no news),
1 that moved between two days. Queueing for several playlists sums them, so those are left out; in a party the number is
the leader's, so a total is only believed when it moves the last one the way the match's result says, or when he
queued alone. The rank in the
log (PartyLeaderTier) is one for every playlist, so it's no use here.

It also tells when a saved replay was playing (since 2026-12-29, when two of them went to the site as ranked losses): the
map loads as "GameInfo_Replay_TA", until the next one does. Those lines count seconds from the log's opening, written in
Windows' local time.

Only reads files: no client on the game's ports, nothing in the game. The logs hold sign-in tokens, so nothing but the
lines above is ever kept or printed.
"""
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

LOGS = Path("/mnt/c/Users/muanl/OneDrive/Documents/My Games/Rocket League/TAGame/Logs")
STEP_MAX = 25  # more than one match ever moves
KEEP = 400
SOON = timedelta(hours=12)  # a queue later than this after a match doesn't speak for it
MMR = re.compile(r"Pre-divide PartyLeaderMMR: (-?[\d.]+)")
QUEUE = re.compile(r"StartMatchmaking at (\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) in .*? for playlists ([\d,]+)")

OPENED = re.compile(r"Log file open, (\d\d)/(\d\d)/(\d{4}) (\d\d:\d\d:\d\d)")
MAP = re.compile(r"^\[(\d+\.\d+)\] Log: LoadMap: (.*)$", re.M)
LOCAL = ZoneInfo("America/Sao_Paulo")
PARTY = re.compile(r"GetOrderedPartyMemberIDs\(\)\.Length=\((\d+)\)")


def when(at: str) -> datetime:
    return datetime.fromisoformat(at.replace("Z", "+00:00"))


def queues(text: str) -> list[list]:
    """[[at, playlist, rating, party size]] of a log's text, for the queues of one playlist."""
    out, rating, queue = [], None, None
    for line in text.splitlines():
        if m := MMR.search(line):
            rating = float(m[1])
        elif m := QUEUE.search(line):
            queue = [f"{m[1]}T{m[2]}Z", int(m[3]), rating] if rating is not None and "," not in m[3] else None
            rating = None
        elif queue and (m := PARTY.search(line)):
            out.append([*queue, int(m[1])])
            queue = None
    return out


def replays(text: str) -> list[list]:
    """[[from, to]] (UTC, one still open going to the log's last line) of the saved replays watched in a whole log's text."""
    if not (m := OPENED.search(text)):
        return []
    opened = datetime.fromisoformat(f"{m[3]}-{m[2]}-{m[1]}T{m[4]}").replace(tzinfo=LOCAL)
    at = lambda s: (opened + timedelta(seconds=float(s))).astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")  # noqa: E731
    out, watching = [], None
    for m in MAP.finditer(text):
        if watching:
            out.append([watching, at(m[1])])
        watching = at(m[1]) if "GameInfo_Replay_TA" in m[2] else None
    if watching:
        out.append([watching, at(re.findall(r"^\[(\d+\.\d+)\]", text, re.M)[-1])])
    return out


def replayed(match: dict, watched: list[list]) -> bool:
    """Whether what the match's record saw was a saved replay: it started with one on screen."""
    start = when(match.get("start") or match["at"])
    return any(when(a) <= start <= when(b) for a, b in watched)


def points(rating: float) -> int:
    return round(rating * 20 + 100)


def step(result: str, diff: int) -> bool:
    """Whether one match with this result moves the total by this much."""
    return 0 < abs(diff) <= STEP_MAX and (diff > 0) == (result == "win")


class Log:
    """The queues of every log in the folder, read as they grow (the game keeps the last few and renames Launch.log
    when it opens)."""

    def __init__(self, folder: Path = LOGS, known: list | None = None, watched: list | None = None):
        self.folder = folder
        self.read: dict[str, int] = {}
        self.scanned: dict[str, int] = {}
        self.queues: list[list] = [list(q) for q in known or []]
        self.watched: list[list] = [list(w) for w in watched or []]

    def update(self) -> list[list]:
        """The queues new since the last call."""
        have = {(q[0], q[1]) for q in self.queues}
        new = []
        for path in sorted(self.folder.glob("Launch*.log")):
            size = path.stat().st_size
            start = self.read.get(path.name, 0)
            if size != self.scanned.get(path.name):
                # From the top each time: a replay's times count from the log's opening.
                found = replays(path.read_text(encoding="utf-8", errors="replace"))
                self.watched = [[a, b] for a, b in sorted({**dict(self.watched), **dict(found)}.items())][-KEEP:]
                self.scanned[path.name] = size
            if size == start:
                continue
            if size < start:
                start = 0  # a new Launch.log
            with path.open("rb") as f:
                f.seek(start)
                raw = f.read()
            # Up to the last queue written whole: one still being written is read again next time.
            end = raw.rfind(b"GetOrderedPartyMemberIDs().Length=")
            end = raw.find(b"\n", end) + 1 if end >= 0 else 0
            new += [q for q in queues(raw[:end].decode("utf-8", "replace")) if (q[0], q[1]) not in have]
            self.read[path.name] = start + end
        new.sort()
        self.queues = sorted(self.queues + new)[-KEEP:]
        return new


def after(match: dict, matches: list[dict], known: list[list]) -> int | None:
    """The total a match left, from the first queue in its playlist after it, when that queue says something new."""
    mine = [q for q in known if q[1] == match.get("playlist")]
    end = when(match["at"])
    nxt = next((q for q in mine if when(q[0]) > end), None)
    if not nxt or when(nxt[0]) - end > SOON:
        return None
    if any(m is not match and m.get("playlist") == match["playlist"] and end < when(m["at"]) < when(nxt[0]) for m in matches):
        return None
    before = [q for q in mine if when(q[0]) <= end]
    if before and before[-1][2] == nxt[2]:
        return None
    return points(nxt[2])


def fill(matches: list[dict], known: list[list]) -> list[dict]:
    """Fills the points and the total the ranked matches lack, in place; returns the ones changed. Never touches a
    number that's there."""
    changed = []
    order = sorted((m for m in matches if m.get("ranked") and m.get("playlist")), key=lambda m: m["at"])
    for match in order:
        if match.get("mmr") is not None and match.get("points") is not None:
            continue
        earlier = [m for m in order if m["playlist"] == match["playlist"] and m["at"] < match["at"]]
        before = earlier[-1].get("mmr") if earlier else (match.get("rank") or {}).get("mmr")
        total = match["mmr"] if match.get("mmr") is not None else after(match, order, known)
        if total is None or before is None or not step(match["result"], total - before):
            continue
        match["mmr"], match["points"] = total, total - before
        changed.append(match)
    return changed
