# The Mirante: the island of whoever reached Diamante (mundo/ilhas.md), high over the square. A spring under a great
# crystal, its stream falling off the edge towards everybody below, five bigger houses round it and a lookout.
#   blender -b --factory-startup --python scripts/mundo/blender/mirante.py -- <out.glb> [--rapido]
# Its own middle is the origin; +z looks down at the square. Where it floats: MIRANTE in trem.py and bancada/ilha.html.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from terra import *
from trem import estacao, EST_MIRANTE

args = sys.argv[sys.argv.index("--") + 1:]
SAIDA, RAPIDO = os.path.abspath(args[0]), "--rapido" in args
limpar()
em("ilha")
R = random.Random(33)
_cx, _torno = cx, torno
def picado(o, passo=0.5):
    """More vertices along a big piece: the occlusion is kept per vertex, and a wall with one at each end, inside something, goes all dark."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    for eixo in range(3):
        for _ in range(4):
            e = [a for a in bm.edges if abs((a.verts[0].co - a.verts[1].co)[eixo]) > passo * 1.5]
            if not e: break
            bmesh.ops.subdivide_edges(bm, edges=e, cuts=1, use_grid_fill=True)
    bm.to_mesh(o.data); bm.free(); return o
def cx(w, d, h, *a, **k): o = _cx(w, d, h, *a, **k); return picado(o) if h > 1.1 and min(w, d) > 0.45 else o
def torno(perfil, *a, **k): o = _torno(perfil, *a, **k); return picado(o) if len(perfil) == 2 and perfil[0][0] == perfil[1][0] and perfil[1][1] - perfil[0][1] > 1 else o
liso = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(max(0.0, min(1.0, (v - a) / (b - a))))

def borda(a):
    c, s = math.cos(a), math.sin(a)
    r = (abs(s / 27.0) ** 2.5 + abs(c / 21.5) ** 2.5) ** (-1 / 2.5)
    return r * (1 + 0.02 * math.sin(a * 5 + 0.9) + 0.016 * math.sin(a * 9 + 2.2))
LAGO = (1.5, -0.4, 5.6, 3.7) # the spring: its middle and its two radii
RIO = curva([(2.6, 2.6), (3.6, 5.2), (3.0, 8.2), (3.9, 11.6), (5.4, 15.2), (5.6, 19.0), (5.8, 22.5)], 8) # the stream's middle, x and z
MORRO = (-12.0, 11.8) # the lookout's knoll
def do_rio(x, z): return min(math.hypot(x - a, z - b) for a, b in RIO)
def do_lago(x, z): return math.hypot((x - LAGO[0]) / LAGO[2], (z - LAGO[1]) / LAGO[3])
def relevo(x, z):
    a = math.atan2(x, z); q = math.hypot(x, z) / borda(a)
    h = liso(13, 18, math.hypot(x * 0.8, z * 1.1)) * (0.5 + 0.5 * math.sin(x * 0.31 + 1.4)) * 0.45
    h *= liso(0.8, 1.5, math.hypot((x - EST_MIRANTE[0]) / 5.5, (z - EST_MIRANTE[1]) / 7.5)) # level where the train stops
    h *= liso(2.0, 4.2, math.hypot(x + 3.4, z - 15.4)) # the ring of wind's
    h += 1.05 * (1 - liso(3.1, 6.6, math.hypot(x - MORRO[0], z - MORRO[1])))
    agua = max(1 - liso(0.9, 1.12, do_lago(x, z)), 1 - liso(0.75, 1.35, do_rio(x, z)))
    h = h * (1 - agua) - 0.55 * agua
    return h - max(0.0, q - 0.93) ** 2 * 170
terreno(borda, relevo, 20.0)
recolher()

# ---------------------------------------------------------------- the water
def fita(nome, pts, largura, cor, alt, esp=0.0, fechada=False):
    """A band along `pts` ((x, z)…): `largura` and `alt` are numbers or f(i); `esp`, how deep its sides go."""
    n = len(pts); L = largura if callable(largura) else lambda i: largura
    vs, fs = [], []
    for i in range(n):
        a, b = (pts[i - 1], pts[(i + 1) % n]) if fechada else (pts[max(0, i - 1)], pts[min(n - 1, i + 1)])
        d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; nx, nz = (b[1] - a[1]) / d, -(b[0] - a[0]) / d
        for s in (-1, 1):
            x, z = pts[i][0] + nx * s * L(i) / 2, pts[i][1] + nz * s * L(i) / 2
            y = alt(x, z, i) if callable(alt) else alt
            vs.append((x, z, y))
            if esp: vs.append((x, z, y - esp))
    k = 4 if esp else 2
    for i in range(n if fechada else n - 1):
        a, b = i * k, ((i + 1) % n) * k
        if esp: fs += [(a, a + 2, b + 2, b), (a + 1, a, b, b + 1), (a + 2, a + 3, b + 3, b + 2)]
        else: fs.append((b, b + 1, a + 1, a))
    o = malha(nome, vs, fs, M(cor)); suave(o, not esp); o["aberto"] = 0 if esp else 1; return o
def agua():
    vs = [(LAGO[0], LAGO[1], -0.13)]
    for i in range(64):
        a = TAU * i / 64; vs.append((LAGO[0] + math.sin(a) * LAGO[2] * 1.06, LAGO[1] + math.cos(a) * LAGO[3] * 1.06, -0.13))
    malha("lago", vs, [(0, 1 + i, 1 + (i + 1) % 64) for i in range(64)], M("agua"))["aberto"] = 1 # a sheet: its faces stay as given
    beira = [(x, z, -0.135) for x, z in RIO if math.hypot(x, z) < borda(math.atan2(x, z)) * 0.985]
    x0, z0, _ = beira[-1]
    # over the edge, and down: thrown out a little, wider and thinner as it goes
    queda = [(x0 + 0.05 * t, z0 + 0.5 * t ** 0.8 + 0.25 * t, -0.135 - 0.34 * t ** 1.9) for t in [k * 0.4 for k in range(1, 21)]]
    pts = beira + queda; m = len(beira)
    fita("rio", [(x, z) for x, z, _ in pts], lambda i: 2.15 if i < m else 2.15 + (i - m) * 0.1, "agua", lambda x, z, i: pts[i][2])
    for s, k, w in ((-1, 0.8, 0.07), (1, 0.75, 0.08), (-1, 0.45, 0.05), (1, 0.4, 0.06)): # the strands beside it
        fio([(x + s * (1.0 + 0.055 * i) * (1.25 if k > 0.6 else 0.7), z + (0.22 if k < 0.6 else 0.05), y - 0.1) for i, (x, z, y) in enumerate(queda[: int(20 * (k + 0.2))])], w, "branco|nada", 6)
    Q = random.Random(4)
    for i in range(7): bola(Q.uniform(0.2, 0.34), (x0 + (i - 3) * 0.36, z0 + 0.35 + Q.uniform(-.1, .15), -0.22), "branco|nada", (1, 0.5, 0.8), 10)
    x, z, y = queda[-1] # where it turns to mist
    return x, z, y
NEVOA = agua(); recolher()
grupo(lambda: fofo([(-2.2, 0.2, 0, 1.3), (-0.8, 0.5, 0.5, 1.6), (0.9, 0.2, 0.3, 1.7), (2.3, 0, -0.1, 1.2), (0.2, 1.0, -0.5, 1.4)], "nuvem", 0.3, 4), (NEVOA[0], NEVOA[1], NEVOA[2] + 0.2))
def margens():
    """Round stones along the water."""
    Q = random.Random(9)
    def pedra(x, z):
        k = Q.uniform(0.2, 0.42); bola(k, (x, z, relevo(x, z) + k * 0.12), Q.choice(["creme2", "branco", "creme", "rocha2"]) + "|pedra", (1.15, 0.72, 1.0), 10)
    for i in range(58):
        a = TAU * i / 58; x, z = LAGO[0] + math.sin(a) * LAGO[2] * 1.13, LAGO[1] + math.cos(a) * LAGO[3] * 1.15
        if do_rio(x, z) > 1.25: pedra(x + Q.uniform(-.08, .08), z + Q.uniform(-.08, .08))
    for i in range(2, len(RIO) - 1):
        (a, b), (c, d) = RIO[i - 1], RIO[i + 1]; n = math.hypot(c - a, d - b); nx, nz = (d - b) / n, -(c - a) / n
        for s in (-1, 1):
            x, z = RIO[i][0] + nx * s * 1.3, RIO[i][1] + nz * s * 1.3
            if do_lago(x, z) > 1.1 and math.hypot(x, z) < borda(math.atan2(x, z)) * 0.99: pedra(x, z)
margens(); recolher()
def cristal():
    """The Diamante of whoever lives here: cut like the menu's, over three stones in the spring."""
    n = 8; anel = lambda r, y, g=0.0: [(math.sin(TAU * (i + g) / n) * r, math.cos(TAU * (i + g) / n) * r, y) for i in range(n)]
    vs = [(0, 0, 0.55)] + anel(1.02, 2.5) + anel(1.02, 2.75) + anel(0.62, 3.35, 0.5) + [(0, 0, 3.42)]
    fs = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)]
    for i in range(n):
        j = (i + 1) % n
        fs += [(1 + i, 1 + j, 9 + j, 9 + i), (9 + i, 9 + j, 17 + i), (17 + i, 9 + j, 17 + j), (17 + i, 17 + j, 25)]
    suave(malha("cristal", vs, fs, M("sigma")), False)
    for g, r, h in ((20, 1.0, 1.0), (150, 1.15, 0.8), (265, 1.05, 1.15)):
        x, z, _ = polar(r, math.radians(g)); torno(curva([(0.55, -0.7), (0.5, -0.2), (0.3, h * 0.4), (0.06, h)], 4), (x, z, 0), "rocha2|pedra", 9)
    for g, r, y, k in ((60, 1.9, 1.7, 0.2), (190, 1.75, 2.9, 0.16), (310, 1.95, 2.3, 0.22)):
        x, z, _ = polar(r, math.radians(g)); o = bola(k, (x, z, y), "magia2", (0.6, 1.5, 0.6), 4); suave(o, False)
    marca("luz", (0, 0, 2.2), tipo="magia", cor="#6f9bff", raio=8.5)
grupo(cristal, (LAGO[0], LAGO[1], 0.0))
def vitorias():
    Q = random.Random(12)
    for i in range(16):
        a = Q.random() * TAU; r = Q.uniform(0.42, 0.86); x, z = LAGO[0] + math.sin(a) * LAGO[2] * r, LAGO[1] + math.cos(a) * LAGO[3] * r
        if math.hypot(x - LAGO[0], z - LAGO[1]) < 2.1: continue
        k = Q.uniform(0.2, 0.36); cil(k, 0.035, (x, z, -0.125), "folha2|nada", bevel=0.012, verts=16)
        if i % 3 == 0: bola(k * 0.36, (x, z, -0.05), Q.choice(["flor2|nada", "branco|nada"]), (1, 0.7, 1), 8)
vitorias(); recolher()

# ---------------------------------------------------------------- the way round the spring
ANEL = [(1.2 + math.sin(TAU * i / 120) * 11.3, 0.2 + math.cos(TAU * i / 120) * 8.0) for i in range(120)]
chao_de = lambda x, z: max(relevo(x, z), 0.0)
OCUPADO, RETOS, BLOQUEIO = [], [], []
def calcar(pts, larg, semente, fechada=False):
    """Flagstones along a way: a sunken bed and two or three uneven stones across."""
    Q = random.Random(semente)
    d = [0.0]
    for a, b in zip(pts, pts[1:] + ([pts[0]] if fechada else [])): d.append(d[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    P_ = pts + ([pts[0]] if fechada else [])
    fita("leito", pts, larg + 0.3, "creme2|pedra", lambda x, z, i: chao_de(x, z) + 0.035, 0.3, fechada)
    n = max(2, round(larg / 0.95)); m = round(d[-1] / 0.8); j = 0
    for k in range(m):
        t = (k + 0.5) / m * d[-1]
        while d[j + 1] < t: j += 1
        f = (t - d[j]) / (d[j + 1] - d[j]); (ax, az), (bx, bz) = P_[j], P_[j + 1]
        x, z = ax + (bx - ax) * f, az + (bz - az) * f; g = math.atan2(bx - ax, bz - az); nx, nz = math.cos(g), -math.sin(g)
        BLOQUEIO.append((x, z, larg / 2 + 0.12))
        if do_rio(x, z) < 1.75 and z > 4: continue # the bridge's
        desvio = 0.25 if k % 2 else -0.25
        for i in range(n):
            o = (i - (n - 1) / 2) * larg / n + desvio * 0.25 * (larg / n)
            X, Z = x + nx * o, z + nz * o
            cx(larg / n - 0.07, 0.8 * (11.3 / 11.3) - 0.07, 0.1, (X, Z, chao_de(X, Z) + 0.0), Q.choice(["creme", "creme2", "branco", "creme", "manteiga"]) + "|pedra", 0.04, rot=g + Q.uniform(-.03, .03), segs=2)
calcar(ANEL, 2.9, 1, True); recolher()
def ponte():
    """The little bridge where the way crosses the stream: along x."""
    n = 15
    f = lambda t: 0.1 + 0.34 * math.sin(math.pi * t)
    for i in range(n):
        t = i / (n - 1); cx(0.3, 3.0, 0.1, (-2.1 + 4.2 * t, 0, f(t) - 0.03), ("madeira", "madeira2", "madeira")[i % 3] + "|madeira", 0.03, segs=2)
    for s in (-1, 1):
        fio([(-2.1 + 4.2 * t, s * 1.5, f(t) + 0.72) for t in [k / 14 for k in range(15)]], 0.06, "coral", 8)
        for t in (0.0, 0.25, 0.5, 0.75, 1.0):
            x = -2.1 + 4.2 * t; fio([(x, s * 1.5, f(t) - 0.35), (x, s * 1.5, f(t) + 0.74)], 0.06, "coral"); bola(0.09, (x, s * 1.5, f(t) + 0.8), "dourado", segs=10)
i_p = min(range(len(RIO)), key=lambda i: min(math.hypot(RIO[i][0] - a, RIO[i][1] - b) for a, b in ANEL))
PX, PZ = RIO[i_p]; grupo(ponte, (PX, PZ, 0.0), 0.0)
calcar([(EST_MIRANTE[0] + 2.4 + k * 0.6, EST_MIRANTE[1] + 0.06 * math.sin(k)) for k in range(20) if EST_MIRANTE[0] + 2.4 + k * 0.6 < -11.6], 2.0, 2)
calcar([(-7.2 - 2.6 * t, 7.1 + 2.6 * t) for t in [k / 8 for k in range(9)]], 1.7, 3); recolher()

# ---------------------------------------------------------------- the lookout
def belvedere():
    torno(curva([(3.05, -1.1), (3.05, 0.02), (2.95, 0.1)], 3) + [(0, 0.1)], (0, 0, 0), "creme2|pedra", 56)
    torno([(2.3, 0.1), (2.3, 0.13), (0, 0.13)], (0, 0, 0), "branco|pedra", 48)
    for i in range(8):
        a = TAU * (i + 0.5) / 8; x, z, _ = polar(2.55, a)
        torno(curva([(0.24, 0.1), (0.15, 0.3), (0.12, 2.2), (0.24, 2.65)]), (x, z, 0), "branco", 18); bola(0.1, (x, z, 1.9), "dourado", segs=10)
        if i not in (3, 4): # the rail, open on the side of the way in (the north)
            b = TAU * (i + 1.5) / 8; c = [polar(2.55, a + (b - a) * k / 6)[:2] for k in range(7)]
            if i != 2:
                for h in (0.42, 0.95): fio([(*p, h) for p in c], 0.05, "branco", 8)
                for p in c[1:-1]: fio([(*p, 0.1), (*p, 0.95)], 0.03, "branco", 6)
    torno(curva([(2.85, 2.6), (2.95, 2.72), (2.85, 2.86), (2.6, 2.86)], 3), (0, 0, 0), "branco", 48)
    telhado_redondo(curva([(3.2, 0.0), (2.75, 0.55), (1.7, 1.35), (0.7, 1.95), (0.25, 2.7), (0.05, 3.2)]), 2.84, "telha2", telha=0.38, semente=70)
    fio([(0, 0, 6.0), (0, 0, 6.5)], 0.035, "navy"); bola(0.14, (0, 0, 6.55), "dourado", segs=14)
    torno(curva([(0.04, 0.3), (0.16, 0.22), (0.19, 0.0), (0.06, -0.1)], 3), (0, 0, 2.35), "lampada", 14); marca("luz", (0, 0, 2.2), tipo="luz", cor="#ffcf86", raio=5.5)
    def luneta(): # a brass telescope at the rail
        torno(curva([(0.26, 0), (0.1, 0.1), (0.07, 0.85), (0.1, 0.95)], 3), (0, 0, 0.1), "navy", 14)
        fio([(0, -0.42, 1.02), (0, 0.5, 1.2)], 0.11, "dourado", 14); fio([(0, 0.44, 1.19), (0, 0.66, 1.233)], 0.15, "navy", 14); bola(0.07, (0, -0.44, 1.0), "navy", segs=10)
    grupo(luneta, (0.95, 1.75, 0), 0.35)
    grupo(banco, (-0.75, 1.2, 0.13), math.pi) # its back to the view would be a waste: turned in, for talking
from fachadas import anel_de_vento
grupo(anel_de_vento, (-3.4, 15.4, 0)); OCUPADO.append((-3.4, 15.4, 2.1)); OCUPADO.append((-3.4, 13.0, 1.3))
grupo(belvedere, (*MORRO, 1.05)); OCUPADO.append((*MORRO, 3.4))

# ---------------------------------------------------------------- the houses
ESTRELA = lambda x, z, y, k: [suave(o, False) for o in [contorno_plano("estrela", [(math.sin(TAU * i / 10) * k * (1 if i % 2 == 0 else 0.45), math.cos(TAU * i / 10) * k * (1 if i % 2 == 0 else 0.45)) for i in reversed(range(10))], 0.05, (0, 0, 0), M("dourado"))]]
def solar(parede, telha, porta_, venez, semente):
    """A manor: two floors between two towers, a balcony over the door."""
    def f():
        w, d, h = 4.6, 3.4, 3.2
        cx(w + 0.3, d + 0.2, 0.45, (0, 0, -0.1), "creme2|pedra", 0.05, segs=2)
        cx(w, d, h, (0, 0, 0.3), parede + "|tabua", 0.06, segs=2)
        grupo(lambda: telhado_aguas(d + 0.9, w + 1.0, 1.9, h + 0.15, telha, semente=semente, parede=(parede + "|tabua", (-w / 2, w / 2 - 0.02), d)), (0, 0, 0), math.pi / 2)
        cx(1.9, 0.5, h + 0.2, (0, d / 2 + 0.1, 0.3), parede + "|tabua", 0.06, segs=2)
        grupo(lambda: telhado_aguas(2.5, 2.6, 1.45, h + 0.35, telha, semente=semente + 3, parede=(parede + "|tabua", (1.12,), 1.9)), (0, d / 2 - 0.78, 0))
        janela(0, d / 2 + 0.42, h + 1.05, 0.28)
        for s in (-1, 1): # the towers
            X, Z, r = s * (w / 2 + 0.35), 0.75, 1.08
            torno(curva([(r + 0.12, -0.1), (r + 0.12, 0.35), (r, 0.4)], 3), (X, Z, 0), "creme2|pedra", 36)
            torno([(r, 0.3), (r, 4.5)], (X, Z, 0), parede + "|reboco", 36)
            for y in (2.15, 4.3): torno(curva([(r, 0), (r + 0.1, 0.06), (r + 0.1, 0.17), (r, 0.23)], 3), (X, Z, y), "branco", 36)
            telhado_redondo(curva([(r + 0.4, 0), (r + 0.12, 0.36), (0.6, 1.45), (0.2, 2.4), (0.03, 3.1)]), 4.5, telha, pos=(X, Z), semente=semente + 7 + s)
            fio([(X, Z, 7.4), (X, Z, 8.0)], 0.03, "navy"); bola(0.11, (X, Z, 8.05), "dourado", segs=12)
            fio([(X, Z, 7.72), (X + 0.5, Z, 7.66)], 0.07, porta_ + "|nada", 6)
            for a in (-0.55 * s, 0.35 * s):
                for y in (1.05, 2.95):
                    px, pz, _ = polar(r - 0.02, a); grupo(lambda: vidraca(0, 0, 0, 0.48, 0.85, luz=(y < 2 and a * s > 0)), (X + px, Z + pz, y), a)
        porta(0, d / 2 + 0.33, 1.05, 1.6, porta_); grupo(lambda: None, (0, 0, 0))
        for i in range(2): cx(1.7, 0.4, 0.15 * (2 - i), (0, d / 2 + 0.75 + i * 0.34, -0.03), "creme2|pedra", 0.04, segs=2)
        cx(1.9, 0.75, 0.12, (0, d / 2 + 0.65, 2.05), "branco", 0.04, segs=2) # the balcony
        for x in (-0.85, 0.85): fio([(x, d / 2 + 0.35, 1.55), (x, d / 2 + 0.92, 2.02)], 0.05, "branco")
        for h_ in (2.3, 2.66): fio([(-0.88, d / 2 + 0.4, h_), (-0.88, d / 2 + 0.96, h_), (0.88, d / 2 + 0.96, h_), (0.88, d / 2 + 0.4, h_)], 0.04, "branco", 8)
        for i in range(9): fio([(-0.88 + i * 0.22, d / 2 + 0.96, 2.15), (-0.88 + i * 0.22, d / 2 + 0.96, 2.66)], 0.022, "branco", 6)
        vidraca(0, d / 2 + 0.36, 2.3, 0.7, 0.95)
        marca("luz", (0, d / 2 + 1.1, 1.8), tipo="luz", cor="#ffcf86", raio=3.6)
        for s in (-1, 1): vidraca(s * 1.32, d / 2, 0.95, 0.42, 1.0, folhas_=None, florida=True)
        chamine(1.5, -0.9, h + 0.7, 1.7)
    return f
def observatorio(parede, domo, porta_, semente):
    """A drum with a dome that opens to the stars, and a wing to live in."""
    def f():
        r = 2.15
        torno(curva([(r + 0.16, -0.1), (r + 0.16, 0.34), (r, 0.4)], 3), (-0.9, 0, 0), "creme2|pedra", 48)
        torno([(r, 0.3), (r, 3.5)], (-0.9, 0, 0), parede + "|reboco", 48)
        for y in (1.95, 3.4): torno(curva([(r, 0), (r + 0.13, 0.07), (r + 0.13, 0.2), (r, 0.27)], 3), (-0.9, 0, y), "branco", 48)
        o = torno([(r + 0.06, 0)] + [(math.cos(t) * (r + 0.06), math.sin(t) * (r + 0.06) * 1.02) for t in [math.pi / 2 * k / 12 for k in range(1, 12)]] + [(0, (r + 0.06) * 1.02)], (-0.9, 0, 3.62), domo, 48)
        for i in range(8): # its golden ribs
            a = TAU * (i + 0.5) / 8; fio([(-0.9 + math.sin(a) * math.cos(t) * (r + 0.07), math.cos(a) * math.cos(t) * (r + 0.07), 3.62 + math.sin(t) * (r + 0.07) * 1.02) for t in [math.pi / 2 * k / 12 for k in range(12)]], 0.035, "dourado", 6)
        Q = random.Random(semente)
        for i in range(16): # stars on the dome
            a, t = Q.random() * TAU, Q.uniform(0.15, 1.2); bola(Q.uniform(0.04, 0.085), (-0.9 + math.sin(a) * math.cos(t) * (r + 0.08), math.cos(a) * math.cos(t) * (r + 0.08), 3.62 + math.sin(t) * (r + 0.08) * 1.02), "lampada", segs=6)
        fio([(-0.9, 0.9, 5.1), (-0.9 + 0.5, 2.5, 6.15)], 0.3, "dourado", 18); fio([(-0.9 + 0.44, 2.32, 6.03), (-0.9 + 0.6, 2.82, 6.36)], 0.38, "navy", 18) # the telescope
        fio([(-0.9 + 0.61, 2.86, 6.385), (-0.9 + 0.615, 2.875, 6.395)], 0.3, "janela", 18)
        bola(0.5, (-0.9 + 0.02, 1.0, 5.12), "navy", segs=16)
        for a in (-0.75, 0.0, 0.75):
            px, pz, _ = polar(r - 0.02, a)
            grupo(lambda: vidraca(0, 0, 0, 0.55, 0.9, luz=(a == 0)), (-0.9 + px, pz, 2.4), a)
            if a != 0: grupo(lambda: vidraca(0, 0, 0, 0.55, 0.95, florida=True, luz=(a < 0)), (-0.9 + px, pz, 1.0), a)
        porta(-0.9, r - 0.04, 1.0, 1.5, porta_)
        for i in range(2): cx(1.6, 0.4, 0.15 * (2 - i), (-0.9, r + 0.5 + i * 0.34, -0.03), "creme2|pedra", 0.04, segs=2)
        marca("luz", (-0.9, r + 0.8, 1.9), tipo="luz", cor="#ffcf86", raio=3.4)
        w, d, h = 3.0, 2.7, 2.1 # the wing
        cx(w + 0.14, d + 0.14, 0.42, (2.1, -0.2, -0.1), "creme2|pedra", 0.04, segs=2); cx(w, d, h, (2.1, -0.2, 0.3), parede + "|tabua", 0.06, segs=2)
        grupo(lambda: telhado_aguas(d + 0.9, w + 0.7, 1.45, h + 0.1, "telha2", semente=semente, parede=(parede + "|tabua", (-w / 2, w / 2 - 0.02), d)), (2.1, -0.2, 0), math.pi / 2)
        vidraca(2.4, d / 2 - 0.2, 1.0, 1.15, 0.95, folhas_=porta_, florida=True)
        chamine(2.9, -0.8, h + 0.55, 1.4)
    return f
def pagode(parede, telha, porta_, semente):
    """Three roofs one over the other, their corners lifted, lanterns under the eaves."""
    def f():
        cx(5.6, 4.8, 0.5, (0, 0, -0.15), "creme2|pedra", 0.1, segs=3)
        for i, (w, h, y) in enumerate(((4.1, 2.1, 0.3), (3.0, 1.45, 3.05), (1.95, 1.15, 5.05))):
            d = w * 0.86
            cx(w, d, h + 0.5, (0, 0, y), parede + "|reboco", 0.08, segs=3)
            for sx in (-1, 1):
                for sz in (-1, 1): cil(0.1, h + 0.3, (sx * (w / 2 - 0.02), sz * (d / 2 - 0.02), y), "madeira2", bevel=0.02, verts=12)
            cx(w + 0.14, d + 0.14, 0.12, (0, 0, y + h * 0.94), "madeira2|madeira", 0.03, segs=2)
            r = w * 0.5 + 0.62
            telhado_redondo(curva([(r, 0.12), (r * 0.93, 0.1), (r * 0.8, 0.28), (w * 0.38, 0.75), (w * 0.3, 0.95)] if i < 2 else [(r, 0.12), (r * 0.92, 0.1), (r * 0.78, 0.3), (r * 0.42, 1.0), (0.14, 1.9)]), y + h, telha, 0.85, telha=0.32, semente=semente + i)
            q = r * 0.94
            for sx in (-1, 1):
                for sz in (-1, 1): # lifted corners, a lantern under each of the first two
                    fio([(sx * q * 0.78, sz * q * 0.78, y + h + 0.26), (sx * q * 0.98, sz * q * 0.98, y + h + 0.22), (sx * q * 1.1, sz * q * 1.1, y + h + 0.46)], 0.07, "dourado", 8)
                    if i < 2 and sz > 0:
                        x, z = sx * q * 0.98, sz * q * 0.98; fio([(x, z, y + h + 0.15), (x, z, y + h - 0.12)], 0.015, "navy", 5)
                        torno(curva([(0.05, 0), (0.17, 0.06), (0.17, 0.28), (0.05, 0.34)], 3), (x, z, y + h - 0.46), "lampada", 14)
                        for yy in (-0.47, -0.13): cil(0.08, 0.04, (x, z, y + h + yy), "coral", bevel=0.01, verts=12)
                        if i == 0: marca("luz", (x, z, y + h - 0.4), tipo="luz", cor="#ffb070", raio=3.0)
            for x in ((-1.25, 1.25) if i == 0 else (-0.62, 0.62) if i == 1 else (0,)): # round windows
                janela(x, d / 2 + 0.02, y + (1.1 if i == 0 else 0.85), 0.36 if i < 2 else 0.3)
        fio([(0, 0, 7.9), (0, 0, 8.7)], 0.04, "dourado"); bola(0.17, (0, 0, 8.72), "dourado", segs=14); bola(0.11, (0, 0, 8.35), "dourado", segs=12)
        porta(0, 4.1 * 0.43 - 0.02, 1.1, 1.6, porta_)
        for i in range(2): cx(1.8, 0.4, 0.15 * (2 - i), (0, 2.6 + i * 0.34, -0.03), "creme2|pedra", 0.04, segs=2)
        marca("luz", (0, 2.7, 1.8), tipo="luz", cor="#ffcf86", raio=3.4)
    return f
E = 1.18
def lote(casa, x, z, giro, semente, px=0.0, meia=(3.9, 2.6), ate=None):
    """A house at (x, z) turned `giro`, the way from its door (`px` off its middle) to the ring, and its garden."""
    Q = random.Random(semente); grupo(casa, (x, z, relevo(x, z) + 0.04), giro, E); RETOS.append((x, z, meia[0], meia[1], giro))
    C, S = math.cos(giro), math.sin(giro); L = lambda a, b: (x + a * C + b * S, z - a * S + b * C)
    p0 = L(px, 3.3); alvo = ate or min(ANEL, key=lambda p: math.hypot(p[0] - p0[0], p[1] - p0[1])); n = max(3, round(math.hypot(alvo[0] - p0[0], alvo[1] - p0[1]) / 0.5))
    d = math.hypot(alvo[0] - p0[0], alvo[1] - p0[1]); k1 = max(0.0, (d - 1.45) / d)
    calcar([(p0[0] + (alvo[0] - p0[0]) * k1 * k / n, p0[1] + (alvo[1] - p0[1]) * k1 * k / n) for k in range(n + 1)], 1.5, semente)
    for s in (-1, 1):
        a, b = L(px + s * 2.0, 3.1)
        grupo(lambda: canteiro(1.5, 0.55, semente + s), (a, b, relevo(a, b)), giro); BLOQUEIO.append((a, b, 0.75))
        a, b = L(px + s * 1.15, 4.0 if d > 2 else 3.4)
        poste(a, b, relevo(a, b), 1.5); BLOQUEIO.append((a, b, 0.2))
        if s > 0: marca("luz", (a, b, 1.8), tipo="luz", cor="#ffcb7a", raio=5.0)
    a, b = L(px + 1.75, 4.0); grupo(lambda: caixa_carta(Q.choice(["dourado", "branco", "telha2|nada"])), (a, b, relevo(a, b)), giro); BLOQUEIO.append((a, b, 0.3))
    recolher()
lote(solar("branco", "telha2", "dourado", "telha2", 11), 1.0, -14.2, 0.0, 11, meia=(4.9, 2.6))
lote(pagode("creme", "telha5", "coral", 22), -12.3, -11.2, math.radians(24), 22, meia=(3.9, 3.4))
lote(observatorio("lilas", "navy", "dourado", 33), 14.4, -11.4, math.radians(-26), 33, -0.9 * E, meia=(4.6, 3.1))
lote(solar("rosa", "telha4", "menta2", "lilas2", 44), 20.3, 1.6, -math.pi / 2, 44, meia=(4.9, 2.6))
lote(pagode("menta", "telha3", "dourado", 55), 14.6, 12.6, math.radians(-148), 55, meia=(3.9, 3.4))

# the way in from the train: an arch with the place's name
def arco():
    for s in (-1, 1):
        torno(curva([(0.34, -0.1), (0.34, 0.3), (0.22, 0.42), (0.2, 2.7), (0.32, 2.95)]), (s * 1.55, 0, 0), "branco|pedra", 20); bola(0.24, (s * 1.55, 0, 3.15), "dourado", segs=14)
    pts = [(-1.55 + 3.1 * t, 0, 2.75 + math.sin(math.pi * t) * 0.75) for t in [k / 14 for k in range(15)]]; fio(pts, 0.13, "dourado", 10)
    cx(2.5, 0.16, 0.62, (0, 0, 2.5), "navy", 0.1); letreiro("MIRANTE", 0.42, (0, 0.1, 2.81), "lampada", 0.04); grupo(lambda: letreiro("MIRANTE", 0.42, (0, 0.1, 2.81), "lampada", 0.04), (0, 0, 0), math.pi)
    for s in (-1, 1): folhas([(s * 1.55, 0.05, 2.5, 0.36), (s * 1.3, 0.05, 3.2, 0.34), (s * 0.75, 0.05, 3.5, 0.3)], "cereja", 70, 0.2, 5 + s)
ARCO = (EST_MIRANTE[0] + 6.4, EST_MIRANTE[1]); grupo(arco, (*ARCO, 0.02), math.pi / 2)
grupo(lambda: estacao("MIRANTE"), (*EST_MIRANTE, 0.45), math.pi / 2)
for z in range(-4, 5, 2): OCUPADO.append((EST_MIRANTE[0], EST_MIRANTE[1] + z, 2.6))
for s in (-1, 1): BLOQUEIO.append((ARCO[0], ARCO[1] + s * 1.55, 0.45))
recolher()
# lamps round the spring and two benches that look at it
for g in (25, 75, 128, 180, 232, 285, 335):
    a = math.radians(g); x, z = 1.2 + math.sin(a) * 9.5, 0.2 + math.cos(a) * 6.3
    if do_rio(x, z) < 1.6: x += 2.2
    poste(x, z, relevo(x, z), 2.6); marca("luz", (x, z, 2.8), tipo="luz", cor="#ffcb7a", raio=6.2); BLOQUEIO.append((x, z, 0.25))
BANCOS = ((-5.9, 2.6, 110), (7.2, -4.6, -50), (-3.4, -5.3, 42))
for x, z, g in BANCOS: grupo(lambda: banco("telha2"), (x, z, relevo(x, z)), math.radians(g)); OCUPADO.append((x, z, 0.95))
recolher()

# ---------------------------------------------------------------- what grows
def no_reto(x, z, folga):
    for a, b, w, d, g in RETOS:
        u, v = x - a, z - b; p, q = u * math.cos(g) - v * math.sin(g), u * math.sin(g) + v * math.cos(g)
        if abs(p) < w + folga and abs(q) < d + folga: return True
    return False
def livre(x, z, folga=0.0):
    if math.hypot(x, z) > borda(math.atan2(x, z)) * (0.985 if folga <= 0 else 0.93): return False
    if do_lago(x, z) < 1.16 + folga * 0.2 or do_rio(x, z) < 1.42 + folga or no_reto(x, z, folga): return False
    return all(math.hypot(x - a, z - b) > q + folga for a, b, q in BLOQUEIO) and all(math.hypot(x - a, z - b) > q + folga for a, b, q in OCUPADO)
def plantar_(n, tenta, folga, f, r, dentro=True):
    k = 0
    for t in range(tenta):
        if k >= n: break
        x, z = R.uniform(-26, 26), R.uniform(-21, 21)
        if (not dentro and math.hypot((x - 1.2) / 12.9, (z - 0.2) / 9.6) < 1) or not livre(x, z, folga): continue
        f(x, z, t); OCUPADO.append((x, z, r)); k += 1; recolher()
plantar_(24, 2500, 0.95, lambda x, z, t: arvore(x, z, relevo(x, z), R.uniform(0.9, 1.35), R.choice(["cereja", "cereja2", "folha2", "cereja", "folha"]), t), 1.5, False)
plantar_(5, 2500, 0.55, lambda x, z, t: arvore(x, z, relevo(x, z), R.uniform(0.7, 0.85), R.choice(["cereja", "cereja2"]), t + 90), 1.2)
plantar_(44, 2500, 0.4, lambda x, z, t: moita(x, z, relevo(x, z), R.uniform(0.7, 1.2), R.choice(["folha2", "folha"]), R.choice([None, "flor2", "flor3", "flor3"]), t), 0.45)
for t in range(430):
    x, z = R.uniform(-26, 26), R.uniform(-21, 21)
    if livre(x, z, 0.1): florzinha(x, z, relevo(x, z), R.choice(["flor", "flor2", "flor3", "flor3", "branco"]), R.uniform(0.9, 1.5))
gramado(SAIDA.replace(".glb", ".grama"), ((-28, -23), (28, 23)), lambda x, z: livre(x, z, -0.05), relevo)
terminar(SAIDA, RAPIDO)
