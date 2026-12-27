"""The channel's thumbnail template since 2026-12-13, "rosto": Luan's face very close, from the reaction library, on
the channel's own ground, with the hook. thumb.py's `--modelo rosto` uses it; alone it draws the library's sheet.

    scripts/.venv/bin/python scripts/thumb.py <date> --modelo rosto --reacao risada --texto "VALENDO O|CHAMPION" \\
        --folha champion [--prova "diamond-3>champion-1"] [--placar "4 × 3 · PRORROGAÇÃO"] [--efeito bola]
    scripts/.venv/bin/python scripts/thumb_rosto.py --biblioteca [out.jpg]   # every photo in the template

Luan, after three rounds (12-13): "rosto bem aproximado, fundo da identidade do canal, efeitos esporádicos, corte
natural da foto em detrimento de fazer um corte reto seco tirando meu braço ou algo assim". So:
- **The photo** is one of D:\\Videos\\Partes\\Reacoes (retouched, cut out; scripts/reacoes/, LEIAME.md there): pick the
  reaction that matches the video's story, one photo per reaction (the repeats are in Reacoes\\descartadas). Graded for
  the thumbnail (retocar.grade, a little drama, without its cool rim from the left) after limpar_borda() takes the
  white wall's grey out of his curls' see-through edge (it read as a halo on Klein).
- **The framing** is round 2's C: his head (face box × 1.45) 82% of the height, centred at 72% of the width, the face's
  top 2% down. **The photo leaves the frame through the canvas's edges, as a photo would**: where his arm or shirt
  meets the photo's own edge, that edge must fall outside the canvas. The framing grows (head up to 96%) and moves
  down (up to 12%) until it does; a photo that can't (both elbows cut by the photo: maos-na-cabeca) is
  refused, never faded or cut straight. `--biblioteca` shows which photos fit and how.
- **The ground** is the identity's: Klein #002FA7 with its lattice (brand/interface.md, "The lattice": ±45° hairlines,
  24 px, Klein claro at 0.22). Nothing else: no game, no glow round him.
- **The text**: the hook in Space Grotesk Bold (the second line on the Branco plate cut at 45°) and the tag, "CORTE DA
  LIVE · dd/mm" (a live's own: "AO VIVO · dd/mm"); a small proof only when it helps (`--prova`: rank emblems, `a>b`
  a climb, `a x b` a match-up; `--placar`: a score on a Klein plate).
- **Effects, now and then, off by default** (`--efeito`):
  - `bola`: the ball flying at his face with motion blur (Jako's model, CC BY 4.0: the video's description credits it,
    "Modelos 3D do Octane e da bola: Jako (CC BY 4.0)"). Pick a photo whose face says it (choque, careta).
  - a camera filter of the live on him (`narrador`, `john`, `professor`, `terapeuta`, `elfo`, `grinch`, `papai-noel`,
    `torcedor`): the real page, public/stream/filtros.html, headless through scripts/filtros_teste.py (minutes on the
    CPU, never while he's live), fed his photo at the size his face has on the stream so its pieces fit (filtro()), its
    backgrounds off. **Only `narrador` (the headset alone) is published as of 12-13**; the rest only make drafts
    (`--saida`), each for the reason FILTROS gives: John's body and Freud's beard don't hold on a still, the Professor's
    jacket climbs to his chin, and Elfo, Grinch, Papai Noel and Torcedor were never tried on a photo. The Narrador's
    booth picture (privado/narrador/cabine.jpg) shows the UEFA Champions League's marks: it never goes in a thumbnail.
"""
import argparse
import json
import math
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent / "reacoes"))
import retocar  # noqa: E402
from thumb import KLEIN, KLEIN_DARK, KLEIN_LIGHT, PAPER, ROOT, W, H, font, plate  # noqa: E402
from windows import VIDEOS  # noqa: E402

REACOES = Path(os.environ.get("REACOES", VIDEOS / "Partes" / "Reacoes"))
RANKS = ROOT / "public" / "ranks"
BLENDER = Path.home() / ".local" / "bin" / "blender"
# Round 2's C, the framing Luan picked.
HEAD, CENTRE, TOP = 0.82, 0.72, 0.02
HEADS = (0.82, 0.86, 0.90, 0.93, 0.96)
TOPS = (0.02, 0.05, 0.08, 0.12)
DRAMA = 0.7
LATTICE, LATTICE_LINE = 24, KLEIN_LIGHT + (round(255 * 0.22),)
VIVO = 0.5  # the filters' camera: the template's photo at this size, as big as his face is on the stream
# The filters as stills (tried on 12-13 through filtro() on choque; `publicavel` False only makes drafts, `nota` why).
OPCOES_FILTRO = {"cabine": False, "consultorio": False, "gorro": False, "mudo": True}
NAO_TESTADO = "ainda não testado numa foto (Luan entrou ao vivo no meio do teste): rode como rascunho e olhe antes"
FILTROS = {
    # the headset alone on the channel's ground: its booth (UEFA Champions League marks) stays off
    "narrador": {"publicavel": True, "nota": "só o fone, sem a cabine (a foto da cabine tem as marcas da Champions "
                 "League)", "params": "fone=arcoTopo:16.5"},  # the band over his curls, not across his forehead
    "john": {"publicavel": False, "nota": "numa foto o corpo acaba esticado em faixas abaixo do peito e o fundo "
             "escurece inteiro"},
    "professor": {"publicavel": False, "nota": "os óculos assentam bem, mas o paletó sobe até o queixo numa foto de "
                  "perto; testar com o paletó desligado"},
    "terapeuta": {"publicavel": False, "nota": "a barba vira uma máscara de cerdas grossas, o charuto flutua na boca "
                  "aberta e o terno sobe até o queixo; os óculos sozinhos ficam bons"},
    "elfo": {"publicavel": False, "nota": NAO_TESTADO},
    "grinch": {"publicavel": False, "nota": NAO_TESTADO},
    "papai-noel": {"publicavel": False, "nota": NAO_TESTADO},
    "torcedor": {"publicavel": False, "nota": NAO_TESTADO, "params": "quem=muanlartins"},
}
EFEITOS = ("bola",) + tuple(FILTROS)


def marcos():
    return json.loads((REACOES / "marcos.json").read_text())


# ---------- the ground and the framing ----------

def chao(lattice=True):
    """Klein with the identity's lattice: hairlines at ±45°, one every 24 px, Klein claro at 0.22."""
    img = Image.new("RGBA", (W, H), KLEIN + (255,))
    if lattice:
        lay = Image.new("RGBA", (W, H))
        d = ImageDraw.Draw(lay)
        for k in range(-H, W + H, LATTICE):
            d.line([(k, 0), (k + H, H)], fill=LATTICE_LINE, width=1)
            d.line([(k, H), (k + H, 0)], fill=LATTICE_LINE, width=1)
        img.alpha_composite(lay)
    return img


def bordas(alpha, face, head, top):
    """Where the photo's own edges would show inside the canvas at this framing: [] when none does."""
    h, w = alpha.shape
    x0, y0, x1, y1 = face
    s = H * head / ((y1 - y0) * 1.45)
    px = W * CENTRE - (x0 + x1) / 2 * s
    py = H * top - y0 * s + (y1 - y0) * s * 0.3
    seen = []
    left = np.nonzero(alpha[:, :3].any(1))[0]
    right = np.nonzero(alpha[:, -3:].any(1))[0]
    if len(left) and px > 0 and py + left[0] * s < H:
        seen.append(f"a borda esquerda da foto aparece em x={px:.0f} a partir de y={py + left[0] * s:.0f}")
    if len(right) and px + w * s < W and py + right[0] * s < H:
        seen.append(f"a borda direita da foto aparece em x={px + w * s:.0f}")
    if alpha[:3].any() and py > 0:
        seen.append(f"o topo da foto aparece em y={py:.0f}")
    if alpha[-3:].any() and py + h * s < H:
        seen.append(f"o pé da foto aparece em y={py + h * s:.0f}")
    return seen, (s, px, py)


def enquadrar(nome):
    """The framing for a photo: round 2's C, or the least change to it that takes the photo's edges off the canvas.
    Returns {head, top, scale, x, y, mudou} or raises with what shows."""
    m = marcos()[nome]
    if not m.get("rosto"):
        raise SystemExit(f"{nome}: a biblioteca não achou o rosto nessa foto")
    alpha = np.asarray(Image.open(REACOES / f"{nome}.png").getchannel("A")) > 128
    first = None
    for head in HEADS:
        for top in TOPS:
            seen, (s, px, py) = bordas(alpha, m["rosto"], head, top)
            first = first or seen
            if not seen:
                return dict(head=head, top=top, scale=s, x=px, y=py, mudou=(head, top) != (HEAD, TOP))
    raise SystemExit(f"{nome} não serve pro modelo rosto: {'; '.join(first)}. Escolha outra reação "
                     f"(thumb_rosto.py --biblioteca mostra quais servem).")


def limpar_borda(rgb, alpha):
    """The fringe's colour cleaned: where a curl is see-through, its colour still carries the white wall it was shot
    on (grey on Klein). Each edge pixel takes the colour of the solid hair or skin nearest it (a normalized blur of
    the solid pixels, wider where they're far), never lighter than it was, so the strands keep their texture."""
    import cv2

    solid = cv2.erode((alpha > 0.97).astype(np.float32), np.ones((3, 3), np.uint8))
    est = np.zeros_like(rgb)
    got = np.zeros(alpha.shape, np.float32)
    for sigma in (2, 5, 12, 30):
        w = cv2.GaussianBlur(solid, (0, 0), sigma)
        c = cv2.GaussianBlur(rgb * solid[..., None], (0, 0), sigma) / np.maximum(w, 1e-4)[..., None]
        take = (w > 0.08) & (got == 0)
        est[take] = c[take]
        got[take] = 1
    est[got == 0] = rgb[got == 0]
    # how much to clean: all of it where see-through, fading out a few pixels inside the solid edge
    inside = cv2.GaussianBlur(solid, (0, 0), 2.5)
    w = np.clip(1 - inside, 0, 1) * (alpha > 0.01)
    lum = lambda x: x @ np.array([0.299, 0.587, 0.114], np.float32)
    ratio = np.clip(lum(rgb) / np.maximum(lum(est), 1e-3), 0.5, 1.0)[..., None]
    clean = est * ratio
    return (rgb + (clean - rgb) * w[..., None]).astype(np.float32)


class Pessoa:
    """The reaction framed on the canvas: its layer, face box and landmarks in canvas pixels."""

    def __init__(self, nome, enq=None, drama=DRAMA):
        m = marcos()[nome]
        e = enq or enquadrar(nome)
        s = e["scale"]
        im = Image.open(REACOES / f"{nome}.png")
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        a = np.asarray(im, np.float32) / 255
        rgb = limpar_borda(a[..., :3], a[..., 3])
        # no cool rim from the left: over plain Klein it read as a halo on his curls (Luan, 12-13)
        graded = retocar.grade(rgb, a[..., 3], rim2=(0, 0, 0), strength=drama)
        self.im = Image.fromarray(np.clip(np.dstack([graded, a[..., 3]]) * 255, 0, 255).astype(np.uint8))
        self.x, self.y = round(e["x"]), round(e["y"])
        x0, y0, x1, y1 = (v * s for v in m["rosto"])
        self.face = [x0 + self.x, y0 + self.y, x1 + self.x, y1 + self.y]
        self.fw, self.fh = self.face[2] - self.face[0], self.face[3] - self.face[1]
        self.layer = Image.new("RGBA", (W, H))
        self.layer.paste(self.im, (self.x, self.y))


# ---------- the text ----------

def _shadow_text(canvas, xy, text, f, stroke=10):
    sh = Image.new("RGBA", canvas.size)
    ImageDraw.Draw(sh).text((xy[0] + 6, xy[1] + 8), text, font=f, fill=(0, 0, 0, 170), stroke_width=stroke,
                            stroke_fill=(0, 0, 0, 170))
    canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)))
    ImageDraw.Draw(canvas).text(xy, text, font=f, fill=PAPER, stroke_width=stroke, stroke_fill=KLEIN_DARK)


def _fit(text, width, start):
    size = start
    while size > 36 and font(size).getlength(text) > width:
        size -= 4
    return font(size)


def gancho(canvas, text, x=48, y=150, width=560, size1=118, size2=88):
    """The hook: the first line Branco outlined, the second on the Branco plate. Returns its bottom."""
    lines = [s.strip().upper() for s in text.split("|") if s.strip()]
    if not lines:
        return y
    f1 = _fit(lines[0], width, size1)
    b1 = f1.getbbox(lines[0])
    _shadow_text(canvas, (x, y - b1[1]), lines[0], f1)
    y += b1[3] - b1[1] + 24
    if len(lines) > 1:
        f2 = _fit(lines[1], width - 48, size2)
        b2 = f2.getbbox(lines[1])
        ph = b2[3] - b2[1] + 36
        d = ImageDraw.Draw(canvas)
        plate(d, x, y, b2[2] + 48, ph, PAPER)
        d.text((x + 24, y + 18 - b2[1]), lines[1], font=f2, fill=KLEIN)
        y += ph
    return y


def etiqueta(canvas, text):
    d = ImageDraw.Draw(canvas)
    f = font(30)
    plate(d, 48, 40, f.getlength(text) + 40, 54, KLEIN_DARK)
    d.text((68, 48), text, font=f, fill=PAPER)


def emblema(path, side):
    im = Image.open(path).convert("RGBA")
    return im.resize((side, round(im.height * side / im.width)), Image.LANCZOS)


def _glow_paste(canvas, im, pos, color=(120, 200, 255), radius=18):
    layer = Image.new("RGBA", canvas.size)
    layer.paste(Image.new("RGBA", im.size, color + (255,)), pos, im)
    canvas.alpha_composite(layer.filter(ImageFilter.GaussianBlur(radius)))
    canvas.alpha_composite(im, pos)


def rank_path(rank):
    p = RANKS / f"{rank}.webp"
    if not p.exists():
        raise SystemExit(f"--prova: {rank} não está em public/ranks/ (ex.: diamond-3, champion-1, grand-champion-1)")
    return p


def prova(canvas, x, y, ranks=None, placar=None, side=84):
    """Small: rank emblems (`a>b` with an arrow, `a x b` with VS, or one) and/or a score plate."""
    d = ImageDraw.Draw(canvas)
    if ranks:
        arrow = isinstance(ranks, str) and ">" in ranks
        names = [r.strip() for r in re.split(r">| x ", ranks)] if isinstance(ranks, str) else list(ranks)
        cx = x
        for i, path in enumerate(p if isinstance(p, Path) else rank_path(p) for p in names):
            im = emblema(path, side)
            _glow_paste(canvas, im, (round(cx), round(y)))
            cx += side
            if i < len(names) - 1:
                mid = y + im.height / 2
                if arrow:
                    k = side / 118
                    d.polygon([(cx + 14 * k, mid - 14 * k), (cx + 44 * k, mid - 14 * k), (cx + 44 * k, mid - 30 * k),
                               (cx + 76 * k, mid), (cx + 44 * k, mid + 30 * k), (cx + 44 * k, mid + 14 * k),
                               (cx + 14 * k, mid + 14 * k)], fill=PAPER)
                    cx += 90 * k
                else:
                    f = font(round(side * 0.46))
                    _shadow_text(canvas, (cx + 12, mid - side * 0.34), "VS", f, stroke=5)
                    cx += 12 + f.getlength("VS") + 18
        y += side + 16
    if placar:
        f = font(36)
        plate(d, x, y, f.getlength(placar) + 40, 56, KLEIN_DARK)
        d.text((x + 20, y + 8), placar, font=f, fill=PAPER)
        y += 56
    return y


# ---------- the effects ----------

def bola_png():
    """The ball as a still (3D, lit like the photos), kept in the library; rendered by Blender when missing."""
    f = REACOES / "3d" / "bola.png"
    if not f.exists():
        f.parent.mkdir(parents=True, exist_ok=True)
        env = dict(os.environ, TRES_D=str(f.parent))
        subprocess.run([str(BLENDER), "-b", "--factory-startup", "--python", str(ROOT / "scripts" / "thumb_3d.py"),
                        "--", "bola"], check=True, env=env, stdout=subprocess.DEVNULL)
    return Image.open(f).convert("RGBA")


def bola(canvas, p):
    """The ball at his face from the left (the hook's side), blurred behind, sharp at its front, a warm glow."""
    d0 = p.fw * 0.85
    centre = (p.face[0] - p.fw * 0.10, p.face[1] + p.fh * 0.62)
    b = bola_png()
    b = b.crop(b.getbbox())
    b = b.resize((round(d0), round(b.height * d0 / b.width)), Image.LANCZOS).rotate(-28, resample=Image.BICUBIC)
    dx, dy = -1, 0.22
    n = math.hypot(dx, dy)
    dx, dy = dx / n, dy / n
    trail = Image.new("RGBA", canvas.size)
    steps = 22
    for i in range(steps, 0, -1):
        t = i / steps
        off = t * d0 * 1.7
        ghost = b.copy()
        ghost.putalpha(b.getchannel("A").point(lambda v, t=t: int(v * (1 - t) ** 1.6 * 0.5)))
        trail.alpha_composite(ghost, (round(centre[0] - b.width / 2 + dx * off), round(centre[1] - b.height / 2 + dy * off)))
    canvas.alpha_composite(trail.filter(ImageFilter.GaussianBlur(6)))
    lines = Image.new("RGBA", canvas.size)
    d = ImageDraw.Draw(lines)
    for k in (-0.38, -0.16, 0.06, 0.27, 0.42):
        sx = centre[0] - dy * d0 * k + dx * d0 * 0.55
        sy = centre[1] + dx * d0 * k + dy * d0 * 0.55
        L = d0 * (1.0 + abs(k) * 1.2)
        d.line([(sx, sy), (sx + dx * L, sy + dy * L)], fill=PAPER + (140,), width=4)
    canvas.alpha_composite(lines.filter(ImageFilter.GaussianBlur(1.2)))
    _glow_paste(canvas, b, (round(centre[0] - b.width / 2), round(centre[1] - b.height / 2)), (255, 150, 60), radius=28)


def filtro(p, nome, folder=None):
    """A real camera filter on him (filtros.html headless, through scripts/filtros_teste.py), fitted to the still.

    The template's face is far bigger than his face on the live camera, and the filters' 3D pieces sit behind his face
    in perspective: fed the template as it is, the Narrador's headset came out small, low on the forehead, its cups on
    his cheeks. So the camera it gets is the live's: the same graded photo at half the size, its face where his is on
    the stream, the rest of the photo round it (no edge of the template shows), looping as a file so the face tracker
    settles (it holds still from 3 s; the frame is taken at FILTROS' seconds). The page draws at 2880×1620 with its
    backgrounds off; the template's part of it is scaled back up, and only what the filter changed (against the same
    camera with no filter) goes over the sharp template, so the photo keeps its own pixels and the ground its lattice.
    Minutes on the CPU, never while he's live (filtros_teste.py refuses)."""
    folder = Path(folder or tempfile.mkdtemp(prefix="thumb-filtro-"))
    f = FILTROS[nome]
    k, tela = VIVO, (2880, 1620)
    cx, cy = (p.face[0] + p.face[2]) / 2, (p.face[1] + p.face[3]) / 2
    ox, oy = round(W / 2 - cx * k), round(H * 0.42 - cy * k)
    cam = Image.new("RGBA", (W, H), KLEIN + (255,))
    im = p.im.resize((round(p.im.width * k), round(p.im.height * k)), Image.LANCZOS)
    cam.alpha_composite(im, (ox + round(p.x * k), oy + round(p.y * k)))
    cam = cam.convert("RGB")
    cam.save(folder / "camera.png")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-loop", "1", "-i", str(folder / "camera.png"), "-t", "3",
                    "-r", "30", "-pix_fmt", "yuv420p", str(folder / "camera.y4m")], check=True)
    params = "zoom=1" + (f"&{f['params']}" if f.get("params") else "")
    r = subprocess.run(["nice", "-n", "19", "uv", "run", "-q", "--with", "playwright", "--with", "pillow", "python",
                        str(ROOT / "scripts" / "filtros_teste.py"), nome, f"parado:{f.get('segundos', 6)}",
                        f"--video={folder / 'camera.y4m'}", f"--params={params}", f"--tela={tela[0]}x{tela[1]}",
                        "--limpo", "--opcoes=" + json.dumps({**OPCOES_FILTRO, **f.get("opcoes", {})})],
                       cwd=ROOT, capture_output=True, text=True)
    found = re.search(r"screenshots: (\S+)", r.stdout)
    if r.returncode or not found:
        raise SystemExit(f"filtros_teste.py falhou:\n{r.stdout[-800:]}\n{r.stderr[-800:]}")
    shot = Image.open(sorted(Path(found.group(1)).glob("*-parado-*.png"))[-1]).convert("RGB")
    shot.save(folder / "tela.png")
    sx = tela[0] / W
    caixa = (ox * sx, oy * sx, (ox + W * k) * sx, (oy + H * k) * sx)
    saida = np.asarray(shot.resize((W, H), Image.LANCZOS, box=caixa), np.float32) / 255
    sem = np.asarray(cam.resize((W, H), Image.LANCZOS, box=(ox, oy, ox + W * k, oy + H * k)), np.float32) / 255
    base = chao()
    base.alpha_composite(p.layer)
    base = np.asarray(base.convert("RGB"), np.float32) / 255
    import cv2

    diff = np.abs(cv2.GaussianBlur(saida, (0, 0), 1.2) - cv2.GaussianBlur(sem, (0, 0), 1.2)).max(2)
    m = np.clip((diff - 0.05) / 0.07, 0, 1)
    m = cv2.GaussianBlur(cv2.dilate(m, np.ones((3, 3), np.uint8)), (0, 0), 1.0)[..., None]
    out = base * (1 - m) + saida * m
    Image.fromarray((m[..., 0] * 255).astype(np.uint8)).save(folder / "mudou.png")
    print(f"filtro {nome}: {folder}", file=sys.stderr)
    return Image.fromarray((out * 255).round().astype(np.uint8)).convert("RGBA")


# ---------- the thumbnail ----------

def compor(reacao, texto, tag, ranks=None, placar=None, efeito=None, rascunho=True, enq=None):
    """The thumbnail as an image. `rascunho` False refuses what can't be published (the filter, for now)."""
    if efeito and efeito not in EFEITOS:
        raise SystemExit(f"--efeito: {', '.join(EFEITOS)}")
    f = FILTROS.get(efeito)
    if f and not f["publicavel"] and not rascunho:
        raise SystemExit(f"--efeito {efeito} só faz rascunho (--saida): {f['nota']}")
    p = Pessoa(reacao, enq)
    if f:
        c = filtro(p, efeito)
    else:
        c = chao()
        c.alpha_composite(p.layer)
        if efeito == "bola":
            bola(c, p)
    y = gancho(c, texto)
    if ranks or placar:
        prova(c, 56, y + 28, ranks, placar)
    etiqueta(c, tag)
    return c


# ---------- the reels' cover, standing up ----------

CAPA_W, CAPA_H = 1080, 1920
# Instagram's grid crops the cover to 3:4 (y 240–1680): the hook and the face stay inside it.
CAPA_ROSTO, CAPA_TEXTO = 1170, 352
VARIANTES = {
    "klein": "o modelo das thumbs: Klein com a treliça",
    "bola": "a bola passando rente ao rosto",
    "pb": "a foto em preto e branco sobre o Klein vivo",
    "john": "a luz roxa do John, com a aura em volta dele",
    "noite": "fundo escuro, luz de recorte clara nas bordas",
    "ouro": "luz dourada em volta dele, pro gol que decide",
    "gol": "luz laranja de um lado e azul do outro, as cores do placar",
}


def _chao_capa(centro, borda, lattice=True):
    y, x = np.mgrid[0:CAPA_H, 0:CAPA_W].astype(np.float32)
    k = np.clip(np.hypot((x - 540) / 900, (y - CAPA_ROSTO) / 1250), 0, 1)[..., None]
    img = Image.fromarray((np.array(centro) * (1 - k) + np.array(borda) * k).astype(np.uint8)).convert("RGBA")
    if lattice:
        lay = Image.new("RGBA", img.size)
        d = ImageDraw.Draw(lay)
        for v in range(-CAPA_H, CAPA_W + CAPA_H, LATTICE):
            d.line([(v, 0), (v + CAPA_H, CAPA_H)], fill=LATTICE_LINE, width=1)
            d.line([(v, CAPA_H), (v + CAPA_H, 0)], fill=LATTICE_LINE, width=1)
        img.alpha_composite(lay)
    return img


def _luz_lados(rgb, x, esquerda, direita, forca):
    """Coloured light from each side of the face (screen), none along its middle."""
    k = np.clip((np.arange(rgb.shape[1]) - x) / 330, -1, 1)[None, :, None]
    lum = rgb.mean(2, keepdims=True) ** 0.7
    luz = (np.clip(-k, 0, 1) * np.array(esquerda) + np.clip(k, 0, 1) * np.array(direita)) / 255 * lum * forca
    return 1 - (1 - rgb) * (1 - luz)


def capa(reacao, texto, tag, variante="klein", ranks=None, placar=None):
    """A reel's cover in the YouTube thumbnails' scheme (Luan, 2026-12-27: "seguir o mesmo esquema das do youtube…
    abusar das edições em cima das fotos"): his face close from the reaction library, the hook above it, the tag;
    `variante` is the edit over the photo (VARIANTES), picked so a day's covers don't repeat."""
    if variante not in VARIANTES:
        raise SystemExit(f"variante: {', '.join(VARIANTES)}")
    m = marcos()[reacao]
    if not m.get("rosto"):
        raise SystemExit(f"{reacao}: a biblioteca não achou o rosto nessa foto")
    x0, y0, x1, y1 = m["rosto"]
    foto = Image.open(REACOES / f"{reacao}.png")
    alpha = np.asarray(foto.getchannel("A")) > 128
    # as close as the template's, and at least enough for the photo's own edges to fall outside the canvas
    s = max(1.12, 690 / (y1 - y0))
    for _ in range(12):
        px, py = round(CAPA_W / 2 - (x0 + x1) / 2 * s), round(CAPA_ROSTO - (y0 + y1) / 2 * s)
        solta = ((alpha[:, :3].any() and px > 0) or (alpha[:, -3:].any() and px + foto.width * s < CAPA_W)
                 or py + foto.height * s < CAPA_H)
        if not solta:
            break
        s *= 1.03
    else:
        raise SystemExit(f"{reacao} não serve pra capa: a borda da foto aparece")
    im = foto.resize((round(foto.width * s), round(foto.height * s)), Image.LANCZOS)
    a = np.asarray(im, np.float32) / 255
    rgb = retocar.grade(limpar_borda(a[..., :3], a[..., 3]), a[..., 3], rim2=(0, 0, 0), strength=DRAMA)
    meio = (x0 + x1) / 2 * s
    aura = None
    ground = _chao_capa(KLEIN, KLEIN)
    if variante == "pb":
        lum = np.clip((rgb @ np.array([0.299, 0.587, 0.114], np.float32) - 0.5) * 1.18 + 0.52, 0, 1)
        rgb = np.repeat(lum[..., None], 3, 2)
    elif variante == "john":
        ground, aura = _chao_capa((58, 24, 120), (14, 6, 40), False), (170, 70, 255)
        lum = rgb.mean(2, keepdims=True)
        rgb = rgb * 0.5 + (lum * np.array([0.80, 0.52, 1.15], np.float32) + lum ** 3 * 0.25) * 0.5
        rgb = _luz_lados(rgb, meio, (190, 80, 255), (190, 80, 255), 0.75)
    elif variante == "noite":
        ground, aura = _chao_capa((0, 40, 140), (0, 8, 34)), (90, 135, 255)
        rgb = _luz_lados(rgb * 0.86, meio, (120, 165, 255), (120, 165, 255), 0.6)
    elif variante == "ouro":
        ground, aura = _chao_capa((168, 108, 10), (44, 24, 0), False), (255, 190, 60)
        rgb = _luz_lados(rgb * 0.88, meio, (255, 190, 70), (255, 190, 70), 0.7)
    elif variante == "gol":
        ground = _chao_capa((0, 30, 110), (0, 12, 50))
        rgb = _luz_lados(rgb * 0.9, meio, (40, 120, 255), (255, 130, 30), 0.85)
    im = Image.fromarray(np.clip(np.dstack([np.clip(rgb, 0, 1), a[..., 3]]) * 255, 0, 255).astype(np.uint8))
    c = ground
    if aura:
        for raio, forca in ((70, 0.75), (22, 0.8)):
            halo = Image.new("RGBA", c.size)
            halo.paste(Image.new("RGBA", im.size, aura + (255,)), (px, py), im)
            halo = halo.filter(ImageFilter.GaussianBlur(raio))
            halo.putalpha(halo.getchannel("A").point(lambda v, k=forca: int(v * k)))
            c.alpha_composite(halo)
    sombra = Image.new("RGBA", c.size)
    sombra.paste(Image.new("RGBA", im.size, (0, 8, 40, 150)), (px + 14, py + 20), im)
    c.alpha_composite(sombra.filter(ImageFilter.GaussianBlur(26)))
    layer = Image.new("RGBA", c.size)
    layer.paste(im, (px, py))
    c.alpha_composite(layer)
    if variante == "bola":
        from types import SimpleNamespace
        fw, fh = (x1 - x0) * s * 0.62, (y1 - y0) * s
        # by his cheek, low on the left: it covers the shoulder, never the eyes or the mouth
        bola(c, SimpleNamespace(face=[215, CAPA_ROSTO + 120], fw=fw, fh=fh * 0.5))
    # the hook over the hair, centred
    linhas = [t.strip().upper() for t in texto.split("|") if t.strip()]
    f1 = _fit(linhas[0], CAPA_W - 140, 150)
    b1 = f1.getbbox(linhas[0])
    y = CAPA_TEXTO
    _shadow_text(c, ((CAPA_W - f1.getlength(linhas[0])) / 2, y - b1[1]), linhas[0], f1, stroke=12)
    y += b1[3] - b1[1] + 30
    d = ImageDraw.Draw(c)
    if len(linhas) > 1:
        f2 = _fit(linhas[1], CAPA_W - 220, 112)
        b2 = f2.getbbox(linhas[1])
        lw, ph = f2.getlength(linhas[1]) + 60, b2[3] - b2[1] + 44
        plate(d, (CAPA_W - lw) / 2, y, lw, ph, PAPER)
        d.text(((CAPA_W - lw) / 2 + 30, y + 22 - b2[1]), linhas[1], font=f2, fill=KLEIN)
    if ranks or placar:
        largura = font(36).getlength(placar) + 40 if placar else 84 * (len(re.split(r">| x ", ranks))) + 64
        prova(c, (CAPA_W - largura) / 2, 1560, ranks, placar)
    f = font(34)
    lw = f.getlength(tag) + 44
    plate(d, (CAPA_W - lw) / 2, CAPA_TEXTO - 96, lw, 60, KLEIN_DARK)
    d.text(((CAPA_W - lw) / 2 + 22, CAPA_TEXTO - 88), tag, font=f, fill=PAPER)
    return c


def biblioteca(out):
    """Every photo of the library in the template (a sample hook), each marked with its framing or why it can't."""
    cols, cw, chh = 4, 480, 270
    nomes = sorted(marcos())
    sheet = Image.new("RGB", (cols * cw, ((len(nomes) + cols - 1) // cols) * (chh + 40)), (12, 14, 24))
    d = ImageDraw.Draw(sheet)
    f = font(22)
    for i, nome in enumerate(nomes):
        x, y = (i % cols) * cw, (i // cols) * (chh + 40)
        try:
            e = enquadrar(nome)
            img = compor(nome, "GANCHO|AQUI", "CORTE DA LIVE · dd/mm", enq=e)
            nota = f"{nome} · cabeça {e['head']:.0%}, topo {e['top']:.0%}" + (" (ajustado)" if e["mudou"] else "")
            cor = PAPER
        except SystemExit as err:
            img = Image.new("RGB", (W, H), (40, 20, 24))
            why = "sem rosto (gata)" if "rosto nessa foto" in str(err) else "braço cortado"
            nota = f"{nome} · não serve, {why}"
            cor = (255, 140, 140)
        sheet.paste(img.convert("RGB").resize((cw - 8, chh - 8), Image.LANCZOS), (x + 4, y + 4))
        d.text((x + 8, y + chh + 6), nota, font=f, fill=cor)
    sheet.save(out, quality=88)
    print(out)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--biblioteca", nargs="?", const=str(REACOES / "modelo-rosto.jpg"),
                        help="draw every library photo in the template (default: Reacoes\\modelo-rosto.jpg)")
    args = parser.parse_args()
    if args.biblioteca:
        biblioteca(args.biblioteca)
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
