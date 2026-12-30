"""Rocket League on and off the stream: every ranked match, with the points the game shows, without typing anything.

    uv run --no-project -q --with rapidocr-onnxruntime python3 scripts/rocket_league.py          # the service
    uv run --no-project -q --with rapidocr-onnxruntime python3 scripts/rocket_league.py --placar Partida.png …
    uv run --no-project -q --with rapidocr-onnxruntime python3 scripts/rocket_league.py --ver    # no publishing

Windows starts the service at login ("Rocket League muanlartins.vbs" in Startup; log ~/.cache/muanlartins/
rocket-league.log), like valorant.py. Rocket League's Stats API (PacketSendRate above 0 in TAGame\\Config\\
DefaultStatsAPI.ini) listens on Windows' own loopback, which WSL can't reach, so scripts/statsapi.ps1 relays it through
powershell.exe: its TCP port (49123), JSON messages back to back, while the Partidas dock keeps the WebSocket (49124),
so neither takes the other's place. From it this follows each match as the Partidas dock does (partidas.html: the roster, the player
found by whom the camera follows, the playlists, a ranked match left early counted as a loss).

The points: the game doesn't send them, but its end-of-match scoreboard shows each player's total and what it moved
("+9 1033" left of the name) and the rank under it ("Diamante III", "Divisão II"). When a ranked match ends,
scripts/tela.ps1 (kept open, so a capture costs no PowerShell start) takes those two parts of the screen (PNG on
stdout, never written to disk) as fast as they're read while the scoreboard is up, and RapidOCR (PaddleOCR's models,
local, on the CPU) reads them. Only Luan's own total, gain, rank and division are kept; the other players' names and
numbers live in memory for that second and nowhere else. The total is what counts: one reading that moves the last
total in that mode (kept here from every match, live or not) the way the result says is enough; otherwise two
readings must agree, and one over 60 points away is left out rather than guessed. The points are the difference to
the last total when it's near the gain read (the OCR takes 9 for 6), else the gain read with the result's sign (a win
always gains, and the minus often doesn't read). The scoreboard is up for about a minute ("Saindo em 60") and Luan
often queues again sooner: a match whose scoreboard wasn't read gets its points from the next one's (its total minus
the gain), and the dock is told then.

A second source, exact and with nothing to read off the screen: the game's own log says his points each time he queues
(scripts/rl_log.py). A match the scoreboard didn't give gets its points from the next queue, on the dock too, and
whatever is still missing is filled from the log when its session is published.

**Replays** (Luan, 2026-12-25: "O aviso de replays faltando é bom também pra eu me tocar"): the game only saves the
ones he asks for, so each ranked match of the last day whose replay isn't in the game's folder (by its MatchGUID) is
listed on the dock and the panel, and a Windows notification says it when the game closes off the air.

**Everything publishes itself** (Luan, 2026-12-25: "publicar as sessões automaticamente pra eu não ter que tomar mais
conta disso"; six lives had waited in the dock's storage for its button). The dock hands each session it hasn't
published to POST /sessoes as it changes, kept in ~/.cache/muanlartins/partidas-dock/, so OBS can close right after the
live; this publishes it, with its log, once it's off the air and untouched for five minutes, with the game closed or 45
minutes since its last match. A match is published once: the ones that ended on the stream are the dock's session's, the
rest are this one's.

On the stream the Partidas dock keeps the session as it always did and fills each match's points from here (server-
sent events on 127.0.0.1:8795), so nothing is typed. Off the stream (OBS not streaming, asked through scripts/obs.mjs)
the ranked matches go into a session of its own, published to content/matches/ like the dock's (with no outputs, so
the site shows no "na live" link) when the game has been closed for two minutes or 45 minutes after the last match.
Every Rocket League update puts DefaultStatsAPI.ini back as it ships, PacketSendRate=0, which turns the Stats API off
and leaves the dock saying "Rocket League fechado" (2026-12-15 and 12-18): this watches the file (its date every few
seconds) and sets it back to 10 at once, so a game opened after the update already has it; one already open needs a
restart, and the panels say so ({"tipo": "statsapi"} on /eventos, "statsapi" on /estado).

State in ~/.cache/muanlartins/rocket-league.json (the last rank in each mode, the session not yet published).

    GET /eventos   server-sent events: {"tipo": "pontos", "partida": <the match's guid>, "modo": "2v2", "mmr": 1033,
                   "pontos": 9 (or null), "tier": "diamond-3", "divisao": 2}; {"tipo": "statsapi", "corrigida": <when
                   an update's PacketSendRate=0 was set back, or null once the game opened with it>}
    POST /sessoes  the dock's sessions to publish, {"sessoes": [{"versao", "sessao", "eventos"}]}; the answer has the
                   versions already on the site, {"publicadas": {<session id>: <version>}}, and the matches of the last
                   day without a replay, "faltam"
    GET /          the panel (scripts/rocket_league_painel.html; Luan, 2026-11-20: to see the matches as the OBS dock
                   shows them): the game open or not, the rank in each mode, the session not yet published, the last
                   one published and the log's latest lines, read from
    GET /estado    that, as JSON
"""
import argparse
import base64
import json
import os
import queue
import re
import subprocess
import sys
import threading
import time
import unicodedata
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from zoneinfo import ZoneInfo

os.environ.setdefault("OMP_NUM_THREADS", "2")  # the OCR stays light while the game runs

sys.path.insert(0, str(Path(__file__).resolve().parent))
import publicar  # noqa: E402
import rl_log  # noqa: E402

REPLAYS = rl_log.LOGS.parent / "DemosEpic"  # the replays Luan saved
REPLAYS_FOR = 24 * 3600  # how long a match without its replay is reminded

ROOT = Path(__file__).resolve().parent.parent
# By its full path: started by Windows at login, WSL's PATH has no Windows folders.
POWERSHELL = "/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe"
PORT = 8795
STATE = Path.home() / ".cache" / "muanlartins" / "rocket-league.json"
LOG = Path.home() / ".cache" / "muanlartins" / "rocket-league.log"  # where the Startup launcher sends this one's output
PAINEL = Path(__file__).resolve().parent / "rocket_league_painel.html"
ALIADOS = ROOT / "public" / "stream" / "aliados.json"
TZ = ZoneInfo("America/Sao_Paulo")
ORIGINS = {"https://muanlartins.com.br", "https://muanlartins.com", "http://localhost:3000", "http://localhost:8130"}
# Rocket League's playlist ids, as the dock has them; the ranked ones count.
PLAYLISTS = {1: "Casual 1v1", 2: "Casual 2v2", 3: "Casual 3v3", 4: "Casual 4v4", 6: "Partida privada", 10: "1v1",
             11: "2v2", 13: "3v3", 61: "4v4", 27: "Hoops", 28: "Rumble", 29: "Dropshot", 30: "Snow Day", 34: "Torneio",
             63: "Heatseeker"}
RANKED = {10, 11, 13, 61, 27, 28, 29, 30}
# The scoreboard's left half (each player's gain and total beside their name) and the rank under it, as fractions of
# the screen (Rocket League fills it, 16:9).
REGIONS = [(0.156, 0.139, 0.417, 0.56), (0.40, 0.79, 0.28, 0.1)]
TIERS = [("SEM CLASSIFIC", "unranked"), ("GRANDE CAMPEAO", "grand-champion"), ("LENDA SUPERSONICA", "supersonic-legend"), ("CAMPEAO", "champion"),
         ("DIAMANTE", "diamond"), ("PLATINA", "platinum"), ("OURO", "gold"), ("PRATA", "silver"), ("BRONZE", "bronze")]
ROMAN = {"I": 1, "II": 2, "III": 3, "IV": 4}
SCOREBOARD_AFTER = 6  # seconds from the match's end to the first capture (the scoreboard comes ~10 s after the end)
SCOREBOARD_FOR = 60  # it leaves by itself a minute after it shows
TOO_FAR = 60  # points from the last total: a misreading
GAIN_MAX = 25  # more than one match ever moves (a difference past it spans a match not read)
# The game's Stats API settings, which its updates overwrite (PacketSendRate=0: off).
STATSAPI_INI = Path(os.environ.get("RL_DIR", "/mnt/c/Program Files/Epic Games/rocketleague")) / "TAGame" / "Config" / "DefaultStatsAPI.ini"
PACKET_SEND_RATE = 10
IDLE_PUBLISH = 45 * 60
CLOSED_PUBLISH = 120
QUIET = 5 * 60  # a session of the dock untouched this long is done being corrected
DOCK = Path.home() / ".cache" / "muanlartins" / "partidas-dock"
SESSION_ID = re.compile(r"\d{4}-\d{2}-\d{2}-\d{4}")
BODY_MAX = 20_000_000

listeners: set[queue.Queue] = set()
listeners_lock = threading.Lock()
state_lock = threading.RLock()
_ocr = None
DEBUG: Path | None = None  # --depurar: each capture saved there, for checking the reading (never on the service)


def log(*parts):
    print(time.strftime("%H:%M:%S"), *parts, flush=True)


def send(event: dict):
    data = f"data: {json.dumps(event, ensure_ascii=False)}\n\n".encode()
    with listeners_lock:
        for each in listeners:
            each.put(data)


def load_state() -> dict:
    try:
        return json.loads(STATE.read_text())
    except (OSError, ValueError):
        return {"ranks": {}, "me": None, "sessao": None}


def save_state(state: dict):
    STATE.parent.mkdir(parents=True, exist_ok=True)
    tmp = STATE.with_suffix(".tmp")
    tmp.write_text(json.dumps(state, ensure_ascii=False, indent=1))
    tmp.replace(STATE)


def iso(t: float | None = None) -> str:
    return datetime.fromtimestamp(t if t is not None else time.time(), timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def session_id(t: float) -> str:
    return datetime.fromtimestamp(t, TZ).strftime("%Y-%m-%d-%H%M")


def allies() -> dict:
    """In-game names (lowercase) of the viewers who agreed to be named → their Twitch login."""
    try:
        return {name.lower(): a["login"] for a in json.loads(ALIADOS.read_text())["aliados"] for name in a.get("jogo", [])}
    except (OSError, ValueError, KeyError):
        return {}


# --- Reading the scoreboard ---------------------------------------------------------------------------------------

def ocr():
    global _ocr
    if _ocr is None:
        from rapidocr_onnxruntime import RapidOCR
        _ocr = RapidOCR()
    return _ocr


_screen = None
_screen_lock = threading.Lock()


def capture() -> list:
    """The REGIONS of the screen as images (numpy, BGR), from tela.ps1, started once and kept open."""
    global _screen
    import select
    import cv2
    import numpy as np
    with _screen_lock:
        if _screen is None or _screen.poll() is not None:
            script = (Path(__file__).resolve().parent / "tela.ps1").read_text(encoding="utf-8")
            regions = ";".join(",".join(f"{v:.4f}" for v in r) for r in REGIONS)
            script = script.replace("param([string]$regioes)", f"$regioes = '{regions}'")
            command = base64.b64encode(script.encode("utf-16-le")).decode()
            _screen = subprocess.Popen([POWERSHELL, "-NoProfile", "-NonInteractive", "-EncodedCommand", command],
                                       stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, cwd="/mnt/c")
        try:
            _screen.stdin.write(b"\n")
            _screen.stdin.flush()
            ready = select.select([_screen.stdout], [], [], 20)[0]
            line = _screen.stdout.readline() if ready else b""
        except OSError:
            line = b""
        if not line.strip():
            _screen.kill()
            _screen = None
            raise OSError("tela.ps1 não respondeu")
    parts = line.decode("ascii", "ignore").strip().split(",")
    return [cv2.imdecode(np.frombuffer(base64.b64decode(part), np.uint8), cv2.IMREAD_COLOR) for part in parts]


def plain(text: str) -> str:
    return unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().upper()


def read_points(board, name: str) -> dict | None:
    """Luan's gain and total from the scoreboard's left half: the text on his row, left of his name. The gain is in a
    small, dim font: when it reads 6 or 9 (the OCR takes one for the other) or doesn't read, the board is read again at
    twice the size, which gets those right and is worse at the rest."""
    first = row_points(board, name)
    if first and first["ganho"] in (None, 6, 9):
        import cv2
        again = row_points(cv2.resize(board, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC), name)
        if again and again["mmr"] == first["mmr"] and again["ganho"] is not None:
            return again
    return first


def row_points(board, name: str) -> dict | None:
    found = ocr()(board)[0] or []
    target = name.lower()
    mine = [b for b in found if target in b[1].lower()]
    if not mine:
        return None
    box = max(mine, key=lambda b: b[0][0][0])[0]
    top, bottom, left = min(p[1] for p in box), max(p[1] for p in box), min(p[0] for p in box)
    middle, height = (top + bottom) / 2, bottom - top
    row = sorted((b for b in found if b[0][1][0] < left and abs((b[0][0][1] + b[0][2][1]) / 2 - middle) < height * 0.8),
                 key=lambda b: b[0][0][0])
    found = split_points(" ".join(b[1] for b in row))
    return {"mmr": found[1], "ganho": found[0]} if found else None


def split_points(text: str) -> tuple[int | None, int] | None:
    """(gain, total) from the text left of his name: "+10 1067", or the two run together as the OCR often reads them
    ("+101067", "+13642"): the total is the last four digits when they make one, else the last three."""
    groups = re.findall(r"\d+", text)
    total_ok = lambda g: not g.startswith("0") and 100 <= int(g) <= 3000  # noqa: E731
    gain_ok = lambda g: 1 <= len(g) <= 2 and 0 < int(g) <= 40  # noqa: E731
    for i, g in enumerate(groups):
        if 3 <= len(g) <= 4 and total_ok(g):
            gains = [x for x in groups[:i] if gain_ok(x)]
            return (int(gains[-1]) if gains else None, int(g))
        if 4 <= len(g) <= 6:
            for n in (4, 3):
                if total_ok(g[-n:]) and gain_ok(g[:-n]):
                    return (int(g[:-n]), int(g[-n:]))
    return None


def read_rank(strip) -> dict:
    """The rank under the scoreboard: "DIAMANTE III" and "DIVISÃO II" (not "DIVISÃO PARA CIMA"). The OCR's model reads
    Chinese too and sometimes takes III for 三: those are put back. A tier whose number didn't read comes as its family
    alone ("familia": "diamond"), never a guessed number."""
    found = " ".join(b[1] for b in (ocr()(strip)[0] or []))
    text = plain(found.translate(str.maketrans({"三": "III", "川": "III", "Ⅲ": "III", "二": "II", "ニ": "II", "Ⅱ": "II",
                                               "一": "I", "|": "I", "l": "I"})))
    # A 1 next to an I is one too ("DIVISAO1I").
    text = re.sub(r"(?<=[I\s])1|1(?=I)", "I", text)
    out = {}
    for words, tier in TIERS:
        m = re.search(words.replace(" ", r"\s*") + r"\w*(?:\s*(III|II|I)(?![A-Z]))?", text) if tier == "unranked" else \
            re.search(words.replace(" ", r"\s*") + r"(?:\s*(III|II|I)(?![A-Z]))?", text)
        if m:
            if tier in ("supersonic-legend", "unranked"):
                # No divisions (the placement matches show "Sem classificação · 5 de 10 partidas jogadas").
                out.update(tier=tier, divisao=1)
            elif m.group(1):
                out["tier"] = f"{tier}-{ROMAN[m.group(1)]}"
            else:
                out["familia"] = tier
            break
    m = re.search(r"DIVIS(?:AO|A|O)?\s*(IV|III|II|I)(?![A-Z])", text)
    if m and "divisao" not in out:
        out["divisao"] = ROMAN[m.group(1)]
    return out


def fits(total: int, result: str | None, before: int | None) -> bool:
    """Whether a total moves the last one in its mode the way the match's result says, and not too far."""
    if before is None or result is None:
        return False
    diff = total - before
    return 0 < abs(diff) <= TOO_FAR and (diff > 0) == (result == "win")


def read_scoreboard(name: str, frames=None, result: str | None = None, before: int | None = None) -> dict | None:
    """Reads the scoreboard until a reading fits the last total, or two agree, or it's gone: {mmr, ganho, tier,
    divisao, leituras}."""
    readings = []
    deadline = time.time() + SCOREBOARD_AFTER + SCOREBOARD_FOR
    if frames is None:
        time.sleep(SCOREBOARD_AFTER)
    while frames or (frames is None and time.time() < deadline):
        try:
            board, strip = frames.pop(0) if frames else capture()
            points = read_points(board, name)
            if DEBUG:
                import cv2
                n = len(list(DEBUG.glob("placar-*.png")))
                cv2.imwrite(str(DEBUG / f"placar-{n:02d}.png"), board)
                cv2.imwrite(str(DEBUG / f"ranque-{n:02d}.png"), strip)
                log("leitura", n, points, read_rank(strip))
        except (OSError, ValueError, subprocess.SubprocessError, IndexError) as error:
            log("leitura do placar falhou:", type(error).__name__)
            points = None
            strip = None
        if points:
            readings.append({**points, **(read_rank(strip) if strip is not None else {})})
            same = [r for r in readings if r["mmr"] == points["mmr"]]
            if len(same) >= 2 or fits(points["mmr"], result, before):
                gains = [r["ganho"] for r in same if r["ganho"] is not None]
                rank = next((r for r in reversed(same) if r.get("tier")), None) or next((r for r in reversed(same) if r.get("familia")), {})
                division = next((r["divisao"] for r in reversed(same) if r.get("divisao")), None)
                # Readings that saw both a 6 and a 9 don't know which: the gain is left to the totals.
                gain = None if not gains or {6, 9} <= set(gains) else max(set(gains), key=gains.count)
                # The rank can come after the points: the last placement match shows the new rank with an animation of
                # its own (2026-11-20, the 1v1's "PLATINA I" never read, only "DIVISÃO II"). The strip alone, a little
                # longer, before giving up on it.
                if frames is None and not rank:
                    late = rank_later()
                    rank = late or rank
                    division = late.get("divisao") or division
                return {"mmr": points["mmr"], "ganho": gain,
                        "tier": rank.get("tier"), "familia": rank.get("familia"), "divisao": division,
                        "leituras": max(len(same), 2 if fits(points["mmr"], result, before) else 1)}
        if frames is None:
            time.sleep(0.5)
    if readings:
        last = readings[-1]
        return {**last, "leituras": 1}
    return None


RANK_LATE = 8  # seconds more of the rank strip when it didn't read with the points


def rank_later() -> dict:
    """The rank strip read again for up to RANK_LATE seconds: the first reading with a tier (or its family), or {}."""
    deadline = time.time() + RANK_LATE
    while time.time() < deadline:
        try:
            got = read_rank(capture()[1])
        except (OSError, ValueError, subprocess.SubprocessError, IndexError):
            got = {}
        if got.get("tier") or got.get("familia"):
            return got
        time.sleep(0.5)
    return {}


FAMILIES = ["bronze", "silver", "gold", "platinum", "diamond", "champion", "grand-champion", "supersonic-legend"]


def ladder(tier: str | None) -> int | None:
    """A tier's place on the ladder (bronze-1 is 0), or None for unranked and the unknown."""
    if not tier or tier == "unranked":
        return None
    if tier == "supersonic-legend":
        return FAMILIES.index(tier) * 3
    family, _, n = tier.rpartition("-")
    return FAMILIES.index(family) * 3 + int(n) - 1 if family in FAMILIES and n.isdigit() else None


def tier_after(got: dict, old: str | None, result: str | None = None, estimado: bool = False) -> str:
    """The tier after a match: the one read, or, when only its family read, the known one if it's the same family, else
    where a single match lands (one tier at a time: up into the family's I, down into its III). A tier read more than
    one away, or against the result (down after a win, up after a loss), is a misreading (11-20: DIAMANTE III read as
    II after a win): only its family counts. Out of the placements (old "unranked") a family alone lands on its I, an
    estimate (`estimado`) that the next full reading replaces whatever it says (12-18: after a season's reset the tier
    word rarely reads with its number, and "unranked" was kept for days)."""
    tier = got.get("tier")
    if tier and ladder(tier) is not None and ladder(old) is not None and abs(ladder(tier) - ladder(old)) > 3:
        return old  # families apart, guess or not: a misreading
    if tier and result and not estimado and ladder(tier) is not None and ladder(old) is not None:
        step = ladder(tier) - ladder(old)
        if abs(step) > 1 or (step < 0 and result == "win") or (step > 0 and result == "loss"):
            got = {"familia": tier.rpartition("-")[0]}
            tier = None
    if tier:
        return tier
    family = got.get("familia")
    if family and old == "unranked":
        return f"{family}-1" if family != "supersonic-legend" else family
    if not family or not old or old == "unranked":
        return old or "unranked"
    old_family = old.rsplit("-", 1)[0] if old != "supersonic-legend" else old
    # No match crosses a whole family: PLATINA read as PRATA on 12-18 kept every 1v1 after it a tier low.
    if abs(FAMILIES.index(family) - FAMILIES.index(old_family)) > 1:
        return old
    if family == old_family:
        return old
    return f"{family}-1" if FAMILIES.index(family) > FAMILIES.index(old_family) else f"{family}-3"


def settle(reading: dict | None, result: str, before: int | None, missed: bool = False) -> dict:
    """The match's points and total from a reading and the last total in its mode, or nothing when it doesn't add up.
    `missed`: the match before wasn't read, so the difference to the last total alone may be both matches'."""
    if not reading:
        return {}
    total, gain = reading["mmr"], reading.get("ganho")
    sign = 1 if result == "win" else -1
    diff = total - before if before is not None else None
    plausible = diff is not None and abs(diff) <= TOO_FAR and (diff > 0 if result == "win" else diff < 0)
    # One reading alone has to agree with what came before; two that agree stand on their own.
    if reading.get("leituras", 1) < 2 and not plausible:
        return {}
    if before is not None and abs(diff) > TOO_FAR and reading.get("leituras", 1) < 2:
        return {}
    if gain is not None and plausible and abs(abs(diff) - gain) <= 3:
        points = diff  # the totals agree with the gain read, give or take the OCR's 9 for 6
    elif gain is not None and gain not in (6, 9):
        points = sign * gain  # the last total may be from before a match not read
    elif gain is None and not missed and plausible and abs(diff) <= GAIN_MAX:
        points = diff
    else:
        points = None  # a 6 or a 9 that the totals can't confirm: no number rather than a wrong one
    return {"points": points, "mmr": total, "tier": reading.get("tier"), "familia": reading.get("familia"),
            "division": reading.get("divisao")}


# --- Following the game -------------------------------------------------------------------------------------------

class Game:
    def __init__(self, publish=True):
        self.state = load_state()
        self.state.setdefault("ranks", {})
        self.publish_on = publish
        self.match = None
        self.finished: set[str] = set()
        self.recorded: set[str] = set()  # matches seen again from Match History
        self.closed_at: float | None = None
        self.open = False  # statsapi.ps1 has the game's socket (for the panel)
        self.statsapi_fixed: float | None = None  # when an update's PacketSendRate=0 was set back (game not seen open since)
        self.unread: dict[str, dict | None] = {}  # each mode's last match, while its points are unknown
        self.guids: dict[str, str | None] = {}  # each saved replay's file → its match
        self.missing: list[dict] = []  # the last day's matches without their replay
        self.unsure: set[str] = set()  # matches whose total going in isn't known: the one before wasn't read either
        self.log = rl_log.Log(known=self.state.get("filas"), watched=self.state.get("assistidos"))

    def player_key(self, p):
        return p.get("PrimaryId") or p.get("Name")

    def me(self):
        m = self.match
        known = self.state.get("me") and next((p for p in m["players"] if self.player_key(p) == self.state["me"]["key"]), None)
        if known:
            return known
        if not m["votes"]:
            return None
        key = max(m["votes"], key=m["votes"].get)
        voted = next((p for p in m["players"] if self.player_key(p) == key), None)
        if voted:
            with state_lock:
                self.state["me"] = {"key": key, "name": voted.get("Name")}
                save_state(self.state)
        return voted

    def on_message(self, message):
        if isinstance(message, str):
            try:
                message = json.loads(message)
            except ValueError:
                return
        event = message.get("Event")
        data = message.get("Data") or {}
        if isinstance(data, str):
            try:
                data = json.loads(data)
            except ValueError:
                data = {}
        guid = data.get("MatchGuid")
        # Offline (free play, training) nothing carries a match's id; a replay opened from Match History carries its
        # match's (partidas.html has the why).
        if not guid and event != "MatchDestroyed":
            return
        if event == "ReplayCreated":
            self.recorded.add(guid)
            if self.match and self.match["guid"] == guid:
                self.match = None
            return
        if guid and guid in self.recorded:
            return
        if guid and guid in self.finished:
            if event == "MatchDestroyed" and self.match and self.match["guid"] == guid:
                self.match = None
            return
        if guid and (not self.match or self.match["guid"] != guid):
            self.match = {"guid": guid, "votes": {}, "players": [], "roster": {}, "teams": [], "started": False,
                          "start": None, "playlist": None, "overtime": False}
        m = self.match
        if m and self.playback(m, event, data):
            if event == "MatchDestroyed":
                self.match = None
            return
        if event == "UpdateState" and m:
            game = data.get("Game") or {}
            if isinstance(data.get("Players"), list):
                m["players"] = data["Players"]
                for p in data["Players"]:
                    m["roster"][self.player_key(p)] = p
            if isinstance(game.get("Teams"), list):
                m["teams"] = game["Teams"]
            if int(game.get("PlaylistId") or 0) > 0:
                m["playlist"] = int(game["PlaylistId"])
            m["overtime"] = bool(game.get("bOvertime"))
            target = game.get("bHasTarget") and not game.get("bReplay") and game.get("Target")
            if target:
                seen = next((p for p in m["players"] if p.get("Name") == target.get("Name") and p.get("TeamNum") == target.get("TeamNum")), None)
                if seen:
                    k = self.player_key(seen)
                    m["votes"][k] = m["votes"].get(k, 0) + 1
        elif event in ("RoundStarted", "CountdownBegin") and m:
            m["started"] = True
            m["start"] = m["start"] or time.time()
        elif event == "MatchEnded" and m:
            self.finish(data.get("WinnerTeamNum"))
        elif event == "MatchDestroyed" and m:
            if m["started"] and m["playlist"] in RANKED and m["guid"] not in self.finished:
                self.finish(None)
            self.match = None

    @staticmethod
    def playback(m, event, data) -> bool:
        """Whether a saved replay is playing: bReplay outside a goal's own replay (as passaGravacao, partidas.html)."""
        if event == "GoalReplayStart":
            m["goal_replay"] = True
        elif event == "GoalReplayEnd":
            m["goal_replay"], m["goal_replay_end"] = False, time.time()
        elif event == "UpdateState" and data.get("Game"):
            m["playback"] = bool(data["Game"].get("bReplay")) and not m.get("goal_replay") and time.time() - m.get("goal_replay_end", 0) > 2
        return bool(m.get("playback"))

    def finish(self, winner):
        m = self.match
        me = self.me()
        if not me or m["playlist"] not in RANKED:
            return
        team = me.get("TeamNum")
        everyone = list(m["roster"].values())
        size = max([sum(1 for p in everyone if p.get("TeamNum") == n) for n in (0, 1)] + [0])
        mode = PLAYLISTS.get(m["playlist"]) or f"{size}v{size}"
        left = winner not in (0, 1)
        if not left:
            self.finished.add(m["guid"])
        goals = lambda n: next((t.get("Score", 0) for t in m["teams"] if t.get("TeamNum") == n), 0)  # noqa: E731
        stats = lambda p: {"score": p.get("Score"), "goals": p.get("Goals"), "assists": p.get("Assists"),  # noqa: E731
                           "saves": p.get("Saves"), "shots": p.get("Shots"), "touches": p.get("Touches"), "demos": p.get("Demos")}
        named = allies()
        self.follow_log()  # the queue for this match may have told the points of the one before
        mates = []
        for p in everyone:
            if p.get("TeamNum") == team and self.player_key(p) != self.player_key(me):
                login = named.get(str(p.get("Name", "")).lower())
                mates.append({**stats(p), "login": login} if login else stats(p))
        with state_lock:
            if mode not in self.state["ranks"]:
                self.refresh_ranks()
            before = self.state["ranks"].get(mode)
        entry = {
            "id": m["guid"],
            "start": iso(m["start"]) if m["start"] else None,
            "at": iso(),
            "mode": mode,
            "playlist": m["playlist"],
            "ranked": True,
            "result": "win" if not left and winner == team else "loss",
            "left": left,
            "score": [goals(team), goals(1 - team)],
            "overtime": m["overtime"],
            "me": stats(me),
            "mates": mates,
            "rank": dict(before) if before else None,
        }
        if not left:
            with state_lock:
                self.state["jogadas"] = [*self.state.get("jogadas", []), {k: entry[k] for k in ("id", "at", "mode", "result", "score")}][-60:]
                save_state(self.state)
        live = publicar.ao_vivo()
        log("partida", mode, entry["result"], "-".join(map(str, entry["score"])), "(na live)" if live else "(fora da live)")
        threading.Thread(target=self.settle_points, args=(entry, me.get("Name") or "", live), daemon=True).start()

    def settle_points(self, entry: dict, name: str, live: bool):
        mode = entry["mode"]
        before = (entry["rank"] or {}).get("mmr")
        # A match left early shows no scoreboard.
        got = {} if entry["left"] else settle(read_scoreboard(name, result=entry["result"], before=before), entry["result"], before,
                                                 missed=self.unread.get(mode) is not None)
        entry["points"], entry["mmr"] = got.get("points"), got.get("mmr")
        log("pontos", mode, got.get("points"), got.get("mmr"), got.get("tier") or "", got.get("division") or "")
        # A match left early (no scoreboard) still moved the total: the next one tells by how much.
        missed, self.unread[mode] = self.unread.get(mode), None if got.get("mmr") is not None else entry
        if missed:
            self.unsure.add(entry["id"])
        with state_lock:
            session = self.state.get("sessao")
            if not live and not session:
                # The ranks as they were before this match: its own mode's from before it.
                start = {**self.state["ranks"], **({mode: entry["rank"]} if entry["rank"] else {})}
                session = self.state["sessao"] = {"id": session_id(time.time()), "start": entry["start"] or entry["at"],
                                                  "startRanks": start, "matches": [], "ranks": []}
            if got.get("mmr") is not None and got.get("points") is not None and missed:
                self.fill_missed(missed, got["mmr"] - got["points"], live)
            if got.get("mmr") is not None:
                old = self.state["ranks"].get(mode) or {}
                tier = tier_after(got, old.get("tier"), entry["result"], bool(old.get("estimado")))
                rank = {"tier": tier, "division": got.get("division") or old.get("division") or 1, "mmr": got["mmr"]}
                # A tier guessed from its family alone stays a guess until one reads whole (see tier_after).
                if tier != "unranked" and not got.get("tier") and (old.get("estimado") or old.get("tier") == "unranked"):
                    rank["estimado"] = True
                self.state["ranks"][mode] = rank
                self.state.setdefault("lidas", {})[mode] = entry["at"]
                send({"tipo": "pontos", "partida": entry["id"], "modo": mode, "mmr": rank["mmr"], "pontos": got.get("points"),
                      "tier": rank["tier"], "divisao": rank["division"]})
            if not live:
                session["matches"].append(entry)
                if got.get("mmr") is not None:
                    session["ranks"].append({"at": iso(), "mode": mode, **self.state["ranks"][mode]})
            save_state(self.state)
        self.follow_log()

    def follow_log(self):
        """The queues new in the game's log: a mode's last match still without points gets them from the first one after
        it, here and on the dock."""
        with state_lock:
            try:
                new = self.log.update()
            except OSError as error:
                log("log do jogo:", type(error).__name__, error)
                return
            for mode, entry in list(self.unread.items()):
                before = entry and (entry["rank"] or {}).get("mmr")
                total = rl_log.after(entry, [entry], self.log.queues) if entry else None
                if total is None or before is None or entry["id"] in self.unsure or not rl_log.step(entry["result"], total - before):
                    continue
                self.unread[mode] = None
                rank = self.state["ranks"].setdefault(mode, {"tier": "unranked", "division": 1})
                rank["mmr"] = total
                log("pontos (pelo log do jogo)", mode, total - before, total)
                send({"tipo": "pontos", "partida": entry["id"], "modo": mode, "mmr": total, "pontos": total - before,
                      "tier": rank.get("tier"), "divisao": rank.get("division")})
                for m in (self.state.get("sessao") or {}).get("matches", []):
                    if m["id"] == entry["id"]:
                        m["points"], m["mmr"] = total - before, total
            # Points that moved with no match on record (played elsewhere, a correction of the game's): the next match
            # counts from the right total. Only alone in the queue, when the number is surely his.
            for i, q in enumerate(self.log.queues):
                mode = PLAYLISTS.get(q[1])
                rank = self.state["ranks"].get(mode)
                if q not in new or q[1] not in RANKED or len(q) < 4 or q[3] != 1 or not rank or self.unread.get(mode):
                    continue
                before = next((p for p in reversed(self.log.queues[:i]) if p[1] == q[1]), None)
                later = [p for p in self.log.queues[i + 1:] if p[1] == q[1]]
                # Until a match's been read here, nothing says which came last, the total kept or this queue.
                read = self.state.get("lidas", {}).get(mode, "~")
                total = rl_log.points(q[2])
                if later or q[0] <= read or (before and before[2] == q[2]) or rank.get("mmr") in (None, total):
                    continue
                log("os pontos mudaram sem partida registrada:", mode, rank["mmr"], "→", total)
                rank["mmr"] = total
            if new or self.log.watched != self.state.get("assistidos"):
                self.state["filas"] = self.log.queues
                self.state["assistidos"] = [list(w) for w in self.log.watched]
                save_state(self.state)

    def watched_ids(self, body: dict) -> set[str]:
        """The session's matches that were a saved replay playing, by the game's log: the last word before the site."""
        ids = {m["id"] for m in body["matches"] if rl_log.replayed(m, self.log.watched)}
        if ids:
            log("replays fora da sessão:", len(ids))
        return ids

    def fill_missed(self, entry: dict, total: int, live: bool):
        """A match whose scoreboard wasn't read, from the next one's: its total is the next one's before that match's
        gain. Only when it moves the total before it the way its result says."""
        before = (entry["rank"] or {}).get("mmr")
        if not fits(total, entry["result"], before):
            return
        entry["points"], entry["mmr"] = total - before, total
        log("pontos (pela seguinte)", entry["mode"], entry["points"], total)
        old = self.state["ranks"].get(entry["mode"]) or {}
        send({"tipo": "pontos", "partida": entry["id"], "modo": entry["mode"], "mmr": total, "pontos": entry["points"],
              "tier": old.get("tier"), "divisao": old.get("division")})
        if not live and self.state.get("sessao"):
            for m in self.state["sessao"]["matches"]:
                if m["id"] == entry["id"]:
                    m["points"], m["mmr"] = entry["points"], total

    def refresh_ranks(self):
        """The last rank in each mode from the latest published session, for the modes this hasn't seen yet."""
        try:
            names = sorted(n for n in publicar.listar("content/matches") if n.endswith(".json") and not n.endswith(".events.json"))
            latest = json.loads(publicar.ler(f"content/matches/{names[-1]}") or "{}") if names else {}
        except (OSError, ValueError) as error:
            log("sem a última sessão:", error)
            return
        found = dict(latest.get("startRanks") or {})
        for r in latest.get("ranks") or []:
            found[r["mode"]] = {"tier": r.get("tier"), "division": r.get("division"), "mmr": r.get("mmr")}
        for mode, rank in found.items():
            self.state["ranks"].setdefault(mode, rank)

    def publish(self, why: str):
        with state_lock:
            session = self.state.get("sessao")
            if not session or not session["matches"]:
                self.state["sessao"] = None
                save_state(self.state)
                return
            body = json.loads(json.dumps({"id": session["id"], "start": session["start"], "end": session["matches"][-1]["at"],
                    "startRanks": session["startRanks"], "outputs": [], "matches": session["matches"], "ranks": session["ranks"]}))
        filled = rl_log.fill(body["matches"], self.log.queues)
        if filled:
            log("pontos pelo log do jogo:", len(filled))
        leave_out(body, self.watched_ids(body))
        # The dock's session keeps the matches that ended on its stream (12-17: OBS didn't answer once, and one came here too).
        for each in dock_sessions():
            leave_out(body, {m["id"] for m in body["matches"] if on_stream(m, each["sessao"])})
        if not self.publish_on:
            log("publicaria", body["id"], len(body["matches"]), "partidas (--ver)")
            return
        try:
            leave_out(body, published_ids(body))
            if body["matches"]:
                publicar.por(f"content/matches/{body['id']}.json", body, f"Record the ranked session of {body['id'][:10]} (off stream)")
        except OSError as error:
            log("não deu para publicar:", error)
            return
        log("publicada", body["id"], len(body["matches"]), "partidas,", why)
        with state_lock:
            if self.state.get("sessao") and self.state["sessao"]["id"] == body["id"]:
                self.state["sessao"] = None
            self.state["publicada"] = {"id": body["id"], "partidas": len(body["matches"]), "em": iso(), "por": why}
            save_state(self.state)

    def check_replays(self):
        """The last day's ranked matches whose replay isn't saved, oldest first."""
        recent = [m for m in self.state.get("jogadas", []) if time.time() - seconds(m["at"]) < REPLAYS_FOR]
        if recent:
            from aliados import properties
            since = min(seconds(m["at"]) for m in recent) - 600
            for path in REPLAYS.glob("*.replay"):
                if path.name in self.guids or path.stat().st_mtime < since:
                    continue
                try:
                    self.guids[path.name] = properties(path).get("MatchGUID")
                except Exception:  # still being written, or a format this doesn't know: looked at again next time
                    continue
        saved = set(self.guids.values())
        self.missing = [m for m in recent if m["id"] not in saved]

    def remind(self):
        """The game closed: a Windows notification when replays are missing (never on the live's screen)."""
        time.sleep(15)  # a replay saved on the way out
        try:
            self.check_replays()
            if self.open or not self.missing or publicar.ao_vivo():
                return
            n = len(self.missing)
            title = "Falta 1 replay" if n == 1 else f"Faltam {n} replays"
            notify(title, "Salva no Histórico de partidas do jogo: " + ", ".join(map(short, self.missing[:4])) + (" e mais" if n > 4 else ""))
            log("aviso:", title.lower())
        except Exception as error:
            log("aviso dos replays:", type(error).__name__, error)

    def take(self, sessions: list) -> dict:
        """The dock's sessions as they are now; answers with the version of each that's already on the site."""
        done = {}
        for each in sessions:
            body, version = each["sessao"], str(each["versao"])
            path = DOCK / f"{body['id']}.json"
            with state_lock:
                old = load_json(path) or {}
                if old.get("versao") != version:
                    DOCK.mkdir(parents=True, exist_ok=True)
                    tmp = path.with_suffix(".tmp")
                    tmp.write_text(json.dumps({"versao": version, "sessao": body, "eventos": each.get("eventos"), "publicada": None,
                                               "mudou": time.time()}, ensure_ascii=False))
                    tmp.replace(path)
                elif old.get("publicada"):
                    done[body["id"]] = version
        return done

    def publish_dock(self):
        """Publishes each of the dock's sessions that's done: off the air, untouched for a while, the game closed or long
        without a match."""
        waiting = [d for d in dock_sessions() if not d.get("publicada") and time.time() - d["mudou"] > QUIET]
        waiting = [d for d in waiting if done_playing(d["sessao"], self.open)]
        if not waiting or publicar.ao_vivo():
            return
        for d in waiting:
            body = json.loads(json.dumps(d["sessao"]))
            with state_lock:
                mine = {m["id"] for m in (self.state.get("sessao") or {}).get("matches", [])}
            filled = rl_log.fill(body["matches"], self.log.queues)
            files = {}
            try:
                out = {m["id"] for m in body["matches"] if not on_stream(m, body)} & (mine | published_ids(body))
                out |= self.watched_ids(body)
                leave_out(body, out)
                if body["matches"]:
                    files[f"content/matches/{body['id']}.json"] = json.dumps(body, ensure_ascii=False, indent=2) + "\n"
                    events = json.loads(d["eventos"]) if d.get("eventos") else {"matches": []}
                    events["matches"] = [m for m in events["matches"] if m["id"] not in out]
                    if events["matches"]:
                        # One event per line, as the dock writes it.
                        text = json.dumps(events, ensure_ascii=False, separators=(",", ":")).replace('},{"t"', '},\n{"t"')
                        files[f"content/matches/{body['id']}.events.json"] = text + "\n"
                if not self.publish_on:
                    log("publicaria a do dock", body["id"], len(body["matches"]), "partidas (--ver)")
                    return
                if files:
                    publicar.por_varios(files, f"Record the ranked session of {body['id'][:10]}")
            except (OSError, ValueError, subprocess.SubprocessError) as error:
                log("não deu para publicar a do dock:", type(error).__name__, error)
                return
            with state_lock:
                now = load_json(DOCK / f"{body['id']}.json") or {}
                if now.get("versao") == d["versao"]:  # changed meanwhile: it goes again
                    now["publicada"] = iso()
                    (DOCK / f"{body['id']}.json").write_text(json.dumps(now, ensure_ascii=False))
                if files:
                    self.state["publicada"] = {"id": body["id"], "partidas": len(body["matches"]), "em": iso(), "por": "a live acabou"}
                    save_state(self.state)
            log("publicada a do dock", body["id"], len(body["matches"]), "partidas," if files else "partidas (já no site),",
                len(filled), "com pontos pelo log do jogo")

    def tick(self):
        """Publishes the session once the game has been closed a while, or long after its last match; then the dock's."""
        self.follow_log()
        try:
            self.check_replays()
        except OSError as error:
            log("pasta dos replays:", type(error).__name__, error)
        try:
            self.tick_mine()
        finally:
            self.publish_dock()

    def tick_mine(self):
        session = self.state.get("sessao")
        if not session or not session["matches"]:
            return
        last = datetime.fromisoformat(session["matches"][-1]["at"].replace("Z", "+00:00")).timestamp()
        if self.closed_at and time.time() - self.closed_at > CLOSED_PUBLISH:
            self.publish("o jogo fechou")
        elif time.time() - last > IDLE_PUBLISH:
            self.publish("45 minutos sem partida")


def short(match: dict) -> str:
    """"1v1 4–5 (15:50)"."""
    score = match.get("score") or ["?", "?"]
    return f"{match['mode']} {score[0]}–{score[1]} ({datetime.fromtimestamp(seconds(match['at']), TZ):%H:%M})"


def notify(title: str, text: str):
    """A Windows notification, by PowerShell; the words go as base64, never as code."""
    b64 = lambda t: base64.b64encode(t.encode("utf-16-le")).decode()  # noqa: E731
    script = f"""Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$t = [Text.Encoding]::Unicode.GetString([Convert]::FromBase64String('{b64(title)}'))
$m = [Text.Encoding]::Unicode.GetString([Convert]::FromBase64String('{b64(text)}'))
$n = New-Object System.Windows.Forms.NotifyIcon
$n.Icon = [System.Drawing.SystemIcons]::Information
$n.Visible = $true
$n.ShowBalloonTip(15000, $t, $m, 'Info')
Start-Sleep -Seconds 16
$n.Dispose()"""
    subprocess.run([POWERSHELL, "-NoProfile", "-NonInteractive", "-EncodedCommand", b64(script)], stdout=subprocess.DEVNULL,
                   stderr=subprocess.DEVNULL, cwd="/mnt/c", timeout=60, check=True)


# --- The dock's sessions ------------------------------------------------------------------------------------------

def load_json(path: Path):
    try:
        return json.loads(path.read_text())
    except (OSError, ValueError):
        return None


def dock_sessions() -> list[dict]:
    """The dock's sessions kept here, oldest first; the ones published over a month ago go."""
    out = []
    for path in sorted(DOCK.glob("*.json")):
        found = load_json(path)
        if not found:
            continue
        if found.get("publicada") and time.time() - path.stat().st_mtime > 30 * 86400:
            path.unlink()
            continue
        out.append(found)
    return out


def seconds(at: str) -> float:
    return datetime.fromisoformat(at.replace("Z", "+00:00")).timestamp()


def on_stream(match: dict, session: dict) -> bool:
    """Whether a match ended while a session's stream was on."""
    return any(o["kind"] == "stream" and o["start"] <= match["at"] <= (o.get("end") or "~") for o in session.get("outputs") or [])


def done_playing(session: dict, game_open: bool) -> bool:
    """Off the air, and the game closed or 45 minutes past the last match. A stop OBS never told (it closed, or fell)
    counts as one after 45 quiet minutes too; publish_dock asks OBS itself before publishing."""
    moments = [m["at"] for m in session["matches"]] + [o.get("end") or o["start"] for o in session.get("outputs") or []]
    idle = time.time() - max(map(seconds, moments), default=0)
    if any(not o.get("end") for o in session.get("outputs") or []):
        return idle > IDLE_PUBLISH and not game_open
    return idle > IDLE_PUBLISH or not game_open


def published_ids(body: dict) -> set[str]:
    """The matches other sessions on the site already have, from the files of this one's days."""
    days = {body["id"][:10]} | {datetime.fromtimestamp(seconds(m["at"]), TZ).strftime("%Y-%m-%d") for m in body["matches"]}
    names = [n for n in publicar.listar("content/matches") if n[:10] in days and n.endswith(".json") and not n.endswith(".events.json")]
    return {m["id"] for n in names if n != f"{body['id']}.json" for m in json.loads(publicar.ler(f"content/matches/{n}") or "{}").get("matches", [])}


def leave_out(body: dict, ids: set[str]):
    """Takes matches off a session, with the rank read right after each."""
    gone = [m for m in body["matches"] if m["id"] in ids]
    if not gone:
        return
    body["matches"] = [m for m in body["matches"] if m["id"] not in ids]
    body["ranks"] = [r for r in body["ranks"] if not any(m["mode"] == r["mode"] and 0 <= seconds(r["at"]) - seconds(m["at"]) < 120 for m in gone)]
    if body["matches"]:
        body["end"] = body["matches"][-1]["at"]


def valid(each) -> bool:
    """A session as the dock sends it: its id makes a file's name, so nothing else gets through."""
    body = each.get("sessao") if isinstance(each, dict) else None
    return (isinstance(body, dict) and bool(SESSION_ID.fullmatch(str(body.get("id")))) and "versao" in each
            and all(isinstance(body.get(k), list) for k in ("matches", "ranks", "outputs"))
            and all(isinstance(m, dict) and "id" in m and "at" in m and "mode" in m and "result" in m for m in body["matches"])
            and isinstance(each.get("eventos"), (str, type(None))))


def split_messages(buffer: str):
    """The complete JSON messages and markers at the start of `buffer`, and what's left of it (a message still
    arriving). The game's TCP port sends its messages back to back, with nothing between them."""
    decoder = json.JSONDecoder()
    found = []
    i = 0
    while True:
        while i < len(buffer) and buffer[i] in " \t\r\n\ufeff":
            i += 1
        if i >= len(buffer):
            return found, ""
        if buffer[i] == "#":
            end = buffer.find("\n", i)
            if end < 0:
                return found, buffer[i:]
            found.append(buffer[i:end].strip())
            i = end + 1
        elif buffer[i] == "{":
            try:
                message, end = decoder.raw_decode(buffer, i)
            except ValueError:
                # Most likely still arriving: wait for the rest. Past a megabyte it's broken: skip to the next one.
                if len(buffer) - i < 1_000_000:
                    return found, buffer[i:]
                nxt = buffer.find("{", i + 1)
                if nxt < 0:
                    return found, ""
                i = nxt
                continue
            found.append(message)
            i = end
        else:
            nxt = buffer.find("{", i)
            if nxt < 0:
                return found, ""
            i = nxt


def relay(game: Game, show=False):
    """statsapi.ps1 through powershell.exe, restarted if it ever stops."""
    import codecs
    script = (Path(__file__).resolve().parent / "statsapi.ps1").read_text(encoding="utf-8")
    command = base64.b64encode(script.encode("utf-16-le")).decode()
    while True:
        proc = subprocess.Popen([POWERSHELL, "-NoProfile", "-NonInteractive", "-EncodedCommand", command],
                                stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, cwd="/mnt/c")
        decode = codecs.getincrementaldecoder("utf-8")("replace")
        buffer = ""
        while chunk := proc.stdout.read1(65536):
            messages, buffer = split_messages(buffer + decode.decode(chunk))
            for message in messages:
                if message == "#aberto":
                    game.closed_at = None
                    game.open = True
                    if game.statsapi_fixed:
                        game.statsapi_fixed = None
                        send({"tipo": "statsapi", "corrigida": None})
                    log("Rocket League aberto")
                elif message == "#fechado":
                    game.closed_at = time.time()
                    game.open = False
                    game.match = None
                    buffer = ""
                    log("Rocket League fechado")
                    threading.Thread(target=game.remind, daemon=True).start()
                elif isinstance(message, dict):
                    if show:
                        log("evento", message.get("Event"))
                    try:
                        game.on_message(message)
                    except Exception as error:  # one bad message never stops the service
                        log("mensagem não lida:", type(error).__name__, error)
        proc.wait()
        log("o repasse da Stats API parou; de novo em 5 s")
        time.sleep(5)


def watch_statsapi(game: Game):
    """Sets PacketSendRate back when a Rocket League update turns it to 0, checking the file's date every 5 s."""
    seen = None
    while True:
        try:
            stamp = STATSAPI_INI.stat().st_mtime_ns
            if stamp != seen:
                raw = STATSAPI_INI.read_bytes()
                text = raw.decode("utf-8", "replace")
                found = re.search(r"(?m)^PacketSendRate=\s*(\d+)", text)
                if found and int(found.group(1)) == 0:
                    text = text[:found.start()] + f"PacketSendRate={PACKET_SEND_RATE}" + text[found.end():]
                    STATSAPI_INI.write_bytes(text.encode("utf-8"))
                    game.statsapi_fixed = time.time()
                    send({"tipo": "statsapi", "corrigida": iso(game.statsapi_fixed)})
                    log(f"Stats API desligada (PacketSendRate=0, uma atualização do jogo?): de volta a {PACKET_SEND_RATE};"
                        " se o jogo já estava aberto, reinicie")
                    stamp = STATSAPI_INI.stat().st_mtime_ns
                seen = stamp
        except OSError as error:
            if seen != "erro":
                log("DefaultStatsAPI.ini:", type(error).__name__, error)
            seen = "erro"
        time.sleep(5)


GAME: Game | None = None  # the one being followed, for the panel


def estado() -> dict:
    """What the panel shows: the game, the ranks, the sessions, the log's latest lines (its last 12 KB)."""
    game = GAME
    with state_lock:
        state = json.loads(json.dumps(game.state if game else {}))
    m = game and game.match
    on = None
    if m and m.get("started") and m.get("playlist"):
        on = {"modo": PLAYLISTS.get(m["playlist"]) or "?", "ranqueada": m["playlist"] in RANKED,
              "desde": iso(m["start"]) if m.get("start") else None}
    lines = []
    try:
        with LOG.open("rb") as f:
            f.seek(max(0, f.seek(0, 2) - 12000))
            lines = f.read().decode("utf-8", "replace").splitlines()[1:][-60:]
    except OSError:
        pass
    fixed = game and game.statsapi_fixed
    return {"aberto": bool(game and game.open), "statsapi": {"corrigida": iso(fixed) if fixed else None}, "partida": on, "ranks": state.get("ranks"), "sessao": state.get("sessao"),
            "publicada": state.get("publicada"), "faltam": game.missing if game else [], "log": lines}


class Request(BaseHTTPRequestHandler):
    def headers_for(self, code, kind=None):
        self.send_response(code)
        origin = self.headers.get("origin")
        if origin in ORIGINS:
            self.send_header("access-control-allow-origin", origin)
            self.send_header("access-control-allow-private-network", "true")
        if kind:
            self.send_header("content-type", kind)

    def do_OPTIONS(self):
        self.headers_for(204)
        self.send_header("access-control-allow-headers", "content-type")
        self.end_headers()

    def do_POST(self):
        """Only the dock's own pages may hand sessions in: what comes here goes to the site."""
        length = int(self.headers.get("content-length") or 0)
        if self.path != "/sessoes" or self.headers.get("origin") not in ORIGINS or not GAME or not 0 < length <= BODY_MAX:
            self.headers_for(403)
            self.end_headers()
            return
        try:
            sessions = json.loads(self.rfile.read(length))["sessoes"]
            if not isinstance(sessions, list) or not all(map(valid, sessions)):
                raise ValueError("sessão fora do formato")
            answer, code = {"publicadas": GAME.take(sessions), "faltam": GAME.missing}, 200
        except (ValueError, KeyError, TypeError) as error:
            answer, code = {"erro": str(error)}, 400
        body = json.dumps(answer).encode()
        self.headers_for(code, "application/json")
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/space-grotesk.ttf":  # the brand's font for the panel, from the overlays' own copy
            body = (ROOT / "public" / "stream" / "space-grotesk.ttf").read_bytes()
            self.headers_for(200, "font/ttf")
            self.send_header("content-length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path in ("/", "/estado"):
            body = PAINEL.read_bytes() if path == "/" else json.dumps(estado(), ensure_ascii=False).encode()
            self.headers_for(200, "text/html; charset=utf-8" if path == "/" else "application/json")
            self.send_header("cache-control", "no-store")
            self.send_header("content-length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path != "/eventos":
            self.headers_for(404)
            self.end_headers()
            return
        self.headers_for(200, "text/event-stream")
        self.send_header("cache-control", "no-store")
        self.end_headers()
        mine = queue.Queue()
        with listeners_lock:
            listeners.add(mine)
        try:
            while True:
                try:
                    self.wfile.write(mine.get(timeout=15))
                except queue.Empty:
                    self.wfile.write(b": ainda aqui\n\n")
                self.wfile.flush()
        except OSError:
            pass
        finally:
            with listeners_lock:
                listeners.discard(mine)

    def log_message(self, *args):
        pass


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--placar", nargs="+", metavar="PNG", help="read the points off saved full-screen pictures and stop")
    parser.add_argument("--nome", default="muanlartins", help="the in-game name to look for (--placar)")
    parser.add_argument("--ver", action="store_true", help="print the game's messages, and don't publish")
    parser.add_argument("--depurar", metavar="PASTA", help="save each scoreboard capture there and log each reading")
    args = parser.parse_args()
    global DEBUG
    if args.depurar:
        DEBUG = Path(args.depurar)
        DEBUG.mkdir(parents=True, exist_ok=True)
    if args.placar:
        import cv2
        for path in args.placar:
            image = cv2.imread(path)
            h, w = image.shape[:2]
            parts = [image[int(y * h):int((y + hh) * h), int(x * w):int((x + ww) * w)] for x, y, ww, hh in REGIONS]
            points = read_points(parts[0], args.nome)
            print(Path(path).name, points, read_rank(parts[1]))
        return
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Request)  # a second copy stops here
    server.daemon_threads = True
    game = Game(publish=not args.ver)
    global GAME
    GAME = game
    ocr()

    def warm():
        try:
            capture()  # tela.ps1 started now, so the first scoreboard doesn't wait for PowerShell
        except Exception as error:
            log("tela.ps1:", type(error).__name__, error)

    threading.Thread(target=warm, daemon=True).start()
    threading.Thread(target=relay, args=(game, args.ver), daemon=True).start()
    threading.Thread(target=watch_statsapi, args=(game,), daemon=True).start()

    def ticking():
        while True:
            time.sleep(60)
            try:
                game.tick()
            except Exception as error:
                log("tick:", type(error).__name__, error)

    threading.Thread(target=ticking, daemon=True).start()
    log(f"Rocket League em http://127.0.0.1:{PORT}/eventos (o painel em http://localhost:{PORT}/)")
    server.serve_forever()


if __name__ == "__main__":
    main()
