# The bomb's São João at night: the square's bonfire of crossed logs with the ring round it (the page places people on an
# arc, bomba.js), the crowd on straw bales, three stalls with striped awnings, strings of little flags, bulbs and paper
# lanterns between poles, a corn patch and a chapel on the hill. The sky, the flames and the bomb's sparks are the page's.
import math, os, random
from base import caixa, cilindro, esfera, tubo, malha, mat, em, marca, contorno_plano, P
import bpy
from pecas import Monte, letra, luz, painel, spot, juntos, origem

GRUPOS = {"chao": 2048, "palha": 4096, "barracas": 4096, "alto": 4096, "longe": 1024, "soltos": 1024}
SOLTOS = ("soltos",)
CAMERAS = [("frente", (0, 9.8, 2.7), (0, -0.8, 1.5), 34), ("perto", (0.6, 2.6, 1.5), (0.2, -2, 1.5), 30), ("esq", (1.6, 3.2, 1.6), (-4.6, -2, 1.7), 28), ("dir", (-1.6, 3.2, 1.6), (4.6, -2, 1.7), 28), ("cima", (6, 9, 7), (0, -2, 1), 28), ("soltos", (0, 18.5, 1.9), (0, 14, 1.2), 24)]
MUNDO = ((0.16, 0.24, 0.72), 0.55)
AR = (0.03, 0.04, 0.13)
EXPOR = {"chao": 1.5, "palha": 1.6, "barracas": 1.75, "alto": 1.9, "longe": 1.7, "soltos": 1.7}
PESO = [("terra", 0.6), ("fundo", 0.15), ("fardo", 1.0), ("letra", 1.5), ("placa", 1.4), ("band", 1.0), ("milho", 0.7), ("lona", 1.0)]
FONTE = os.path.expanduser("~/.local/share/muanlartins/podio/SG-Bold.ttf")
rnd = random.Random(24)
CORES = ["#e2383f", "#ffc42e", "#2f6bff", "#2fb562", "#ff7a2f", "#f4f0e2", "#c44bd6"]
MS = {}


def ms():
    t = lambda n, c, **o: mat(n, c, "couro", escala=6, **o)
    return dict(
        terra=mat("terra", "#b87a4c", "cal"), palha=mat("palha", "#e5b95c", "couro", escala=22, cor2="#f6d98a"), palha2=mat("palha2", "#c69239", "couro", escala=22),
        corda=mat("corda", "#d9603a", "tecido"), mad=t("mad", "#8d5a33"), madc=t("madc", "#bd8450"), mad2=t("mad2", "#5b371f"), casca=t("casca", "#6b4527"), tora=mat("tora", "#e2ab6c", "liso"),
        creme=t("creme", "#f7ecd2"), azul=t("azul", "#2352c8"), verm=t("verm", "#d9363c"), verde=t("verde", "#2c8a4e"), amar=t("amar", "#ffc42e"),
        folha=mat("folha", "#3f8f45", "folha"), folha2=mat("folha2", "#2d6b3d", "folha"), espiga=mat("espiga", "#ffcf4a", "liso"), morro=mat("morro", "#24407a", "liso"), morro2=mat("morro2", "#1b2f63", "liso"),
        luz=mat("luz", "#ffd98a", "emissao", forca=7.0), luz2=mat("luz2", "#ffb45a", "emissao", forca=2.2), brasa=mat("brasa", "#ff7a26", "emissao", forca=4.0), ferro=mat("ferro", "#2b3150", "metal"),
        barro=mat("barro", "#b9583a", "terracota"), branco=mat("branco", "#fbf7ec", "cal"), pedra=mat("pedra", "#8f8478", "cal"), preto=mat("preto", "#20243f", "metal"),
        **{f"b{i}": mat(f"b{i}", c, "tecido") for i, c in enumerate(CORES)})


def fardo(x, z, y, w=1.15, giro=0.0):
    """A straw bale: a shaggy box, its two strings biting in."""
    a = Monte(0.05, 2)
    h, d = 0.46, 0.62
    a.soma(w, d, h, (x, z, y + h / 2), (0, 0, giro))
    a.objeto("fardo", MS["palha"])
    c, s = math.cos(giro), math.sin(giro)
    no = lambda u, v, q: (x + u * c + v * s, z - u * s + v * c, y + q)
    f = Monte(0.0, 1)
    for _ in range(70):  # loose straws off every face
        lado = rnd.choice(("frente", "cima", "ponta"))
        u, v, q = rnd.uniform(-w / 2, w / 2), rnd.uniform(-d / 2, d / 2), rnd.uniform(0.03, h)
        if lado == "frente":
            v = d / 2 + 0.005
        elif lado == "cima":
            q = h + 0.004
        else:
            u = rnd.choice((-1, 1)) * (w / 2 + 0.005)
        f.soma(rnd.uniform(0.1, 0.24), 0.012, 0.012, no(u, v, q), (rnd.uniform(-0.3, 0.3), rnd.uniform(-0.6, 0.6), giro + rnd.uniform(-0.8, 0.8)))
    f.objeto("fiapo", MS["palha2"])
    for u in (-w * 0.27, w * 0.27):
        tubo("corda", [no(u, d / 2 + 0.008, 0.0), no(u, d / 2 + 0.008, h + 0.008), no(u, -d / 2 - 0.008, h + 0.008), no(u, -d / 2 - 0.008, 0)], 0.013, MS["corda"], 5)


def poste(x, z, h):
    tubo("poste", [(x, z, -0.05), (x + 0.02, z, h * 0.5), (x, z, h)], 0.07, MS["mad"], 10)
    esfera("poste", 0.09, (x, z, h), MS["amar"], segs=12)
    for i in range(5):  # a ribbon wound round it
        y = 0.5 + i * (h - 0.9) / 5
        tubo("fita", [(x + 0.082 * math.cos(a), z + 0.082 * math.sin(a), y + a * 0.05) for a in [k * 0.5 for k in range(13)]], 0.02, MS["b0"], 4)


def varal(a, b, cai, que="bandeira", passo=0.27, k=1.0, desde=0):
    """A sagging string between two points: little flags with their notch, or bulbs."""
    A, B = a, b
    n = 24
    L = math.dist(A, B)
    pt = lambda t: tuple(A[i] + (B[i] - A[i]) * t for i in range(2)) + (A[2] + (B[2] - A[2]) * t - cai * 4 * t * (1 - t),)
    tubo("fio", [pt(i / n) for i in range(n + 1)], 0.009, MS["creme"] if que == "bandeira" else MS["preto"], 4)
    dx, dz = (B[0] - A[0]) / L, (B[1] - A[1]) / L
    m = int(L / passo)
    for i in range(1, m):
        x, z, y = pt(i / m)
        if que == "luz":
            cilindro("soquete", 0.022, 0.05, (x, z, y - 0.055), MS["preto"], 8)
            esfera("lampada", 0.052, (x, z, y - 0.1), MS["luz"], segs=10)
            continue
        w, h = 0.1 * k, 0.27 * k
        v = rnd.uniform(-0.05, 0.05)  # the wind
        q = [(-w, 0), (w, 0), (w, -h), (0, -h * 0.64), (-w, -h)]
        vs = [(x + u * dx - dz * v * (-t / h), z + u * dz + dx * v * (-t / h), y + t) for u, t in q]
        c = MS[f"b{(i + desde) % len(CORES)}"]
        malha("band", vs, [(0, 4, 3), (0, 3, 1), (1, 3, 2)], c, liso=False)
        malha("band", vs, [(3, 4, 0), (1, 3, 0), (2, 3, 1)], c, liso=False)


def balao(x, z, y, r, c1, c2):
    """A paper lantern in the June balloon's shape: gores of two colours, its mouth lit."""
    prof = [(0.02, 1.0), (0.5, 0.78), (0.95, 0.35), (1.0, 0.1), (0.8, -0.35), (0.3, -0.95), (0.26, -1.0)]
    n = 12
    for cor, par in ((c1, 0), (c2, 1)):
        vs, fs = [], []
        for i in range(n):
            if i % 2 != par:
                continue
            b = len(vs)
            for q, s in prof:
                for a in (2 * math.pi * i / n, 2 * math.pi * (i + 1) / n):
                    vs.append((x + r * q * math.cos(a), z + r * q * math.sin(a), y + r * 1.15 * s))
            fs += [(b + 2 * j, b + 2 * j + 2, b + 2 * j + 3, b + 2 * j + 1) for j in range(len(prof) - 1)]
        malha("balao", vs, fs, cor, liso=False)
    cilindro("balao_luz", r * 0.24, 0.03, (x, z, y - r * 1.17), MS["luz2"], 12)
    tubo("fio", [(x, z, y + r * 1.15), (x, z, y + r * 1.15 + 2.6)], 0.008, MS["creme"], 4)
    for i in range(6):  # its paper tail
        a = 2 * math.pi * i / 6
        px, pz = x + r * 0.24 * math.cos(a), z + r * 0.24 * math.sin(a)
        fita = lambda e: [(px - 0.02, pz + e, y - r * 1.15), (px + 0.02, pz + e, y - r * 1.15), (px + 0.03, pz + e, y - r * 1.9), (px - 0.01, pz + e, y - r * 1.9)]
        malha("band", fita(0.006) + fita(-0.006), [(3, 2, 1, 0), (4, 5, 6, 7)], c1 if i % 2 else c2, liso=False)


def urso(x, z, y, c):
    """A prize teddy sitting on the shelf."""
    esfera("prenda", 0.085, (x, z, y + 0.08), c, escala=(1, 0.9, 1.05), segs=14)
    esfera("prenda", 0.075, (x, z + 0.01, y + 0.215), c, segs=14)
    esfera("prenda", 0.034, (x, z + 0.075, y + 0.2), MS["creme"], segs=10)
    esfera("prenda", 0.012, (x, z + 0.108, y + 0.21), MS["preto"], segs=6)
    for s in (-1, 1):
        esfera("prenda", 0.03, (x + s * 0.058, z, y + 0.275), c, segs=10)
        esfera("prenda", 0.011, (x + s * 0.03, z + 0.076, y + 0.235), MS["preto"], segs=6)
        esfera("prenda", 0.035, (x + s * 0.09, z + 0.03, y + 0.11), c, segs=10)
        esfera("prenda", 0.04, (x + s * 0.06, z + 0.09, y + 0.035), c, segs=10)


def latas(x, z, y, i):
    """Three cans to knock down, a band of colour on each."""
    for k, (dx, dy) in enumerate(((-0.065, 0), (0.065, 0), (0, 0.15))):
        cilindro("lata", 0.055, 0.145, (x + dx, z, y + dy), MS["creme"], 14, bevel=0.008)
        cilindro("lata", 0.057, 0.06, (x + dx, z, y + dy + 0.045), MS[f"b{(i + k) % 5}"], 14)


def barraca(x, z, w, nome, listra, giro=0.0, coisas="pescaria"):
    antes = set(bpy.data.objects)
    h, d = 2.35, 1.5
    for sx in (-1, 1):
        for sz in (-1, 1):
            tubo("pau", [(sx * w / 2, sz * d / 2, 0), (sx * w / 2, sz * d / 2, h + (0.35 if sz < 0 else 0))], 0.055, MS["mad"], 8)
    a = Monte(0.012, 1)  # the counter, of planks
    for i in range(round(w / 0.2)):
        a.soma(0.19, 0.05, 0.92, (-w / 2 + 0.1 + i * 0.2, d / 2, 0.46 + rnd.uniform(-0.01, 0.01)))
    a.soma(w + 0.24, 0.42, 0.07, (0, d / 2 - 0.04, 0.96))
    a.objeto("balcao", MS["madc"], liso=False)
    # the skirt of cloth over it, in scallops
    n = round(w / 0.3)
    for i in range(n):
        u0 = -w / 2 + w * i / n
        contorno_plano("lona", [(0, 0), (w / n, 0)] [::-1] + [(0, -0.22)] + [(w / n * (0.5 - 0.5 * math.cos(t)), -0.22 - 0.1 * math.sin(t)) for t in (0.5, 1.05, 1.57, 2.1, 2.65)] + [(w / n, -0.22)], 0.015, (u0, d / 2 + 0.19, 0.93), MS[listra] if i % 2 else MS["creme"], rx=math.pi / 2)
    malha("fundo_barraca", [(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, -d / 2, h + 0.3), (-w / 2, -d / 2, h + 0.3)], [(0, 1, 2, 3)], MS["mad2"], liso=False)
    # the awning: stripes sagging a little, out over the front, its fringe scalloped
    n = round(w / 0.34)
    fz, tz, fy, ty = d / 2 + 0.55, -d / 2 - 0.1, h - 0.12, h + 0.62
    for i in range(n):
        u0, u1 = -w / 2 - 0.15 + (w + 0.3) * i / n, -w / 2 - 0.15 + (w + 0.3) * (i + 1) / n
        c = MS[listra] if i % 2 else MS["creme"]
        cols = [(tz + (fz - tz) * k / 6, ty + (fy - ty) * k / 6 - 0.07 * math.sin(math.pi * k / 6)) for k in range(7)]
        vs = [(u, q, y) for q, y in cols for u in (u0, u1)]
        malha("lona", vs, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(6)], c, liso=False)
        malha("lona", vs, [(2 * k + 1, 2 * k + 3, 2 * k + 2, 2 * k) for k in range(6)], c, liso=False)
        L = u1 - u0
        contorno_plano("lona", [(L, 0), (0, 0), (0, -0.16)] + [(L * (0.5 - 0.5 * math.cos(t)), -0.16 - 0.09 * math.sin(t)) for t in (0.5, 1.05, 1.57, 2.1, 2.65)] + [(L, -0.16)], 0.014, (u0, fz, fy + 0.01), c, rx=math.pi / 2)
    # its name on a board over the awning's edge
    pw, k = w * 0.92, 0.1
    contorno_plano("placa", [(-pw / 2 + k, 0), (pw / 2, 0), (pw / 2, 0.46 - k), (pw / 2 - k, 0.46), (-pw / 2, 0.46), (-pw / 2, k)], 0.06, (0, fz - 0.02, fy + 0.12), MS["azul"], rx=math.pi / 2)
    letra("letra", nome, 0.24, 0.05, (0, fz + 0.03, fy + 0.23), MS["amar"], chanfro=0.008, fonte=FONTE)
    # what's on it
    y = 1.0
    if coisas == "pescaria":
        for i in range(7):
            u = -w / 2 + 0.3 + i * (w - 0.6) / 6
            peixe = [(0.1, 0), (0.04, 0.05), (-0.05, 0.03), (-0.11, 0.07), (-0.11, -0.07), (-0.05, -0.03), (0.04, -0.05)]
            contorno_plano("prenda", [(p * 1.3, q * 1.3) for p, q in peixe][::-1], 0.03, (u, d / 2 - 0.02 + (i % 2) * 0.1, y + 0.1), MS[f"b{i % 5}"], rx=math.pi / 2)
        for i in range(3):
            u = -w / 3 + i * w / 3
            tubo("vara", [(u, 0.3, 1.0), (u + 0.12, 0.65, 1.95)], 0.012, MS["madc"], 5)
    elif coisas == "milho":
        cilindro("panela", 0.26, 0.26, (-w / 4, d / 2 - 0.06, y), MS["preto"], 20, bevel=0.02)
        for i in range(9):
            cilindro("espiga", 0.04, 0.2, (-w / 4 + rnd.uniform(-0.15, 0.15), d / 2 - 0.06 + rnd.uniform(-0.12, 0.12), y + 0.18), MS["espiga"], 8, r2=0.018, rx=rnd.uniform(-0.5, 0.5), rz=rnd.uniform(-0.5, 0.5))
        for i in range(4):
            u = 0.1 + i * 0.24
            caixa("pamonha", 0.17, 0.11, 0.09, (u, d / 2 - 0.02, y), MS["folha"], bevel=0.03)
            caixa("pamonha", 0.1, 0.115, 0.05, (u, d / 2 - 0.02, y + 0.09), MS["espiga"], bevel=0.02)
    else:  # sweets
        for i in range(5):
            u = -w / 2 + 0.35 + i * (w - 0.7) / 4
            cilindro("vidro", 0.1, 0.2, (u, d / 2 - 0.04, y), MS[["creme", "b4", "b1", "b0", "creme"][i]], 14, bevel=0.02)
            cilindro("vidro", 0.105, 0.04, (u, d / 2 - 0.04, y + 0.2), MS["mad"], 14)
            tubo("maca", [(u + 0.15, d / 2 + 0.02, y), (u + 0.15, d / 2 + 0.02, y + 0.2)], 0.008, MS["creme"], 4)
            esfera("maca", 0.06, (u + 0.15, d / 2 + 0.02, y + 0.2), MS["b0"], segs=12)
    for i in range(4):  # shelves behind, and things on them
        for yy in (1.25, 1.75):
            if i == 0:
                caixa("prateleira", w - 0.2, 0.2, 0.04, (0, -d / 2 + 0.14, yy), MS["madc"])
            u = -w / 2 + 0.35 + i * (w - 0.7) / 3
            urso(u, -d / 2 + 0.2, yy + 0.04, MS[f"b{(i + int(yy * 4)) % 7}"]) if (i + (yy > 1.5)) % 2 else latas(u, -d / 2 + 0.17, yy + 0.04, i)
    esfera("lampada", 0.07, (0, 0.2, h - 0.12), MS["luz"], segs=12)
    o = juntos("barraca_" + nome.lower(), antes)
    o.matrix_world = __import__("mathutils").Matrix.Translation(P(x, z, 0)) @ __import__("mathutils").Matrix.Rotation(giro, 4, "Z") @ o.matrix_world
    return o


def milho(x, z, k=1.0):
    h = 1.9 * k
    tubo("milho", [(x, z, 0), (x + 0.03, z, h * 0.6), (x, z, h)], 0.025, MS["folha"], 6)
    for i in range(7):
        a = i * 2.4 + rnd.uniform(-0.3, 0.3)
        y = 0.25 + i * h * 0.12
        L = rnd.uniform(0.45, 0.62) * k
        c, s = math.cos(a), math.sin(a)
        pts = [(0, 0), (L * 0.35, 0.22 * k), (L * 0.75, 0.2 * k), (L, -0.1 * k)]
        lar = [0.03, 0.055, 0.04, 0.004]
        vs = [(x + r * c - e * w * s, z + r * s + e * w * c, y + q) for (r, q), w in zip(pts, lar) for e in (-1, 1)]
        fs = [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(3)]
        malha("milho", vs, fs + [tuple(reversed(f)) for f in fs], MS["folha"] if i % 2 else MS["folha2"], liso=False)
    cilindro("milho", 0.05 * k, 0.24 * k, (x + 0.06, z + 0.05, h * 0.55), MS["espiga"], 8, r2=0.02)
    for i in range(4):
        tubo("milho", [(x, z, h), (x + 0.1 * math.cos(i * 1.57), z + 0.1 * math.sin(i * 1.57), h + 0.2)], 0.008, MS["palha"], 4)


def construir():
    MS.update(ms())
    m = MS
    em("chao")
    nx, nz = 100, 70
    alt = lambda x, z: 0.012 * math.sin(x * 1.9 + z) * math.cos(z * 1.4 - x * 0.5) + 0.008 * math.sin(x * 5.3) * math.sin(z * 4.7)
    vs = [(-13 + 26 * i / nx, 7 - 16 * j / nz, alt(-13 + 26 * i / nx, 7 - 16 * j / nz)) for j in range(nz + 1) for i in range(nx + 1)]
    malha("terra", vs, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)], m["terra"])
    f = Monte(0.0, 1)
    for _ in range(620):  # trodden straw, thicker by the bales
        x, z = rnd.gauss(0, 4.2), rnd.choice((rnd.gauss(-2.4, 0.8), rnd.uniform(-3, 5)))
        f.soma(rnd.uniform(0.1, 0.26), 0.014, 0.012, (x, z, 0.022), (0, 0, rnd.uniform(0, 3.1)))
    f.objeto("palhinha", m["palha"])
    # the bonfire: logs crossed in a square tower, embers in it, stones round
    FX, FZ = 0, 2.75
    for n in range(5):
        for s in (-1, 1):
            c = 0.3 - n * 0.028
            L = 0.46 - n * 0.03
            y = 0.06 + n * 0.095
            r = 0.055
            a, b = ((FX - L, FZ + s * c), (FX + L, FZ + s * c)) if n % 2 else ((FX + s * c, FZ - L), (FX + s * c, FZ + L))
            tubo("tora", [(*a, y), (*b, y)], r, m["casca"], 10)
            for (px, pz), d in ((a, -1), (b, 1)):
                e = (px + (d * 0.004 if n % 2 else 0), pz + (0 if n % 2 else d * 0.004))
                cilindro("tora_corte", r * 0.86, 0.008, (*e, y), m["tora"], 12, rx=0 if n % 2 else math.pi / 2, rz=math.pi / 2 if n % 2 else 0, base=False)
    for i in range(16):
        esfera("brasa", rnd.uniform(0.04, 0.08), (FX + rnd.uniform(-0.2, 0.2), FZ + rnd.uniform(-0.2, 0.2), rnd.uniform(0.03, 0.12)), m["brasa"], segs=8)
    for i in range(15):
        a = 2 * math.pi * i / 15
        esfera("pedra", rnd.uniform(0.07, 0.1), (FX + 0.68 * math.cos(a), FZ + 0.68 * math.sin(a), 0.03), m["pedra"], escala=(1, rnd.uniform(0.8, 1.2), 0.75), segs=10)
    marca("fogo", (FX, FZ, 0.3))

    em("palha")
    # the crowd's bales: two steps, a third at the back
    for fila, (z, altos) in enumerate(((-3.1, 1), (-3.95, 2), (-4.8, 3))):
        for i in range(8):
            for k in range(altos):
                if k == altos - 1 or i in (0, 7):
                    fardo(-4.2 + i * 1.2 + rnd.uniform(-0.03, 0.03), z + rnd.uniform(-0.03, 0.03), k * 0.46, giro=rnd.uniform(-0.03, 0.03))
        for i in range(10):
            marca("plateia", (-4.1 + i * 0.91 + (0.4 if fila % 2 else 0) - 0.1, z + 0.02, altos * 0.46), 0.0, fila=fila)
    for x, z, g in ((-6.1, 0.2, 0.7), (-6.6, -0.8, 0.5), (6.1, 0.2, -0.7), (6.6, -0.8, -0.5)):
        fardo(x, z, 0, giro=g)
    fardo(-6.35, -0.35, 0.46, giro=0.6)
    for x, z, k in ((5.85, -0.6, 1), (6.25, -0.15, 0.8)):  # pumpkins on the other side
        for i in range(8):
            a = 2 * math.pi * i / 8
            esfera("abobora", 0.17 * k, (x + 0.12 * k * math.cos(a), z + 0.12 * k * math.sin(a), 0.62 + 0.14 * k if k == 1 else 0.62), m["b4"], escala=(0.8, 0.8, 0.95), segs=12)
        tubo("abobora", [(x, z, 0.62 + 0.28 * k), (x + 0.03, z, 0.62 + 0.42 * k)], 0.025, m["folha2"], 6)

    em("barracas")
    barraca(-4.9, -7.2, 3.3, "PESCARIA", "verm", 0.22, "pescaria")
    barraca(0, -7.9, 3.6, "PAMONHA", "verde", 0.0, "milho")
    barraca(4.9, -7.2, 3.3, "DOCES", "azul", -0.22, "doces")
    barraca(-9.2, -3.6, 3.0, "BINGO", "azul", 0.95, "doces")
    barraca(9.2, -3.6, 3.0, "CALDOS", "verm", -0.95, "milho")
    for i in range(34):
        s = -1 if i % 2 else 1
        milho(s * rnd.uniform(7.2, 12.5), rnd.uniform(-9.5, -6.6), rnd.uniform(0.85, 1.15))

    em("alto")
    P_ = {"a": (-7.4, 0.9, 4.5), "b": (7.4, 0.9, 4.5), "c": (-7.2, -5.6, 4.7), "d": (7.2, -5.6, 4.7)}
    for x, z, h in P_.values():
        poste(x, z, h)
    # the mast of the saints in the middle: every string meets at it, high behind the bales
    M_ = (0, -9.0, 6.2)
    poste(*M_)
    contorno_plano("mastro", [(-0.42, 0), (0.42, 0), (0.42, 0.7), (0, 1.0), (-0.42, 0.7)], 0.07, (0, -8.92, 6.1), m["b1"], rx=math.pi / 2)
    contorno_plano("mastro", [(-0.34, 0.07), (0.34, 0.07), (0.34, 0.66), (0, 0.9), (-0.34, 0.66)], 0.08, (0, -8.9, 6.1), m["azul"], rx=math.pi / 2)
    est = [(0.2 * (1 if i % 2 == 0 else 0.42) * math.sin(math.pi * i / 5), 0.42 + 0.2 * (1 if i % 2 == 0 else 0.42) * math.cos(math.pi * i / 5)) for i in range(10)][::-1]
    contorno_plano("mastro", est, 0.09, (0, -8.88, 6.1), m["amar"], rx=math.pi / 2)
    T = lambda p, dy=0.0: (p[0], p[1], p[2] - 0.12 - dy)
    for i, k in enumerate("abcd"):
        varal(T(M_, 0.1), T(P_[k]), 0.75, desde=i * 2)
        varal(T(M_, 0.45), T(P_[k], 0.35), 0.7, "luz", 0.62)
    varal(T(P_["a"]), T(P_["c"]), 0.5, desde=1)
    varal(T(P_["b"]), T(P_["d"]), 0.5, desde=4)
    varal(T(P_["c"]), T(P_["d"]), 0.55, desde=3)
    varal(T(P_["c"], 0.7), T(P_["d"], 0.7), 0.5, desde=0)
    varal(T(P_["c"], 0.35), T(P_["d"], 0.35), 0.55, "luz", 0.6)
    varal((-3.8, -1.9, 4.35), (3.8, -1.9, 4.35), 0.45, desde=5)
    for a, b in (((-3.8, -1.9), (-7.4, 0.9)), ((3.8, -1.9), (7.4, 0.9))):
        tubo("fio", [(*a, 4.35), (*b, 4.4)], 0.009, m["creme"], 4)
    for i, (x, z, y, r) in enumerate(((-2.6, -3.6, 4.3, 0.34), (2.6, -3.6, 4.3, 0.34), (-5.2, -2.6, 3.95, 0.3), (5.2, -2.6, 3.95, 0.3), (-1.2, -6.6, 4.6, 0.3), (1.3, -6.6, 4.6, 0.3), (-6.6, -4.2, 3.9, 0.28), (6.6, -4.2, 3.9, 0.28))):
        balao(x, z, y, r, m[f"b{[0, 2, 1, 3, 4, 0, 6, 1][i]}"], m[f"b{[1, 5, 2, 5, 5, 1, 1, 0][i]}"])

    em("longe")
    malha("fundo_chao", [(-60, 40, -0.05), (60, 40, -0.05), (60, -60, -0.05), (-60, -60, -0.05)], [(0, 1, 2, 3)], m["folha2"], liso=False)
    for x, z, rx, h, c in ((-22, -34, 20, 5, "morro"), (14, -34, 24, 6.0, "morro"), (-4, -48, 34, 9, "morro2"), (36, -30, 16, 5, "morro2"), (-44, -26, 18, 6, "morro2")):
        esfera("fundo_morro", 1, (x, z, -0.5), m[c], escala=(rx, 8, h), segs=32)
    # the chapel on the hill, its window lit
    cx, cz, cy = 9.5, -32, 3.6
    caixa("capela", 3.2, 3, 2.6, (cx, cz, cy), m["branco"])
    contorno_plano("capela", [(-1.8, 0), (1.8, 0), (0, 1.5)], 3.2, (cx, cz + 1.6, cy + 2.6), m["barro"], rx=math.pi / 2)
    caixa("capela", 1.1, 1.1, 4.6, (cx - 1.9, cz + 0.6, cy), m["branco"])
    cilindro("capela", 0.95, 1.3, (cx - 1.9, cz + 0.6, cy + 4.6), m["barro"], 4, r2=0.02, rot=math.pi / 4)
    caixa("capela", 0.1, 0.1, 0.7, (cx - 1.9, cz + 0.6, cy + 5.8), m["amar"])
    caixa("capela", 0.4, 0.1, 0.1, (cx - 1.9, cz + 0.6, cy + 6.15), m["amar"])
    caixa("capela", 0.7, 0.1, 1.3, (cx + 0.3, cz + 1.55, cy), m["luz2"])
    for i in range(26):
        x = rnd.uniform(-34, 34)
        z = rnd.uniform(-24, -13)
        r = rnd.uniform(1.1, 2.1)
        cilindro("fundo_tronco", 0.18, 1.6, (x, z, 0), m["mad2"], 8)
        for k in range(3):
            esfera("fundo_copa", r * (1 - k * 0.2), (x + rnd.uniform(-0.4, 0.4), z, 1.7 + k * r * 0.55), m["folha2"], segs=12)

    em("soltos")
    # the bomb: a fat firework ball, its brass collar, a belt of coloured paper; the wick is a piece of its own
    antes = set(bpy.data.objects)
    esfera("bombona", 0.3, (0, 0, 0), m["preto"], segs=32)
    cilindro("bombona", 0.095, 0.1, (0, 0, 0.265), m["ferro"], 20, bevel=0.015)
    cilindro("bombona", 0.07, 0.02, (0, 0, 0.36), m["mad2"], 16)
    for y, c in ((-0.035, "b0"), (0.035, "b1")):
        n = 28
        r = math.sqrt(0.3**2 - y * y) + 0.004
        vs = [(q * math.cos(2 * math.pi * i / n), q * math.sin(2 * math.pi * i / n), y + d) for d, q in ((-0.034, r - 0.004), (0.034, r - 0.004)) for i in range(n)]
        malha("bombona", vs, [tuple(reversed((i, (i + 1) % n, n + (i + 1) % n, n + i))) for i in range(n)], m[c])
    origem(juntos("bomba", antes), (0, 0, 0))
    for i, o in enumerate(sorted(bpy.data.collections["soltos"].objects, key=lambda o: o.name)):
        o.location = P(-1 + i * 2.4, 14, 1.2)


def luzes():
    # the moon over the left shoulder, the fire in the ring, each string's warm pool, and each stall's bulb
    luz("SUN", (-9, 8, 14), (0, -2, 0), 1.1, "#8fb0ff", angle=math.radians(4))
    luz("POINT", (0, 2.75, 0.75), None, 420, "#ff8a3a", shadow_soft_size=0.35)
    luz("POINT", (0, 2.75, 1.7), None, 170, "#ffa04e", shadow_soft_size=0.5)
    for x, z in ((-4, -1.8), (4, -1.8), (0, -3.2), (-3.6, -5.2), (3.6, -5.2), (-6.4, -2.6), (6.4, -2.6)):
        luz("POINT", (x, z, 3.6), None, 120, "#ffc472", shadow_soft_size=0.5)
    for x, z in ((-4.9, -7.0), (0, -7.7), (4.9, -7.0), (-9.0, -3.5), (9.0, -3.5)):
        luz("POINT", (x, z + 0.1, 1.9), None, 70, "#ffcf86", shadow_soft_size=0.2)
        luz("POINT", (x * 0.92, z + 1.9, 2.9), None, 60, "#ffcf86", shadow_soft_size=0.4)
    painel((0, 11, 5), (0, -2, 1.5), 160, "#c9d4ff", 8, 4)
    luz("SUN", (6, 10, 5), (0, -30, 3), 0.7, "#8aa4ff", angle=0.3)
    painel((0, 17, 3), (0, 14, 1.2), 90, "#ffe2b8", 5, 3)
