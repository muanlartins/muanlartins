# The first island: the square (mundo/README.md). Builds it, bakes its occlusion into the vertices and exports one GLB.
#   blender -b --factory-startup --python scripts/mundo/blender/praca.py -- <out.glb> [--rapido]
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pecas import *

args = sys.argv[sys.argv.index("--") + 1:]
SAIDA, RAPIDO = os.path.abspath(args[0]), "--rapido" in args
limpar()
em("ilha")
T0 = time.time()
R = random.Random(7)
RAIO = 25.0

def borda(a):
    """The island's edge at angle a: round, with soft bays."""
    return RAIO * (1 + 0.045 * math.sin(a * 3 + 1) + 0.035 * math.sin(a * 5 + 2.2) + 0.02 * math.sin(a * 9))
def relevo(x, z):
    """The ground's height: flat in the middle, gentle knolls outside, rounded down at the edge."""
    r, a = math.hypot(x, z), math.atan2(x, z)
    fora = max(0.0, min(1.0, (r - 13.5) / 5))
    h = fora * (0.55 + 0.45 * math.sin(a * 4 + 0.7)) * 0.9
    h *= max(0.0, min(1.0, (math.hypot((x + 21) / 6, (z - 1) / 10) - 0.8) / 0.6)) # level where the train stops
    q = r / borda(a)
    return h - max(0.0, q - 0.93) ** 2 * 130

# ---------------------------------------------------------------- the ground and the rock under it
def terreno():
    aneis, fatias = 64, 180
    vs, fs = [(0, 0, 0)], []
    for j in range(1, aneis + 1):
        for i in range(fatias):
            a = TAU * i / fatias
            r = borda(a) * (j / aneis) ** 0.85
            x, z, _ = polar(r, a)
            vs.append((x, z, relevo(x, z)))
    for i in range(fatias): fs.append((0, 1 + i, 1 + (i + 1) % fatias))
    for j in range(aneis - 1):
        for i in range(fatias):
            a, b = 1 + j * fatias + i, 1 + j * fatias + (i + 1) % fatias
            fs.append((a, a + fatias, b + fatias, b))
    # the grass rolls over the edge and tucks under, in soft drips
    for q, desce in ((1.012, 0.25), (1.02, 0.55), (1.0, 0.8), (0.94, 0.7)):
        for i in range(fatias):
            a = TAU * i / fatias
            x, z, _ = polar(borda(a) * q, a)
            pingo = 1 + 0.3 * math.sin(a * 31 + 2 * math.sin(a * 7)) * (desce > 0.4)
            vs.append((x, z, relevo(*polar(borda(a), a)[:2]) - desce * pingo))
    for j in range(aneis - 1, aneis + 3):
        for i in range(fatias):
            a, b = 1 + j * fatias + i, 1 + j * fatias + (i + 1) % fatias
            fs.append((a, a + fatias, b + fatias, b))
    o = malha("terreno", vs, fs, M("grama"))
    o["pintura"] = "grama"; o["aberto"] = 1
    # the rock: strata that narrow to a point, chubby lumps
    vs, fs = [], []
    n, m = 120, 34
    for j in range(m + 1):
        t = j / m
        for i in range(n):
            a = TAU * i / n
            r = borda(a) * (0.985 - 0.12 * t) * (1 - t ** 1.7) ** 0.62 if t < 1 else 0.0
            p = Vector((math.sin(a) * 1.6, math.cos(a) * 1.6, t * 4.2))
            r *= 1 + 0.17 * noise.noise(p) * min(1, t * 6) + 0.05 * math.sin(t * 34 + 2 * noise.noise(p * 0.7))
            y = relevo(*polar(borda(a) * 0.985, a)[:2]) - 0.35 - 17 * t - 1.6 * noise.noise(p * 1.3) * t
            x, z, _ = polar(max(r, 0.02), a)
            vs.append((x, z, y))
    for j in range(m):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            fs.append((a, a + n, b + n, b))
    vs.append((0, 0, -1.2)) # closed under the grass, for whoever looks from below
    fs += [(len(vs) - 1, (i + 1) % n, i) for i in range(n)]
    o = malha("rocha", vs, fs, M("rocha"))
    o["pintura"] = "rocha"; o["aberto"] = 1
def _grama(v, cor, mw):
    n = np.array([noise.noise(Vector(p) * 0.16) * 0.5 + noise.noise(Vector(p) * 0.5) * 0.25 for p in v])
    k = np.clip(0.5 + n, 0, 1)[:, None]
    return np.array([0.55, 0.85, 0.46]) * (1 - k) + np.array([0.72, 0.93, 0.5]) * k
def _rocha(v, cor, mw):
    n = np.array([noise.noise(Vector(p) * 0.12) for p in v])
    faixa = (np.clip(np.sin(v[:, 2] * 1.9 + 3.2 * n) * 3, -1, 1) * 0.5 + 0.5)[:, None] # painted strata
    k = np.clip((-v[:, 2] - 1) / 15, 0, 1)[:, None]
    return (np.array([0.80, 0.66, 0.70]) * (1 - k) + np.array([0.60, 0.50, 0.72]) * k) * (0.91 + 0.13 * faixa)
def _rocha2(v, cor, mw):
    t = ((v[:, 2] - v[:, 2].min()) / np.ptp(v[:, 2]))[:, None]
    return np.array([0.60, 0.50, 0.72]) * (1 - t) + np.array([0.82, 0.68, 0.72]) * t
PINTURAS.update(grama=_grama, rocha=_rocha, rocha2=_rocha2)
terreno()
recolher()

# ---------------------------------------------------------------- the paving: rings of rounded slabs round the fountain
def calcada():
    cil(10.3, 0.1, (0, 0, -0.02), "areia", bevel=0.05, verts=96)
    r = 2.95
    k = 0
    while r < 9.9:
        prof = 0.78
        n = round(TAU * (r + prof / 2) / 1.12)
        for i in range(n):
            a0, a1 = TAU * (i + 0.5 * (k % 2)) / n + 0.035 / r, TAU * (i + 1 + 0.5 * (k % 2)) / n - 0.035 / r
            passos = 4
            pts = [(math.sin(a0 + (a1 - a0) * t / passos) * (r + 0.03), -math.cos(a0 + (a1 - a0) * t / passos) * (r + 0.03)) for t in range(passos + 1)]
            pts += [(math.sin(a1 - (a1 - a0) * t / passos) * (r + prof - 0.03), -math.cos(a1 - (a1 - a0) * t / passos) * (r + prof - 0.03)) for t in range(passos + 1)]
            cor = R.choices(["creme", "creme2", "pessego", "branco"], [6, 3, 1.6, 2])[0] if k % 4 != 3 else ("coral" if i % 2 else "creme")
            o = contorno_plano("laje", pts, 0.05 + R.random() * 0.014, (0, 0, 0.07), M(cor))
            b = o.modifiers.new("b", "BEVEL"); b.width = 0.028; b.segments = 2; b.limit_method = "ANGLE"; b.angle_limit = 0.9
            aplicar(o)
        r += prof
        k += 1
    # the kerb
    for i in range(64):
        a = TAU * (i + 0.5) / 64
        x, z, _ = polar(10.25, a)
        cx(0.92, 0.36, 0.2, (x, z, 0.0), "branco", 0.08, rot=a)
calcada()
recolher()

def caminho(a, r0, r1, largura=1.5, semente=0, curva_=0.0):
    """Stepping stones from the square out."""
    Q = random.Random(semente)
    r = r0
    while r < r1:
        x, z, _ = polar(r, a + curva_ * ((r - r0) / (r1 - r0)) ** 2)
        for s in (-0.5, 0.5):
            px, pz = x + math.cos(a) * s * largura * 0.62, z - math.sin(a) * s * largura * 0.62
            cil(0.36 + Q.random() * 0.06, 0.13, (px + Q.uniform(-.06, .06), pz + Q.uniform(-.06, .06), relevo(px, pz) - 0.04), Q.choice(["creme", "creme2", "branco"]), bevel=0.05, verts=18)
        r += 0.88

# ---------------------------------------------------------------- the fountain: the Σ floats over it
def fonte():
    torno(curva([(2.75, 0), (2.8, 0.22), (2.62, 0.52), (2.38, 0.56), (2.3, 0.42), (2.28, 0.2)]), (0, 0, 0.08), "branco", 64)
    torno([(0.0, 0.0), (2.32, 0.0)], (0, 0, 0.42), "agua", 64)
    for i in range(12):
        x, z, _ = polar(2.71, TAU * i / 12)
        bola(0.13, (x, z, 0.36), ("coral", "dourado")[i % 2], segs=14)
    torno(curva([(0.75, 0), (0.42, 0.35), (0.36, 0.75), (0.6, 0.98)]), (0, 0, 0.3), "creme", 32)
    torno(curva([(0.3, 0), (0.95, 0.08), (1.32, 0.3), (1.26, 0.4), (1.1, 0.33)]), (0, 0, 1.2), "branco", 48)
    torno([(0.0, 0.0), (1.16, 0.0)], (0, 0, 1.52), "agua", 48)
    torno(curva([(0.4, 0), (0.24, 0.25), (0.3, 0.5), (0.12, 0.6)]), (0, 0, 1.45), "creme", 24)
    for i in range(10): # the water that falls
        a = TAU * i / 10
        pts = [polar(1.22 + 0.62 * t, a, 1.55 + 0.25 * t - 1.38 * t * t) for t in [k / 8 for k in range(9)]]
        fio(pts, 0.045, "agua", 8)
    grupo(lambda: sigma_forma(1.75, 0.3), (0, 0, 3.35), 0.0)
    for k, (r, y, inc) in enumerate(((1.5, 3.35, 0.32), (1.75, 3.35, -0.26))): # two rings of light round it
        n = 60
        pts = [(math.sin(TAU * i / n) * r, math.cos(TAU * i / n) * r, y + math.sin(TAU * i / n + k) * r * inc) for i in range(n + 1)]
        fio(pts, 0.026, "magia2", 6)
        for i in (8, 31, 47): bola(0.085, pts[i], "magia2", segs=12)
fonte()
marca("luz", (0, 0, 3.35), tipo="luz", cor="#5a8bff", raio=4.6)

# ---------------------------------------------------------------- buildings. Each faces +z from the origin.
def telhado_cogumelo(w, y, cor, alto=1.5, ponta=True, quadrado=0.5, pintas=None):
    torno(curva([(w * 0.62, 0.02), (w * 0.72, 0.1), (w * 0.7, 0.32), (w * 0.5, alto * 0.72), (w * 0.2, alto), (0.0, alto * 1.06)]), (0, 0, y), cor, 48, rot=math.pi / 4 * 0, quadrado=quadrado)
    torno(curva([(w * 0.66, -0.06), (w * 0.71, 0.03), (w * 0.66, 0.1)]), (0, 0, y), "branco", 48, quadrado=quadrado)
    if pintas:
        for i in range(9):
            a = TAU * i / 9 + 0.2
            q, h = (0.62, 0.4) if i % 2 else (0.42, 0.8)
            x, z, _ = polar(w * q, a)
            bola(0.17, (x, z, y + alto * h), pintas, (1.1, 0.7, 1.1), 12)
    if ponta:
        fio([(0, 0, y + alto), (0, 0, y + alto + 0.5)], 0.035, "navy")
        bola(0.12, (0, 0, y + alto + 0.55), "dourado", segs=14)

def casa(parede="creme", telha="coral", porta_="menta2", pintas=None, w=3.0, h=2.2):
    def f():
        cx(w + 0.25, w * 0.86 + 0.25, 0.3, (0, 0, -0.1), "creme2", 0.1)
        cx(w, w * 0.86, h, (0, 0, 0.1), parede, 0.42, segs=7)
        telhado_cogumelo(w, h + 0.02, telha, 1.7, pintas=pintas)
        porta(0, w * 0.43 - 0.02, cor=porta_)
        for s in (-1, 1): janela(s * w * 0.33, w * 0.43, 1.35, 0.27, florida=True)
        o = cil(0.2, 1.0, (w * 0.3, -0.3, h + 0.75), "creme2", bevel=0.05)
        cil(0.27, 0.16, (w * 0.3, -0.3, h + 1.7), telha, bevel=0.05)
        janela(0, w * 0.52, h + 0.62, 0.22)
        cx(0.62, 0.5, 0.56, (0, w * 0.42, h + 0.36), parede, 0.2, segs=5)
    return f

def cinema():
    """A bear of a cinema: the two reels are its ears, the marquee its mouth."""
    cx(7.0, 4.6, 0.35, (0, 0, -0.1), "creme2", 0.12)
    cx(6.6, 4.2, 4.3, (0, 0, 0.1), "coral", 0.95, segs=9)
    cx(5.5, 0.5, 3.5, (0, 1.95, 0.35), "creme", 0.45, segs=7)
    for s in (-1, 1): # reels
        def rolo():
            o = cil(1.05, 0.55, (0, 0, 0), "navy", bevel=0.14, base=False, verts=40); o.rotation_euler = Euler((math.pi / 2, 0, 0))
            o = cil(0.82, 0.66, (0, 0, 0), "dourado", bevel=0.05, base=False, verts=36); o.rotation_euler = Euler((math.pi / 2, 0, 0))
            for i in range(5):
                a = TAU * i / 5
                o = cil(0.2, 0.72, (math.sin(a) * 0.48, 0, math.cos(a) * 0.48), "navy", bevel=0.03, base=False, verts=16); o.rotation_euler = Euler((math.pi / 2, 0, 0))
            o = cil(0.13, 0.76, (0, 0, 0), "coral2", bevel=0.03, base=False, verts=16); o.rotation_euler = Euler((math.pi / 2, 0, 0))
        grupo(rolo, (s * 2.45, 0.6, 4.95))
    carinha(0, 2.24, 3.15, 1.35)
    # the marquee, with its bulbs
    cx(5.0, 1.15, 0.62, (0, 2.55, 1.75), "branco", 0.24, segs=6)
    cx(4.5, 0.12, 0.34, (0, 3.1, 1.89), "tela", 0.06)
    for i in range(15): bola(0.075, (-2.25 + 4.5 * i / 14, 3.06, 2.36), "lampada", segs=10)
    for i in range(15): bola(0.075, (-2.25 + 4.5 * i / 14, 3.06, 1.76), "lampada", segs=10)
    for i, x in enumerate((-1.1, -0.55, 0, 0.55, 1.1)):
        grupo(lambda: estrela(0.13), (x, 3.18, 2.06))
    porta(-0.62, 2.18, 1.05, 1.5, "navy"); porta(0.62, 2.18, 1.05, 1.5, "navy")
    for s in (-1, 1): # posters
        cx(0.95, 0.12, 1.25, (s * 2.05, 2.22, 0.5), "dourado", 0.06)
        cx(0.75, 0.12, 1.05, (s * 2.05, 2.27, 0.6), ("ceu", "lilas")[s > 0], 0.05)
        bola(0.2, (s * 2.05, 2.34, 1.15), "branco", (1, 1, 0.3), 14)

def estrela(k, cor="lampada"):
    pts = [(math.sin(TAU * i / 10) * k * (1 if i % 2 == 0 else 0.5), math.cos(TAU * i / 10) * k * (1 if i % 2 == 0 else 0.5)) for i in range(10)]
    o = contorno_plano("estrela", list(reversed(pts)), 0.06, (0, 0, 0), M(cor)); o.rotation_euler = Euler((math.pi / 2, 0, 0))

def fliperama():
    """The arcade is an arcade machine: its screen a face, its stick on the roof."""
    cx(5.0, 4.0, 0.35, (0, 0, -0.1), "creme2", 0.12)
    cx(4.6, 3.6, 3.6, (0, 0, 0.1), "lilas", 0.6, segs=8)
    cx(4.7, 3.3, 1.7, (0, -0.2, 3.3), "lilas", 0.55, segs=8)
    for s in (-1, 1): cx(0.42, 4.1, 5.1, (s * 2.35, 0, 0.1), "lilas2", 0.2, segs=6)
    cx(3.9, 0.4, 1.9, (0, 1.62, 2.15), "tela", 0.3, segs=6)
    for s in (-1, 1): # the face on the screen, lit
        cx(0.34, 0.14, 0.52, (s * 0.72, 1.86, 2.95), "magia2", 0.12)
    fio([(-0.42 + 0.84 * i / 10, 1.88, 2.72 - math.sin(math.pi * i / 10) * 0.24) for i in range(11)], 0.06, "magia2")
    cx(4.2, 0.6, 0.72, (0, 1.75, 4.2), "coral", 0.26, segs=6)
    for i in range(9): bola(0.08, (-1.7 + 3.4 * i / 8, 2.08, 4.56), "lampada", segs=10)
    cx(4.2, 1.0, 0.28, (0, 2.0, 1.72), "navy", 0.12, rx=0.25)
    for i, c in enumerate(("coral", "dourado", "menta", "ceu")): cil(0.17, 0.16, (0.25 + i * 0.44, 2.05, 1.95), c, bevel=0.06, rx=0.25)
    fio([(-1.1, 2.05, 1.95), (-1.1, 2.12, 2.4)], 0.05, "branco"); bola(0.17, (-1.1, 2.13, 2.46), "coral", segs=16)
    porta(0, 1.8, 1.15, 1.5, "coral")
    fio([(0, -0.2, 4.9), (0.12, -0.1, 6.1)], 0.13, "branco", 12); bola(0.55, (0.14, -0.08, 6.4), "coral", segs=28)
    bola(0.13, (-0.05, 0.3, 6.62), "branco", (1, 1, 0.5), 12)
    torno(curva([(0.7, 0), (0.55, 0.2), (0.2, 0.28)]), (0, -0.2, 4.95), "navy", 28)

def torre():
    """The clock tower: a sleepy face, a hat that bends."""
    torno(curva([(1.75, -0.1), (1.6, 0.4), (1.25, 1.6), (1.15, 4.2), (1.3, 5.2)]), (0, 0, 0), "creme", 48)
    for y, r in ((1.55, 1.32), (4.1, 1.22)): torno(curva([(r - .08, -0.1), (r + 0.06, 0), (r - .08, 0.1)], 4), (0, 0, y), "coral", 48)
    cx(3.0, 2.8, 2.7, (0, 0, 4.9), "creme", 0.85, segs=9)
    o = cil(1.12, 0.2, (0, 1.4, 6.25), "dourado", bevel=0.08, base=False, verts=48); o.rotation_euler = Euler((math.pi / 2, 0, 0))
    o = cil(0.96, 0.26, (0, 1.4, 6.25), "branco", bevel=0.05, base=False, verts=48); o.rotation_euler = Euler((math.pi / 2, 0, 0))
    for i in range(12):
        a = TAU * i / 12
        bola(0.07 if i % 3 == 0 else 0.04, (math.sin(a) * 0.8, 1.55, 6.25 + math.cos(a) * 0.8), "coral2", segs=10)
    carinha(0, 1.54, 6.0, 0.66)
    fio([(0, 1.6, 6.42), (0, 1.6, 7.0)], 0.035, "navy"); fio([(0, 1.6, 6.42), (0.34, 1.6, 6.62)], 0.045, "navy"); bola(0.07, (0, 1.6, 6.42), "navy", segs=12)
    # the hat, leaning
    vs, fs, n, m = [], [], 40, 22
    perfil = curva([(2.05, 0.0), (2.15, 0.14), (1.75, 0.75), (1.0, 1.9), (0.45, 2.9), (0.14, 3.6), (0.0, 3.75)], 4)
    for r, h in perfil:
        d = (h / 3.75) ** 2.4 * 1.15
        for i in range(n):
            a = TAU * i / n
            q = 1 + ((abs(math.cos(a)) ** 5 + abs(math.sin(a)) ** 5) ** (-1 / 5) - 1) * 0.35 * (1 - h / 3.75)
            vs.append((math.sin(a) * r * q + d, math.cos(a) * r * q, 7.45 + h - d * 0.35))
    for j in range(len(perfil) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            fs.append((a, b, b + n, a + n))
    fs.append(tuple(reversed(range(n))))
    malha("chapeu", vs, fs, M("coral"))
    grupo(lambda: estrela(0.42, "dourado"), (1.2, 0, 10.7))
    porta(0, 1.5, 1.0, 1.5, "menta2")
    janela(0, 1.17, 3.0, 0.3)

def mural():
    """The wishes' tree: messages hang from it."""
    arvore(0, 0, 0, 1.55, "cereja", 3)
    Q = random.Random(4)
    for i in range(16):
        a, r = Q.random() * TAU, 1.0 + Q.random() * 0.75
        x, z, _ = polar(r, a)
        y = 2.05 + Q.random() * 0.3
        fio([(x, z, y + 0.5), (x, z, y)], 0.012, "branco", 6)
        cx(0.2, 0.03, 0.3, (x, z, y - 0.3), Q.choice(["branco", "flor", "ceu", "rosa"]), 0.014, rot=Q.random() * 3)

def estacao():
    """The platform, its scalloped canopy and the sign."""
    cx(9.5, 2.9, 0.5, (0, 0, -0.1), "creme2", 0.14)
    cx(9.2, 2.6, 0.12, (0, 0, 0.38), "creme", 0.05)
    cx(9.2, 0.3, 0.06, (0, -1.15, 0.49), "dourado", 0.025)
    for x in (-3.6, 0, 3.6):
        torno(curva([(0.24, 0), (0.13, 0.25), (0.11, 1.8), (0.2, 2.5)]), (x, 0.7, 0.46), "branco", 18)
        bola(0.12, (x, 0.7, 1.75), "dourado", segs=12)
    # canopy: a soft vault of stripes
    n = 17
    for i in range(n):
        x = -4.4 + 8.8 * i / (n - 1)
        pts = [(x, -1.35 + 3.3 * t, 2.95 + math.sin(math.pi * (0.16 + 0.68 * t)) * 0.72) for t in [k / 10 for k in range(11)]]
        o = fio(pts, 0.285, ("coral", "branco")[i % 2], 12)
        for v in o.data.vertices: pass
        o.scale = (1, 1, 1)
        bola(0.285, pts[0], ("coral", "branco")[i % 2], segs=14); bola(0.285, pts[-1], ("coral", "branco")[i % 2], segs=14)
    grupo(banco, (-1.8, 0.55, 0.48)); grupo(lambda: banco("menta2"), (1.8, 0.55, 0.48))
    def placa():
        cx(1.7, 0.16, 0.62, (0, 0, 0), "navy", 0.14); carinha(0, 0.1, 0.33, 0.45, cor="branco")
    grupo(placa, (0, 1.75, 2.35))

def vagao(cor="creme", frente=False):
    def f():
        cx(3.3, 1.9, 0.35, (0, 0, 0.25), "navy", 0.15)
        cx(3.4, 2.05, 1.95, (0, 0, 0.45), cor, 0.62, segs=8)
        cx(3.44, 2.1, 0.26, (0, 0, 0.82), "coral", 0.12)
        cx(3.5, 2.15, 0.62, (0, 0, 2.08), "coral", 0.3, segs=6)
        for s in (-1, 1):
            for x in (-0.95, 0, 0.95):
                def jan(): janela(0, 0, 0, 0.32)
                grupo(jan, (x, s * 1.03, 1.55), 0 if s > 0 else math.pi)
        for x in (-1.0, 1.0):
            for s in (-1, 1):
                o = cil(0.34, 0.2, (x, s * 0.82, 0.3), "dourado", bevel=0.06, base=False, verts=24); o.rotation_euler = Euler((math.pi / 2, 0, 0))
        for x in (-1.2, 1.2): torno(curva([(0.05, 0), (0.14, 0.05), (0.15, 0.2), (0.05, 0.3)], 3), (x, 0, 2.68), "lampada", 14)
        if frente: # it looks where it's going (+x)
            grupo(lambda: carinha(0, 0, 0, 1.0), (1.73, 0, 1.42), math.pi / 2)
            bola(0.2, (1.72, 0, 2.3), "lampada", (0.6, 1, 1), 16)
            torno(curva([(0.22, 0), (0.17, 0.3), (0.3, 0.6), (0.24, 0.66)]), (0.9, 0, 2.65), "navy", 18)
            cx(0.4, 1.7, 0.3, (1.75, 0, 0.2), "coral2", 0.12)
    return f

# ---------------------------------------------------------------- where everything stands
def por(f, r, graus, y=None, escala=1.0, giro=None):
    """A building at `r` from the middle, `graus` round (0: south), facing the square."""
    a = math.radians(graus)
    x, z, _ = polar(r, a)
    grupo(f, (x, z, relevo(x, z) if y is None else y), a + math.pi if giro is None else giro, escala)

por(torre, 14.0, 180, escala=1.12)
por(cinema, 14.6, 138)
por(fliperama, 14.4, 219)
por(casa("creme", "menta2", "coral", "branco"), 15.2, 96)
por(casa("rosa", "lilas2", "navy"), 17.2, 74, escala=0.95)
por(casa("ceu", "coral", "dourado", "branco"), 18.5, 116, escala=0.92)
por(casa("areia", "rosa2", "menta2", "branco"), 19.6, 166, escala=0.95)
por(casa("menta", "coral2", "navy"), 19.8, 197, escala=0.98)
por(placa_obra, 17.6, 50, escala=0.92)
por(mural, 12.8, 62)
for g, c in ((180, 0), (138, 0), (219, 0), (96, 0), (62, 0), (270, 0), (0, 0.0)): caminho(math.radians(g), 10.75, 12.2 if g not in (0,) else 22.5, semente=g, curva_=0.12 if g == 0 else 0)

# the station on the west edge, the train beside it and the track of light that leaves
EST = (-19.6, 1.5)
grupo(estacao, (EST[0], EST[1], 0.45), math.pi / 2)
TRILHO_X = -22.9
Y_TREM = 0.62
for i, (z, c) in enumerate(((-2.6, "creme"), (1.15, "creme"), (4.9, "creme"))):
    grupo(vagao(c, frente=(i != 1)), (TRILHO_X, z, Y_TREM), math.pi / 2 if i == 0 else -math.pi / 2)
def trilho():
    pts = [(TRILHO_X, 9.5, 0.55), (TRILHO_X, 4, 0.55), (TRILHO_X, -4, 0.55), (TRILHO_X - 0.3, -11, 0.8), (TRILHO_X - 3, -22, 2.4), (TRILHO_X - 6, -36, 5.4), (TRILHO_X - 2, -54, 8.6), (TRILHO_X + 10, -72, 10.5)]
    cc = curva(pts, 14)
    for lado in (-0.62, 0.62):
        ps = []
        for i, p in enumerate(cc):
            q = cc[min(i + 1, len(cc) - 1)]; o = cc[max(i - 1, 0)]
            d = Vector((q[0] - o[0], q[1] - o[1])).normalized()
            ps.append((p[0] - d.y * lado, p[1] + d.x * lado, p[2]))
        fio(ps, 0.075, "magia", 8)
    for i in range(0, len(cc) - 1):
        for t in (0, 0.5):
            p, q = cc[i], cc[i + 1]
            d = math.atan2(q[0] - p[0], q[1] - p[1])
            cx(1.5, 0.16, 0.06, tuple(p[c] + (q[c] - p[c]) * t for c in range(3)), "magia2", 0.025, rot=d)
trilho()

# lamps round the square and lanterns between them
PO = [math.radians(g) for g in (30, 66, 102, 160, 200, 245, 292, 330)]
for a in PO:
    x, z, _ = polar(10.9, a)
    poste(x, z, 0.0, 2.7)
    marca("luz", (x, z, 2.9), tipo="luz", cor="#ffd98a", raio=2.6)
for i in (0, 1, 2, 3, 4, 5, 6, 7):
    if i == 7: continue
    a, b = polar(10.9, PO[i], 2.75), polar(10.9, PO[(i + 1) % 8], 2.75)
    varal(a, b, 0.55, 12)
for g, c in ((40, "coral"), (82, "menta2"), (118, "coral"), (240, "menta2"), (305, "coral"), (325, "menta2")):
    a = math.radians(g); x, z, _ = polar(9.2, a)
    grupo(lambda: banco(c), (x, z, 0.13), a + math.pi)
por(correio, 9.4, 160, 0.13)
# Lumi sits on the fountain's rim, Zosia sleeps on a bench by the cinema
grupo(lambda: gata("rosa2"), (*polar(2.55, math.radians(30))[:2], 0.6), math.radians(24), 1.0)
grupo(lambda: gata("escuro", deitada=True), (*polar(9.15, math.radians(82))[:2], 0.6), math.radians(82 + 215), 0.95)

# ---------------------------------------------------------------- trees, bushes and flowers, off what's built
OCUPADO = [(polar(r, math.radians(g))[0], polar(r, math.radians(g))[1], q) for r, g, q in
           ((14, 180, 3.2), (14.6, 138, 5), (14.4, 219, 4.2), (15.2, 96, 3), (17.2, 74, 2.8), (18.5, 116, 2.8), (19.6, 166, 2.8), (19.8, 197, 2.9), (17.6, 50, 3.4), (12.8, 62, 2.6))] + [(EST[0], z, 4.2) for z in (-4, -1, 2, 5, 7)]
def livre(x, z, folga):
    if math.hypot(x, z) < 11.3 + folga or math.hypot(x, z) > borda(math.atan2(x, z)) * 0.93: return False
    if abs(x - 0.06 * z) < 1.6 + folga and z > 0: return False
    # the square stays open to whoever arrives: trees only on the flanks
    if folga > 1 and z > 5 and abs(x) < 10.5: return False
    return all(math.hypot(x - a, z - b) > q + folga for a, b, q in OCUPADO)
n = 0
for t in range(900):
    if n >= 24: break
    a, r = R.random() * TAU, R.uniform(12, 23.5)
    x, z, _ = polar(r, a)
    if not livre(x, z, 1.15): continue
    arvore(x, z, relevo(x, z), R.uniform(0.75, 1.15), R.choice(["folha", "folha", "folha2", "cereja", "cereja2"]), t)
    OCUPADO.append((x, z, 1.2)); n += 1; recolher()
n = 0
for t in range(900):
    if n >= 46: break
    x, z, _ = polar(R.uniform(11.4, 23.3), R.random() * TAU)
    if not livre(x, z, 0.15): continue
    moita(x, z, relevo(x, z), R.uniform(0.7, 1.2), R.choice(["folha2", "folha"]), R.choice([None, "flor2", "flor", "flor3"]), t)
    OCUPADO.append((x, z, 0.35)); n += 1; recolher()
for t in range(260):
    x, z, _ = polar(R.uniform(11.2, 23.2), R.random() * TAU)
    if livre(x, z, 0.0): florzinha(x, z, relevo(x, z), R.choice(["flor", "flor2", "flor3", "branco"]), R.uniform(0.9, 1.5))

vs, fs = [], []
for t in range(1500): # grass, thicker by the trees and the edge
    x, z, _ = polar(math.sqrt(R.uniform(11.2 ** 2, 23.6 ** 2)), R.random() * TAU)
    if not livre(x, z, 0.0) and not (z > 11 and abs(x) > 1.5): continue
    a, b = tufo(x, z, relevo(x, z) - 0.02, R.uniform(0.8, 1.5), t)
    fs += [tuple(i + len(vs) for i in f) for f in b]; vs += a
me = bpy.data.meshes.new("tufos"); me.from_pydata(vs, [], fs); o = objeto("tufos", me); suave(o); me.materials.append(M("grama2")); o["aberto"] = 1; o["pintura"] = "tufos"
def _tufos(v, cor, mw):
    ponta = (np.arange(len(v)) % 5 >= 2)[:, None] * 0.5 + (np.arange(len(v)) % 5 == 4)[:, None] * 0.5
    return np.array([0.60, 0.88, 0.47]) * (1 - ponta) + np.array([0.80, 0.97, 0.58]) * ponta
PINTURAS["tufos"] = _tufos

# ---------------------------------------------------------------- the other islands, far and simple, and the clouds
def ilhota(k, topo):
    def f():
        o = torno(curva([(0.02, -6.4), (0.5, -5.2), (1.3, -3.4), (2.6, -1.9), (3.7, -0.8), (4.1, 0.0)], 7), (0, 0, 0), "rocha", 44)
        for v in o.data.vertices:
            t = min(1, max(0, -v.co.z / 1.2))
            q = 1 + (0.34 * noise.noise(Vector((v.co.x * 0.55, v.co.y * 0.55, v.co.z * 0.45 + k * 7))) + 0.05 * math.sin(v.co.z * 7)) * t
            v.co.x *= q; v.co.y *= q
        o["pintura"] = "rocha2"
        torno(curva([(4.0, -0.35), (4.3, -0.1), (4.15, 0.14), (3.0, 0.24), (0.0, 0.3)]), (0, 0, 0), "grama", 36)
        topo()
        for i in range(6):
            a = TAU * i / 6 + k
            x, z, _ = polar(3.1, a)
            fofo([(x, z, 0.85, 0.62), (x + 0.35, z, 0.65, 0.42)], ("folha", "cereja", "folha2")[i % 3], 0.16, 2)
    return f
def estadio():
    torno(curva([(2.3, 0.2), (2.7, 0.9), (2.9, 1.7), (2.7, 1.85), (2.3, 1.5), (1.7, 0.6), (1.6, 0.35)]), (0, 0, 0), "branco", 40)
    torno(curva([(2.92, 1.5), (3.0, 1.7), (2.8, 1.9)], 3), (0, 0, 0), "coral", 40)
    torno([(0, 0), (1.65, 0)], (0, 0, 0.42), "grama2", 32)
    for i in range(8):
        x, z, _ = polar(2.85, TAU * i / 8)
        fio([(x, z, 1.7), (x, z, 2.7)], 0.05, "navy"); cx(0.5, 0.06, 0.32, (x + 0.25, z, 2.38), ("coral", "dourado")[i % 2], 0.02)
def castelo():
    for x, z, r, h, c in ((0, 0, 1.0, 3.6, "coral"), (-1.5, 0.4, 0.6, 2.2, "lilas2"), (1.5, 0.3, 0.65, 2.6, "menta2"), (0.6, 1.4, 0.5, 1.6, "rosa2")):
        cil(r, h, (x, z, 0.2), "creme", bevel=0.12); torno(curva([(r * 1.4, 0), (r * 1.3, 0.2), (r * 0.5, 1.2), (0, 2.0)]), (x, z, h + 0.15), c, 26)
def moinho():
    torno(curva([(1.2, 0.2), (0.95, 1.6), (0.8, 2.8)]), (0, 0, 0), "creme", 28); torno(curva([(1.1, 0), (0.95, 0.3), (0.0, 1.2)]), (0, 0, 2.7), "coral", 28)
    for i in range(4):
        a = TAU * i / 4 + 0.4
        cx(0.45, 0.08, 2.0, (math.sin(a) * 1.1, 1.0, 2.7 + math.cos(a) * 1.1 - 1.0), "branco", 0.04) if False else fio([(0, 1.05, 2.7), (math.sin(a) * 2.0, 1.05, 2.7 + math.cos(a) * 2.0)], 0.16, "branco", 8)
for (x, z, y, k), t in (((-34, -84, 9, 2.5), estadio), ((31, -72, 13, 1.9), castelo), ((60, -58, 4, 1.7), moinho), ((-70, -52, 16, 1.6), castelo), ((8, -118, 24, 2.2), moinho)):
    grupo(ilhota(x, t), (x, z, y), 0.0, k)
def nuvem(x, z, y, k, semente):
    Q = random.Random(semente)
    n = Q.randint(6, 9)
    bs = []
    for i in range(n):
        t = i / (n - 1) * 2 - 1
        bs.append((t * 3.4 * k, Q.uniform(-0.6, 0.6) * k, (Q.uniform(0.1, 0.5) + (1 - t * t) * 0.8) * k, (0.75 + (1 - t * t) * 0.85 + Q.random() * 0.25) * k))
    grupo(lambda: fofo(bs, "nuvem", 0.22 * k, 4), (x, z, y), Q.uniform(-0.3, 0.3))
for i in range(30): # the sea of clouds the islands float over
    a = R.random() * TAU; r = R.uniform(34, 120)
    x, z, _ = polar(r, a)
    nuvem(x, z, R.uniform(-22, -11), R.uniform(2.2, 4.6), i)
for i, (x, z, y, k) in enumerate(((-44, -66, 25, 2.6), (22, -88, 34, 3.4), (56, -76, 24, 3.0), (-14, -104, 17, 3.0), (-82, -80, 30, 4), (88, -60, 36, 4), (40, -50, 6, 1.8), (-32, -30, -2, 1.5), (30, -14, -3, 1.6))): nuvem(x, z, y, k, 100 + i)

# ---------------------------------------------------------------- one object per group, the occlusion in its colours
recolher()
print("built", round(time.time() - T0), "s", flush=True)
J = montar()

def assar_oclusao():
    """How much sky each vertex sees, into the colour's alpha."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for d in pr.devices: d.use = True
    sc.cycles.device = "GPU"
    sc.cycles.samples = 16 if RAPIDO else 96
    sc.world = bpy.data.worlds.new("w"); sc.world.light_settings.distance = 3.2; sc.render.bake.margin = 0
    sc.render.bake.target = "VERTEX_COLORS"
    for g in ("solido",):
        o = J.get(g)
        if not o: continue
        ao = o.data.color_attributes.new("AO", "FLOAT_COLOR", "POINT")
        o.data.color_attributes.active_color = ao
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type="AO")
        n = len(o.data.vertices)
        a, c = [0.0] * (n * 4), [0.0] * (n * 4)
        o.data.color_attributes["AO"].data.foreach_get("color", a)
        o.data.color_attributes["Col"].data.foreach_get("color", c)
        c[3::4] = a[0::4]
        o.data.color_attributes["Col"].data.foreach_set("color", c)
        o.data.color_attributes.remove(o.data.color_attributes["AO"])
assar_oclusao()
for o in J.values():
    o.data.color_attributes.active_color = o.data.color_attributes["Col"]
    o.data.color_attributes.render_color_index = 0
bpy.ops.object.select_all(action="SELECT")
os.makedirs(os.path.dirname(SAIDA), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=SAIDA, export_format="GLB", use_selection=True, export_yup=True, export_texcoords=False, export_extras=True, export_normals=True,
                          export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_materials="EXPORT")
print("done", round(time.time() - T0), "s", os.path.getsize(SAIDA) // 1024, "KB", flush=True)
