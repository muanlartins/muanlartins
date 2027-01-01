# The batatinha's field ("como no Round 6?", Luan, 2027-01-01): a walled playground of pale sand under a painted sky, lanes
# from a start line at the back to a red finish near the camera, the crowd on a bleacher along the left wall, a great bare
# tree by the finish and, in front of it, the doll, as tall as a house. She's ours: two long braids with gold ties, a klein
# pinafore with the Σ on it. Her body and her head stay apart ("soltos"): the page turns them.
import math, os, random
from base import caixa, cilindro, esfera, malha, mat, em, marca, contorno_plano, P
import bpy
from pecas import Monte, letra, luz, painel, spot, juntos, origem, cano as tubo, sigma

GRUPOS = {"chao": 4096, "muros": 4096, "banco": 2048, "arvore": 2048, "frente": 2048, "corpo": 2048, "cabeca": 2048, "podio": 1024}
SOLTOS = ("corpo", "cabeca", "podio")
DX, DZ = 5.0, 1.7  # where she stands; modelled apart, at z = 30
CAMERAS = [("podio", (1.2, 44.5, 1.9), (0, 40, 0.5), 32), ("atras", (-1.5, -11.2, 2.6), (2, 2, 2.2), 24), ("geral", (-0.9, 12.6, 3.7), (0.35, -1, 1.35), 32), ("reverso", (-1.5, -11.2, 2.2), (1.6, 2, 2.2), 30), ("banco", (0, 2, 2), (-7, -3, 1.4), 28), ("boneca", (0, 38, 3), (0, 30, 2.5), 30), ("costas", (3, 23, 3), (0, 30, 2.5), 30), ("cima", (0, 9, 16), (0, -3, 0), 26)]
MUNDO = ((0.62, 0.78, 1.0), 0.75)
AR = (0.10, 0.10, 0.17)
EXPOR = {"chao": 1.15, "muros": 1.2, "banco": 1.3, "arvore": 1.35, "frente": 1.3, "corpo": 1.35, "cabeca": 1.35, "podio": 1.3}
PESO = [("areia", 0.5), ("parede", 0.8), ("rosto", 1.6), ("letra", 1.5), ("linha", 1.0), ("cabelo", 1.0)]
FONTE = os.path.expanduser("~/.local/share/muanlartins/podio/SG-Bold.ttf")
rnd = random.Random(6)
MS = {}


def ms():
    return dict(
        areia=mat("areia", "#e9cf9c", "cal"), terra=mat("terra", "#c9a46c", "cal"), linha=mat("linha", "#fbf7ec", "cal"), final=mat("final", "#e2383f", "cal"),
        ceu=mat("parede_ceu", "#8fc8f4", "cal"), ceu2=mat("parede_ceu2", "#b9e0fa", "cal"), nuvem=mat("nuvem", "#ffffff", "cal"),
        morro=mat("morro", "#7fbf6a", "cal"), morro2=mat("morro2", "#5da35a", "cal"), trigo=mat("trigo", "#f0c24a", "cal"), trigo2=mat("trigo2", "#dba636", "cal"),
        topo=mat("topo", "#f4f0e2", "cal"), rosa=mat("rosa", "#ff6fae", "liso"), klein=mat("klein", "#1f49d8", "tecido"), klein2=mat("klein2", "#14308f", "tecido"),
        branco=mat("branco", "#fbf9f4", "tecido"), ouro=mat("ouro", "#ffc42e", "liso"), pele=mat("pele", "#ffd9bd", "liso"), cabelo=mat("cabelo", "#3a2450", "couro", escala=14, cor2="#4d3268"),
        preto=mat("preto", "#1c1630", "liso"), verm=mat("verm", "#e2383f", "liso"), boca=mat("boca", "#b5473c", "liso"), corado=mat("corado", "#ff9f93", "liso"),
        casca=mat("casca", "#8b6a52", "couro", escala=9, cor2="#6d5040"), madeira=mat("madeira", "#c58f58", "couro", escala=6), ferro=mat("ferro", "#2f8f7a", "metal"), cinza=mat("cinza", "#c9c6bd", "cal"))


def nuvem(x, y, z, k, rot=0.0, lado=0):
    """A painted cloud, a little off the wall: lumps with a flat foot."""
    pts = []
    for cx, r in ((-0.9, 0.36), (-0.35, 0.56), (0.3, 0.68), (0.9, 0.4)):
        for i in range(9):
            a = math.pi * (1 - i / 8)
            pts.append((cx + r * math.cos(a), r * math.sin(a)))
    casco = []
    for i in range(61):  # the outline: the highest lump at each step
        u = -1.26 + 2.56 * i / 60
        v = max([0.0] + [math.sqrt(max(0, r * r - (u - c) ** 2)) for c, r in ((-0.9, 0.36), (-0.35, 0.56), (0.3, 0.68), (0.9, 0.4))])
        casco.append((u * k, v * k))
    contorno_plano("nuvem", ([(1.3 * k, -0.06 * k), (-1.26 * k, -0.06 * k)] + casco)[::-1], 0.03, (x, z, y), MS["nuvem"], rot=rot, rx=math.pi / 2)


def muro(x0, z0, x1, z1, h=4.6):
    """A stretch of wall with its painting: sky in two tones, hills, wheat at its foot."""
    L = math.hypot(x1 - x0, z1 - z0)
    dx, dz = (x1 - x0) / L, (z1 - z0) / L
    nx, nz = -dz, dx  # into the yard
    n = int(L / 0.28)
    p = lambda u, y, d: (x0 + dx * u + nx * d, z0 + dz * u + nz * d, y)
    def faixa(nome, baixo, alto, d, m):
        vs = [v for i in range(n + 1) for v in (p(L * i / n, baixo(L * i / n), d), p(L * i / n, alto(L * i / n), d))]
        f = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]
        malha(nome, vs, f, MS[m], liso=False)
    s = x0 * 1.3 + z0
    faixa("parede_a", lambda u: 0, lambda u: h, 0, "ceu")
    faixa("parede_b", lambda u: 0.9, lambda u: 2.55 + 0.1 * math.sin(u * 0.5 + s), 0.008, "ceu2")
    faixa("parede_c", lambda u: 0, lambda u: 1.55 + 0.35 * math.sin(u * 0.42 + s) + 0.16 * math.sin(u * 0.93), 0.016, "morro")
    faixa("parede_d", lambda u: 0, lambda u: 1.12 + 0.25 * math.sin(u * 0.55 + s + 2), 0.024, "morro2")
    faixa("parede_e", lambda u: 0, lambda u: 0.78 + 0.05 * math.sin(u * 2.1), 0.032, "trigo2")
    for i in range(int(L / 0.13)):  # the wheat, ear by ear
        u = 0.1 + i * 0.13 + rnd.uniform(-0.04, 0.04)
        a = rnd.uniform(0.62, 1.05)
        w = 0.05
        malha("trigo", [p(u - w * 0.5, 0, 0.045), p(u + w * 0.5, 0, 0.045), p(u + w + rnd.uniform(-0.05, 0.05), a * 0.75, 0.05), p(u + rnd.uniform(-0.06, 0.06), a, 0.05), p(u - w, a * 0.72, 0.05)], [(0, 1, 2, 3, 4)], MS["trigo"], liso=False)
    a = math.atan2(-dz, dx)
    caixa("topo", L + 0.3, 0.34, 0.16, ((x0 + x1) / 2, (z0 + z1) / 2, h), MS["topo"], bevel=0.03, rot=a)
    return p, L, a


def degraus():
    """The bleacher along the left wall: three steps of planks on green iron."""
    for k in range(3):
        y, x = 0.34 * (k + 1), -6.35 - k * 0.86
        for j in range(3):
            caixa("tabua", 0.24, 9.4, 0.06, (x - 0.26 + j * 0.26, -3.6, y - 0.06), MS["madeira"], bevel=0.012)
        for i in range(6):
            z = -8.1 + i * 1.8
            tubo("ferro", [(x, z, 0), (x, z, y - 0.07)], 0.035, MS["ferro"], 8)
            tubo("ferro", [(x - 0.36, z, y - 0.09), (x + 0.36, z, y - 0.09)], 0.03, MS["ferro"], 8)
        for i in range(8):
            marca("plateia", (x, -7.85 + i * 1.18 + (k % 2) * 0.5, y), 0.0, fila=k)


def galho(a, b, r, n, m):
    """A branch and what grows out of it."""
    meio = tuple((a[i] + b[i]) / 2 + rnd.uniform(-0.1, 0.1) * (1 if r > 0.05 else 0.6) for i in range(3))
    k = 6
    pts = [tuple((1 - t) ** 2 * a[i] + 2 * t * (1 - t) * meio[i] + t * t * b[i] for i in range(3)) for t in [j / k for j in range(k + 1)]]
    for j in range(k):
        r0, r1 = r * (1 - 0.45 * j / k), r * (1 - 0.45 * (j + 1) / k)
        tubo("casca", [pts[j], pts[j + 1]], (r0 + r1) / 2, m, 10 if r > 0.08 else 6)
        esfera("casca", r1, pts[j + 1], m, segs=8)
    if n == 0:
        return
    d = [b[i] - a[i] for i in range(3)]
    L = math.sqrt(sum(q * q for q in d))
    for _ in range(3 if n > 1 else 2):
        q = [d[i] / L + rnd.uniform(-0.75, 0.75) for i in range(3)]
        q[2] = abs(q[2]) * 0.7 + 0.15
        f = L * rnd.uniform(0.55, 0.78) / math.sqrt(sum(x * x for x in q))
        galho(pts[rnd.choice((4, 5, 6))], tuple(pts[6][i] + q[i] * f for i in range(3)), r * 0.52, n - 1, m)


def boneca():
    """At z = 30, facing +z, 4.7 tall, her feet at 0: what stays (corpo) and what turns first (cabeca)."""
    Z = 30
    m = MS
    em("corpo")
    antes = set(bpy.data.objects)
    for s in (-1, 1):
        cilindro("sapato", 0.25, 0.16, (s * 0.3, Z + 0.06, 0), m["verm"], 24, bevel=0.06)
        esfera("sapato", 0.25, (s * 0.3, Z + 0.17, 0.15), m["verm"], escala=(0.95, 0.72, 1.15), segs=20)
        cilindro("meia", 0.155, 0.62, (s * 0.3, Z, 0.16), m["branco"], 24, r2=0.165)
        cilindro("meia", 0.185, 0.09, (s * 0.3, Z, 0.72), m["branco"], 24, bevel=0.03)
        cilindro("perna", 0.15, 0.6, (s * 0.3, Z, 0.78), m["pele"], 24, r2=0.17)
    # the pinafore: a pleated skirt and its bib over a white shirt
    n, y0, y1 = 40, 1.05, 2.05
    vs = []
    for j in range(6):
        t = j / 5
        for i in range(n * 2):
            a = math.pi * i / n
            r = 0.47 + (0.96 - 0.47) * (1 - t) ** 0.85 + (0.045 * (1 - t) * (1 if i % 2 else -1))
            vs.append((r * math.sin(a), Z + r * 0.86 * math.cos(a), y0 + (y1 - y0) * t))
    N = n * 2
    malha("saia", vs, [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for j in range(5) for i in range(N)], m["klein"], liso=False)
    malha("saia_dentro", [(0.9 * math.sin(a), Z + 0.77 * math.cos(a), 1.07) for a in [2 * math.pi * i / 24 for i in range(24)]], [tuple(range(23, -1, -1))], m["klein2"], liso=False)
    esfera("camisa", 0.5, (0, Z, 2.45), m["branco"], escala=(1, 1.12, 0.82), segs=28)
    cilindro("cinto", 0.475, 0.14, (0, Z, 1.98), m["klein2"], 32, bevel=0.03)
    contorno_plano("bib", [(-0.27, 0), (0.27, 0), (0.24, 0.62), (-0.24, 0.62)], 0.07, (0, Z + 0.46, 2.06), m["klein"], rx=math.pi / 2)
    for s in (-1, 1):
        tubo("alca", [(s * 0.2, Z + 0.49, 2.6), (s * 0.23, Z + 0.4, 2.8), (s * 0.25, Z + 0.24, 2.94), (s * 0.25, Z, 3.0), (s * 0.22, Z - 0.28, 2.9), (s * 0.15, Z - 0.46, 2.5), (s * 0.08, Z - 0.45, 2.05)], 0.055, m["klein"], 10)
        esfera("botao", 0.05, (s * 0.19, Z + 0.55, 2.58), m["ouro"], segs=12)
        # arms straight down, short puffed sleeves
        esfera("manga", 0.24, (s * 0.53, Z, 2.68), m["branco"], escala=(0.95, 1.05, 0.95), segs=20)
        tubo("braco", [(s * 0.6, Z, 2.6), (s * 0.7, Z + 0.02, 2.1), (s * 0.74, Z + 0.06, 1.62)], 0.1, m["pele"], 16)
        esfera("mao", 0.13, (s * 0.75, Z + 0.07, 1.52), m["pele"], escala=(0.8, 1.15, 1), segs=16)
        contorno_plano("gola", [(0, 0), (s * 0.3, 0.02), (s * 0.34, -0.17), (s * 0.06, -0.2)][::s], 0.035, (0, Z + 0.33, 2.98), m["branco"], rx=math.pi / 2 - 0.5)
    sigma("letra", 0.34, 0.05, (0, Z + 0.54, 2.18), m["ouro"])
    cilindro("pescoco", 0.14, 0.24, (0, Z, 2.86), m["pele"], 20)
    origem(juntos("boneca_corpo", antes), (0, Z, 0))

    em("cabeca")
    antes = set(bpy.data.objects)
    y = 3.88
    esfera("rosto", 0.88, (0, Z, y), m["pele"], escala=(1, 0.93, 0.9), segs=48)
    # the hair: a cap open at the face, a straight fringe of locks
    vs, fs = [], []
    nu, nv = 48, 22
    for j in range(nv + 1):
        th = math.pi * 0.80 * j / nv
        for i in range(nu + 1):
            a = -math.pi + 2 * math.pi * i / nu
            frente = max(0.0, math.cos(a)) ** 0.7
            t = min(th, math.pi * (0.80 - 0.47 * frente))
            r = 0.97 + 0.012 * math.cos(a * 24)
            vs.append((r * math.sin(t) * math.sin(a), Z - 0.03 + r * 0.93 * math.sin(t) * math.cos(a), y + 0.03 + r * 0.97 * math.cos(t)))
    W = nu + 1
    fs = [(j * W + i, (j + 1) * W + i, (j + 1) * W + i + 1, j * W + i + 1) for j in range(nv) for i in range(nu)]
    malha("cabelo", vs, fs, m["cabelo"], espessura=0.05)
    for i in range(9):
        a = -0.78 + 1.56 * i / 8
        px, pz = 0.87 * math.sin(a), 0.82 * math.cos(a)
        esfera("cabelo", 0.135, (px, Z + pz - 0.02, y + 0.54 - 0.07 * abs(a)), m["cabelo"], escala=(1.05, 1.7, 0.5), segs=14)
    tubo("risca", [(0, Z - 0.03 + 0.985 * 0.93 * math.cos(a), y + 0.03 + 0.985 * 0.97 * math.sin(a)) for a in [0.75 + 2.3 * k / 16 for k in range(17)]], 0.013, m["pele"], 6)
    for s in (-1, 1):
        esfera("no", 0.17, (s * 0.93, Z - 0.1, y - 0.3), m["ouro"], segs=16)
        for k in range(8):  # the braid, lump over lump
            q = k / 7
            esfera("cabelo", 0.2 * (1 - 0.35 * q), (s * (1.02 + 0.1 * math.sin(q * 2.6) + 0.035 * (-1) ** k), Z - 0.1 + 0.05 * q, y - 0.5 - q * 1.35), m["cabelo"], escala=(1, 0.82, 0.9), segs=14)
        esfera("no", 0.12, (s * 1.06, Z - 0.05, y - 2.0), m["ouro"], segs=14)
        esfera("cabelo", 0.13, (s * 1.07, Z - 0.05, y - 2.2), m["cabelo"], escala=(0.9, 1.5, 0.9), segs=12)
        # the eye: white and lashes; the iris is the page's, which lights it
        esfera("olho", 0.215, (s * 0.335, Z + 0.70, y + 0.0), m["branco"], escala=(1, 1.12, 0.42), segs=28)
        tubo("cilio", [(s * (0.335 + 0.225 * math.cos(a)), Z + 0.77 - 0.06 * abs(math.cos(a)), y + 0.02 + 0.235 * math.sin(a)) for a in [0.25 + 2.5 * k / 10 for k in range(11)]], 0.026, m["preto"], 8)
        for k in range(3):
            a = 0.35 + k * 0.28
            tubo("cilio", [(s * (0.335 + 0.22 * math.cos(a)), Z + 0.75, y + 0.02 + 0.23 * math.sin(a)), (s * (0.335 + 0.31 * math.cos(a)), Z + 0.75, y + 0.02 + 0.31 * math.sin(a))], 0.018, m["preto"], 6)
        esfera("corado", 0.13, (s * 0.56, Z + 0.585, y - 0.3), m["corado"], escala=(1, 0.62, 0.3), segs=16)
        marca("olho", (s * 0.335, 0.79, y + 0.0), 0.0)
    esfera("nariz", 0.045, (0, Z + 0.795, y - 0.17), m["corado"], segs=12)
    tubo("boca", [(0.17 * math.cos(a), Z + 0.735 + 0.012 * math.sin(a), y - 0.36 - 0.065 * math.sin(a)) for a in [math.pi * k / 10 for k in range(11)]], 0.022, m["boca"], 8)
    origem(juntos("boneca_cabeca", antes), (0, Z, 3.05))


def podio():
    """Three painted boxes of planks, the first the tallest; at z = 40, x = 0. They come up at the end."""
    Z, m = 40, MS
    em("podio")
    antes = set(bpy.data.objects)
    for i, (x, h, cor) in enumerate(((0, 0.95, "klein"), (-1.32, 0.62, "verm"), (1.32, 0.4, "ouro"))):
        n = max(2, round(h / 0.2))
        for k in range(n):
            caixa("tabua", 1.24, 1.0, h / n - 0.012, (x, Z, k * h / n), m[cor], bevel=0.014)
        for s in (-1, 1):
            caixa("tabua", 0.1, 0.05, h - 0.02, (x + s * 0.52, Z + 0.52, 0), m["topo"], bevel=0.01)
        caixa("tabua", 1.3, 1.1, 0.07, (x, Z, h - 0.02), m["madeira"], bevel=0.016)
        letra("letra", str(i + 1), min(0.5, h * 0.62), 0.05, (x, Z + 0.53, h * 0.2), m["branco"], chanfro=0.01, fonte=FONTE)
        marca("degrau", (x, 0, h + 0.05), 0.0, lugar=i)
    origem(juntos("podio_campo", antes), (0, Z, 0))


def construir():
    MS.update(ms())
    m = MS
    em("chao")
    nx, nz = 90, 110
    X0, X1, ZA, ZB = -9.4, 8.4, -12.2, 9.5
    alt = lambda x, z: 0.012 * math.sin(x * 1.7 + z) * math.cos(z * 1.3 - x * 0.4)
    vs = [(X0 + (X1 - X0) * i / nx, ZB + (ZA - ZB) * j / nz, alt(X0 + (X1 - X0) * i / nx, ZB + (ZA - ZB) * j / nz)) for j in range(nz + 1) for i in range(nx + 1)]
    malha("areia", vs, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)], m["areia"])
    for z, mm, w in ((-9.0, "linha", 0.16), (2.3, "final", 0.34)):  # start, finish
        malha("linha", [(-5.6, z - w / 2, 0.02), (-5.6, z + w / 2, 0.02), (5.0 if mm == "linha" else 3.9, z + w / 2, 0.02), (5.0 if mm == "linha" else 3.9, z - w / 2, 0.02)], [(0, 1, 2, 3)], m[mm], liso=False)
    f = Monte(0.0, 1)
    for _ in range(420):  # pebbles and scuffs
        f.soma(rnd.uniform(0.02, 0.07), rnd.uniform(0.02, 0.06), 0.014, (rnd.uniform(-6, 7), rnd.uniform(-11, 7), 0.018), (0, 0, rnd.uniform(0, 3)))
    f.objeto("pedrinha", m["terra"])
    marca("largada", (0, -9.0, 0))
    marca("chegada", (0, 2.3, 0))
    marca("boneca", (DX, DZ, 0))

    em("muros")
    muro(-8.9, 9, -8.9, -11.6)
    muro(-8.9, -11.6, 7.9, -11.6)
    muro(7.9, -11.6, 7.9, 9)
    for x, y, k in ((-6.4, 3.3, 0.85), (-2.4, 3.55, 1.05), (2.2, 3.2, 0.9), (5.8, 3.6, 0.75)):
        nuvem(x, y, -11.53, k)
    for z, y, k in ((-8, 3.4, 0.9), (-3.5, 3.2, 1.1), (1.6, 3.5, 0.9)):
        nuvem(-8.83, y, z, k, rot=math.pi / 2)
        nuvem(7.83, y - 0.1, z + 0.7, k * 0.9, rot=-math.pi / 2)
    # the gate they came in by, and the sign over it
    caixa("porta", 2.6, 0.1, 2.5, (0, -11.5, 0), m["rosa"], bevel=0.03)
    for s in (-1, 1):
        caixa("porta", 0.16, 0.2, 2.7, (s * 1.38, -11.46, 0), m["topo"], bevel=0.03)
        esfera("porta", 0.07, (s * 0.16, -11.42, 1.2), m["ouro"], segs=12)
    caixa("porta", 2.92, 0.2, 0.18, (0, -11.46, 2.62), m["topo"], bevel=0.03)
    caixa("porta", 0.03, 0.03, 2.4, (0, -11.44, 0.04), m["preto"])
    for i, c in enumerate("123"):
        cilindro("placa", 0.34, 0.07, (-0.85 + i * 0.85, -11.4, 3.3), m[("klein", "ouro", "verm")[i]], 32, rx=math.pi / 2, base=False)
        letra("letra", c, 0.34, 0.05, (-0.85 + i * 0.85, -11.34, 3.13), m["branco"], chanfro=0.008, fonte=FONTE)

    # the fourth wall, for the shots from behind the runners: the page takes it away when the camera's on the other side
    em("frente")
    muro(7.9, 9, -8.9, 9)
    for x, y, k in ((-5.6, 3.4, 0.95), (-1.2, 3.2, 1.1), (3.4, 3.55, 0.85)):
        nuvem(x, y, 8.93, k, rot=math.pi)

    em("banco")
    degraus()

    em("arvore")
    tx, tz = 6.3, 0.2
    galho((tx, tz, -0.1), (tx + 0.15, tz - 0.1, 2.7), 0.36, 4, m["casca"])
    for i in range(7):
        a = 2 * math.pi * i / 7
        tubo("casca", [(tx + 0.2 * math.cos(a), tz + 0.2 * math.sin(a), 0.5), (tx + 0.42 * math.cos(a), tz + 0.42 * math.sin(a), 0.14), (tx + 0.85 * math.cos(a), tz + 0.85 * math.sin(a), -0.05)], 0.11, m["casca"], 8)
    cilindro("canteiro", 1.35, 0.16, (tx, tz, 0), m["cinza"], 40, bevel=0.04)
    cilindro("canteiro_terra", 1.18, 0.03, (tx, tz, 0.15), m["terra"], 40)

    boneca()
    podio()


def luzes():
    luz("SUN", (-6, 9, 12), (0, 0, 0), 3.6, "#fff0d2", angle=math.radians(3))
    painel((0, 8, 7.5), (0, -2, 1), 260, "#dfeaff", 9, 4)
    # the doll's own, where she's modelled
    painel((-3, 36, 6), (0, 30, 2.5), 260, "#fff3e0", 4, 4)
    painel((3.5, 25, 5), (0, 30, 3), 150, "#cfe0ff", 4, 3)
    painel((-2, 45, 5), (0, 40, 0.5), 200, "#fff3e0", 4, 4)
