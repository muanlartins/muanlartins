# The islands of the live's places (mundo/ilhas.md): the ground each stands on, its bridge, its garden, and the building
# one walks into. The rooms themselves are salas.py's, the gym's arena and the party's house the live's own.
#   blender -b --factory-startup --python scripts/mundo/blender/lugares.py -- <out.glb> <ilha|casca>-<place> [--rapido]
# In each island's own metres, its middle at the origin. The building (`casca`) goes apart: the page opens it as one comes in.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from terra import *
from mapa import ILHAS, PONTES, SAIDAS, borda_de, relevo_da_praca, saem_de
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
    tribunal=[(SX, SZ + 0.4, 6.6, 6.0, 0)], escola=[(SX, SZ + 0.3, 6.3, 5.4, 0)], teatro=[(SX, SZ + 0.4, 7.1, 7.0, 0)], estudio=[(SX, SZ + 0.3, 6.1, 5.2, 0)], analise=[(SX, SZ + 0.3, 6.3, 5.5, 0)], consultorio=[(SX, SZ + 0.4, 5.4, 4.9, 0)],
    estadio=[(0, 0, 13.6, 8.6, 0), (0, -10.4, 11.0, 2.2, 0)],
)[QUAL]
REDONDO = [(0, 0, 17.2)] if QUAL == "ginasio" else []
def local(p): return (p[0] - I["x"], p[1] - I["z"])
DE, ATE = (local(p) for p in PONTES[QUAL])
SAI = [local(p) for p in saem_de(QUAL)] # the bridges that leave from here
MAIS = [(local(a), local(b)) for k, (a, b) in PONTES.items() if k.startswith(QUAL + "_")] # and the others it builds, which come here
# the ways on foot, from each bridge to the door
RUMOS = dict(
    cinema=[[ATE, (-6.5, 11.2), (-1.2, 10.6), (0, 7.4)], [(1.0, 10.4), (7.5, 9.6), (11.2, 5.4), *SAI]],
    fliperama=[[ATE, (4.4, 9.8), (0.8, 8.2), (0, 5.6)], [(-0.6, 8.2), (-5.2, 7.4), (-9.2, 2.6), *SAI]],
    oficina=[[ATE, (-8.6, 5.6), (-3.6, 7.6), (0, 7.2), (0, 5.6)]],
    ginasio=[[ATE, (16.9, -15.4), (13.0, -13.0)]], festa=[[ATE, (-0.45, -26.2), (-0.5, -22.6)]],
)
def rodear(p, r):
    """From a bridge round the building to its front door."""
    a = math.atan2(*p); n = max(1, round(abs(a) * r / 2.4)); return [p] + [(math.sin(a * (1 - k / n)) * r, math.cos(a * (1 - k / n)) * r) for k in range(n)] + [(0, r), (0, PZ - 0.4)]
if QUAL == "festa": RUMOS["festa"] += [[p, (p[0] * 0.93, p[1])] for p in SAI]
if QUAL == "ginasio": RUMOS["ginasio"] += [[(math.sin(a) * 18.9, math.cos(a) * 18.9) for a in [math.atan2(13.0, -13.0) + (math.atan2(*p) - math.atan2(13.0, -13.0)) * k / 20 for k in range(21)]] + [p] for p in SAI]
if QUAL == "estadio":
    CANTOS = lambda p: [p, (p[0], -13.6) if p[1] < -9 else p] # round the pitch on its west side: from the gym's bridge to the south, and on to the others
    RUMOS["estadio"] = [[ATE, (ATE[0], -14.0), (-12.4, -12.6), (-15.3, -8.0), (-15.6, 0), (-15.2, 7.6), (-11.0, 10.6), (0, 10.9), (11.0, 10.4), SAI[1]], [(-3.0, 10.9), SAI[0]], [(0, 10.9), (0, 9.2)]]
RUMOS = RUMOS[QUAL] if QUAL in RUMOS else [rodear(p, {"teatro": 12.6, "estudio": 10.7, "consultorio": 9.7}.get(QUAL, 11.6)) for p in [ATE, *SAI, *[b for a, b in MAIS]]]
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

def caixa(w, d, h, cor, topo, z0, teto="nada"):
    """A building as big as its room: the back wall at z0."""
    cx(w, d, h + 0.15, (0, z0 + d / 2, -0.15), cor, 0.12, segs=3); cx(w + 0.3, d + 0.3, 0.36, (0, z0 + d / 2, h - 0.1), topo, 0.1, segs=3); cx(w + 0.16, d + 0.16, 0.5, (0, z0 + d / 2, -0.15), topo, 0.07, segs=2)
def dos_lados(w, zs, y, f):
    for s in (-1, 1):
        for z in zs: grupo(f, (s * w / 2, z, y), s * math.pi / 2)
def casca_tribunal():
    w, zf = 12.7, 5.65; caixa(w, 11.2, 5.3, "creme", "branco", -5.55)
    dos_lados(w, (-3.4, -0.6, 2.2), 0, lambda: F.janelas_((0,), 0.02, 1.5, 1.1, 2.3, "branco"))
    for k in range(3): cx(11.2 - k * 0.7, 2.6 - k * 0.5, 0.15, (0, zf + 1.1 - k * 0.22, -0.15 + k * 0.05), "creme2|pedra", 0.04, segs=2) if k == 0 else None
    for x in (-4.9, -2.95, 2.95, 4.9): F.coluna(x, zf + 1.35, 0.0, 4.75, 0.36, "branco")
    cx(11.3, 2.0, 0.55, (0, zf + 0.75, 4.75), "branco", 0.08, segs=3); F.placa_("TRIBUNAL", zf + 1.78, 5.03, 5.4, 0.58); F.frontao(11.4, 2.3, zf + 1.6, 5.3, 1.7, "creme", "branco")
    def bal():
        fio([(0, 0, -0.45), (0, 0, 0.62)], 0.07, "dourado", 10); fio([(-0.78, 0, 0.3), (0, 0, 0.44), (0.78, 0, 0.3)], 0.055, "dourado", 10); bola(0.13, (0, 0, 0.66), "dourado", segs=14)
        for s in (-1, 1): [fio([(s * 0.78, 0, 0.3), (s * 0.78 + k * 0.24, 0, -0.2)], 0.016, "dourado", 5) for k in (-1, 1)]; torno(curva([(0.3, 0.14), (0.26, 0.04), (0, 0)], 3), (s * 0.78, 0, -0.32), "dourado", 20)
    grupo(bal, (0, zf + 1.75, 6.12)); F.portas_(zf + 0.06, "telha2", 2.9); F.janelas_((-3.9, 3.9), zf + 0.06, 1.4, 1.2, 2.3, "branco")
    telhado_aguas(12.9, 10.6, 1.9, 5.5, "telha2", 0.5, 3, parede="creme") if False else cx(11.4, 9.6, 0.5, (0, -0.1, 5.5), "telha2", 0.2, segs=3)
    torno(curva([(1.9, 0), (1.9, 0.9), (2.05, 1.0), (2.05, 1.16)], 2), (0, -0.6, 5.9), "branco", 36); torno(curva([(1.95, 0), (1.8, 0.75), (1.15, 1.5), (0.0, 1.85)], 6), (0, -0.6, 7.05), "telha2", 36); bola(0.24, (0, -0.6, 9.0), "dourado", segs=16)
    for i in range(10): x, z, _ = polar(1.93, TAU * i / 10); cx(0.34, 0.12, 0.6, (x, -0.6 + z, 6.15), "janela", 0.03, rot=TAU * i / 10, segs=1)
    marca("luz", (0, zf + 2.4, 2.4), tipo="luz", cor="#ffd08a", raio=5.5)
def casca_escola():
    w, zf = 12.1, 5.1; caixa(w, 10.2, 4.3, "manteiga", "branco", -5.05); dos_lados(w, (-3.2, -0.2, 2.8), 0, lambda: F.janelas_((0,), 0.02, 1.25, 1.5, 1.6, "branco"))
    telhado_aguas(12.9, 11.0, 2.5, 4.5, "telha1", 0.46, 5, parede=("manteiga|nada", (-4.95, 4.95), 12.0)); F.portas_(zf + 0.05, "verde" if "verde" in CORES else "menta2", 2.6); F.janelas_((-4.3, -2.6, 2.6, 4.3), zf + 0.04, 1.25, 1.15, 1.6, "branco")
    # the bell tower over the door
    cx(3.6, 1.7, 6.6, (0, zf - 0.55, 0.0), "manteiga", 0.08, segs=3) if False else cx(3.5, 1.5, 3.9, (0, zf - 0.55, 3.1), "manteiga", 0.08, segs=3); cx(3.9, 1.9, 0.28, (0, zf - 0.55, 6.9), "branco", 0.07, segs=3); F.placa_("ESCOLA", zf + 0.28, 3.55, 3.9, 0.6)
    o = cil(0.72, 0.16, (0, zf + 0.25, 5.35), "branco|nada", bevel=0.04, base=False, verts=36); o.rotation_euler = Euler((math.pi / 2, 0, 0)); torno([(0.7, 0), (0.7, 0.1), (0.82, 0.1), (0.82, 0)], (0, 0, 0), "madeira2", 36).rotation_euler if False else None
    fio([(math.sin(TAU * i / 32) * 0.76, zf + 0.3, 5.35 + math.cos(TAU * i / 32) * 0.76) for i in range(33)], 0.07, "telha2|nada", 8); fio([(0, zf + 0.37, 5.35), (0, zf + 0.37, 5.87)], 0.04, "navy"); fio([(0, zf + 0.37, 5.35), (0.34, zf + 0.37, 5.2)], 0.05, "navy")
    for x in (-1.45, 1.45):
        for z in (-1.1, 0.0): cx(0.24, 0.24, 1.5, (x, zf + z, 7.1), "branco", 0.04, segs=2)
    torno(curva([(0.06, 0.95), (0.2, 0.9), (0.34, 0.55), (0.4, 0.2), (0.56, 0), (0.5, -0.02), (0, 0.1)], 4), (0, zf - 0.55, 7.3), "dourado", 28); bola(0.11, (0, zf - 0.55, 7.28), "navy", segs=12); grupo(lambda: telhado_aguas(3.9, 2.1, 1.3, 8.5, "telha1", 0.4, 6, parede=("manteiga|nada", (-0.8, 0.8), 3.4)), (0, zf - 0.55, 0))
    fio([(4.9, zf - 0.2, 6.0), (4.9, zf - 0.2, 8.6)], 0.05, "branco"); cx(1.3, 0.04, 0.8, (5.55, zf - 0.2, 7.7), "telha2|nada", 0.02, segs=1); bola(0.1, (4.9, zf - 0.2, 8.65), "dourado", segs=12); marca("luz", (0, zf + 1.9, 2.2), tipo="luz", cor="#ffd08a", raio=5.0)
def casca_teatro():
    w, zf = 13.7, 6.6; caixa(w, 13.2, 6.1, "rosa", "creme", -6.55); dos_lados(w, (-3.8, -0.4, 3.0), 0, lambda: (F.janelas_((0,), 0.02, 1.4, 1.2, 2.5, "creme"), cx(1.5, 0.14, 0.16, (0, 0.06, 4.5), "dourado", 0.05, segs=3)))
    cx(10.4, 5.0, 2.6, (0, -3.6, 6.0), "rosa", 0.15, segs=3); cx(10.8, 5.4, 0.34, (0, -3.6, 8.5), "creme", 0.1, segs=3) # the fly tower over the stage
    for s in (-1, 1):
        cil(1.35, 6.6, (s * 5.6, zf - 0.3, -0.1), "rosa", bevel=0.1, verts=36); torno(curva([(1.62, 0), (1.5, 0.2), (1.25, 0.95), (0.35, 1.9), (0, 2.2)], 5), (s * 5.6, zf - 0.3, 6.5), "telha2", 32); bola(0.2, (s * 5.6, zf - 0.3, 8.8), "dourado", segs=14); torno([(1.36, 0), (1.5, 0.07), (1.36, 0.14)], (s * 5.6, zf - 0.3, 3.6), "dourado", 32)
        for a in (-0.5, 0.5): X, Z = s * 5.6 + math.sin(a) * 1.3, zf - 0.3 + math.cos(a) * 1.3; grupo(lambda: (cx(0.66, 0.16, 1.7, (0, 0, 1.3), "creme", 0.06, segs=3), cx(0.48, 0.2, 1.5, (0, 0, 1.4), "janela", 0.04, segs=2), cx(0.62, 0.16, 1.3, (0, 0, 4.2), "creme", 0.06, segs=3), cx(0.44, 0.2, 1.1, (0, 0, 4.3), "janela", 0.04, segs=2)), (X, Z, 0), a)
    F.portas_(zf + 0.05, "coral", 2.8); F.janelas_((-2.9, 2.9), zf + 0.05, 1.2, 1.3, 2.2, "creme")
    # the canopy, the name, the star in its arch
    cx(7.6, 1.7, 0.42, (0, zf + 0.85, 3.25), "coral|nada", 0.12, segs=4); cx(7.7, 1.8, 0.12, (0, zf + 0.85, 3.2), "dourado", 0.04, segs=2); F.lampadas((-3.6, zf + 1.78, 3.46), (3.6, zf + 1.78, 3.46), 13, 0.085)
    F.placa_("TEATRO", zf + 0.5, 4.75, 6.4, 0.95); fio([(math.cos(math.pi * i / 24) * 3.5, zf + 0.1, 5.9 + math.sin(math.pi * i / 24) * 1.9) for i in range(25)], 0.2, "dourado", 10)
    o = contorno_plano("arco", [(math.cos(math.pi * i / 24) * 3.45, math.sin(math.pi * i / 24) * 1.85) for i in range(25)], 0.9, (0, 0, 0), M("creme")); suave(o, False); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(0, zf - 0.86, 5.9); grupo(lambda: F.estrela(0.75, "lampada", 0.14), (0, zf + 0.1, 6.75))
    marca("luz", (0, zf + 2.0, 2.4), tipo="luz", cor="#ffc27a", raio=6.5)
def casca_estudio():
    w, zf = 11.7, 4.9; caixa(w, 9.8, 4.4, "lilas", "branco", -4.85); dos_lados(w, (-2.4, 1.6), 0, lambda: [cx(1.0, 0.16, 1.6, (k * 1.15, 0.0, 1.5), ("lilas2|nada", "telha2|nada")[k % 2], 0.2, segs=4) for k in (-1, 0, 1)])
    F.portas_(zf + 0.05, "telha2", 2.6); F.placa_("ESTÚDIO", zf + 0.22, 3.55, 5.0, 0.72)
    for s in (-1, 1): # round windows, like speakers
        for r, c, e in ((1.25, "branco", 0.2), (1.02, "navy|nada", 0.26), (0.7, "feltro" if "feltro" in CORES else "telha2|nada", 0.32), (0.26, "dourado", 0.42)): o = cil(r, e, (s * 3.9, zf + 0.02, 1.95), c, bevel=0.06, base=False, verts=40); o.rotation_euler = Euler((math.pi / 2, 0, 0))
    def micro():
        torno(curva([(1.0, 0), (0.9, 0.15), (0.2, 0.3), (0.16, 0.9)], 4), (0, 0, 0), "navy", 28); fio([(math.cos(math.pi * i / 16 + math.pi) * 1.3, 0, 2.1 + math.sin(math.pi * i / 16 + math.pi) * 1.2) for i in range(17)], 0.12, "navy", 10)
        torno(curva([(0.0, 0.0), (0.7, 0.12), (0.92, 0.5), (0.92, 1.1)], 5), (0, 0, 1.2), "coral|nada", 34); torno([(0.94, 0), (1.0, 0.07), (0.94, 0.14)], (0, 0, 2.3), "dourado", 34); torno(curva([(0.9, 0), (0.92, 0.5), (0.75, 1.0), (0.35, 1.3), (0, 1.38)], 6), (0, 0, 2.44), "branco", 34)
        for k in range(7): a = math.pi * k / 7; fio([(math.sin(a) * 0.93 * math.cos(t) , math.cos(a) * 0.93 * math.cos(t), 2.62 + 1.2 * math.sin(t)) for t in [math.pi * i / 16 for i in range(17)]], 0.025, "cinza" if "cinza" in CORES else "navy", 6)
        for r in (1.75, 2.35):
            for s in (-1, 1): fio([(s * math.cos(t) * r, 0, 2.8 + math.sin(t) * r) for t in [(i - 5) * 0.11 for i in range(11)]], 0.075, "magia2", 8)
    grupo(micro, (0, 0.8, 4.6)); marca("luz", (0, zf + 1.9, 2.3), tipo="luz", cor="#b9c6ff", raio=5.0); marca("luz", (0, 1.5, 7.0), tipo="luz", cor="#9cb8ff", raio=5.0)
def casca_analise():
    w, zf = 12.1, 5.2; caixa(w, 10.4, 4.7, "telha2", "branco", -5.15); dos_lados(w, (-2.9, 0, 2.9), 0, lambda: (cx(2.2, 0.14, 2.6, (0, 0, 1.0), "branco", 0.08, segs=3), cx(2.0, 0.2, 2.4, (0, 0, 1.1), "janela", 0.04, segs=2)))
    for s in (-1, 1):
        cx(4.0, 0.14, 2.9, (s * 3.75, zf, 0.9), "branco", 0.08, segs=3); cx(3.8, 0.2, 2.7, (s * 3.75, zf, 1.0), "janela", 0.04, segs=2); [cx(0.07, 0.26, 2.7, (s * 3.75 + k * 0.95, zf, 1.0), "branco", 0.02, segs=1) for k in (-1, 0, 1)]
    F.portas_(zf + 0.05, "coral", 2.6); F.placa_("SALA DE ANÁLISE", zf + 0.3, 4.35, 8.2, 0.72)
    def lupa(): # over the roof, a ball under the glass
        fio([(0.95, 0, 1.25), (2.1, 0, 0.1)], 0.24, "madeira2", 12); fio([(0.8, 0, 1.4), (1.05, 0, 1.15)], 0.28, "dourado", 12); fio([(math.sin(TAU * i / 40) * 1.45, 0, 2.3 + math.cos(TAU * i / 40) * 1.45) for i in range(41)], 0.19, "dourado", 12)
        o = cil(1.36, 0.06, (0, 0, 2.3), "ceu|nada", bevel=0.02, base=False, verts=44); o.rotation_euler = Euler((math.pi / 2, 0, 0)); bola(0.78, (0, 0.05, 2.3), "branco|nada", (1, 1, 0.62), 28)
        for a in range(5): bola(0.2, (math.sin(a * TAU / 5) * 0.46, 0.43, 2.3 + math.cos(a * TAU / 5) * 0.46), "telha2|nada", (1, 1, 0.35), 12)
        bola(0.22, (0, 0.5, 2.3), "telha2|nada", (1, 1, 0.35), 12)
    grupo(lupa, (-1.2, 1.5, 4.85), 0, 1.15); torno(curva([(0.5, 0), (0.4, 0.1), (0.14, 0.3), (0.12, 0.9)], 3), (4.3, -1.5, 4.8), "branco", 22); o = torno(curva([(1.3, 0.55), (0.9, 0.2), (0, 0)], 5), (0, 0, 0), "branco", 32); o.rotation_euler = Euler((-0.9, 0, 0.4)); o.location = P(4.3, -1.4, 5.7); marca("luz", (0, zf + 1.9, 2.3), tipo="luz", cor="#a9c8ff", raio=5.5)
def casca_consultorio():
    w, zf = 10.3, 4.5; caixa(w, 9.0, 4.0, "menta", "branco", -4.45); dos_lados(w, (-2.2, 1.6), 0, lambda: F.janelas_((0,), 0.02, 1.2, 1.5, 1.6, "branco"))
    telhado_aguas(11.2, 9.9, 3.0, 4.2, "telha4", 0.46, 9, parede=("menta|nada", (-4.4, 4.4), 10.2)); chamine(-3.2, -1.5, 5.6, 2.3); F.portas_(zf + 0.05, "coral", 2.5)
    for x in (-3.4, 3.4): vidraca(x, zf + 0.04, 1.25, 1.5, 1.5, "branco", "telha4", True)
    for x in (-4.6, -1.75, 1.75, 4.6): torno(curva([(0.16, 0), (0.1, 0.12), (0.1, 2.75), (0.17, 2.9)], 3), (x, zf + 1.35, 0.0), "branco", 18)
    cx(9.9, 1.9, 0.16, (0, zf + 0.75, 2.95), "branco", 0.05, segs=2); g = lambda u, t: Vector((-5.1 + 10.2 * t, -(zf + 1.85) + 2.1 * u, 3.1 + 0.85 * u)); escamas(g, 4, lambda t: 24, "telha4", 4, volta=False, solta=0.02)
    F.placa_("CONSULTÓRIO", zf + 1.85, 2.72, 4.6, 0.44); marca("luz", (0, zf + 1.2, 2.2), tipo="luz", cor="#ffcf96", raio=5.0)
    for s in (-1, 1): folhas([(s * 3.3, zf + 1.7, 0.3, 0.5), (s * 4.1, zf + 1.75, 0.28, 0.45), (s * 2.5, zf + 1.75, 0.25, 0.4)], "folha2", 90, 0.18, 3 + s); [florzinha(s * (2.4 + k * 0.45), zf + 1.95, 0.45, ("flor", "flor3", "flor2")[k % 3], 1.3) for k in range(5)]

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

def martelao():
    """A gavel one could sit on, on its block."""
    cil(1.1, 0.35, (0, 0, -0.03), "madeira2", bevel=0.08, verts=36); o = cil(0.52, 1.5, (0, 0, 0.95), "madeira", bevel=0.1, base=False, verts=32); o.rotation_euler = Euler((0, math.pi / 2, 0))
    for s in (-1, 1): o = cil(0.57, 0.2, (s * 0.5, 0, 0.95), "dourado", bevel=0.05, base=False, verts=32); o.rotation_euler = Euler((0, math.pi / 2, 0))
    fio([(0, 0.3, 1.0), (0, 2.2, 0.35)], 0.13, "madeira2", 12); bola(0.2, (0, 2.25, 0.33), "dourado", segs=14)
def obelisco(): cx(1.3, 1.3, 0.3, (0, 0, -0.04), "creme2|pedra", 0.06); cx(0.95, 0.95, 0.5, (0, 0, 0.26), "branco|pedra", 0.06); F.coluna(0, 0, 0.76, 1.9, 0.26, "branco"); bola(0.34, (0, 0, 2.95), "dourado", segs=20)
def balanco():
    for s in (-1, 1): fio([(s * 1.5, -0.8, 0), (s * 1.5, 0, 2.5), (s * 1.5, 0.8, 0)], 0.07, "telha2", 10)
    fio([(-1.5, 0, 2.5), (1.5, 0, 2.5)], 0.08, "telha2", 10)
    for x, c in ((-0.7, "coral"), (0.7, "dourado")): [fio([(x + k * 0.24, 0, 2.5), (x + k * 0.24, 0.1, 0.55)], 0.018, "navy", 6) for k in (-1, 1)]; cx(0.6, 0.28, 0.07, (x, 0.1, 0.5), c + "|nada", 0.03, segs=2)
def escorrega():
    for s in (-1, 1): fio([(s * 0.38, -1.3, 0), (s * 0.38, -1.1, 1.75), (s * 0.38, -1.1, 2.3)], 0.05, "coral", 8)
    for k in range(6): fio([(-0.38, -1.28 + k * 0.03, 0.25 + k * 0.28), (0.38, -1.28 + k * 0.03, 0.25 + k * 0.28)], 0.035, "coral", 8)
    cx(0.84, 0.6, 0.08, (0, -0.85, 1.7), "dourado", 0.03, segs=2); g = [(-0.6 + 2.6 * t, 1.72 - 1.5 * (t * t * (3 - 2 * t))) for t in [k / 12 for k in range(13)]]
    for (a, b), (c, d) in zip(g, g[1:]): L = math.hypot(c - a, d - b); cx(0.7, L + 0.03, 0.06, (0, (a + c) / 2, (b + d) / 2), "menta2|nada", 0.01, rx=math.atan2(b - d, c - a) * -1 if False else 0.0, segs=1).rotation_euler.rotate_axis("X", -math.atan2(b - d, c - a) if False else math.atan2(b - d, c - a))
    for s in (-1, 1): fio([(s * 0.37, a, b + 0.16) for a, b in g], 0.055, "menta2", 8)
def pilha_livros():
    for i, (c, w, g) in enumerate((("coral", 1.9, 0.1), ("telha2", 1.7, -0.25), ("dourado", 1.5, 0.3), ("menta2", 1.3, -0.1))): grupo(lambda: (cx(w, w * 0.72, 0.36, (0, 0, 0), c + "|nada", 0.06, segs=3), cx(w * 0.97, w * 0.7, 0.24, (0.05, 0.03, 0.06), "papel|nada" if "papel" in CORES else "branco|nada", 0.02, segs=1)), (0, 0, -0.03 + i * 0.36), g)
    bola(0.3, (0.1, 0, 1.68), "coral|nada", (1, 1, 0.94), 20); fio([(0.1, 0, 1.93), (0.15, 0, 2.1)], 0.03, "madeira2"); cx(0.24, 0.1, 0.03, (0.28, 0, 2.02), "folha2|nada", 0.012, segs=1)
def amarelinha():
    for i, xs in enumerate(((0,), (0,), (-0.5, 0.5), (0,), (-0.5, 0.5), (0,))):
        for x in xs: cx(0.9, 0.9, 0.1, (x, -2.5 + i * 0.98, -0.04), ("coral", "dourado", "menta2", "ceu", "rosa2", "lilas2")[i] + "|pedra", 0.03, segs=2)
def canhao_de_luz():
    for s in (-1, 1): fio([(s * 0.4, -0.3, 0), (s * 0.4, 0, 1.15)], 0.06, "navy", 8)
    cx(1.1, 0.8, 0.14, (0, -0.1, -0.03), "navy", 0.04); o = cil(0.42, 0.95, (0, 0, 1.2), "navy|nada", bevel=0.08, base=False, verts=30); o.rotation_euler = Euler((math.pi / 2 - 0.5, 0, 0)); o = cil(0.36, 0.06, (0, 0.44, 1.44), "lampada", bevel=0.02, base=False, verts=30); o.rotation_euler = Euler((math.pi / 2 - 0.5, 0, 0)); marca("luz", (0, 0.8, 1.6), tipo="luz", cor="#ffe2a0", raio=3.0)
def cartaz_(txt, cor):
    for s in (-1, 1): fio([(s * 0.75, 0, 0), (s * 0.75, 0, 2.5)], 0.06, "navy", 8); bola(0.1, (s * 0.75, 0, 2.55), "dourado", segs=12)
    cx(1.5, 0.1, 1.9, (0, 0, 0.5), "creme", 0.05); cx(1.3, 0.14, 1.7, (0, 0, 0.6), cor + "|nada", 0.03); grupo(lambda: F.estrela(0.42, "lampada", 0.05), (0, 0.08, 1.62)); letreiro(txt, 0.22, (0, 0.08, 0.85), "branco", 0.02)
def fone():
    """Headphones, standing."""
    fio([(math.cos(math.pi * i / 20) * 1.15, 0, 1.0 + math.sin(math.pi * i / 20) * 1.3) for i in range(21)], 0.15, "navy", 12); fio([(math.cos(math.pi * i / 20) * 1.02, 0, 1.0 + math.sin(math.pi * i / 20) * 1.12) for i in range(3, 18)], 0.13, "coral|nada", 10)
    for s in (-1, 1): o = cil(0.62, 0.34, (s * 1.12, 0, 0.72), "navy|nada", bevel=0.1, base=False, verts=32); o.rotation_euler = Euler((0, math.pi / 2, 0)); o = cil(0.55, 0.28, (s * 0.86, 0, 0.72), "coral|nada", bevel=0.13, base=False, verts=32); o.rotation_euler = Euler((0, math.pi / 2, 0)); o = cil(0.3, 0.04, (s * 1.31, 0, 0.72), "magia2", bevel=0.01, base=False, verts=28); o.rotation_euler = Euler((0, math.pi / 2, 0))
def nota(cor="dourado"): bola(0.36, (-0.45, 0, 0.3), cor + "|nada", (1.2, 0.85, 0.7), 20); bola(0.36, (0.65, 0, 0.45), cor + "|nada", (1.2, 0.85, 0.7), 20); fio([(-0.1, 0, 0.35), (-0.1, 0, 1.9), (1.0, 0, 2.1), (1.0, 0, 0.5)], 0.1, cor, 10); fio([(-0.1, 0, 1.68), (1.0, 0, 1.88)], 0.13, cor, 10)
def prancheta():
    for s in (-1, 1): fio([(s * 1.1, -0.1, 0), (s * 1.1, 0, 2.5)], 0.08, "madeira2", 8)
    cx(2.6, 0.12, 1.8, (0, 0, 0.75), "madeira2", 0.05); cx(2.4, 0.16, 1.6, (0, 0, 0.85), "folha2|nada", 0.03)
    for f in ([(0, -0.8), (0, 0.8)], [(math.sin(TAU * i / 24) * 0.35, math.cos(TAU * i / 24) * 0.35) for i in range(25)], [(-0.95, -0.5), (-0.5, 0.1), (-0.1, 0.35), (0.5, 0.1), (0.9, 0.45)]): fio([(a, 0.1, 1.65 + b) for a, b in f], 0.022, "branco", 6)
    for a, b, c in ((-0.95, -0.5, "coral"), (-0.5, 0.45, "coral"), (0.6, -0.4, "dourado"), (0.95, -0.1, "dourado")): bola(0.1, (a, 0.12, 1.65 + b), c + "|nada", segs=12)
def bolona(): bola(1.0, (0, 0, 0.94), "branco|nada", segs=32); [bola(0.34, (v[0] * 0.8, v[1] * 0.8, 0.94 + v[2] * 0.8), "telha2|nada", segs=14) for v in ((0, 1, 0), (0.85, 0.3, 0.4), (-0.85, 0.3, 0.4), (0.5, 0.3, -0.75), (-0.5, 0.3, -0.75), (0, 0.1, 1), (0.55, -0.7, 0.45), (-0.55, -0.7, 0.45), (0, -0.9, -0.4))]
def pedras_(semente):
    """Stones in balance."""
    y = -0.05
    for i, (r, h) in enumerate(((0.62, 0.42), (0.46, 0.34), (0.34, 0.27), (0.22, 0.2), (0.13, 0.15))): bola(1.0, (0.05 * math.sin(semente + i * 2), 0, y + h / 2), ("creme2", "branco", "lilas2")[(i + semente) % 3] + "|pedra", (r, h / 2 * 1.12, r * 0.86), 18); y += h
def rede_():
    for s in (-1, 1): fio([(s * 1.7, 0, 0), (s * 1.55, 0, 1.8)], 0.09, "madeira2", 10)
    for k in range(7): z = -0.42 + k * 0.14; fio([(-1.56 + 3.12 * t, z * math.sin(math.pi * t) ** 0.6 if 0 < t < 1 else 0, 1.5 - 0.85 * math.sin(math.pi * t)) for t in [i / 14 for i in range(15)]], 0.075, ("coral", "creme", "menta2")[k % 3] + "|nada", 7)
def laguinho():
    for i in range(18): x, z, _ = polar(1.75 + 0.1 * math.sin(i * 2.3), TAU * i / 18); bola(0.34, (x, z, 0.02), ("creme2", "branco", "lilas2")[i % 3] + "|pedra", (1, 0.6, 1), 12)
    cil(1.62, 0.06, (0, 0, -0.02), "agua", bevel=0.01, verts=48); [(cil(0.27, 0.03, (x, z, 0.05), "folha2|nada", bevel=0.01, verts=24), bola(0.1, (x, z, 0.13), c + "|nada", (1, 0.8, 1), 12)) for x, z, c in ((0.5, 0.4, "rosa2"), (-0.6, -0.3, "branco"), (0.1, -0.8, "flor"))]
def campo():
    """The stadium: a pitch among the clouds with a goal at each end, the stand on its north side, the board over it."""
    W, D = 11.4, 6.6 # half the pitch
    cx(2 * W + 3.6, 2 * D + 3.2, 0.2, (0, 0, -0.17), "creme2", 0.06, segs=2)
    for i in range(12): cx(2 * W / 12, 2 * D, 0.06, (-W + (i + 0.5) * 2 * W / 12, 0, 0.0), ("grama", "folha2")[i % 2] + "|grama" if False else ("menta2|nada", "folha2|nada")[i % 2], 0.004, segs=1)
    L = lambda pts: [cx(math.hypot(c - a, d - b) + 0.1, 0.11, 0.015, ((a + c) / 2, (b + d) / 2, 0.06), "branco|nada", 0.004, rot=math.atan2(-(d - b), c - a), segs=1) for (a, b), (c, d) in zip(pts, pts[1:])]
    L([(-W + .15, -D + .15), (W - .15, -D + .15), (W - .15, D - .15), (-W + .15, D - .15), (-W + .15, -D + .15)]); L([(0, -D + .15), (0, D - .15)]); L([(math.sin(TAU * i / 40) * 1.9, math.cos(TAU * i / 40) * 1.9) for i in range(41)])
    for s in (-1, 1): L([(s * (W - .15), -3.3), (s * (W - 2.6), -3.3), (s * (W - 2.6), 3.3), (s * (W - .15), 3.3)])
    recolher()
    for s, cor in ((-1, "telha2"), (1, "coral")): # the goals: 4 m wide
        X = s * W
        for z in (-2, 2): cil(0.09, 2.1, (X, z, 0.02), "branco|nada", bevel=0.02, verts=16); fio([(X, z, 2.1), (X + s * 0.55, z, 2.0), (X + s * 1.15, z, 0.05)], 0.05, cor, 8)
        fio([(X, -2, 2.12), (X, 2, 2.12)], 0.09, "branco", 10); fio([(X + s * 1.15, -2, 0.06), (X + s * 1.15, 2, 0.06)], 0.05, cor, 8)
        for k in range(13): z = -2 + k / 3; fio([(X + s * 0.05, z, 2.1), (X + s * 0.55, z, 1.98), (X + s * 1.15, z, 0.06)], 0.012, "branco", 4)
        for k in range(7): t = k / 6; a, b = (s * (0.55 + 0.6 * t), 1.98 - 1.92 * t); fio([(X + a, -2, b), (X + a, 2, b)], 0.012, "branco", 4)
        for z in (-2, 2): [fio([(X, z, 0.35 * k), (X + s * (1.15 - 0.1 * k), z, 0.35 * k)], 0.012, "branco", 4) for k in range(1, 6)]
        recolher()
    # low walls round it, open in the middle of the south side and by the corners
    for x, z, w, d in ((-7.1, D + 1.0, 8.2, 0.24), (7.1, D + 1.0, 8.2, 0.24), (-W - 1.5, -4.6, 0.24, 4.2), (-W - 1.5, 4.6, 0.24, 4.2), (W + 1.5, -4.6, 0.24, 4.2), (W + 1.5, 4.6, 0.24, 4.2)): cx(w, d, 0.72, (x, z, 0), "branco|nada", 0.05, segs=3); cx(w + 0.06, d + 0.06, 0.14, (x, z, 0.3), "telha2|nada", 0.03, segs=2)
    # the stand
    for k in range(3):
        z = -D - 2.0 - k * 1.0; cx(17.5, 1.0, 0.34 + k * 0.42, (0, z, -0.05), "creme|pedra", 0.04, segs=2)
        for i in range(17): x = -8.0 + i * 1.0; c = ("telha2", "branco", "coral")[0 if i < 7 else 1 if i < 10 else 2] + "|nada"; cx(0.72, 0.56, 0.1, (x, z + 0.05, 0.3 + k * 0.42 + 0.3), c, 0.04, segs=3); cx(0.72, 0.1, 0.5, (x, z - 0.27, 0.3 + k * 0.42 + 0.3), c, 0.04, segs=3); cx(0.14, 0.34, 0.32, (x, z, 0.28 + k * 0.42), "navy|nada", 0.02, segs=1)
        recolher()
    for s in (-1, 0, 1): fio([(s * 8.4, -D - 4.7, 0), (s * 8.4, -D - 4.7, 5.0), (s * 8.4, -D - 1.2, 5.7)], 0.13, "navy", 10)
    def toldo(u, t): return (-9.2 + 18.4 * t, -D - 5.0 + 4.2 * u, 5.0 + 0.85 * u + 0.12 * math.sin(t * 18 * math.pi))
    vs = [toldo(u / 6, t / 144) for u in range(7) for t in range(145)]; fs = [(j * 145 + i, j * 145 + i + 1, (j + 1) * 145 + i + 1, (j + 1) * 145 + i) for j in range(6) for i in range(144)]
    for q, c in enumerate(("telha2", "branco")): o = malha("toldo", vs, [f for n, f in enumerate(fs) if ((n % 144) // 8) % 2 == q], M(c + "|nada")); o["aberto"] = 1; v = o.modifiers.new("s", "SOLIDIFY"); v.thickness = 0.06; aplicar(o)
    recolher()
    cx(5.4, 0.4, 2.0, (0, -D - 4.9, 6.2), "navy|nada", 0.12, segs=4); cx(5.7, 0.3, 2.3, (0, -D - 4.98, 6.05), "dourado", 0.14, segs=4); marca("tela", (0, -D - 4.68, 7.2), tipo="placar", larg=5.0, alto=1.7)
    for s in (-1, 1): fio([(s * 1.9, -D - 4.9, 5.0), (s * 1.9, -D - 4.9, 6.2)], 0.1, "navy", 8)
    for x in (-W - 1.9, W + 1.9): # the floodlights
        for z in (-D - 1.2, D + 1.4):
            fio([(x, z, 0), (x, z, 6.2)], 0.12, "navy", 10); cil(0.34, 0.3, (x, z, -0.02), "creme2", bevel=0.05); g = math.atan2(-x, -z)
            def farol(): cx(1.5, 0.22, 0.95, (0, 0, 0), "navy|nada", 0.06, segs=3); [bola(0.17, (-0.5 + i * 0.5, 0.11, 0.26 + j * 0.44), "lampada", (1, 1, 0.5), 12) for i in range(3) for j in range(2)]
            grupo(farol, (x, z, 6.1), g); marca("luz", (x * 0.8, z * 0.75, 3.0), tipo="luz", cor="#fff2cf", raio=7.5)
    recolher()
    def portico(): [F.coluna(s * 1.9, 0, -0.03, 3.0, 0.3, "branco") for s in (-1, 1)]; cx(4.9, 0.5, 0.95, (0, 0, 2.95), "navy", 0.14, segs=4); letreiro("ESTÁDIO", 0.62, (0, 0.28, 3.42), "lampada", 0.06, 0.03); [bola(0.26, (s * 2.45, 0, 4.1), "dourado", segs=14) for s in (-1, 1)]; fio([(-2.45, 0, 3.9), (2.45, 0, 3.9)], 0.08, "dourado", 8)
    grupo(portico, (0, D + 1.5, 0))

def ilha():
    terreno(borda, relevo, 17.0 if QUAL != "festa" else 22.0); recolher()
    if QUAL in ("cinema", "fliperama", "oficina", "tribunal", "escola", "teatro", "estudio", "analise", "consultorio"): # the floor the building stands on, out to its porch
        w, f, fundo = dict(cinema=(13.7, 9.6, -6.1), tribunal=(13.4, 8.6, -5.9), escola=(12.8, 7.6, -5.4), teatro=(14.4, 9.0, -6.9), estudio=(12.3, 7.0, -5.2), analise=(12.8, 7.4, -5.5), consultorio=(11.0, 6.9, -4.8)).get(QUAL, (12.3, 6.4, -5.1))
        cx(w, f - fundo, 0.3, (SX, SZ + (f + fundo) / 2, -0.19), "creme2", 0.06, segs=2); cx(w - 0.5, f - fundo - 0.5, 0.02, (SX, SZ + (f + fundo) / 2, 0.1 if QUAL in ("cinema", "fliperama", "oficina") else 0.07), "creme", 0.005, segs=1)
    elif QUAL == "ginasio":
        cil(17.1, 0.2, (0, 0, -0.19), "creme2", bevel=0.06, verts=96)
    # the bridge here, and the ground it leaves from
    par = dict(cinema="praca", fliperama="praca", festa="praca").get(QUAL)
    y0 = (relevo_da_praca(*PONTES[QUAL][0]) if par else -0.03) + 0.12; L = math.hypot(ATE[0] - DE[0], ATE[1] - DE[1])
    grupo(lambda: ponte(L, y0, relevo(*ATE) + 0.12), (*DE, 0), math.atan2(ATE[0] - DE[0], ATE[1] - DE[1])); recolher()
    for a, b in MAIS: grupo(lambda: ponte(math.hypot(b[0] - a[0], b[1] - a[1]), 0.09, relevo(*b) + 0.12), (*a, 0), math.atan2(b[0] - a[0], b[1] - a[1])); recolher()
    if QUAL == "estadio": campo(); recolher()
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
    def bancos(cor, *l): [por(lambda: banco(cor), x, z, g, 1, 0.95) for x, z, g in l]
    if QUAL == "estadio":
        por(bolona, 11.0, 10.4, 20, 0.8, 1.2); por(lambda: cartaz_("FINAL", "telha2"), -8.0, 12.2, -14, 1.0, 1.0); L_ = ((-4.0, 9.9), (4.0, 9.9), (-16.6, -5.0), (-16.6, 6.0), (13.6, 9.6))
    if QUAL == "tribunal":
        por(martelao, 9.3, 7.0, -50, 0.9, 1.7); [por(obelisco, x, z, 0, 0.9, 0.8) for x, z in ((-3.6, 8.3), (3.6, 8.3))]; bancos("telha2", (-8.6, 8.0, 145), (3.4, 13.0, 190)); L_ = ((-2.2, 12.9), (7.6, 10.4), (-10.0, 4.6), (9.9, -3.4), (-9.9, -4.6))
    if QUAL == "escola":
        por(balanco, -9.9, 5.0, 65, 0.9, 1.9); por(escorrega, 9.4, 3.4, -35, 0.9, 1.9); por(pilha_livros, 5.3, 8.4, 200, 0.8, 1.1); por(amarelinha, -5.6, 8.6, 60, 0.75, 2.0); bancos("dourado", (2.6, 13.2, 190), (-9.6, -4.4, 90)); L_ = ((-2.3, 8.6), (2.3, 8.0), (-9.0, 9.2), (9.7, -2.6), (-9.4, -7.4))
    if QUAL == "teatro":
        [por(canhao_de_luz, x, z, g, 1.0, 1.0) for x, z, g in ((-3.9, 10.6, 200), (3.9, 10.6, 160))]; por(lambda: cartaz_("HOJE", "coral"), -8.7, 5.4, -58, 1.0, 1.0); por(lambda: cartaz_("FOFOCA", "telha2"), 8.7, 5.4, 58, 1.0, 1.0); bancos("coral", (-3.4, 14.2, 175), (6.2, 12.6, 205)); L_ = ((-7.0, 11.0), (8.0, 10.2), (-10.6, -1.6), (10.6, -3.6))
    if QUAL == "estudio":
        por(fone, -8.8, 3.6, 60, 0.95, 1.5); por(nota, 8.6, 4.6, -50, 0.9, 1.1); por(lambda: nota("coral"), 4.6, 8.6, -20, 0.6, 0.8); bancos("lilas2", (-3.6, 11.8, 165), (8.6, -3.2, 270)); L_ = ((-4.4, 7.4), (2.2, 7.6), (-8.9, -3.4), (8.9, 0.6))
    if QUAL == "analise":
        por(prancheta, -7.6, 6.4, -50, 0.95, 1.4); por(bolona, 8.8, 5.8, -30, 1.0, 1.3); bancos("telha2", (3.6, 12.2, 190), (-5.0, 11.4, 155)); L_ = ((-3.0, 8.4), (3.2, 8.2), (-9.4, 2.2), (9.5, -3.0))
    if QUAL == "consultorio":
        por(laguinho, 7.9, 4.6, 0, 0.95, 1.95); por(rede_, -7.6, 4.4, 60, 1.0, 1.9); por(lambda: pedras_(1), 4.6, 7.0, 0, 1.0, 0.7); por(lambda: pedras_(2), -7.9, -1.6, 0, 0.8, 0.7); bancos("menta2", (2.8, 11.0, 190)); L_ = ((-3.0, 7.4), (2.4, 7.4), (-8.0, 0.8), (8.0, 0.6))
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
    tons = dict(cinema=["cereja", "cereja2", "folha"], fliperama=["folha2", "cereja", "folha"], oficina=["folha", "folha", "folha2"], ginasio=["folha", "folha2"], festa=["cereja", "folha", "folha2", "cereja2"], estadio=["folha", "folha2"], tribunal=["folha", "cereja2"], escola=["folha2", "folha", "cereja"], teatro=["cereja", "cereja2", "folha2"], estudio=["cereja2", "folha"], analise=["folha2", "folha"], consultorio=["cereja", "folha", "folha2"])[QUAL]
    plantar_(round(13 * area ** 0.7), 1600, 0.85, lambda x, z, t: arvore(x, z, relevo(x, z), R.uniform(0.9, 1.35), R.choice(tons), t), 1.5, frente)
    plantar_(round(26 * area ** 0.7), 1600, 0.3, lambda x, z, t: moita(x, z, relevo(x, z), R.uniform(0.7, 1.2), R.choice(["folha2", "folha"]), R.choice([None, "flor2", "flor", "flor3"]), t), 0.45)
    for t in range(round(190 * area ** 0.8)):
        x, z = R.uniform(-rx, rx), R.uniform(-rz, rz)
        if livre(x, z, 0.05): florzinha(x, z, relevo(x, z), R.choice(["flor", "flor2", "flor3", "branco"]), R.uniform(0.9, 1.5))
    gramado(SAIDA.replace(".glb", ".grama"), ((-rx - 2, -rz - 2), (rx + 2, rz + 2)), lambda x, z: livre(x, z, -0.05), relevo)

if PARTE == "ilha": ilha()
else: globals()["casca_" + QUAL]()
terminar(SAIDA, RAPIDO)
