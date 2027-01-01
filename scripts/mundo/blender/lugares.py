# The islands of the live's places (mundo/ilhas.md): the ground each stands on, its bridge, its garden, and the building
# one walks into. The rooms themselves are salas.py's, the gym's arena and the party's house the live's own.
#   blender -b --factory-startup --python scripts/mundo/blender/lugares.py -- <out.glb> <ilha|casca>-<place> [--rapido]
# In each island's own metres, its middle at the origin. The building (`casca`) goes apart: the page opens it as one comes in.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from terra import *
from mapa import ILHAS, PONTES, SAIDAS, borda_de, relevo_da_praca
import fachadas as F

args = sys.argv[sys.argv.index("--") + 1:]
SAIDA, RAPIDO = os.path.abspath(args[0]), "--rapido" in args
PARTE, QUAL = args[1].split("-")
I = ILHAS[QUAL]; SX, SZ = I["sala"]; PX, PZ = I["porta"]
limpar(); em("ilha")
R = random.Random(sum(map(ord, QUAL)))

# what's built over the ground, in the island's metres: boxes (x, z, half w, half d, turn)
CAIXAS = dict(
    cinema=[(SX, SZ + 1.0, 6.9, 7.4, 0)], fliperama=[(SX, SZ + 0.3, 6.1, 5.7, 0)], oficina=[(SX, SZ + 0.3, 6.1, 5.7, 0)],
    ginasio=[], festa=[(SX + 15, SZ + 17.5, 23.2, 25.8, 0)],
)[QUAL]
REDONDO = [(0, 0, 17.2)] if QUAL == "ginasio" else []
def local(p): return (p[0] - I["x"], p[1] - I["z"])
DE, ATE = (local(p) for p in PONTES[QUAL])
SAI = [local(p[0]) for k, p in PONTES.items() if (QUAL, k) in (("cinema", "oficina"), ("fliperama", "ginasio"))] # the bridges other islands bring here
# the ways on foot, from each bridge to the door
RUMOS = dict(
    cinema=[[ATE, (-6.5, 11.2), (-1.2, 10.6), (0, 7.4)], [(1.0, 10.4), (7.5, 9.6), (11.2, 5.4), *SAI]],
    fliperama=[[ATE, (4.4, 9.8), (0.8, 8.2), (0, 5.6)], [(-0.6, 8.2), (-5.2, 7.4), (-9.2, 2.6), *SAI]],
    oficina=[[ATE, (-8.6, 5.6), (-3.6, 7.6), (0, 7.2), (0, 5.6)]],
    ginasio=[[ATE, (16.9, -15.4), (13.0, -13.0)]], festa=[[ATE, (-0.45, -26.2), (-0.5, -22.6)]],
)[QUAL]
borda = borda_de(QUAL)
def _no_trecho(x, z, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / max(1e-6, dx * dx + dz * dz))); return math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
def do_rumo(x, z): return min(_no_trecho(x, z, r[i], r[i + 1]) for r in RUMOS for i in range(len(r) - 1))
def da_casa(x, z):
    d = 99.0
    for a, b, w, h, g in CAIXAS: d = min(d, math.hypot(max(0, abs(x - a) - w), max(0, abs(z - b) - h)))
    for a, b, r in REDONDO: d = min(d, max(0, math.hypot(x - a, z - b) - r))
    return d
passo = lambda a, b, x: max(0.0, min(1.0, (x - a) / (b - a)))
def relevo(x, z):
    r, a = math.hypot(x, z), math.atan2(x, z)
    h = (0.42 + 0.4 * math.sin(a * 3 + 1.3) + 0.2 * math.sin(a * 7)) * passo(0.6, 3.0, da_casa(x, z)) * passo(1.4, 3.6, do_rumo(x, z)) * 0.85
    if QUAL == "festa": h -= 2.2 * passo(1.1, 0.1, math.hypot(max(0, abs(x + 2.5) - 7.2), max(0, abs(z - 6.4) - 3.6))) # the house's own pool
    q = r / borda(a)
    return h - max(0.0, q - 0.93) ** 2 * 130 - 0.03

# ---------------------------------------------------------------- the buildings, in the room's own metres
def casca_cinema():
    def atras():
        cx(12.9, 4.6, 5.55, (0, -3.75, -0.15), "coral", 0.35, segs=4); cx(13.1, 4.8, 0.3, (0, -3.72, 5.35), "creme", 0.1, segs=3); cx(10.6, 4.2, 1.0, (0, -3.7, 5.5), "coral", 0.25, segs=3); cx(10.8, 4.4, 0.24, (0, -3.7, 6.45), "creme", 0.08, segs=3)
        for s in (-1, 1):
            for z in (-4.9, -2.6): grupo(lambda: (cx(1.25, 0.1, 2.3, (0, 0, 1.2), "creme", 0.06, segs=3), cx(1.02, 0.14, 2.05, (0, 0, 1.33), ("ceu|nada", "rosa|nada")[z > -4], 0.03, segs=2), grupo(lambda: F.estrela(0.32, "lampada", 0.05), (0, 0.1, 2.35))), (s * 6.47, z, 0), s * math.pi / 2)
    atras(); grupo(F.cinema, (0, 1.85, -0.34), 0, 1.84)
def casca_fliperama():
    cx(11.3, 3.4, 8.6, (0, -3.2, -0.1), "lilas", 0.5, segs=5); cx(11.5, 3.6, 0.4, (0, -3.15, 8.2), "lilas2", 0.15, segs=3)
    for s in (-1, 1):
        for i, c in enumerate(("coral|nada", "dourado", "menta2")): o = cil(0.62, 0.3, (s * 5.68, -3.2, 2.2 + i * 2.0), c, bevel=0.12, base=False, verts=32); o.rotation_euler = Euler((0, math.pi / 2, 0))
    grupo(F.fliperama, (0, 0.55, -0.34), 0, 2.2)
def casca_oficina():
    cx(11.9, 3.2, 5.7, (0, -3.2, -0.1), "tijolo", 0.08, segs=2); cx(12.2, 3.5, 0.36, (0, -3.2, 5.5), "creme", 0.1, segs=2); telhado_aguas(12.0, 3.4, 1.6, 5.8, "telha2", 0.4, 3, parede="tijolo") if False else cx(11.4, 2.6, 0.6, (0, -3.2, 5.8), "telha2", 0.2, segs=3)
    grupo(lambda: F.oficina(False), (0, 0.75, -0.3), 0, 2.02)
def casca_ginasio():
    A = 15.9; r = A / math.cos(math.pi / 8)
    def prisma(r, y0, y1, cor, b=0.1):
        pts = [(math.sin(TAU * (i + 0.5) / 8) * r, math.cos(TAU * (i + 0.5) / 8) * r) for i in range(8)]
        n = 8; vs = [(x, z, y0) for x, z in pts] + [(x, z, y1) for x, z in pts]; o = malha("prisma", vs, [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], M(cor)); suave(o, False)
        m = o.modifiers.new("b", "BEVEL"); m.width = b; m.segments = 2; aplicar(o); return o
    prisma(r, -0.1, 7.6, "tijolo"); prisma(r + 0.25, -0.15, 0.9, "creme2"); prisma(r + 0.35, 7.3, 7.95, "creme", 0.15); prisma(r + 0.12, 4.9, 5.2, "branco", 0.05)
    for i in range(8):
        a = TAU * (i + 0.5) / 8; x, z, _ = polar(r + 0.05, a); cil(0.6, 7.9, (x, z, -0.1), "creme2", bevel=0.1, verts=24); bola(0.5, (x, z, 8.15), "dourado", segs=18)
    for i in range(8):
        g = TAU * i / 8
        if abs(g - math.radians(135)) < 0.1: continue
        for k in (-1, 0, 1):
            X, Z = math.sin(g) * A + math.cos(g) * k * 3.7, math.cos(g) * A - math.sin(g) * k * 3.7
            grupo(lambda: (cx(2.1, 0.2, 2.9, (0, 0, 1.6), "creme", 0.1, segs=3), cx(1.75, 0.26, 2.55, (0, 0, 1.78), "janela", 0.05, segs=2), cx(0.12, 0.3, 2.5, (0, 0, 1.8), "creme", 0.03, segs=1), cx(1.75, 0.3, 0.12, (0, 0, 3.0), "creme", 0.03, segs=1)), (X, Z, 0), g)
            grupo(lambda: cx(1.6, 0.16, 1.1, (0, 0, 5.7), ("coral|nada", "telha2|nada")[(i + k) % 2], 0.1, segs=3), (X, Z, 0), g)
    # the dome: sixteen slices
    n = 16
    for i in range(n):
        a0, a1 = TAU * i / n, TAU * (i + 1) / n; vs, fs = [], []
        for j in range(15):
            t = j / 14; q = math.cos(t * math.pi / 2); y = 7.9 + 6.2 * math.sin(t * math.pi / 2)
            for k in range(7): x, z, _ = polar(16.6 * q + 0.03, a0 + (a1 - a0) * k / 6); vs.append((x, z, y + 0.28 * math.sin(k / 6 * math.pi) * q))
        for j in range(14):
            for k in range(6): q = j * 7 + k; fs.append((q, q + 1, q + 8, q + 7))
        o = malha("gomo", vs, fs, M(("telha2", "branco")[i % 2] + "|nada" * (i % 2))); o["aberto"] = 1
    cil(1.9, 1.3, (0, 0, 13.7), "creme", bevel=0.15, verts=32); torno(curva([(2.3, 0), (2.1, 0.3), (0.9, 1.2), (0, 1.7)]), (0, 0, 15.0), "coral", 32); bola(0.42, (0, 0, 16.9), "dourado", segs=18)
    for i in range(8): x, z, _ = polar(1.92, TAU * i / 8); bola(0.28, (x, z, 14.4), "lampada", segs=12)
    d = A - 2.3; grupo(F.ginasio, (math.sin(math.radians(135)) * d, math.cos(math.radians(135)) * d, -0.24), math.radians(135), 1.75)

# ---------------------------------------------------------------- each garden's own things
OCUPADO = []
def por(f, x, z, giro=0.0, k=1.0, r=1.0, y=None): grupo(f, (x, z, relevo(x, z) if y is None else y), math.radians(giro), k); OCUPADO.append((x, z, r)); recolher()
def rolo(cor="telha2"):
    """A film reel standing on its edge, a strip of film running off it."""
    def face(z):
        o = cil(1.25, 0.1, (0, z, 1.35), cor + "|nada", bevel=0.04, base=False, verts=48); o.rotation_euler = Euler((math.pi / 2, 0, 0))
        for i in range(5): x, y = math.sin(TAU * i / 5) * 0.72, math.cos(TAU * i / 5) * 0.72; o = cil(0.27, 0.14, (x, z, 1.35 + y), "navy|nada", bevel=0.02, base=False, verts=24); o.rotation_euler = Euler((math.pi / 2, 0, 0))
        o = cil(0.2, 0.18, (0, z, 1.35), "dourado", bevel=0.04, base=False, verts=20); o.rotation_euler = Euler((math.pi / 2, 0, 0))
    face(-0.28); face(0.28); o = cil(1.02, 0.46, (0, 0, 1.35), "navy|nada", bevel=0.02, base=False, verts=40); o.rotation_euler = Euler((math.pi / 2, 0, 0)); cx(1.9, 0.9, 0.16, (0, 0, -0.02), "creme2", 0.06)
def carrinho():
    """The popcorn cart."""
    cx(1.25, 0.8, 0.75, (0, 0, 0.35), "coral|nada", 0.1); cx(1.1, 0.68, 0.72, (0, 0, 1.1), "janela", 0.05); cx(1.35, 0.92, 0.14, (0, 0, 1.8), "branco", 0.05); torno(curva([(0.72, 0), (0.6, 0.18), (0, 0.42)]), (0, 0, 1.93), "coral|nada", 28); bola(0.1, (0, 0, 2.4), "dourado", segs=12)
    for s in (-1, 1): o = cil(0.36, 0.1, (s * 0.69, 0.1, 0.36), "dourado", bevel=0.04, base=False, verts=28); o.rotation_euler = Euler((0, math.pi / 2, 0))
    for i in range(14): bola(0.09, (R.uniform(-.42, .42), R.uniform(-.24, .24), 1.18 + R.random() * 0.16), "branco|nada", segs=8)
    letreiro("PIPOCA", 0.24, (0, 0.42, 0.72), "lampada", 0.03); marca("luz", (0, 0.5, 1.4), tipo="luz", cor="#ffcf86", raio=3.0)
def claquete():
    cx(1.9, 0.14, 1.25, (0, 0, 0.1), "navy|nada", 0.05); cx(1.9, 0.16, 0.28, (0, 0, 1.32), "branco|nada", 0.03)
    for i in range(4): cx(0.24, 0.18, 0.28, (-0.72 + i * 0.48, 0, 1.32), "navy|nada", 0.01, segs=1)
    grupo(lambda: (cx(1.9, 0.16, 0.26, (0.95, 0, 0), "branco|nada", 0.03), [cx(0.24, 0.18, 0.26, (0.24 + i * 0.48, 0, 0), "navy|nada", 0.01, segs=1) for i in range(4)]), (-0.95, 0, 1.64), 0); letreiro("CENA 1", 0.3, (0, 0.09, 0.75), "branco", 0.02)
def alavanca():
    """A joystick as tall as a person."""
    cx(2.3, 1.7, 0.45, (0, 0, -0.05), "navy|nada", 0.14); torno(curva([(0.5, 0), (0.44, 0.12), (0.16, 0.22)], 3), (-0.5, 0, 0.4), "escuro|nada", 24); fio([(-0.5, 0, 0.5), (-0.38, 0.05, 1.45)], 0.11, "branco", 12); bola(0.4, (-0.36, 0.06, 1.7), "coral|nada", segs=26)
    for x, z, c in ((0.35, 0.25, "dourado"), (0.8, -0.1, "menta|nada"), (0.35, -0.4, "ceu|nada")): cil(0.24, 0.2, (x, z, 0.38), c, bevel=0.07, verts=26)
def pilha_de_blocos(semente):
    Q = random.Random(semente); k = 0.52
    for forma, cor in ((((0, 0), (1, 0), (2, 0), (1, 1)), "luz1"), (((3, 0), (3, 1), (3, 2), (2, 2)), "menta2"), (((0, 1), (0, 2), (1, 2), (0, 3)), "lilas2")):
        for a, b in forma: cx(k - 0.03, k, k - 0.03, ((a - 1.5) * k, 0, b * k), cor + ("" if cor == "luz1" else "|nada"), 0.07, segs=3)
def ficha(): 
    o = cil(0.85, 0.2, (0, 0, 0.84), "dourado", bevel=0.06, base=False, verts=40); o.rotation_euler = Euler((math.pi / 2, 0, 0)); grupo(lambda: F.estrela(0.45, "lampada", 0.3), (0, 0, 0.84))
def caixotes(semente):
    Q = random.Random(semente)
    for x, z, y, s in ((0, 0, 0, 0.9), (0.95, 0.15, 0, 0.75), (0.3, 0.05, 0.9, 0.62)):
        cx(s, s, s, (x, z, y), "madeira|tabua", 0.03, rot=Q.uniform(-.15, .15), segs=2); [cx(s + 0.05, s + 0.05, 0.08, (x, z, y + k * (s - 0.08)), "madeira2", 0.02, segs=1) for k in (0, 1)]
def guindaste():
    """The workshop's little crane, a crate on its hook."""
    cx(1.5, 1.5, 0.35, (0, 0, -0.05), "creme2", 0.08); cx(0.8, 0.9, 0.9, (0, 0, 0.3), "dourado", 0.12); cx(0.6, 0.1, 0.45, (0.0, 0.43, 0.62), "janela", 0.04)
    for s in (-1, 1): fio([(s * 0.18, 0.1, 1.1), (s * 0.1, 2.3, 3.5)], 0.055, "dourado", 8)
    for i in range(5): t = (i + 0.5) / 5; fio([(-0.17 + 0.07 * t, 0.1 + 2.2 * t, 1.1 + 2.4 * t), (0.16 - 0.06 * t, 0.3 + 2.2 * t, 1.3 + 2.3 * t)], 0.035, "dourado", 6)
    fio([(0, 2.3, 3.5), (0, 2.3, 1.75)], 0.025, "navy", 6); cx(0.62, 0.62, 0.55, (0, 2.3, 1.15), "madeira|tabua", 0.04)
def engrenagem():
    pts = [(math.cos(TAU * i / 40) * (1 if i % 4 in (0, 1) else 0.8) * 0.95, math.sin(TAU * i / 40) * (1 if i % 4 in (0, 1) else 0.8) * 0.95) for i in range(40)]
    o = contorno_plano("roda", pts, 0.28, (0, 0, 0), M("telha3|nada")); suave(o, False); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(0, 0.28, 0.9)
    o = cil(0.3, 0.42, (0, 0.14, 0.9), "dourado", bevel=0.05, base=False, verts=24); o.rotation_euler = Euler((math.pi / 2, 0, 0))
def saco():
    """A punching bag on its frame."""
    for s in (-1, 1): fio([(s * 0.85, -0.5, 0), (s * 0.7, 0, 2.6), (s * 0.85, 0.5, 0)], 0.065, "navy", 8)
    fio([(-0.7, 0, 2.6), (0.7, 0, 2.6)], 0.075, "navy", 8); fio([(0, 0, 2.6), (0, 0, 2.1)], 0.025, "dourado", 6); torno(curva([(0.1, 1.45), (0.3, 1.4), (0.33, 1.2), (0.33, 0.25), (0.28, 0.05), (0, 0)], 4), (0, 0, 0.65), "coral|nada", 26); torno([(0.34, 0), (0.34, 0.14)], (0, 0, 1.45), "branco|nada", 26)
def pneus():
    for k in range(3): torno(curva([(0.3, 0.02), (0.52, 0), (0.6, 0.13), (0.52, 0.26), (0.3, 0.24), (0.3, 0.02)], 3), (0.03 * k, 0, k * 0.25), ("escuro", "navy", "escuro")[k] + "|nada", 28)
def halteres():
    cx(1.8, 0.5, 0.6, (0, 0, 0), "madeira|tabua", 0.05)
    for i in range(3):
        x = -0.55 + i * 0.55; o = cil(0.05, 0.5, (x, 0.0, 0.76), "cinza" if "cinza" in CORES else "branco", base=False, verts=10); o.rotation_euler = Euler((math.pi / 2, 0, 0))
        for s in (-1, 1): o = cil(0.16, 0.14, (x, s * 0.22, 0.76), ("coral", "telha2", "dourado")[i] + "|nada", bevel=0.03, base=False, verts=20); o.rotation_euler = Euler((math.pi / 2, 0, 0))
def baloes(semente):
    Q = random.Random(semente); cx(0.34, 0.34, 0.3, (0, 0, 0), "branco", 0.08)
    for i, c in enumerate(("coral", "flor", "ceu", "rosa2", "menta2")):
        a = TAU * i / 5; x, z, y = math.sin(a) * 0.42, math.cos(a) * 0.42, 2.0 + Q.random() * 0.7; bola(0.33, (x, z, y), c + "|nada", (1, 1.16, 1), 20); fio([(x * u, z * u, 0.25 + (y - 0.6) * u ** 0.8) for u in [k / 7 for k in range(8)]], 0.013, "branco", 5)

def ilha():
    terreno(borda, relevo, 17.0 if QUAL != "festa" else 22.0); recolher()
    if QUAL in ("cinema", "fliperama", "oficina"): # the floor the building stands on, out to its porch
        w, f = (13.7, 9.6) if QUAL == "cinema" else (12.3, 6.4); fundo = -6.1 if QUAL == "cinema" else -5.1
        cx(w, f - fundo, 0.3, (SX, SZ + (f + fundo) / 2, -0.19), "creme2", 0.06, segs=2); cx(w - 0.5, f - fundo - 0.5, 0.02, (SX, SZ + (f + fundo) / 2, 0.1), "creme", 0.005, segs=1)
    elif QUAL == "ginasio":
        cil(17.1, 0.2, (0, 0, -0.19), "creme2", bevel=0.06, verts=96)
    # the bridge here, and the ground it leaves from
    par = dict(cinema="praca", fliperama="praca", festa="praca").get(QUAL)
    y0 = (relevo_da_praca(*PONTES[QUAL][0]) if par else -0.03) + 0.12; L = math.hypot(ATE[0] - DE[0], ATE[1] - DE[1])
    grupo(lambda: ponte(L, y0, relevo(*ATE) + 0.12), (*DE, 0), math.atan2(ATE[0] - DE[0], ATE[1] - DE[1])); recolher()
    for r in RUMOS: # the slabs of each way
        for i in range(len(r) - 1):
            (a, b), (c, d) = r[i], r[i + 1]; L = math.hypot(c - a, d - b); g = math.atan2(c - a, d - b); k = 0.3
            while k < L:
                x, z = a + (c - a) * k / L, b + (d - b) * k / L; k += 0.74
                if da_casa(x, z) < 0.3 and QUAL != "festa" and (QUAL != "ginasio" or math.hypot(x, z) < 17): continue
                for s in (-0.5, 0.5):
                    px, pz = x + math.cos(g) * s * 1.06, z - math.sin(g) * s * 1.06
                    cx(0.98, 0.66, 0.13, (px, pz, relevo(px, pz) - 0.045), R.choice(["creme", "creme2", "branco"]) + "|pedra", 0.05, rot=g + R.uniform(-.07, .07), segs=2)
    recolher()
    if QUAL == "cinema":
        por(rolo, -8.6, 6.6, 40, 1.0, 1.5); por(carrinho, 5.9, 9.4, -25, 1.0, 1.0) if False else por(carrinho, 4.6, 12.3, 190, 1.0, 1.1); por(claquete, -10.9, 1.4, 62, 1.0, 1.3); por(rolo, 10.6, -3.4, -65, 0.8, 1.3)
        for x, z, g in ((-3.6, 12.6, 175), (8.9, 12.0, 215)): por(lambda: banco("coral"), x, z, g, 1, 0.95)
        L_ = ((-7.6, 9.3), (3.2, 9.9), (9.6, 7.4), (-10.2, -5.5), (10.4, -7.6))
    if QUAL == "fliperama":
        por(alavanca, 8.3, 5.0, -35, 1.0, 1.5); por(lambda: pilha_de_blocos(1), -8.9, -2.6, 60, 1.0, 1.4); por(ficha, -3.4, 10.4, 15, 0.9, 1.0); por(lambda: pilha_de_blocos(2), 9.0, -3.6, -70, 0.9, 1.3)
        for x, z, g in ((2.2, 11.3, 185), (-7.4, 8.7, 140)): por(lambda: banco("lilas2"), x, z, g, 1, 0.95)
        L_ = ((6.4, 7.0), (-3.0, 6.9), (-8.6, 5.3), (8.8, 1.4), (-8.8, -6.4))
    if QUAL == "oficina":
        por(guindaste, 8.6, 3.4, -60, 1.0, 1.9); por(lambda: caixotes(1), -8.6, 0.2, 20, 1.0, 1.4); por(engrenagem, 4.8, 9.6, 200, 1.0, 1.1); por(lambda: caixotes(4), 8.4, -4.6, 75, 0.9, 1.3); por(engrenagem, -8.9, -4.4, 80, 0.75, 1.0)
        for x, z, g in ((0.2, 10.9, 180), (-6.4, 9.3, 150)): por(lambda: banco("telha2"), x, z, g, 1, 0.95)
        L_ = ((-4.4, 6.0), (3.4, 6.7), (-9.4, 3.2), (9.4, -1.0))
    if QUAL == "ginasio":
        por(saco, 19.3, -5.0, -70, 1.0, 1.2); por(pneus, 18.9, -1.8, 0, 1.0, 0.8); por(halteres, 5.6, -19.2, 160, 1.0, 1.1); por(saco, 1.4, -19.6, 180, 1.0, 1.2); por(pneus, -2.2, -19.4, 0, 0.9, 0.8)
        for x, z, g in ((19.6, -8.6, 280), (8.8, -18.5, 155)): por(lambda: banco("coral"), x, z, g, 1, 0.95)
        L_ = ((18.8, -11.0), (11.6, -17.8), (19.0, 4.6), (-9.0, -17.2), (-19.0, 3.0), (3.0, 19.0))
    if QUAL == "festa":
        por(F.portal_festa, -0.5, -26.0, 180, 1.05, 2.2) if False else None
        for x, z, k in ((-4.6, -27.4, 1), (3.8, -27.4, 2), (-26.4, 2.0, 3), (26.4, -6.0, 4)): por(lambda: baloes(k), x, z, 0, 1.0, 0.7)
        L_ = ((-3.0, -28.2), (2.2, -28.2), (-26.6, -12.0), (26.6, 8.0), (-12.0, 27.6), (12.0, 27.6), (-26.4, 15.0))
    for x, z in L_: poste(x, z, relevo(x, z), 2.7); marca("luz", (x, z, relevo(x, z) + 2.9), tipo="luz", cor="#ffcb7a", raio=6.2); OCUPADO.append((x, z, 0.35))
    recolher()
    def livre(x, z, folga=0.0):
        if math.hypot(x, z) > borda(math.atan2(x, z)) * (0.985 if folga <= 0 else 0.925): return False
        if da_casa(x, z) < 0.25 + folga or do_rumo(x, z) < 1.3 + folga: return False
        d = math.atan2(ATE[0] - DE[0], ATE[1] - DE[1]); u, v = x - ATE[0], z - ATE[1]
        if abs(u * math.cos(d) - v * math.sin(d)) < 1.7 + folga and u * math.sin(d) + v * math.cos(d) < 0.6: return False
        return all(math.hypot(x - a, z - b) > q + folga for a, b, q in OCUPADO)
    rx, rz = I["rx"], I["rz"]; area = rx * rz / 200
    def plantar_(n, tenta, folga, f, r, quem=lambda x, z: True):
        k = 0
        for t in range(tenta):
            if k >= n: break
            x, z = R.uniform(-rx, rx), R.uniform(-rz, rz)
            if not quem(x, z) or not livre(x, z, folga): continue
            f(x, z, t); OCUPADO.append((x, z, r)); k += 1; recolher()
    # trees behind and beside, never between the bridge and the front
    frente = lambda x, z: do_rumo(x, z) > 4.0
    tons = dict(cinema=["cereja", "cereja2", "folha"], fliperama=["folha2", "cereja", "folha"], oficina=["folha", "folha", "folha2"], ginasio=["folha", "folha2"], festa=["cereja", "folha", "folha2", "cereja2"])[QUAL]
    plantar_(round(13 * area ** 0.7), 1600, 0.85, lambda x, z, t: arvore(x, z, relevo(x, z), R.uniform(0.9, 1.35), R.choice(tons), t), 1.5, frente)
    plantar_(round(26 * area ** 0.7), 1600, 0.3, lambda x, z, t: moita(x, z, relevo(x, z), R.uniform(0.7, 1.2), R.choice(["folha2", "folha"]), R.choice([None, "flor2", "flor", "flor3"]), t), 0.45)
    for t in range(round(190 * area ** 0.8)):
        x, z = R.uniform(-rx, rx), R.uniform(-rz, rz)
        if livre(x, z, 0.05): florzinha(x, z, relevo(x, z), R.choice(["flor", "flor2", "flor3", "branco"]), R.uniform(0.9, 1.5))
    gramado(SAIDA.replace(".glb", ".grama"), ((-rx - 2, -rz - 2), (rx + 2, rz + 2)), lambda x, z: livre(x, z, -0.05), relevo)

if PARTE == "ilha": ilha()
else: globals()["casca_" + QUAL]()
terminar(SAIDA, RAPIDO)
