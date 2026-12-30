# The jan-ken-pon's three icons, brushed from the game's own 3D hands: photos of them (white, black outline, on green) →
# one shape each, its edge uneven and its wrist trailing off in dry bristles, as a path both pages draw.
#   uv run --no-project --with numpy --with scipy --with pillow --with potracer python3 scripts/jogos/maos_pincel.py <dir with i_<jogada>.jpg> 
# Writes public/stream/jogos/maos.js and components/site/jogar/maos.ts.
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import potrace

RAIZ = Path(__file__).resolve().parents[2]
CORTE = (752, 225, 1352, 775)
K = 2


def ruido(forma, s, rng):
    r = nd.gaussian_filter(rng.standard_normal(forma), s)
    return r / r.std()


def icone(caminho, jogada, rng):
    im = Image.open(caminho).convert("RGB").crop(CORTE)
    a = np.asarray(im.resize((im.width * K, im.height * K), Image.LANCZOS)).astype(float)
    m = ((a[..., 0] > 150) & (a[..., 2] > 150)).astype(float)
    h, w = m.shape
    if jogada == "pedra":  # the back of a fist hides its fingers: the thumb closed over them and three strokes say them
        bola = nd.generate_binary_structure(2, 1)
        cheia = nd.binary_closing(m > 0.5, structure=bola, iterations=46)
        cheia[:, :420] = m[:, :420] > 0.5
        d = Image.fromarray((nd.gaussian_filter(nd.binary_dilation(cheia, iterations=6).astype(float), 10) > 0.5).astype("uint8") * 255)
        p = ImageDraw.Draw(d)
        for pts in ([(400, 474), (520, 470), (652, 436)], [(500, 562), (590, 560), (668, 556)], [(485, 650), (580, 652), (668, 656)], [(495, 738), (580, 744), (650, 756)]):
            p.line(pts, fill=0, width=17, joint="curve")
        m = np.asarray(d) / 255.0
    # only the hand's own piece
    rot, n = nd.label(m > 0.5)
    m = (rot == np.argmax(np.bincount(rot.ravel())[1:]) + 1).astype(float)
    # an edge that wavers as a hand's does
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    m = nd.map_coordinates(m, [yy + 3.2 * ruido(m.shape, 16, rng) + 1.1 * ruido(m.shape, 4, rng), xx + 3.2 * ruido(m.shape, 16, rng) + 1.1 * ruido(m.shape, 4, rng)], order=1)
    m = nd.gaussian_filter(nd.binary_dilation(m > 0.5, iterations=3).astype(float), 1.8)
    # the bristles running dry towards the wrist: streaks along the arm
    fios = nd.gaussian_filter(rng.standard_normal(m.shape), (3.0, 60))
    fios = fios / fios.std()
    seco = np.clip((150 - xx) / 130, 0, 1)
    m = m - np.where(fios > 1.7 - 3.6 * seco, 1.0, 0) * (seco > 0)
    # and a few dry breaks across the palm
    meio = np.clip(1 - np.abs(xx - 330) / 150, 0, 1)
    m = m - np.where(fios > 2.5 - 0.35 * meio, 1.0, 0)
    m = nd.gaussian_filter(np.clip(m, 0, 1), 1.4) > 0.5
    rot, n = nd.label(m)
    tam = np.bincount(rot.ravel())
    m = np.isin(rot, [i for i in range(1, n + 1) if tam[i] > 60])
    return m


def caminho_de(m):
    ys, xs = np.where(m)
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max(), ys.max()
    k = 512 / max(x1 - x0, y1 - y0)
    ox, oy = (512 - (x1 - x0) * k) / 2 - x0 * k, (512 - (y1 - y0) * k) / 2 - y0 * k
    f = lambda p: f"{p.x * k + ox:.0f} {p.y * k + oy:.0f}"
    d = []
    for c in potrace.Bitmap(~m).trace(turdsize=30, alphamax=1.0, opttolerance=0.6):
        d.append(f"M{f(c.start_point)}")
        for s in c.segments:
            d.append(f"L{f(s.c)}L{f(s.end_point)}" if s.is_corner else f"C{f(s.c1)} {f(s.c2)} {f(s.end_point)}")
        d.append("Z")
    return "".join(d)


pasta = Path(sys.argv[1])
rng = np.random.default_rng(3)
maos = {j: {"viewBox": "0 0 512 512", "d": caminho_de(icone(pasta / f"i_{j}.jpg", j, rng))} for j in ("pedra", "papel", "tesoura")}
corpo = "\n".join(f'  {j}: {{ viewBox: "{v["viewBox"]}", d: "{v["d"]}" }},' for j, v in maos.items())
nota = "// The three hands of pedra, papel e tesoura, brushed from the game's own 3D hands (scripts/jogos/maos_pincel.py writes this)."
(RAIZ / "public/stream/jogos/maos.js").write_text(f"{nota}\nexport const MAOS = {{\n{corpo}\n}}\n")
(RAIZ / "components/site/jogar/maos.ts").write_text(f"{nota}\n// Filled with the even-odd rule. The same shapes as public/stream/jogos/maos.js, which the live draws.\nexport const MAOS = {{\n{corpo}\n}} as const\n")
print({j: len(v["d"]) for j, v in maos.items()})
