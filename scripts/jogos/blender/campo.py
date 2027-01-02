# The batatinha's field: a walled playground of pale sand under a painted sky, lanes
# from a start line at the back to a red finish near the camera, the crowd on a bleacher along the left wall, a great bare
# tree by the finish and, in front of it, the cat, as tall as a house: a wind-up tin toy after the channel's own cats, grey
# tabby, black nose, a klein collar and her key at her back. Body and head stay apart ("soltos"): the page turns them.
import math, os, random
from base import caixa, cilindro, esfera, malha, mat, em, marca, contorno_plano, P
import bpy
from pecas import Monte, letra, luz, painel, spot, juntos, origem, cano as tubo

GRUPOS = {"chao": 4096, "muros": 4096, "banco": 2048, "arvore": 2048, "frente": 2048, "corpo": 2048, "cabeca": 2048, "podio": 1024}
SOLTOS = ("corpo", "cabeca", "podio")
DX, DZ = 5.0, 1.7  # where she stands; modelled apart, at z = 30
CAMERAS = [("podio", (1.2, 44.5, 1.9), (0, 40, 0.5), 32), ("atras", (-1.5, -11.2, 2.6), (2, 2, 2.2), 24), ("geral", (-0.9, 12.6, 3.7), (0.35, -1, 1.35), 32), ("reverso", (-1.5, -11.2, 2.2), (1.6, 2, 2.2), 30), ("banco", (0, 2, 2), (-7, -3, 1.4), 28), ("gata", (0, 38, 3), (0, 30, 2.5), 30), ("costas", (3, 23, 3), (0, 30, 2.5), 30), ("cima", (0, 9, 16), (0, -3, 0), 26)]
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
        pelo=mat("pelo", "#8f8a98", "couro", escala=7, cor2="#a19ba8"), listra=mat("listra", "#4a4458", "liso"),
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


def gata():
    """At z = 30, facing +z, 4.9 tall, sitting: what stays (corpo) and what turns to look (cabeca). A wind-up tin cat."""
    Z = 30
    m = MS
    em("corpo")
    antes = set(bpy.data.objects)
    # the body: a pear of tin, a white bib on it, stripes round the flanks
    perfil = [(0.02, 0.0), (1.02, 0.02), (1.2, 0.22), (1.24, 0.6), (1.13, 1.15), (0.93, 1.75), (0.72, 2.35), (0.55, 2.85), (0.4, 3.1)]
    def raio(y):
        for (r0, y0), (r1, y1) in zip(perfil[1:], perfil[2:]):
            if y0 <= y <= y1:
                return r0 + (r1 - r0) * (y - y0) / (y1 - y0)
        return perfil[-1][0]
    n = 56
    vs = [(r * math.sin(2 * math.pi * i / n), Z + r * 0.92 * math.cos(2 * math.pi * i / n), y) for r, y in perfil for i in range(n)]
    malha("pelo", vs, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(perfil) - 1) for i in range(n)], m["pelo"])
    def faixa(nome, mat_, y0, y1, a0, a1, folga=0.014, ponta=True):
        """A painted patch lying on the body, between two heights and two angles, its ends tapering."""
        q, v = 18, []
        for i in range(q + 1):
            t = i / q
            a = a0 + (a1 - a0) * t
            g = (math.sin(math.pi * t) ** 0.6 if ponta == 2 else (1 - t) ** 0.6) if ponta else 1
            c, h = (y0 + y1) / 2, (y1 - y0) / 2 * g
            for y in (c - h, c, c + h):
                r = raio(y) + folga
                v.append((r * math.sin(a), Z + r * 0.92 * math.cos(a), y))
        f = [(3 * i + k, 3 * i + 3 + k, 3 * i + 4 + k, 3 * i + 1 + k) for i in range(q) for k in (0, 1)]
        malha(nome, v, f if a1 > a0 else [x[::-1] for x in f], m[mat_])
    vs = []
    for j in range(15):
        y = 0.62 + 2.3 * j / 14
        larg = 0.62 * math.sin(math.pi * (0.12 + 0.8 * j / 14)) ** 0.7
        for i in range(13):
            a = larg * (i / 6 - 1)
            r = raio(y) + 0.018
            vs.append((r * math.sin(a), Z + r * 0.92 * math.cos(a), y))
    malha("bib", vs, [(j * 13 + i, j * 13 + i + 1, (j + 1) * 13 + i + 1, (j + 1) * 13 + i) for j in range(14) for i in range(12)], m["branco"])
    for s in (-1, 1):
        for y in (0.95, 1.42, 1.9, 2.36):
            faixa("listra", "listra", y - 0.11, y + 0.11, s * math.pi * 0.98, s * 0.95)
        # hind feet and the two front legs, straight down in front of her, socks on
        esfera("pata", 0.4, (s * 0.86, Z + 0.72, 0.24), m["branco"], escala=(0.82, 0.62, 1.3), segs=24)
        tubo("perna", [(s * 0.34, Z + 0.62, 1.9), (s * 0.36, Z + 0.95, 1.2), (s * 0.36, Z + 1.06, 0.3)], 0.21, m["pelo"], 20)
        cilindro("meia", 0.235, 0.42, (s * 0.36, Z + 1.06, 0.1), m["branco"], 24, bevel=0.05)
        esfera("pata", 0.3, (s * 0.36, Z + 1.16, 0.17), m["branco"], escala=(0.95, 0.62, 1.2), segs=24)
        for k in (-1, 1):
            tubo("dedo", [(s * 0.36 + k * 0.1, Z + 1.49, 0.24), (s * 0.36 + k * 0.1, Z + 1.515, 0.1)], 0.016, m["listra"], 6)
        for y in (0.78, 1.1):
            tubo("listra", [(s * 0.36 + 0.222 * math.sin(a), Z + 1.06 - (y - 0.3) * 0.12 + 0.222 * math.cos(a), y) for a in [-1.3 + 2.6 * k / 10 for k in range(11)]], 0.03, m["listra"], 6)
    # the tail round her side, its tip white
    cauda = [(-0.5 - 0.95 * math.sin(a), Z - 0.15 - 0.95 * math.cos(a), 0.2 + 0.02 * k) for k, a in enumerate([-0.5 + 2.9 * i / 18 for i in range(19)])]
    tubo("rabo", cauda[:16], 0.19, m["pelo"], 18)
    tubo("rabo_ponta", cauda[15:], 0.19, m["branco"], 18)
    esfera("rabo_ponta", 0.19, cauda[-1], m["branco"], segs=18)
    # collar and bell; the key at her back
    cilindro("coleira", 0.6, 0.2, (0, Z, 2.72), m["klein"], 40, bevel=0.05)
    esfera("guizo", 0.2, (0, Z + 0.66, 2.62), m["ouro"], segs=24)
    tubo("guizo", [(-0.13, Z + 0.83, 2.58), (0.13, Z + 0.83, 2.58)], 0.02, m["preto"], 6)
    tubo("corda", [(0, Z - 0.75, 1.75), (0, Z - 1.35, 1.75)], 0.09, m["ouro"], 16)
    for s in (-1, 1):
        tubo("corda", [(s * (0.34 + 0.27 * math.cos(a)), Z - 1.42, 1.75 + 0.27 * math.sin(a)) for a in [2 * math.pi * k / 20 for k in range(21)]], 0.075, m["ouro"], 12)
    origem(juntos("gata_corpo", antes), (0, Z, 0))

    em("cabeca")
    antes = set(bpy.data.objects)
    y = 3.88
    esfera("rosto", 0.94, (0, Z, y), m["pelo"], escala=(1.1, 0.88, 0.88), segs=56)
    for s in (-1, 1):
        # ears: a cone each, leaning out, pink inside
        contorno = lambda k, z, nome, cor, esp: contorno_plano(nome, [(-0.4 * k, 0), (0.4 * k, 0), (0.33 * k, 0.3 * k), (0.07 * k, 0.8 * k), (-0.07 * k, 0.8 * k), (-0.33 * k, 0.3 * k)], esp, (s * (0.62 + 0.02 * k), Z + z, y + 0.48), m[cor], rx=math.pi / 2)
        contorno(1.0, 0.1, "orelha", "pelo", 0.2)
        contorno(0.62, 0.13, "orelha_dentro", "rosa", 0.2)
        # the eye: white; the iris is the page's, which lights it
        esfera("olho", 0.235, (s * 0.335, Z + 0.69, y), m["branco"], escala=(1, 1.08, 0.42), segs=28)
        tubo("palpebra", [(s * (0.335 + 0.25 * math.cos(a)), Z + 0.76 - 0.06 * abs(math.cos(a)), y + 0.02 + 0.25 * math.sin(a)) for a in [0.05 + 2.7 * k / 12 for k in range(13)]], 0.03, m["preto"], 8)
        esfera("bochecha", 0.27, (s * 0.19, Z + 0.72, y - 0.38), m["branco"], escala=(1.05, 0.8, 0.62), segs=24)
        for k in (-1, 0, 1):
            tubo("bigode", [(s * 0.36, Z + 0.84, y - 0.36 + 0.05 * k), (s * 0.8, Z + 0.86, y - 0.33 + 0.12 * k), (s * 1.22, Z + 0.72, y - 0.36 + 0.2 * k)], 0.014, m["branco"], 6)
        for k in range(2):  # stripes on the cheek
            a0 = 1.05 + 0.02 * k
            tubo("listra", [(s * 1.045 * math.sin(a) * math.cos(h), Z + 0.84 * math.cos(a) * math.cos(h), y + 0.84 * math.sin(h)) for a, h in [(a0 + 0.7 * q / 8, -0.1 - 0.3 * k + 0.1 * q / 8) for q in range(9)]], 0.045, m["listra"], 8)
    for x, L in ((-0.24, 0.5), (0, 0.72), (0.24, 0.5)):  # and on the brow
        tubo("listra", [(x * (1 + 0.25 * q / 8), Z + 0.84 * math.sqrt(max(0, 1 - (x / 1.03) ** 2)) * math.cos(h), y + 0.84 * math.sin(h)) for q, h in [(q, 0.62 + L * q / 8) for q in range(9)]], 0.05, m["listra"], 8)
    esfera("nariz", 0.1, (0, Z + 0.9, y - 0.23), m["preto"], escala=(1.25, 0.8, 0.7), segs=18)
    for s in (-1, 1):
        tubo("boca", [(s * (0.13 - 0.13 * math.cos(a)), Z + 0.9 - 0.02 * math.sin(a), y - 0.34 - 0.1 * math.sin(a)) for a in [math.pi * k / 10 for k in range(11)]], 0.02, m["preto"], 8)
    origem(juntos("gata_cabeca", antes), (0, Z, 3.05))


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
    marca("gata", (DX, DZ, 0))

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
    caixa("porta", 2.6, 0.1, 2.5, (0, -11.5, 0), m["klein"], bevel=0.03)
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

    gata()
    podio()


def luzes():
    luz("SUN", (-6, 9, 12), (0, 0, 0), 3.6, "#fff0d2", angle=math.radians(3))
    painel((0, 8, 7.5), (0, -2, 1), 260, "#dfeaff", 9, 4)
    # the doll's own, where she's modelled
    painel((-3, 36, 6), (0, 30, 2.5), 260, "#fff3e0", 4, 4)
    painel((3.5, 25, 5), (0, 30, 3), 150, "#cfe0ff", 4, 3)
    painel((-2, 45, 5), (0, 40, 0.5), 200, "#fff3e0", 4, 4)
