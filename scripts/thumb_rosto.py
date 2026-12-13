"""The channel's thumbnail template since 2026-12-13, "rosto": Luan's face very close, from the reaction library, on
the channel's own ground, with the hook. thumb.py's `--modelo rosto` uses it; alone it draws the library's sheet.

    scripts/.venv/bin/python scripts/thumb.py <date> --modelo rosto --reacao risada-1 --texto "VALENDO O|CHAMPION" \\
        --folha champion [--prova "diamond-3>champion-1"] [--placar "4 × 3 · PRORROGAÇÃO"] [--efeito bola]
    scripts/.venv/bin/python scripts/thumb_rosto.py --biblioteca [out.jpg]   # every photo in the template

Luan, after three rounds (12-13): "rosto bem aproximado, fundo da identidade do canal, efeitos esporádicos, corte
natural da foto em detrimento de fazer um corte reto seco tirando meu braço ou algo assim". So:
- **The photo** is one of D:\\Videos\\Partes\\Reacoes (retouched, cut out; scripts/reacoes/, LEIAME.md there): pick the
  reaction that matches the video's story. Graded for the thumbnail (retocar.grade, a little drama).
- **The framing** is round 2's C: his head (face box × 1.45) 82% of the height, centred at 72% of the width, the face's
  top 2% down. **The photo leaves the frame through the canvas's edges, as a photo would**: where his arm or shirt
  meets the photo's own edge, that edge must fall outside the canvas. The framing grows (head up to 96%) and moves
  down (up to 12%) until it does; a photo that can't (both elbows cut by the photo: maos-na-cabeca, foi-mal-1) is
  refused, never faded or cut straight. `--biblioteca` shows which photos fit and how.
- **The ground** is the identity's: Klein #002FA7 with its lattice (brand/interface.md, "The lattice": ±45° hairlines,
  24 px, Klein claro at 0.22). Nothing else: no game, no glow round him.
- **The text**: the hook in Space Grotesk Bold (the second line on the Branco plate cut at 45°) and the tag, "CORTE DA
  LIVE · dd/mm" (a live's own: "AO VIVO · dd/mm"); a small proof only when it helps (`--prova`: rank emblems, `a>b`
  a climb, `a x b` a match-up; `--placar`: a score on a Klein plate).
- **Effects, now and then, off by default** (`--efeito`):
  - `bola`: the ball flying at his face with motion blur (Jako's model, CC BY 4.0: the video's description credits it,
    "Modelos 3D do Octane e da bola: Jako (CC BY 4.0)"). Pick a photo whose face says it (choque, careta).
  - `filtro`: the real Narrador camera filter on him (public/stream/filtros/narrador through
    scripts/filtros_teste.py, minutes on the CPU, never while he's live). **Not for publishing yet**: its booth picture
    (privado/narrador/cabine.jpg, made by AI) shows the UEFA Champions League's marks on the stadium's boards, so it
    only makes drafts (`--saida`) until a clean booth picture exists.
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
FILTRO_PUBLICAVEL = False  # the Narrador booth's marks (see the docstring)
EFEITOS = ("bola", "filtro")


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


class Pessoa:
    """The reaction framed on the canvas: its layer, face box and landmarks in canvas pixels."""

    def __init__(self, nome, enq=None, drama=DRAMA):
        m = marcos()[nome]
        e = enq or enquadrar(nome)
        s = e["scale"]
        im = Image.open(REACOES / f"{nome}.png")
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        a = np.asarray(im, np.float32) / 255
        graded = retocar.grade(a[..., :3], a[..., 3], strength=drama)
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


def filtro(p, folder=None):
    """The real Narrador filter on him: the framed photo over NVIDIA Broadcast's Klein (as the camera comes in) as a
    still camera, filtros.html headless at 1920×1080, its frame 6 s in. Minutes on the CPU."""
    folder = Path(folder or tempfile.mkdtemp(prefix="thumb-filtro-"))
    entrada = Image.new("RGBA", (W, H), KLEIN + (255,))
    entrada.alpha_composite(p.layer)
    entrada.convert("RGB").save(folder / "entrada.png")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-loop", "1", "-i", str(folder / "entrada.png"), "-t", "3",
                    "-r", "30", "-pix_fmt", "yuv420p", str(folder / "entrada.y4m")], check=True)
    r = subprocess.run(["nice", "-n", "19", "uv", "run", "-q", "--with", "playwright", "--with", "pillow", "python",
                        str(ROOT / "scripts" / "filtros_teste.py"), "narrador", "gol:6",
                        f"--video={folder / 'entrada.y4m'}", "--params=zoom=1", "--tela=1920x1080", "--limpo"],
                       cwd=ROOT, capture_output=True, text=True)
    found = re.search(r"screenshots: (\S+)", r.stdout)
    if r.returncode or not found:
        raise SystemExit(f"filtros_teste.py falhou:\n{r.stdout[-800:]}\n{r.stderr[-800:]}")
    shot = sorted(Path(found.group(1)).glob("*-gol-06.00s.png"))[-1]
    return Image.open(shot).convert("RGBA").resize((W, H), Image.LANCZOS)


# ---------- the thumbnail ----------

def compor(reacao, texto, tag, ranks=None, placar=None, efeito=None, rascunho=True, enq=None):
    """The thumbnail as an image. `rascunho` False refuses what can't be published (the filter, for now)."""
    if efeito and efeito not in EFEITOS:
        raise SystemExit(f"--efeito: {' ou '.join(EFEITOS)}")
    if efeito == "filtro" and not rascunho and not FILTRO_PUBLICAVEL:
        raise SystemExit("--efeito filtro só faz rascunho (--saida): a cabine do Narrador tem as marcas da Champions "
                         "League; fica desligado pra publicar até existir uma cabine limpa")
    p = Pessoa(reacao, enq)
    if efeito == "filtro":
        c = filtro(p)
        # the booth is busy: Klein shade on the left, where the text goes
        x = np.linspace(0, 1, W)[None, :]
        shade = (np.clip(0.88 - x * 1.5, 0, 0.88) * np.ones((H, 1)) * 255).astype(np.uint8)
        c = Image.composite(Image.new("RGBA", (W, H), KLEIN_DARK + (255,)), c, Image.fromarray(shade))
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
            why = "sem rosto (gata)" if "rosto nessa foto" in str(err) else "braço cortado na foto"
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
