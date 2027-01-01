import colorsys
import itertools
import math
import os
import shutil
import subprocess
import sys
from pathlib import Path

import segno
import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).parent
SITE = ROOT.parent
FONT = ROOT / "fonts" / "SpaceGrotesk.ttf"

KLEIN = "#002FA7"
PAPER = "#F4F5F7"


def klein_tint(lightness):
    h, _, s = colorsys.rgb_to_hls(0x00 / 255, 0x2F / 255, 0xA7 / 255)
    return "#%02X%02X%02X" % tuple(round(c * 255) for c in colorsys.hls_to_rgb(h, lightness, s))


KLEIN_LIGHT = klein_tint(0.76)

# "Luan" on a 45° lattice, rotated 90° (reads as Σ); the second copy is the same stroke turned 180°.
LUAN = [(2, 0), (1, 1), (0, 0), (1.5, -1.5), (0, -3), (2, -3)]
LUAN_TURNED = [(1, -2), (2, -3), (3, -2), (1.5, -0.5), (3, 1), (1, 1)]
# Where the strokes meet, and which copy passes on top. Alternating keeps the 180° symmetry.
CROSSINGS = [((2, 0), "a"), ((1, 1), "a"), ((1, -2), "b"), ((2, -3), "b")]
MITER = 1 / math.sin(math.radians(22.5)) / 2


def enclosing_circle(points):
    best = None

    def covers(c, r):
        return all(math.dist(c, p) <= r + 1e-9 for p in points)

    for a, b in itertools.combinations(points, 2):
        c, r = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), math.dist(a, b) / 2
        if covers(c, r) and (best is None or r < best[1]):
            best = (c, r)
    for a, b, c in itertools.combinations(points, 3):
        d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]))
        if abs(d) < 1e-9:
            continue
        sa, sb, sc = (p[0] ** 2 + p[1] ** 2 for p in (a, b, c))
        ux = (sa * (b[1] - c[1]) + sb * (c[1] - a[1]) + sc * (a[1] - b[1])) / d
        uy = (sa * (c[0] - b[0]) + sb * (a[0] - c[0]) + sc * (b[0] - a[0])) / d
        r = math.dist((ux, uy), a)
        if covers((ux, uy), r) and (best is None or r < best[1]):
            best = ((ux, uy), r)
    return best


def mark(size=256, fit="circle", fill=0.69, stroke=0.24, gap=0.65, b_weight=1.0,
         weave=True, a_color=PAPER, b_color=KLEIN_LIGHT, background=KLEIN, round_corners=False, uid="", crisp=False, draw=None):
    """Return the woven mark as SVG markup (no <svg> wrapper), plus its unit scale. `draw` ({"a": 0..1, "b": 0..1})
    draws only that share of each copy's stroke, from its start, for the animated emote."""
    pts = LUAN + LUAN_TURNED
    reach = stroke * (0.5 if round_corners else MITER)
    if fit == "circle":
        (cx, cy), r = enclosing_circle(pts)
        u = size * fill / 2 / (r + reach)
    else:
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        u = size * fill / (max(max(xs) - min(xs), max(ys) - min(ys)) + 2 * reach)
    w, g = u * stroke, u * stroke * gap
    to_px = lambda p: (size / 2 + (p[0] - cx) * u, size / 2 - (p[1] - cy) * u)
    path = lambda pts: "M" + "L".join("%.2f %.2f" % to_px(p) for p in pts)
    cap, join = ("round", "round") if round_corners else ("square", "miter")
    paths = {"a": path(LUAN), "b": path(LUAN_TURNED)}
    widths = {"a": w, "b": w * b_weight}
    defs, body = [], []
    for under, over in (("a", "b"), ("b", "a")):
        holes = []
        if weave:
            for i, (p, top) in enumerate(CROSSINGS):
                if top != over:
                    continue
                x, y = to_px(p)
                cid = f"{uid}x{under}{i}"
                defs.append(f'<clipPath id="{cid}"><circle cx="{x:.2f}" cy="{y:.2f}" r="{(w + 2 * g) * 1.7:.2f}"/></clipPath>')
                holes.append(f'<path d="{paths[over]}" clip-path="url(#{cid})" fill="none" stroke="#000" '
                             f'stroke-width="{widths[over] + 2 * g:.2f}" stroke-linecap="{cap}" stroke-linejoin="{join}" stroke-miterlimit="10"/>')
        defs.append(f'<mask id="{uid}m{under}" maskUnits="userSpaceOnUse" x="0" y="0" width="{size}" height="{size}">'
                    f'<rect width="{size}" height="{size}" fill="#fff"/>{"".join(holes)}</mask>')
    def dash(name):
        if draw is None:
            return ""
        pts = [to_px(p) for p in (LUAN if name == "a" else LUAN_TURNED)]
        length = sum(math.dist(p, q) for p, q in zip(pts, pts[1:]))
        return f' stroke-dasharray="{length * draw[name]:.2f} {length * 2:.2f}"'

    for name, color in (("b", b_color), ("a", a_color)):
        if draw is not None and draw[name] <= 0:
            continue
        body.append(f'<path d="{paths[name]}"{dash(name)} mask="url(#{uid}m{name})"{' shape-rendering="crispEdges"' if crisp else ''} fill="none" stroke="{color}" stroke-width="{widths[name]:.2f}" '
                    f'stroke-linecap="{cap}" stroke-linejoin="{join}" stroke-miterlimit="10"/>')
    bg = f'<rect width="{size}" height="{size}" fill="{background}"/>' if background else ""
    return f'<defs>{"".join(defs)}</defs>{bg}{"".join(body)}'


def svg(inner, w, h=None):
    h = h or w
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{inner}</svg>\n'


def wordmark(text, weight=500, size=100):
    """Shape `text` with HarfBuzz (kerning included) and return outlined SVG path data, width, x-height, ascender."""
    font = instancer.instantiateVariableFont(TTFont(FONT), {"wght": weight})
    upem = font["head"].unitsPerEm
    face = hb.Face(FONT.read_bytes())
    hbfont = hb.Font(face)
    hbfont.set_variations({"wght": weight})
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(hbfont, buf, {"kern": True, "liga": True})
    glyphs, order = font.getGlyphSet(), font.getGlyphOrder()
    scale = size / upem
    pen, x = SVGPathPen(glyphs), 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        glyphs[order[info.codepoint]].draw(TransformPen(pen, (scale, 0, 0, -scale, (x + pos.x_offset) * scale, 0)))
        x += pos.x_advance
    os2 = font["OS/2"]
    return pen.getCommands(), x * scale, os2.sxHeight * scale, font["hhea"].ascent * scale


def lockup(height=200, background=KLEIN, text_color=PAPER):
    m = height
    inner = mark(size=m, fit="box", fill=1.0, background=None)
    d, tw, xh, _ = wordmark("muanlartins", size=m * 0.62)
    gap = m * 0.30
    pad = m * 0.35
    W, H = pad + m + gap + tw + pad, m + 2 * pad
    baseline = pad + m / 2 + xh / 2
    body = (f'<rect width="{W:.1f}" height="{H:.1f}" fill="{background}"/>' if background else "")
    body += f'<g transform="translate({pad:.1f} {pad:.1f})">{inner}</g>'
    body += f'<path transform="translate({pad + m + gap:.1f} {baseline:.1f})" d="{d}" fill="{text_color}"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.1f} {H:.1f}" width="{W:.0f}" height="{H:.0f}">{body}</svg>\n'


def write(path, content):
    path = ROOT / path
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content)
    return path


def png(src, out, width):
    # librsvg on the Mac; resvg on the stream PC (no root there), which draws these the same (SSIM 0.995).
    if shutil.which("rsvg-convert"):
        subprocess.run(["rsvg-convert", "-w", str(width), str(ROOT / src), "-o", str(ROOT / out)], check=True)
    else:
        subprocess.run(["resvg", "-w", str(width), str(ROOT / src), str(ROOT / out)], check=True)


def circle_png(src, out, width):
    png(src, out, width)
    h = width // 2
    subprocess.run(["magick", str(ROOT / out), "(", "+clone", "-alpha", "extract", "-fill", "black", "-colorize", "100",
                    "-fill", "white", "-draw", f"circle {h},{h} {h},0", ")", "-alpha", "off", "-compose", "copy_opacity",
                    "-composite", str(ROOT / out)], check=True)


def og(width=1200, height=630, mark_height=150):
    """Social preview card: the lockup centred on Klein, on the lattice, which fades out around it (every Klein
    surface stands on the lattice, brand/interface.md)."""
    w, h = lockup_size(mark_height)
    x0, y0 = (width - w) / 2, (height - h) / 2
    grid = lattice(width, height, mark_height, x0, y0, [(width / 2, height / 2, w * 0.62, h * 1.1)])
    return svg(f'<rect width="{width}" height="{height}" fill="{KLEIN}"/>{grid}{placed(lockup(height=mark_height, background=None), x0, y0)}', width, height)


def placed(inner, x, y):
    """A lockup() moved to (x, y) inside a larger SVG."""
    w, h = (float(v) for v in inner.split('viewBox="0 0 ')[1].split('"')[0].split())
    return inner.replace(f'width="{w:.0f}" height="{h:.0f}"', f'x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}"')


def lockup_size(mark_height):
    inner = lockup(height=mark_height, background=None)
    return tuple(float(v) for v in inner.split('viewBox="0 0 ')[1].split('"')[0].split())


def lattice(width, height, mark_height, x0, y0, holes, color=KLEIN_LIGHT, step=1):
    """The 45° lattice the mark is drawn on, aligned with a lockup of `mark_height` at (x0, y0) so its
    lines run along the mark's strokes. It fades out inside each hole, an ellipse (cx, cy, rx, ry):
    hidden up to 45% of the way out, back in full at the edge. `step` spaces the lines that many lattice
    units apart, for a coarser grid when the lockup is small for the frame."""
    # Same placement lockup() gives the mark (fit="box", fill=1.0), so lattice point (x, y) lands on
    # pixel (ox + x·u, oy − y·u): lines x + y = k and x − y = k pass through every corner of the mark.
    pts = LUAN + LUAN_TURNED
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    u = mark_height / (max(max(xs) - min(xs), max(ys) - min(ys)) + 2 * 0.24 * MITER)
    pad = mark_height * 0.35
    ox = x0 + pad + mark_height / 2 - (min(xs) + max(xs)) / 2 * u
    oy = y0 + pad + mark_height / 2 + (min(ys) + max(ys)) / 2 * u
    reach = (width + height) / u
    lines = []
    for k in range(-(int(reach) // step + 1) * step, int(reach) + 2, step):
        # x + y = k runs down-right on screen, x − y = k up-right; both cross row y = 0 at x = k.
        lines.append(f"M{ox + k * u - height:.1f} {oy - height:.1f}L{ox + k * u + height:.1f} {oy + height:.1f}")
        lines.append(f"M{ox + k * u - height:.1f} {oy + height:.1f}L{ox + k * u + height:.1f} {oy - height:.1f}")
    defs, cuts = [], []
    for i, (cx, cy, rx, ry) in enumerate(holes):
        defs.append(f'<radialGradient id="fade{i}" cx="{cx:.1f}" cy="{cy:.1f}" r="{rx:.0f}" '
                    f'gradientTransform="translate({cx:.1f} {cy:.1f}) scale(1 {ry / rx:.3f}) translate({-cx:.1f} {-cy:.1f})" '
                    f'gradientUnits="userSpaceOnUse"><stop offset="0.45" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>')
        cuts.append(f'<rect width="{width}" height="{height}" fill="url(#fade{i})"/>')
    defs.append(f'<mask id="lat"><rect width="{width}" height="{height}" fill="#fff"/>{"".join(cuts)}</mask>')
    return (f'<defs>{"".join(defs)}</defs><path d="{"".join(lines)}" mask="url(#lat)" fill="none" stroke="{color}" '
            f'stroke-opacity="0.22" stroke-width="{u * step * 0.045:.2f}"/>')


# YouTube shows all 2560×1440 only on TVs; this centred strip is what every device keeps.
BANNER_SAFE = (1546, 423)


def banner(width=2560, height=1440, mark_height=190, safe=BANNER_SAFE):
    """Channel art: the lockup centred in the `safe` area, on the lattice, which fades out around it."""
    w, h = lockup_size(mark_height)
    x0, y0 = (width - w) / 2, (height - h) / 2
    sw, sh = safe
    grid = lattice(width, height, mark_height, x0, y0, [(width / 2, height / 2, sw * 0.62, sw * 0.62 * sh * 1.5 / sw)])
    return svg(f'<rect width="{width}" height="{height}" fill="{KLEIN}"/>{grid}{placed(lockup(height=mark_height, background=None), x0, y0)}', width, height)


def pattern(width, height, mark_height):
    """Just the lattice on Klein, for backgrounds whose middle something else covers (Twitch puts the
    player over its profile banner)."""
    return svg(f'<rect width="{width}" height="{height}" fill="{KLEIN}"/>{lattice(width, height, mark_height, 0, 0, [])}', width, height)


def webcam(width=3840, height=2160, side="left", frame=None):
    """A virtual background for the camera: the banner's look with the lockup up in a corner, since the
    middle is where the person sits. The lattice fades out behind them and around the lockup. `frame` is the
    part OBS keeps of the camera (x, y, w, h in this image's pixels): everything is laid out in it, as if it
    were the whole image."""
    fx, fy, fw, fh = frame or (0, 0, width, height)
    mark_height = fh * 0.085
    w, h = lockup_size(mark_height)
    margin = fh * 0.045
    # "dentro": the corner of what the shorts keep of the camera (its middle 1350 of 1920, the 1080×864 under the
    # play), so the lockup isn't cut there and still sits top left in the full frame.
    inside = fw * (1 - 1350 / 1920) / 2
    # "centro": centred over the head, whole in the live and in the shorts alike.
    x0 = fx + {"left": margin, "right": fw - w - margin, "dentro": inside + margin, "centro": (fw - w) / 2}[side]
    y0 = fy + margin
    holes = [(fx + fw / 2, fy + fh * 0.8, fw * 0.36, fh * 0.75), (x0 + w / 2, y0 + h / 2, w * 0.75, h * 1.2)]
    grid = lattice(width, height, mark_height, x0, y0, holes, step=2)
    return svg(f'<rect width="{width}" height="{height}" fill="{KLEIN}"/>{grid}{placed(lockup(height=mark_height, background=None), x0, y0)}', width, height)


# The roadmap's ranks (content/rocket-league.ts): name and colour. youtube/thumbnails/ranks/<id>.png is the in-game emblem of tier I.
RANKS = {
    "unranked": ("Unranked", "#5f6675"),
    "bronze": ("Bronze", "#a8683a"),
    "silver": ("Prata", "#7d8799"),
    "gold": ("Ouro", "#c39a1c"),
    "platinum": ("Platina", "#3aa7b5"),
    "diamond": ("Diamante", "#3d6fe0"),
    "champion": ("Campeão", "#8a4bd1"),
}


def lighten(color, lightness):
    h, _, s = colorsys.rgb_to_hls(*(int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)))
    return "#%02X%02X%02X" % tuple(round(c * 255) for c in colorsys.hls_to_rgb(h, lightness, s))


def thumbnail(lines, rank=None, series="Fundamentos do Rocket League", width=1280, height=720):
    """A video thumbnail: the lockup up top, and the title as large as it fits, bottom left, under the
    series' name. A topic's rank adds its name to the label and its emblem on the right, glowing in the
    rank's colour. The lattice fades out behind the text and the emblem."""
    margin = height * 0.09
    mark_height = height * 0.075
    w, h = lockup_size(mark_height)
    pad = mark_height * 0.35
    x0, y0 = margin - pad, margin - pad
    side = height * 0.5 if rank else 0
    ex, ey = width - margin - side / 2, height * 0.36
    shaped = [wordmark(line, weight=700, size=100) for line in lines]
    size = min(200, 100 * (width - 2 * margin - side * 1.1) / max(tw for _, tw, _, _ in shaped))
    leading = size * 1.02
    label_size = height * 0.055
    label, label_width, _, _ = wordmark(series, size=label_size)
    bottom = height - margin
    top = bottom - leading * (len(lines) - 1) - size * 0.72 - label_size * 1.6
    text = f'<path transform="translate({margin:.1f} {top + label_size * 0.72:.1f})" d="{label}" fill="{KLEIN_LIGHT}"/>'
    for i, (d, _, _, _) in enumerate(shaped):
        text += f'<path transform="translate({margin:.1f} {bottom - leading * (len(lines) - 1 - i):.1f}) scale({size / 100:.4f})" d="{d}" fill="{PAPER}"/>'
    block = max(label_width, *(tw * size / 100 for _, tw, _, _ in shaped))
    holes = [(margin + block / 2, (top + bottom) / 2, block * 0.8, (bottom - top) * 1.1),
             (x0 + w / 2, y0 + h / 2, w * 0.75, h * 1.2)]
    art = ""
    if rank:
        name, color = RANKS[rank]
        holes.append((ex, ey, side * 0.9, side * 0.9))
        art = (f'<defs><radialGradient id="glow" cx="{ex:.1f}" cy="{ey:.1f}" r="{side:.0f}" gradientUnits="userSpaceOnUse">'
               f'<stop offset="0" stop-color="{color}" stop-opacity="0.95"/><stop offset="0.4" stop-color="{color}" stop-opacity="0.55"/>'
               f'<stop offset="1" stop-color="{color}" stop-opacity="0"/></radialGradient></defs>'
               f'<rect width="{width}" height="{height}" fill="url(#glow)"/>'
               f'<image href="ranks/{rank}.png" x="{ex - side / 2:.1f}" y="{ey - side / 2:.1f}" width="{side:.1f}" height="{side:.1f}" preserveAspectRatio="xMidYMid meet"/>')
        tag, tag_width, _, _ = wordmark(name.upper(), weight=700, size=label_size)
        text += f'<path transform="translate({margin:.1f} {top - label_size * 0.5:.1f})" d="{tag}" fill="{lighten(color, 0.66)}"/>'
    grid = lattice(width, height, mark_height, x0, y0, holes, step=2)
    return svg(f'<rect width="{width}" height="{height}" fill="{KLEIN}"/>{art}{grid}'
               f'{placed(lockup(height=mark_height, background=None), x0, y0)}{text}', width, height)


# One per video, named after its topic's id on the site's roadmap, with the topic's rank.
THUMBNAILS = {
    "rocket-league-intro": (None, ["Introdução"]),
    "inputs": ("unranked", ["Inputs", "do jogo"]),
    "camera": ("unranked", ["Cam e", "ball cam"]),
    "contact": ("unranked", ["Acertando", "a bola"]),
    "turning": ("bronze", ["Curvas", "e drift"]),
    "supersonic": ("bronze", ["Supersônico"]),
    "jump": ("bronze", ["Pulo e", "pulo duplo"]),
    "flips": ("bronze", ["Tipos", "de flip"]),
    "dont-jump": ("bronze", ["Não pule", "sempre"]),
    "landing": ("bronze", ["Caindo sobre", "as rodas"]),
    "shooting": ("bronze", ["Chutando", "no gol"]),
    "pushing": ("bronze", ["Conduzindo", "a bola"]),
    "kickoff": ("bronze", ["Logística", "do kickoff"]),
    "attack-defense": ("bronze", ["Ataque", "e defesa"]),
    "positions": ("bronze", ["Entendendo", "as posições"]),
    "rotation": ("bronze", ["Conceito", "de rotação"]),
    "self-control": ("bronze", ["Exercendo o", "autocontrole"]),
    "boost-pads": ("bronze", ["Onde pegar", "boost"]),
    "common-attack": ("bronze", ["O ataque", "mais comum"]),
    "quick-chat": ("bronze", ["Aprendendo os", "quick chats"]),
    "demos": ("silver", ["Demolição", "e bump"]),
    "deadzone": ("silver", ["Deadzone e", "sensibilidade"]),
    "walls": ("silver", ["Paredes"]),
    "flip-cancel": ("silver", ["Flip", "cancel"]),
    "wall-shots": ("silver", ["Chutes da", "parede"]),
    "low-aerial": ("silver", ["Aéreo", "baixo"]),
    "power-shot": ("silver", ["Chute", "forte"]),
    "first-touch": ("silver", ["Amortecendo", "a bola"]),
    "watching-players": ("silver", ["Observando os", "jogadores"]),
    "push-and-retreat": ("silver", ["Avanço e", "recuo"]),
    "back-post": ("silver", ["Voltando pelo", "segundo pau"]),
    "when-to-go": ("silver", ["Quando fazer", "o challenge"]),
    "clearing": ("silver", ["Tirando", "a bola"]),
    "keyboard-or-controller": ("gold", ["Teclado e mouse", "ou controle"]),
    "momentum": ("gold", ["Mantendo a", "velocidade"]),
    "half-flip": ("gold", ["Half flip"]),
    "high-aerial": ("gold", ["Aéreo", "alto"]),
    "covering": ("gold", ["Compensando a", "posição do time"]),
    "rebounds": ("gold", ["Rebotes"]),
    "bounce-prediction": ("platinum", ["Previsão", "de bounce"]),
    "shadow-defense": ("platinum", ["Shadow", "defense"]),
}


def plated_thumbnail(hero, plate, label, tag=None, emblem=None, width=1280, height=720):
    """A series thumbnail: the frame of thumbnail() (lockup, lattice, an optional emblem glowing on the
    right) around a hero word as large as it fits, each piece in its own fill, and a short text on a
    Branco plate cut at 45° like the stream's camera frame. `tag` is (text, colour) above the label;
    `emblem` is (image, colour)."""
    margin = height * 0.09
    mark_height = height * 0.075
    w, h = lockup_size(mark_height)
    pad = mark_height * 0.35
    x0, y0 = margin - pad, margin - pad
    side = height * 0.5 if emblem else 0
    ex, ey = width - margin - side / 2, height * 0.36
    glyphs = [wordmark(piece, weight=700, size=100) for piece, _ in hero]
    num, num_width, _, _ = wordmark(plate, weight=700, size=100)
    plate_size = 0.42
    gap = 12
    hero_width = sum(tw for _, tw, _, _ in glyphs) + gap + num_width * plate_size + 2 * 18
    size = min(330, 100 * (width - 2 * margin - side * 1.05) / hero_width)
    s = size / 100
    label_size = height * 0.055
    bottom = height - margin
    cap = size * 0.70
    top = bottom - cap - label_size * 1.6
    label_path, label_width, _, _ = wordmark(label, size=label_size)
    text = ""
    if tag:
        tag_path, _, _, _ = wordmark(tag[0], weight=700, size=label_size)
        text += f'<path transform="translate({margin:.1f} {top - label_size * 0.5:.1f})" d="{tag_path}" fill="{lighten(tag[1], 0.66)}"/>'
    text += f'<path transform="translate({margin:.1f} {top + label_size * 0.72:.1f})" d="{label_path}" fill="{KLEIN_LIGHT}"/>'
    x = margin
    for (d, tw, _, _), (_, fill) in zip(glyphs, hero):
        text += f'<path transform="translate({x:.1f} {bottom:.1f}) scale({s:.4f})" d="{d}" fill="{fill}"/>'
        x += tw * s
    ph, pw = cap * 0.52, (num_width * plate_size + 36) * s
    px, py, cut = x + gap * s, bottom - ph, cap * 0.52 * 0.28
    text += (f'<path d="M{px + cut:.1f} {py:.1f}H{px + pw:.1f}V{py + ph - cut:.1f}L{px + pw - cut:.1f} {py + ph:.1f}H{px:.1f}V{py + cut:.1f}Z" fill="{PAPER}"/>'
             f'<path transform="translate({px + 18 * s:.1f} {py + ph * 0.5 + 70 * plate_size * s * 0.5:.1f}) scale({plate_size * s:.4f})" d="{num}" fill="{KLEIN}"/>')
    block = max(label_width, px + pw - margin)
    holes = [(margin + block / 2, (top + bottom) / 2, block * 0.8, (bottom - top) * 1.1),
             (x0 + w / 2, y0 + h / 2, w * 0.75, h * 1.2)]
    art = ""
    if emblem:
        image, color = emblem
        holes.append((ex, ey, side * 0.9, side * 0.9))
        art = (f'<defs><radialGradient id="glow" cx="{ex:.1f}" cy="{ey:.1f}" r="{side:.0f}" gradientUnits="userSpaceOnUse">'
               f'<stop offset="0" stop-color="{color}" stop-opacity="0.95"/><stop offset="0.4" stop-color="{color}" stop-opacity="0.55"/>'
               f'<stop offset="1" stop-color="{color}" stop-opacity="0"/></radialGradient></defs>'
               f'<rect width="{width}" height="{height}" fill="url(#glow)"/>'
               f'<image href="{image}" x="{ex - side / 2:.1f}" y="{ey - side / 2:.1f}" width="{side:.1f}" height="{side:.1f}" preserveAspectRatio="xMidYMid meet"/>')
    grid = lattice(width, height, mark_height, x0, y0, holes, step=2)
    return svg(f'<rect width="{width}" height="{height}" fill="{KLEIN}"/>{art}{grid}'
               f'{placed(lockup(height=mark_height, background=None), x0, y0)}{text}', width, height)


def episode_thumbnail(number, mode, rank, tier):
    """A commented episode: its mode ("2v2", "3v3") with the v in a Klein tint, the episode's number on the plate,
    and the rank and tier where it was played, with that tier's emblem."""
    name, color = RANKS[rank]
    return plated_thumbnail([(mode[0], PAPER), ("v", klein_tint(0.6)), (mode[2], PAPER)], f"{number:02d}", "Partidas comentadas",
                            (f"{name.upper()} {tier}", color), (f"ranks/{rank}-{tier}.png", color))


def live_thumbnail(day, rank=None, tier=None, game="Rocket League"):
    """A Twitch live's VOD: "Live" in Branco, the day on the plate and the game under it. A Rocket League live
    that climbed shows the rank and tier it reached."""
    if not rank:
        return plated_thumbnail([("Live", PAPER)], day, game)
    name, color = RANKS[rank]
    return plated_thumbnail([("Live", PAPER)], day, game,
                            (f"{name.upper()} {tier}", color), (f"ranks/{rank}-{tier}.png", color))


# One per commented episode (the series counts across modes): its mode, and the rank and tier it was played at.
EPISODES = {
    1: ("2v2", "diamond", 2),
    2: ("3v3", "diamond", 1),
}

# One per Twitch live uploaded as a VOD, by date: the rank and tier it reached, if it climbed.
LIVES = {
    "2026-10-28": ("diamond", 3),
    "2026-11-05": (None, None),
    "2026-11-06": (None, None),
    "2026-11-09": (None, None),
    "2026-11-10": ("diamond", 2),
    "2026-11-11": (None, None),
    "2026-11-12": ("diamond", 3),
    "2026-11-13": (None, None),
    "2026-11-17": (None, None),
    "2026-11-20": ("champion", 1),
    "2026-11-22": (None, None),
    "2026-11-23": (None, None),
    "2026-11-24": (None, None),
    "2026-11-25": (None, None),
    "2026-11-26": (None, None),
    "2026-11-27": (None, None),
    "2026-11-28": (None, None),
    "2026-11-30": (None, None),
    "2026-12-01": (None, None),
    "2026-12-03": (None, None),
    "2026-12-04": (None, None),
    "2026-12-05": (None, None),
    "2026-12-06": (None, None),
    "2026-12-08": (None, None),
    "2026-12-10": ("champion", 1),
    "2026-12-11": (None, None),
    "2026-12-13": (None, None),
    "2026-12-14": (None, None),
    "2026-12-15": (None, None),
    "2026-12-17": (None, None),
}
# The lives of another game than Rocket League, by date: the game named on the thumbnail.
LIVE_GAMES = {
    "2026-11-09": "Valorant",
    "2026-11-11": "Valorant",
    "2026-11-22": "Celeste",
}


def panel_shape(width, height, cut):
    """The stream's camera frame as a closed path: top-left and bottom-right corners cut at 45°."""
    return f"M{cut} 0H{width}V{height - cut}L{width - cut} {height}H0V{cut}Z"


def panel(title, width=640, height=200, below=""):
    """A Twitch panel (shown at 320 px wide, drawn at 2×): the small mark and `title` on Klein, on the
    lattice, cut like the camera frame. `below` is markup drawn under the title row, inside the shape."""
    cut = 40
    m = 104
    d, _, xh, _ = wordmark(title, size=84)
    shape = panel_shape(width, height, cut)
    body = (f'<defs><clipPath id="panel"><path d="{shape}"/></clipPath></defs>'
            f'<path d="{shape}" fill="{KLEIN}"/>'
            f'<g clip-path="url(#panel)">{lattice(width, height, m, 0, 0, [], step=2)}</g>'
            f'<svg x="44" y="48" width="{m}" height="{m}" viewBox="0 0 256 256">{mark(**SMALL, background=None, uid="p")}</svg>'
            f'<path transform="translate({44 + m + 28} {100 + xh / 2:.1f})" d="{d}" fill="{PAPER}"/>{below}')
    return svg(body, width, height)


def pix_panel(brcode, width=640):
    """The Pix panel: panel() with the QR code for `brcode` (the site's /pix, or the bank's "copia e cola") in Klein
    on a Branco plate cut like the frame, with the four-module quiet zone scanners need."""
    rows = list(segno.make(brcode, error="m", micro=False).matrix)
    plate = width - 2 * 44
    cell = plate / (len(rows) + 8)
    q = 4 * cell
    px, py = 44, 200
    modules = "".join(f"M{px + q + x * cell:.2f} {py + q + y * cell:.2f}h{cell:.2f}v{cell:.2f}h{-cell:.2f}Z"
                      for y, row in enumerate(rows) for x, dark in enumerate(row) if dark)
    plate_shape = panel_shape(plate, plate, 28)
    below = (f'<path transform="translate({px} {py})" d="{plate_shape}" fill="{PAPER}"/>'
             f'<path d="{modules}" fill="{KLEIN}" shape-rendering="crispEdges"/>')
    return panel("Pix", width, py + plate + 44, below)


def banner_preview(src, out, width=2560, height=1440):
    """The banner with YouTube's crops drawn on: TV (all), desktop (full-width strip), safe strip."""
    sw, sh = BANNER_SAFE
    desk = (width - sw) / 2
    outline = lambda x, y, w, h, c: f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="none" stroke="{c}" stroke-width="6" stroke-dasharray="24 14"/>'
    overlay = (outline(3, (height - sh) / 2, width - 6, sh, "#FFD84D") + outline(desk, (height - sh) / 2, sw, sh, "#FF6B6B")
               + f'<text x="{desk + 16}" y="{(height - sh) / 2 - 18}" font-family="Helvetica Neue, Arial" font-size="34" fill="#FF6B6B">safe on every device</text>'
               + f'<text x="20" y="{(height - sh) / 2 - 18}" font-family="Helvetica Neue, Arial" font-size="34" fill="#FFD84D">desktop</text>'
               + f'<text x="20" y="54" font-family="Helvetica Neue, Arial" font-size="34" fill="{PAPER}">TV (everything)</text>')
    write(out, svg(f'<image href="{Path(src).name}" width="{width}" height="{height}"/>{overlay}', width, height))


def site_assets():
    """Copy the identity into the website's Next.js file conventions."""
    (SITE / "app" / "icon.svg").write_text((ROOT / "small/mark-small.svg").read_text())
    (SITE / "app" / "favicon.ico").write_bytes((ROOT / "small/favicon.ico").read_bytes())
    png("logo/mark-on-klein.svg", SITE / "app" / "apple-icon.png", 180)
    write("og/og-1200x630.svg", og())
    png("og/og-1200x630.svg", "og/og-1200x630.png", 1200)
    (SITE / "app" / "opengraph-image.png").write_bytes((ROOT / "og/og-1200x630.png").read_bytes())
    (SITE / "public" / "brand").mkdir(parents=True, exist_ok=True)
    (SITE / "public" / "brand" / "mark.svg").write_text((ROOT / "logo/mark.svg").read_text())
    (SITE / "public" / "brand" / "mark-on-klein.svg").write_text((ROOT / "logo/mark-on-klein.svg").read_text())
    (SITE / "public" / "brand" / "mark-small.svg").write_text((ROOT / "small/mark-small.svg").read_text())
    (SITE / "public" / "brand" / "mark-small-clear.svg").write_text((ROOT / "small/mark-small-clear.svg").read_text())
    # The stream overlays (public/stream/) load the font from beside them.
    (SITE / "public" / "stream" / "space-grotesk.ttf").write_bytes(FONT.read_bytes())


LABEL_LEFT = 'font-family="Helvetica Neue, Arial" font-size="22" fill="#4A5060"'
LABEL = LABEL_LEFT + ' text-anchor="middle"'


def board():
    W, H = 1600, 1000
    luan = [(0, 2), (-1, 1), (0, 0), (1.5, 1.5), (3, 0), (3, 2)]

    def stroke_fig(paths, x, y, s, colors):
        pts = [p for P in paths for p in P]
        (cx, cy), r = enclosing_circle(pts)
        u = s / 2 / (r + 0.3)
        out = ""
        for P, c in zip(paths, colors):
            d = "M" + "L".join("%.1f %.1f" % (x + (px - cx) * u, y - (py - cy) * u) for px, py in P)
            out += f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{u * 0.24:.1f}" stroke-linecap="square" stroke-linejoin="miter"/>'
        return out

    lk = lockup(background=None)
    lk_vb = lk.split('viewBox="0 0 ')[1].split('"')[0].split()
    b = [f'<rect width="{W}" height="{H}" fill="{PAPER}"/>',
         f'<text x="60" y="90" font-family="Helvetica Neue, Arial" font-size="40" font-weight="600" fill="#0F1115">muanlartins · marca</text>',
         f'<text x="60" y="128" {LABEL.replace("text-anchor=\"middle\"", "")}>Duas assinaturas "Luan" entrelaçadas, uma girada 180°. Klein + Klein claro + branco.</text>',
         f'<clipPath id="av"><circle cx="330" cy="460" r="260"/></clipPath>',
         f'<svg x="70" y="200" width="520" height="520" viewBox="0 0 256 256" clip-path="url(#av)">{mark(uid="av")}</svg>',
         f'<rect x="660" y="200" width="880" height="{880 * float(lk_vb[1]) / float(lk_vb[0]):.0f}" rx="18" fill="{KLEIN}"/>',
         f'<svg x="660" y="200" width="880" height="{880 * float(lk_vb[1]) / float(lk_vb[0]):.0f}" viewBox="0 0 {lk_vb[0]} {lk_vb[1]}">{lk.split(">", 1)[1].rsplit("</svg>", 1)[0]}</svg>']
    sy = 200 + 880 * float(lk_vb[1]) / float(lk_vb[0]) + 50
    for i, (sz, kw) in enumerate(((96, {}), (48, SMALL), (32, SMALL))):
        x = 660 + i * 150
        b.append(f'<svg x="{x}" y="{sy:.0f}" width="{sz}" height="{sz}" viewBox="0 0 256 256">{mark(uid=f"s{i}", **kw)}</svg>')
        b.append(f'<text x="{x + sz / 2:.0f}" y="{sy + 130:.0f}" {LABEL}>{sz}px</text>')
    for i, (name, hexv, role) in enumerate((("Klein", KLEIN, "fundo, cor da marca"), ("Klein claro", KLEIN_LIGHT, "segunda assinatura"), ("Branco", PAPER, "primeira assinatura, texto"))):
        x = 1120 + i * 140
        b.append(f'<rect x="{x}" y="{sy:.0f}" width="120" height="96" rx="12" fill="{hexv}" stroke="#C9CDD6"/>')
        b.append(f'<text x="{x + 60}" y="{sy + 130:.0f}" {LABEL}>{name}</text><text x="{x + 60}" y="{sy + 158:.0f}" {LABEL_LEFT.replace("22", "18")} text-anchor="middle">{hexv}</text>')
    steps = [([luan], "Luan", [KLEIN]), ([[(y, -x) for x, y in luan]], "girada 90° → Σ", [KLEIN]),
             ([LUAN, LUAN_TURNED], "+ cópia girada 180°", [KLEIN, KLEIN_LIGHT])]
    for i, (paths, label, colors) in enumerate(steps):
        x = 150 + i * 200
        b.append(stroke_fig(paths, x, 830, 120, colors))
        b.append(f'<text x="{x}" y="930" {LABEL}>{label}</text>')
    return svg("".join(b), W, H)


SMALL = dict(fit="box", fill=0.80, stroke=0.36, gap=0.9)


# --- Twitch emotes --------------------------------------------------------------------------------------------------
# Each one is a Klein badge cut like the camera frame (so it reads on Twitch's dark and light chat alike), with a
# pictogram or a word in Branco and Klein claro, drawn on a 112-unit square: Twitch shows them at 28, 56 and 112 px,
# so nothing thinner than ~8 units (2 px at 28). Corners are mitred, like the mark's. The code is muanla + the name.
E = 112
E_CUT = 22
NAVY = "#001447"


def emote_badge(inner, background=KLEIN):
    return svg(f'<path d="{panel_shape(E, E, E_CUT)}" fill="{background}"/>{inner}', E)


def emote_word(text, width=84, height=56, color=PAPER, weight=700, cy=E / 2):
    """A word centred on the badge, as large as fits `width` × `height` (cap height)."""
    d, w, _, _ = wordmark(text, weight=weight, size=100)
    cap = 70.0  # Space Grotesk's cap height at size 100
    k = min(width / w, height / cap)
    return (f'<path transform="translate({(E - w * k) / 2:.2f} {cy + cap * k / 2:.2f}) scale({k:.4f})" '
            f'd="{d}" fill="{color}"/>')


def line(points, width, color, cap="square"):
    d = "M" + "L".join(f"{x:.2f} {y:.2f}" for x, y in points)
    return (f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="{cap}" '
            f'stroke-linejoin="miter" stroke-miterlimit="10"/>')


def fan(x, y, h, color, arms="up", outline=NAVY):
    """One fan of the stand (torcedor.js's shape: a round head over shoulders cut at 45°), feet at (x, y), h tall."""
    k = h / 36
    body = f"M{x - 8 * k:.2f} {y:.2f}V{y - 13 * k:.2f}L{x - 5 * k:.2f} {y - 16 * k:.2f}H{x + 5 * k:.2f}L{x + 8 * k:.2f} {y - 13 * k:.2f}V{y:.2f}Z"
    arm = []
    if arms in ("up", "left"):
        arm.append(line([(x - 6 * k, y - 13 * k), (x - 12 * k, y - 27 * k)], 4 * k, color))
    if arms in ("up", "right"):
        arm.append(line([(x + 6 * k, y - 13 * k), (x + 12 * k, y - 27 * k)], 4 * k, color))
    return ("".join(arm) + f'<path d="{body}" fill="{color}" stroke="{outline}" stroke-width="{1.4 * k:.2f}" stroke-linejoin="round"/>'
            f'<circle cx="{x:.2f}" cy="{y - 22.5 * k:.2f}" r="{5.6 * k:.2f}" fill="{color}" stroke="{outline}" stroke-width="{1.4 * k:.2f}"/>')


def emote_logo(draw=None):
    return emote_badge(mark(size=E, fit="box", fill=0.72, stroke=0.36, gap=0.9, background=None, uid="el", draw=draw))


def emote_gol(flash=False):
    ink, ground = (KLEIN, PAPER) if flash else (PAPER, KLEIN)
    return emote_badge(emote_word("GOL", width=90, height=42, color=ink), ground)


def emote_bug():
    c = PAPER
    legs = ""
    for y in (52, 66, 80):
        legs += line([(40, y), (26, y + (-10 if y == 52 else 0 if y == 66 else 10))], 8, KLEIN_LIGHT)
        legs += line([(72, y), (86, y + (-10 if y == 52 else 0 if y == 66 else 10))], 8, KLEIN_LIGHT)
    antennae = line([(48, 34), (38, 20)], 7, KLEIN_LIGHT) + line([(64, 34), (74, 20)], 7, KLEIN_LIGHT)
    head = f'<circle cx="56" cy="38" r="11" fill="{c}"/>'
    body = f'<path d="M38 52Q38 46 44 46H68Q74 46 74 52V78Q74 94 56 96Q38 94 38 78Z" fill="{c}"/>'
    seam = line([(56, 48), (56, 94)], 5, KLEIN, cap="butt")
    return emote_badge(legs + antennae + body + head + seam)


def emote_pix():
    coin = (f'<circle cx="56" cy="58" r="38" fill="{KLEIN_LIGHT}"/>'
            f'<circle cx="56" cy="58" r="30" fill="{PAPER}"/>')
    return emote_badge(coin + emote_word("R$", width=40, height=30, color=KLEIN, cy=58))


def emote_hipotese():
    # A test tube on the lattice's 45°: drawn upright around its centre, then turned.
    tube = (f'<path d="M44 14V78A12 12 0 0 0 68 78V14" fill="none" stroke="{PAPER}" stroke-width="9" stroke-linejoin="miter"/>'
            f'<path d="M48.5 50H63.5V78A7.5 7.5 0 0 1 48.5 78Z" fill="{KLEIN_LIGHT}"/>'
            f'<circle cx="56" cy="38" r="4" fill="{KLEIN_LIGHT}"/><circle cx="58" cy="26" r="3" fill="{KLEIN_LIGHT}"/>'
            + line([(36, 14), (76, 14)], 9, PAPER))
    return emote_badge(f'<g transform="rotate(35 56 56) translate(0 6)">{tube}</g>')


def emote_torcida():
    floor = f'<path d="M14 92H98L104 100H8Z" fill="{KLEIN_LIGHT}"/>'
    side = fan(30, 92, 50, KLEIN_LIGHT) + fan(82, 92, 50, KLEIN_LIGHT)
    return emote_badge(f'<g clip-path="url(#tc)">{side}{fan(56, 94, 64, PAPER)}</g>'
                       f'<defs><clipPath id="tc"><path d="{panel_shape(E, E, E_CUT)}"/></clipPath></defs>')


def emote_diamante():
    crown = f'<path d="M34 30H78L96 50H16Z" fill="{PAPER}"/>'
    pavilion = f'<path d="M16 50H96L56 96Z" fill="{KLEIN_LIGHT}"/>'
    facets = (line([(44, 30), (36, 50), (56, 96)], 4, KLEIN, cap="butt") + line([(68, 30), (76, 50), (56, 96)], 4, KLEIN, cap="butt")
              + line([(16, 50), (96, 50)], 4, KLEIN, cap="butt") + line([(56, 30), (46, 50)], 4, KLEIN, cap="butt") + line([(56, 30), (66, 50)], 4, KLEIN, cap="butt"))
    spark = f'<path d="M92 12L95 21L104 24L95 27L92 36L89 27L80 24L89 21Z" fill="{PAPER}"/>'
    return emote_badge(crown + pavilion + facets + spark)


def emote_oi():
    # Waving: the fan's raised hand, with two arcs beside it.
    k, x, y = 80 / 36, 56, 100
    hx, hy = x + 12 * k, y - 27 * k
    hand = f'<circle cx="{hx:.2f}" cy="{hy:.2f}" r="{3.4 * k:.2f}" fill="{PAPER}" stroke="{NAVY}" stroke-width="{1.4 * k:.2f}"/>'

    def arc(r):
        p0 = (hx + r * math.cos(math.radians(-75)), hy + r * math.sin(math.radians(-75)))
        p1 = (hx + r * math.cos(math.radians(-5)), hy + r * math.sin(math.radians(-5)))
        return (f'<path d="M{p0[0]:.2f} {p0[1]:.2f}A{r} {r} 0 0 1 {p1[0]:.2f} {p1[1]:.2f}" fill="none" '
                f'stroke="{KLEIN_LIGHT}" stroke-width="6" stroke-linecap="square"/>')

    return emote_badge(fan(x, y, 80, PAPER, arms="right") + hand + arc(13) + arc(22))


def emote_gg():
    return emote_badge(emote_word("GG", width=84, height=46))


EMOTES = {
    # Tier 1
    "Logo": emote_logo, "Gol": emote_gol, "Bug": emote_bug, "Pix": emote_pix, "Hipotese": emote_hipotese,
    # Tier 2 and 3
    "Torcida": emote_torcida, "Diamante": emote_diamante,
    # Followers
    "Oi": emote_oi, "GG": emote_gg,
}



# --- Twitch sub badges ----------------------------------------------------------------------------------------------
# The emotes' badge on a 72-unit square (Twitch shows them at 18, 36 and 72 px, so a stroke is never under 8 units,
# 2 px at 18). The first year counts in stripes on the lattice's 45°, parallel to the frame's cuts: one, two and
# three in Klein claro for 1, 2 and 3 months, brightening to Branco by 9. A year is the mark, in its thick favicon
# drawing (the woven one blurs at 18 px): on Klein at 12, framed in Klein claro at 18, and turned over, Branco with
# a Klein frame (so it holds on Twitch's light chat too), at 24.
SB = 72
SB_CUT = 14


def sub_badge(inner, background=KLEIN, frame=None, uid="sb"):
    shape = panel_shape(SB, SB, SB_CUT)
    edge = f'<path d="{shape}" fill="none" stroke="{frame}" stroke-width="8" clip-path="url(#{uid})"/>' if frame else ""
    return svg(f'<defs><clipPath id="{uid}"><path d="{shape}"/></clipPath></defs><path d="{shape}" fill="{background}"/>'
               f'<g clip-path="url(#{uid})">{inner}</g>{edge}', SB)


def sub_stripes(*colors):
    """Stripes across the badge, centred on its diagonal, from bottom left to top right."""
    out = ""
    for i, color in enumerate(colors):
        s = SB + (i - (len(colors) - 1) / 2) * 17  # the stripe's line is x + y = s
        out += f'<path d="M{s - 80} 80L{s + 8} -8" stroke="{color}" stroke-width="9" fill="none"/>'
    return sub_badge(out)


def sub_year(background=KLEIN, ink=(PAPER, KLEIN_LIGHT), frame=None):
    m = mark(size=SB, fit="box", fill=0.74, stroke=0.42, weave=False, background=None, a_color=ink[0], b_color=ink[1], uid="sy")
    return sub_badge(m, background, frame)


SUB_BADGES = {  # months → badge
    1: lambda: sub_stripes(KLEIN_LIGHT),
    2: lambda: sub_stripes(KLEIN_LIGHT, KLEIN_LIGHT),
    3: lambda: sub_stripes(KLEIN_LIGHT, KLEIN_LIGHT, KLEIN_LIGHT),
    6: lambda: sub_stripes(KLEIN_LIGHT, PAPER, KLEIN_LIGHT),
    9: lambda: sub_stripes(PAPER, PAPER, PAPER),
    12: lambda: sub_year(),
    18: lambda: sub_year(frame=KLEIN_LIGHT),
    24: lambda: sub_year(PAPER, (KLEIN, KLEIN_LIGHT), frame=KLEIN),
}


def sub_badges():
    """brand/twitch/selos/: each sub badge as SVG and PNG at 72, 36 and 18 px, named by its months, and a sheet of
    them on Twitch's dark and light chat."""
    folder = "twitch/selos"
    for months, draw in SUB_BADGES.items():
        write(f"{folder}/{months:02d}-meses.svg", draw())
        for s in (72, 36, 18):
            png(f"{folder}/{months:02d}-meses.svg", f"{folder}/{months:02d}-meses-{s}.png", s)
    cells = []
    for row, ground in enumerate(("#18181B", "#FFFFFF")):
        cells.append(f'<rect y="{row * 112}" width="{len(SUB_BADGES) * 150 + 16}" height="112" fill="{ground}"/>')
        for i, draw in enumerate(SUB_BADGES.values()):
            inner = draw().split(">", 1)[1].rsplit("</svg>", 1)[0].replace('id="sb"', f'id="sb{row}{i}"').replace("#sb)", f"#sb{row}{i})")
            for size, dx in ((72, 0), (36, 84), (18, 128)):
                cells.append(f'<svg x="{16 + i * 150 + dx}" y="{row * 112 + 20}" width="{size}" height="{size}" viewBox="0 0 {SB} {SB}">{inner}</svg>')
    write(f"{folder}/folha.svg", svg("".join(cells), len(SUB_BADGES) * 150 + 16, 224))
    png(f"{folder}/folha.svg", f"{folder}/folha.png", (len(SUB_BADGES) * 150 + 16) * 2)

def gif(frames, out, size):
    """Frames [(svg path, seconds)] → a transparent GIF at `size` px (resvg for each frame, ffmpeg for the GIF)."""
    tmp = ROOT / "twitch/emotes/.frames"
    tmp.mkdir(parents=True, exist_ok=True)
    listing = []
    for i, (src, seconds) in enumerate(frames):
        frame = tmp / f"{i:03d}.png"
        subprocess.run(["resvg", "-w", str(size), str(src), str(frame)], check=True)
        listing.append(f"file '{frame}'\nduration {seconds}")
    listing.append(f"file '{tmp / f'{len(frames) - 1:03d}.png'}'")
    (tmp / "list.txt").write_text("\n".join(listing) + "\n")
    subprocess.run([shutil.which("ffmpeg") or "ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(tmp / "list.txt"),
                    "-filter_complex", "[0:v]split[a][b];[a]palettegen=reserve_transparent=1:stats_mode=full[p];[b][p]paletteuse=alpha_threshold=128:dither=none",
                    "-loop", "0", str(ROOT / out)], check=True)
    shutil.rmtree(tmp)


def emotes():
    """brand/twitch/emotes/: each emote as SVG and PNG at 112, 56 and 28 px (and 1024 for Twitch's single upload);
    the animated ones as GIFs at the same sizes."""
    folder = "twitch/emotes"
    for name, draw in EMOTES.items():
        write(f"{folder}/{name}.svg", draw())
        for s in (1024, 112, 56, 28):
            png(f"{folder}/{name}.svg", f"{folder}/{name}-{s}.png", s)
    # The mark drawing itself: the white copy, then the light one over it, then a long hold.
    frames = []
    steps = 18
    for i in range(1, steps + 1):
        t = i / steps
        a = min(1.0, t / 0.6)
        b = max(0.0, (t - 0.4) / 0.6)
        path = write(f"{folder}/.anim/logo-{i:02d}.svg", emote_logo(draw={"a": a, "b": b}))
        frames.append((path, 0.06))
    frames.append((write(f"{folder}/.anim/logo-full.svg", emote_logo()), 2.4))
    # The goal flashing, like the stream's crowd when it's ours.
    gol = [(emote_gol(), 0.5), (emote_gol(flash=True), 0.12), (emote_gol(), 0.12), (emote_gol(flash=True), 0.12),
           (emote_gol(), 0.12), (emote_gol(flash=True), 0.12), (emote_gol(), 1.2)]
    gol_frames = [(write(f"{folder}/.anim/gol-{i}.svg", markup), seconds) for i, (markup, seconds) in enumerate(gol)]
    for s in (112, 56, 28):
        gif(frames, f"{folder}/Logo-animado-{s}.gif", s)
        gif(gol_frames, f"{folder}/Gol-animado-{s}.gif", s)
    shutil.rmtree(ROOT / folder / ".anim")

if __name__ == "__main__":
    os.chdir(ROOT)
    if sys.argv[1:] == ["emotes"]:
        emotes()
        raise SystemExit
    if sys.argv[1:] == ["selos"]:
        sub_badges()
        raise SystemExit
    write("logo/mark.svg", svg(mark(background=None), 256))
    write("logo/mark-on-klein.svg", svg(mark(), 256))
    png("logo/mark-on-klein.svg", "logo/avatar-800.png", 800)
    circle_png("logo/mark-on-klein.svg", "logo/avatar-circle-800.png", 800)

    write("logo/lockup.svg", lockup(background=None))
    write("logo/lockup-on-klein.svg", lockup())
    png("logo/lockup-on-klein.svg", "logo/lockup-on-klein-1600.png", 1600)

    write("small/mark-small.svg", svg(mark(**SMALL), 256))
    write("small/mark-small-clear.svg", svg(mark(**SMALL, background=None, uid="s"), 256))
    write("small/favicon.svg", svg(mark(fit="box", fill=0.84, stroke=0.42, weave=False, b_color=PAPER), 256))
    for s in (48, 32):
        png("small/mark-small.svg", f"small/mark-{s}.png", s)
    write("small/favicon-16.svg", svg(mark(fit="box", fill=0.84, stroke=0.42, weave=False, b_color=PAPER, crisp=True), 256))
    png("small/favicon-16.svg", "small/favicon-16.png", 16)
    subprocess.run(["magick", "small/favicon-16.png", "small/mark-32.png", "small/mark-48.png", "small/favicon.ico"], check=True)

    pair = (f'<rect width="1240" height="660" fill="{PAPER}"/>'
            f'<svg x="20" y="20" width="590" height="590" viewBox="0 0 256 256">{mark(uid="e")}</svg>'
            f'<svg x="630" y="20" width="590" height="590" viewBox="0 0 256 256">{mark(uid="c", b_weight=1.07)}</svg>'
            f'<text x="315" y="645" {LABEL}>pesos iguais</text><text x="925" y="645" {LABEL}>cópia azul +7%</text>')
    write("explorations/v14-peso/weight-compensation.svg", svg(pair, 1240, 660))
    png("explorations/v14-peso/weight-compensation.svg", "explorations/v14-peso/weight-compensation.png", 1240)

    write("brand-board.svg", board())
    png("brand-board.svg", "brand-board.png", 1600)
    write("youtube/banner-2560x1440.svg", banner())
    png("youtube/banner-2560x1440.svg", "youtube/banner-2560x1440.png", 2560)
    banner_preview("youtube/banner-2560x1440.png", "youtube/banner-crops.svg")
    png("youtube/banner-crops.svg", "youtube/banner-crops.png", 1280)
    (ROOT / "youtube/profile-800.png").write_bytes((ROOT / "logo/avatar-800.png").read_bytes())
    # Twitch: profile banner (1200×480, behind the player, so no lockup) and the player's offline image (1920×1080).
    (ROOT / "twitch").mkdir(exist_ok=True)
    (ROOT / "twitch/profile-800.png").write_bytes((ROOT / "logo/avatar-800.png").read_bytes())
    write("twitch/banner-1200x480.svg", pattern(1200, 480, 100))
    png("twitch/banner-1200x480.svg", "twitch/banner-1200x480.png", 1200)
    write("twitch/offline-1920x1080.svg", banner(1920, 1080, 160, (1300, 500)))
    png("twitch/offline-1920x1080.svg", "twitch/offline-1920x1080.png", 1920)
    for side in ("left", "right", "dentro"):
        write(f"webcam/webcam-{side}.svg", webcam(side=side))
        png(f"webcam/webcam-{side}.svg", f"webcam/webcam-{side}-3840x2160.png", 3840)
        png(f"webcam/webcam-{side}.svg", f"webcam/webcam-{side}-1920x1080.png", 1920)
    # Since 2026-11-08 OBS crops the camera itself (NVIDIA Broadcast's auto frame is off): "enquadrado" is "dentro"
    # laid out in what OBS keeps, the crop in brand/twitch/obs_shorts.py, so the lockup stays in the picture,
    # centred at the top (Luan's pick, 2026-11-08).
    sys.path.insert(0, str(ROOT / "twitch"))
    from obs_shorts import CAMERA_CROP as c

    k = 3840 / 1920
    framed = (c["left"] * k, c["top"] * k, (1920 - c["left"] - c["right"]) * k, (1080 - c["top"] - c["bottom"]) * k)
    write("webcam/webcam-enquadrado.svg", webcam(side="centro", frame=framed))
    png("webcam/webcam-enquadrado.svg", "webcam/webcam-enquadrado-3840x2160.png", 3840)
    # The camera filters paint it over Luan's hair around an agent's (public/stream/filtros.html): what the camera
    # shows behind him, at the camera's size.
    png("webcam/webcam-enquadrado.svg", "../public/stream/camera-fundo.png", 1920)
    png("small/mark-small.svg", "youtube/watermark-150.png", 150)
    for name, (rank, lines) in THUMBNAILS.items():
        write(f"youtube/thumbnails/{name}.svg", thumbnail(lines, rank))
        png(f"youtube/thumbnails/{name}.svg", f"youtube/thumbnails/{name}.png", 1280)
    for number, (mode, rank, tier) in EPISODES.items():
        write(f"youtube/thumbnails/{mode}-{number:02d}.svg", episode_thumbnail(number, mode, rank, tier))
        png(f"youtube/thumbnails/{mode}-{number:02d}.svg", f"youtube/thumbnails/{mode}-{number:02d}.png", 1280)
    for date, (rank, tier) in LIVES.items():
        write(f"youtube/thumbnails/live-{date}.svg",
              live_thumbnail(f"{date[8:]}/{date[5:7]}", rank, tier, LIVE_GAMES.get(date, "Rocket League")))
        png(f"youtube/thumbnails/live-{date}.svg", f"youtube/thumbnails/live-{date}.png", 1280)
    # Twitch panels, under the player. "Pix ao vivo" points at the site's /pix (the alert on stream, the voices);
    # the old one carries the bank's QR code, so it is drawn only when PIX_BRCODE (the "copia e cola" text) is set,
    # and git ignores it: the key stays out of this public repo.
    for name in ("Comandos", "Roadmap", "YouTube", "Regras", "Discord"):
        write(f"twitch/paineis/{name.lower()}.svg", panel(name))
        png(f"twitch/paineis/{name.lower()}.svg", f"twitch/paineis/{name.lower()}.png", 640)
    write("twitch/paineis/pix-ao-vivo.svg", pix_panel("https://muanlartins.com.br/pix"))
    png("twitch/paineis/pix-ao-vivo.svg", "twitch/paineis/pix-ao-vivo.png", 640)
    if os.environ.get("PIX_BRCODE"):
        write("twitch/paineis/pix.svg", pix_panel(os.environ["PIX_BRCODE"]))
        png("twitch/paineis/pix.svg", "twitch/paineis/pix.png", 640)

    site_assets()
    emotes()
    sub_badges()
    print("klein light", KLEIN_LIGHT)
