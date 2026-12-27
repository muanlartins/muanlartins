"""O Museu (/conteudo/rocket-league/museu): each work's two videos, from a roteiro in scripts/roteiros/museu/.

    uv run --no-project --with rapidocr-onnxruntime --with opencv-python-headless \
        python scripts/museu.py scripts/roteiros/museu/<id>.json            # both videos and the poster
    (… the same) scripts/roteiros/museu/<id>.json --nomes <sheet.jpg>       # a sheet of what gets blurred

A work is a moment of the channel's lives hung on the wall. It has two cuts:

- `quadro`: the painting, what hangs in the frame and plays on its own, muted, in a loop (Luan, 2026-11-28: "a jogada
  ficaria emoldurada em um gif que tocaria na página"). The play alone, cropped to the painting's proportions (any:
  a painting needn't be 16:9), no sound, a fade from and to black so the loop reads as one.
- `momento`: the moment as it happened, opened from the painting: the whole game picture with the live's own sound
  (track 1, what the VOD plays: his reaction is half of it), usually the play as it went and then the game's replay.

The roteiro is JSON, times in seconds of its `fonte` (any video file; for a live whose recordings were cleaned, the
segment fetched from its Twitch VOD), the sound from `som` (the same file when it carries the live's mix, or the
live's Live.mp4 with `atraso`, the seconds the sound file runs ahead of the picture's file: Jogo.mp4 against
Live.mp4, measured by picture):

    {"id": "this-is-rocket", "fonte": "...Jogo.mp4", "som": {"arquivo": "...Live.mp4", "atraso": 483.733},
     "jogo": [x, y, w, h],                                   # where the game is in the picture (all of it by default)
     "quadro": {"de": s, "ate": s, "recorte": [x, y, w, h]}, # in the game's pixels
     "momento": {"de": s, "ate": s},
     "capa": s,                                              # the poster's frame, from the painting
     "cobrir": [[x, y, w, h, de?, ate?], ...],               # always blurred (the chat, a feed), in the game's pixels
     "trilhas": [[[t, x, y, w, h], ...], ...],               # a tag the finder misses, keyframed by hand
     "torcida": true}                                        # a viewers' match: no names blurred (below)

**Never other players' names** (AGENTS.md), but in a viewers' match (`torcida`: they're all the chat): every piece of text in the game's picture is read with RapidOCR (as
`rocket_league.py` reads the scoreboard), 12 times a second, and blurred unless it's the HUD's own words or a name
that may show (`MAY_SHOW`: Luan's, and a viewer's who agreed, Mukkal13's): the tags over the cars near and far, the
feeds. Between readings each box follows its tag; and since a car flying past the camera shows its tag for only a
few frames, the near tags are also found by their look on every frame (`close_tags`), all but those OCR reads as
allowed. The readings are kept in ~/.cache/muanlartins/museu/ocr/ (a second run reads none
again). The chat and the bottom ticker go in `cobrir` anyway; a tag OCR can't read (blurred by motion) goes in
`trilhas`. Check the finished videos frame by frame (`--nomes` draws what was found) before publishing.

Out: public/museu/<id>-quadro.mp4 (H.264 at 60 fps, no sound, 960 px on its long side), public/museu/<id>-momento.mp4
(1280×720 at 30 fps, with sound, -16 LUFS) and public/museu/<id>.webp (the poster, the painting's frame at `capa`).
"""
import json
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "museu"
FPS = 60
FADE = 0.35


def ffprobe_size(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                          "-of", "csv=p=0", str(path)], capture_output=True, text=True, check=True).stdout
    w, h = out.strip().split(",")[:2]
    return int(w), int(h)


def frames(path, de, ate, crop):
    """The picture between two seconds, cropped, frame by frame as BGR."""
    x, y, w, h = crop
    proc = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{de:.3f}", "-i", str(path), "-t", f"{ate - de:.3f}",
                             "-vf", f"crop={w}:{h}:{x}:{y},fps={FPS}", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"],
                            stdout=subprocess.PIPE)
    size = w * h * 3
    while True:
        buf = proc.stdout.read(size)
        if len(buf) < size:
            break
        yield np.frombuffer(buf, np.uint8).reshape(h, w, 3).copy()
    proc.wait()


# Words that may stay readable: the game's HUD (Portuguese client) and the names that may show. Everything else a
# reading has, four letters or more once these are taken out, is a name and is blurred.
MAY_SHOW = ["MUKKAL13", "MUANLARTINS", "ANLARTINS", "MUAN", "VOCE", "JOHNROCKET_LEAGUE", "JOHNROCKETLEAGUE"]
HUD = ["REPLAY", "MARCADO", "POR", "PRESSIONE", "PARA", "IGNORAR", "BARRA", "ESPACO", "ALTERNAR", "VISAO", "CAMERA",
       "BOLA", "LIMPA", "GOOOL", "GOL", "AEREO", "CHUTE", "MARCOU", "WINS", "KMH", "ESSE", "ELOGIOS", "BELO",
       "OBRIGADO", "SINTO", "MUITO", "OTIMO", "PASSE", "DEFESA", "CENTRO", "VAI", "IMPULSO", "COMPETITIVO", "AZUL",
       "LARANJA", "VETERANO", "WASTELAND", "ROCKET", "LEAGUE", "DE", "DA", "DO", "AO"]
ALLOWED = sorted(MAY_SHOW + HUD, key=len, reverse=True)
CACHE = Path.home() / ".cache" / "muanlartins" / "museu" / "ocr"
OCR_EVERY = 5  # frames: 12 readings a second


# The HUD's lines as a whole, for a reading that gets a letter or two wrong ("CAMFA DA BOLA").
HUD_LINES = ["CAMERA DA BOLA", "PRESSIONE BARRA DE ESPACO PARA ALTERNAR", "BARRA DE ESPACO PARA ALTERNAR A VISAO",
             "PRESSIONE PARA IGNORAR", "MARCADO POR", "CHUTE AO GOL", "GOL AEREO", "BOLA LIMPA", "BOLA AO CENTRO",
             "MUANLARTINS MARCOU", "MUKKAL13 MARCOU", "REPLAY", "VETERANO", "WASTELAND"]


def is_name(text):
    """Whether a reading holds a name that isn't allowed."""
    import unicodedata
    from difflib import SequenceMatcher
    plain = "".join(c for c in unicodedata.normalize("NFKD", text.upper()) if c.isalnum() or c == "_")
    rest = plain
    for word in ALLOWED:
        rest = rest.replace(word, " ")
    if sum(c.isalpha() and c.isascii() for c in rest) < 4:
        return False
    return not any(SequenceMatcher(None, plain, line.replace(" ", "")).ratio() >= 0.75 for line in HUD_LINES)


def may_show(text):
    """Whether a reading is one of the names that may show (a tag to leave alone), not the HUD's words."""
    import unicodedata
    plain = "".join(c for c in unicodedata.normalize("NFKD", text.upper()) if c.isalnum() or c == "_")
    return any(name in plain for name in MAY_SHOW)


class Reader:
    """RapidOCR over the game's picture, its readings cached by source file and frame."""

    def __init__(self, fonte):
        from rapidocr_onnxruntime import RapidOCR
        self.engine = RapidOCR()
        self.file = CACHE / f"{Path(fonte).stem}.json"
        self.cache = json.loads(self.file.read_text()) if self.file.exists() else {}
        self.fresh = 0

    def boxes(self, t, frame):
        key = str(round(t * FPS))
        if key not in self.cache:
            found, _ = self.engine(frame, use_cls=False)
            self.cache[key] = [[text, *map(int, cv2.boundingRect(np.array(quad, np.float32)))]
                               for quad, text, _ in (found or [])]
            self.fresh += 1
            if self.fresh % 20 == 0:
                self.save()
        # a tag is never taller than ~60 px: taller text is the arena's own signs
        names = [(*b, text) for text, *b in self.cache[key] if is_name(text) and b[3] <= 70]
        allowed = [tuple(b) for text, *b in self.cache[key] if not is_name(text) and may_show(text)]
        return names, allowed

    def save(self):
        CACHE.mkdir(parents=True, exist_ok=True)
        self.file.write_text(json.dumps(self.cache))


def blur(frame, box, pad=6):
    x, y, w, h = box
    H, W = frame.shape[:2]
    x0, y0, x1, y1 = max(0, x - pad), max(0, y - pad), min(W, x + w + pad), min(H, y + h + pad)
    if x1 <= x0 or y1 <= y0:
        return
    region = frame[y0:y1, x0:x1]
    small = cv2.resize(region, (max(1, (x1 - x0) // 10), max(1, (y1 - y0) // 10)), interpolation=cv2.INTER_AREA)
    frame[y0:y1, x0:x1] = cv2.GaussianBlur(cv2.resize(small, (x1 - x0, y1 - y0), interpolation=cv2.INTER_LINEAR), (0, 0), 3)


def close_tags(frame):
    """The near name tags by their look, as (x, y, w, h): a box of one team colour (the blue team's, deep or light;
    the orange team's, red or orange), 17 to 75 px tall, holding its letters and nothing else. OCR reads 12 times a
    second and a car flying past the camera shows its tag for four frames, sometimes under an emoji of the live; this
    catches those (never a far one: those are OCR's)."""
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    h, s, v = (hsv[..., k].astype(np.int16) for k in range(3))
    letters = ((s < 70) & (v > 185)) | (v < 95)
    found = []
    for color in (((h >= 103) & (h <= 122) & (s >= 55) & (v >= 180)),
                  (((h >= 168) | (h <= 12)) & (s >= 110) & (v >= 150)),
                  ((h >= 8) & (h <= 24) & (s >= 140) & (v >= 170))):
        m = cv2.morphologyEx(color.astype(np.uint8) * 255, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (13, 3)))
        _, _, stats, _ = cv2.connectedComponentsWithStats(m)
        for x, y, w, hh, _ in stats[1:]:
            if not (17 <= hh <= 75 and 2.6 * hh <= w <= 15 * hh and w <= 700):
                continue
            fill, text = color[y:y + hh, x:x + w], letters[y:y + hh, x:x + w]
            if 0.4 <= fill.mean() <= 0.93 and 0.05 <= text.mean() <= 0.5 and (fill | text).mean() >= 0.7:
                found.append((int(x), int(y), int(w), int(hh)))
    return found


def same_tag(a, others):
    """The box in `others` that is the same tag as `a` a reading later or earlier: the nearest of a similar height."""
    x, y, w, h, _ = a
    best, far = None, max(480, 14 * h)
    for o in others:
        ox, oy, ow, oh, _ = o
        d = abs((ox + ow / 2) - (x + w / 2)) + abs((oy + oh / 2) - (y + h / 2))
        if d < far and 0.5 <= oh / max(1, h) <= 2:
            best, far = o, d
    return best


def clean(path, de, ate, game, roteiro, reader, sheet=None, grab=None):
    """The game's picture between two seconds with every name blurred, frame by frame (a few frames in memory: a
    minute of 1080p60 whole doesn't fit). Between two readings each tag is moved along: from one reading to the next
    where both saw it, and where only one did, carried on at the speed the reading before or after gives it (a tag
    crossing the screen moves 30 px a frame; one appearing or leaving was read only on one side), and a tag OCR
    misses for a reading or three is still followed between the readings that saw it. Each box is grown by
    half its height and more sideways. `sheet` collects frames with the boxes drawn; `grab` is a {frame index: None}
    filled with that frame, cleaned."""
    W, H = game[2], game[3]

    def grown(b):
        x, y, w, h = b
        mx, my = max(24, 1.5 * h), max(6, h // 2)
        return (round(x - mx), round(y - my), round(w + 2 * mx), round(h + 2 * my))

    def moved(box, other, frames, k):
        """`box` moved k frames towards `other`, read `frames` frames away (or held still without one)."""
        if not other:
            return box[:4]
        return tuple(p + (q - p) * k / frames for p, q in zip(box[:4], other[:4]))

    def finish(i, f, boxes):
        t = de + i / FPS
        boxes = [grown(b) for b in boxes]
        for c in roteiro.get("cobrir", []):
            x, y, w, h, *when = c
            if not when or when[0] <= t <= when[1]:
                boxes.append((x, y, w, h))
        for track in roteiro.get("trilhas", []):
            # a tag OCR couldn't read, followed by hand: [t, x, y, w, h] keyframes, interpolated, with room to spare
            for (t0, *a), (t1, *b) in zip(track, track[1:]):
                if t0 <= t <= t1:
                    k = (t - t0) / (t1 - t0)
                    x, y, w, h = (round(p + (q - p) * k) for p, q in zip(a, b))
                    boxes.append((x - 10, y - 8, w + 20, h + 16))
                    break
        g = f.copy()
        for b in boxes:
            blur(g, b)
        if sheet is not None and i % 30 == 0:
            s = g.copy()
            for b in boxes:
                cv2.rectangle(s, (b[0] - 6, b[1] - 6), (b[0] + b[2] + 6, b[1] + b[3] + 6), (0, 255, 255), 2)
            sheet.append(cv2.resize(s, (800, int(800 * H / W))))
        if grab is not None and i in grab:
            grab[i] = g.copy()
        return g

    if roteiro.get("torcida"):
        # A viewers' match: everyone in it is from the chat, playing on the live with their name on the overlay, so
        # nothing is blurred but `cobrir` (Luan, 2026-12-05: blurring them "não faz sentido").
        for i, f in enumerate(frames(path, de, ate, game)):
            yield finish(i, f, [])
        return

    readings = []  # (frame index, names), the latest few
    pending = []  # frames not yet finished: each waits for LOOK readings after it
    oks = []  # (frame index, the text read that may show), as `readings`
    near = {}  # frame index → close_tags, a few frames either side of the frames pending
    LOOK = 3  # a tag OCR misses for up to this many readings in a row is still followed

    def boxes_at(j):
        left = [r for r in reversed(readings) if r[0] < j][:LOOK]
        right = [r for r in readings if r[0] >= j][:LOOK]
        out = []
        # the same tag on both sides, however many readings apart: moved from one to the other
        for il, L in left:
            for b in L:
                for ir, R in right:
                    c = same_tag(b, R)
                    if c:
                        out.append(moved(b, c, ir - il, j - il))
                        break
        # read only on the nearest side: carried on (or taken back) at its speed on that side, else held
        if left:
            il, L = left[0]
            for b in L:
                if not any(same_tag(b, R) for _, R in right):
                    p = same_tag(b, left[1][1]) if len(left) > 1 else None
                    out.append(moved(b, p, -(il - left[1][0]), j - il) if p else b[:4])
        if right:
            ir, R = right[0]
            for b in R:
                if not any(same_tag(b, L) for _, L in left):
                    c = same_tag(b, right[1][1]) if len(right) > 1 else None
                    out.append(moved(b, c, -(right[1][0] - ir), ir - j) if c else b[:4])
        return out

    def close_at(j):
        """The close tags found a few frames either side, but those OCR read as a name that may show (Mukkal13's, VOCÊ)."""
        ok = [b for r in ([r for r in reversed(oks) if r[0] < j][:1] + [r for r in oks if r[0] >= j][:1]) for b in r[1]]
        out = []
        for k in range(j - 4, j + 5):
            for x, y, w, h in near.get(k, []):
                # the same box as an allowed tag read beside it: at least half of the smaller one shared
                shared = (max(0, min(x + w, ox + ow) - max(x, ox)) * max(0, min(y + h, oy + oh) - max(y, oy)) / min(w * h, ow * oh)
                          for ox, oy, ow, oh in ok)
                if not any(a >= 0.5 for a in shared):
                    out.append((x, y, w, h))
        return out

    def flush(last=False):
        nonlocal pending
        ready = readings[-1 - LOOK][0] if len(readings) > LOOK else -1
        keep = []
        for j, g in pending:
            if last or j <= ready:
                yield finish(j, g, boxes_at(j) + close_at(j))
            else:
                keep.append((j, g))
        pending = keep

    for i, f in enumerate(frames(path, de, ate, game)):
        pending.append((i, f))
        near[i] = close_tags(f)
        for old in [k for k in near if k < i - 40]:
            del near[old]
        if round((de + i / FPS) * FPS) % OCR_EVERY:  # on the source's own frames, so the two cuts share readings
            continue
        names, allowed = reader.boxes(de + i / FPS, f)
        readings.append((i, names))
        oks.append((i, allowed))
        oks[:] = oks[-(2 * LOOK + 2):]
        readings = readings[-(2 * LOOK + 2):]
        yield from flush()
    yield from flush(last=True)
    reader.save()


def encode(pics, out, *, W, H, dur, crop=None, long_side=None, size=None, sound=None, crf=24, rate=FPS):
    if crop:
        W, H = crop[2], crop[3]
    if long_side:
        scale = long_side / max(W, H)
        size = (round(W * scale / 2) * 2, round(H * scale / 2) * 2)
    vf = f"fps={rate},scale={size[0]}:{size[1]}:flags=lanczos,fade=in:d={FADE},fade=out:st={dur - FADE:.3f}:d={FADE},format=yuv420p"
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-"]
    if sound:
        file, start = sound
        cmd += ["-ss", f"{start:.3f}", "-t", f"{dur:.3f}", "-i", str(file), "-map", "0:v", "-map", "1:a:0",
                "-af", f"loudnorm=I=-16:TP=-1.5:LRA=11,afade=in:d={FADE},afade=out:st={dur - FADE:.3f}:d={FADE}",
                "-c:a", "aac", "-b:a", "128k", "-ar", "48000"]
    else:
        cmd += ["-an"]
    cmd += ["-vf", vf, "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-profile:v", "high",
            "-movflags", "+faststart", str(out)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for p in pics:
        if crop:
            x, y, w, h = crop
            p = p[y:y + h, x:x + w]
        proc.stdin.write(np.ascontiguousarray(p).tobytes())
    proc.stdin.close()
    if proc.wait():
        sys.exit(f"ffmpeg failed on {out}")
    print(out, f"{out.stat().st_size / 1e6:.1f} MB")


def main():
    path = Path(sys.argv[1])
    roteiro = json.loads(path.read_text())
    fonte = Path(roteiro["fonte"])
    game = roteiro.get("jogo") or [0, 0, *ffprobe_size(fonte)]
    som = roteiro.get("som", {"arquivo": roteiro["fonte"], "atraso": 0})
    reader = Reader(fonte)
    OUT.mkdir(parents=True, exist_ok=True)
    wid = roteiro["id"]

    if "--nomes" in sys.argv:
        sheet = []
        for part in ("quadro", "momento"):
            for _ in clean(fonte, roteiro[part]["de"], roteiro[part]["ate"], game, roteiro, reader, sheet):
                pass
        cols = 3
        blank = np.zeros_like(sheet[0])
        rows = [np.hstack(sheet[i:i + cols] + [blank] * (cols - len(sheet[i:i + cols]))) for i in range(0, len(sheet), cols)]
        dest = Path(sys.argv[sys.argv.index("--nomes") + 1]) if len(sys.argv) > sys.argv.index("--nomes") + 1 \
            else Path(f"/tmp/museu-{wid}-nomes.jpg")
        cv2.imwrite(str(dest), np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 80])
        print(dest)
        return

    q = roteiro["quadro"]
    at = round((roteiro.get("capa", q["de"]) - q["de"]) * FPS)
    grab = {at: None}
    encode(clean(fonte, q["de"], q["ate"], game, roteiro, reader, grab=grab), OUT / f"{wid}-quadro.mp4", W=game[2], H=game[3],
           dur=q["ate"] - q["de"], crop=q.get("recorte"), long_side=960, crf=29)
    capa = grab[at]
    if q.get("recorte"):
        x, y, w, h = q["recorte"]
        capa = capa[y:y + h, x:x + w]
    scale = 960 / max(capa.shape[:2])
    capa = cv2.resize(capa, (round(capa.shape[1] * scale), round(capa.shape[0] * scale)), interpolation=cv2.INTER_AREA)
    cv2.imwrite(str(OUT / f"{wid}.webp"), capa, [cv2.IMWRITE_WEBP_QUALITY, 84])
    print(OUT / f"{wid}.webp")

    m = roteiro["momento"]
    encode(clean(fonte, m["de"], m["ate"], game, roteiro, reader), OUT / f"{wid}-momento.mp4", W=game[2], H=game[3],
           dur=m["ate"] - m["de"], size=(1280, 720), sound=(som["arquivo"], m["de"] + som["atraso"]), crf=30, rate=30)


if __name__ == "__main__":
    main()
