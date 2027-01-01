# The first floor's creatures, each in parts that bichos.js moves. They face +z, their feet at the origin.
#   blender -b --factory-startup --python scripts/mundo/aincrad/blender/bichos.py -- <out.glb> [--rapido]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pedras import *
args = sys.argv[sys.argv.index("--") + 1:]
SAIDA, RAPIDO = os.path.abspath(args[0]), "--rapido" in args
limpar(); em("bichos")
TODOS = []
CORES["basalto"] = "#8b83b0"; CORES["basalto2"] = "#b0a8cf"

def olho(x, z, y, r, giro=0.0, iris="menta2", alto=1.25):
    """A tall eye: dark rim, iris, a big pupil and two lights, looking to +z turned by `giro`."""
    C, S = math.cos(giro), math.sin(giro)
    L = lambda a, f: (x + a * C + f * S, z - a * S + f * C)
    def disco(k, a, h, f, cor, esc=1.0):
        px, pz = L(a, f); o = bola(r * k, (px, pz, y + h), cor + "|nada", (1, alto * esc, 0.32), 18); o.rotation_euler = Euler((0, 0, giro)); return o
    disco(1.12, 0, 0, 0, "navy"); disco(0.92, 0, -r * 0.1, r * 0.13, iris); disco(0.62, 0, 0, r * 0.3, "escuro")
    for a, h, k in ((-0.34, 0.5, 0.26), (0.3, -0.45, 0.14)): px, pz = L(a * r, r * 0.5); bola(r * k, (px, pz, y + h * r), "branco|nada", (1, 1, 0.5), 10)

# ---------------------------------------------------------------- Pedrusco: a small armoured walker that rolls
def _barriga(v, cor, mw):
    frente = -v[:, 1]; y = v[:, 2]
    k = np.clip((frente * 0.9 - (y - 0.50) * 0.9 + 0.02) * 7, 0, 1)[:, None]
    n = np.array([noise.noise(Vector(p) * 3) for p in v])[:, None]
    return np.array([0.56, 0.45, 0.60]) * (1 - k) * (1 + 0.12 * n) + np.array([0.98, 0.86, 0.72]) * k
PINTURAS["barriga"] = _barriga
def ped_corpo():
    o = fofo([(0, -0.02, 0.52, 0.44), (0, -0.16, 0.58, 0.42), (0, 0.14, 0.46, 0.36)], "creme|nada", 0.05, 6); o["pintura"] = "barriga"
    # plates like roof tiles, row over row, from the brow to the tail
    Q = random.Random(4)
    for j, (inc, n, tam) in enumerate(((0.62, 3, 0.25), (1.02, 5, 0.25), (1.45, 6, 0.25), (1.9, 6, 0.24), (2.32, 5, 0.21), (2.7, 3, 0.18))):
        for i in range(n):
            a = (i - (n - 1) / 2) * (1.95 / max(n - 1, 1)) if n > 3 else (i - 1) * 0.62
            # on a round back: `inc` from the front over the top, `a` to the side
            d = Vector((math.sin(a), math.cos(a) * math.cos(inc), math.cos(a) * math.sin(inc)))
            c = (d.x * 0.50, d.y * 0.58 - 0.06, d.z * 0.54 + 0.52)
            o = cinzel(c, (tam, tam * 0.95, 0.085), ("rocha2|rocha", "basalto2|rocha")[(i + j) % 2], 40 + j * 9 + i, 9, 9, sub=3)
            n_ = P(d.x, d.y, d.z).normalized(); o.rotation_euler = (n_.to_track_quat("Z", "Y") @ Euler((0.20, 0, Q.uniform(-.12, .12))).to_quaternion()).to_euler()
    for x, z, y, k, g in ((0.0, -0.10, 1.13, 0.25, 0.0), (0.21, -0.26, 1.03, 0.19, 0.5), (-0.22, -0.22, 1.04, 0.18, -0.5), (0.03, -0.46, 0.93, 0.18, 0.1)): # crystals that grow on it
        o = torno([(0.0, 0.0), (0.34, 0.15), (0.30, 1.0), (0.0, 1.5)], (x, z, y - 0.06), "magia2", 6); o.scale = (k, k, k * 1.15); suave(o, False); o.rotation_euler = Euler((0.35 + -z * 0.9, g, 0.3))
def ped_cabeca():
    fofo([(0, 0.40, 0.55, 0.24), (0, 0.55, 0.47, 0.155), (0.09, 0.50, 0.5, 0.13), (-0.09, 0.50, 0.5, 0.13)], "creme2|nada", 0.028, 6)
    bola(0.062, (0, 0.72, 0.53), "navy|nada", (1.25, 0.85, 0.8), 16)
    for s in (-1, 1):
        o = cinzel((s * 0.135, 0.52, 0.72), (0.135, 0.11, 0.05), "rocha2|nada", 90 + s, 8, 9, sub=3); o.rotation_euler = Euler((-0.45, s * 0.35, s * -0.15))
        fofo([(s * 0.235, 0.34, 0.70, 0.075), (s * 0.28, 0.32, 0.76, 0.05)], "creme2|nada", 0.022, 3)
    fio([(-0.07, 0.69, 0.42), (-0.02, 0.715, 0.405), (0.05, 0.70, 0.43)], 0.010, "navy", 6)
def ped_olhos():
    for s in (-1, 1): olho(s * 0.145, 0.60, 0.595, 0.068, s * 0.42, "dourado", 1.2)
def ped_pata(x, z, frente):
    def f():
        fofo([(x, z, 0.24, 0.13), (x * 1.06, z + 0.03, 0.09, 0.125), (x * 1.06, z + 0.11, 0.065, 0.085)], "rocha2|nada", 0.03, 5)
        for k in (-1, 0, 1): bola(0.034, (x * 1.06 + k * 0.062, z + 0.19, 0.045), "branco|nada", (0.9, 0.85, 1.25), 10)
    return f
def ped_rabo():
    for i, (z, y, r) in enumerate(((-0.52, 0.40, 0.13), (-0.66, 0.34, 0.105), (-0.78, 0.31, 0.08))): cinzel((0, z, y), (r, r, r * 0.9), "rocha2|nada", 70 + i, 9, 10, sub=3)
TODOS += partes("pedrusco", [("corpo", None, (0, 0, 0.5), ped_corpo), ("cabeca", "corpo", (0, 0.28, 0.56), ped_cabeca), ("olhos", "cabeca", (0, 0.6, 0.595), ped_olhos), ("rabo", "corpo", (0, -0.42, 0.42), ped_rabo)] +
    [(n, None, (x, z, 0.3), ped_pata(x, z, z > 0)) for n, x, z in (("pata1", 0.27, 0.22), ("pata2", -0.27, 0.22), ("pata3", 0.27, -0.28), ("pata4", -0.27, -0.28))])

# ---------------------------------------------------------------- Lampiro: a moth that carries its own lamp
def _pelinho(v, cor, mw):
    n = np.array([noise.noise(Vector(p) * 9) for p in v])[:, None]; t = np.clip((v[:, 2] - 0.9) * 1.6 + 0.5, 0, 1)[:, None]
    return (np.array([0.40, 0.34, 0.66]) * (1 - t) + np.array([0.62, 0.54, 0.86]) * t) * (1 + 0.14 * n)
PINTURAS["pelinho"] = _pelinho
def lam_corpo():
    o = fofo([(0, 0, 1.02, 0.155), (0, -0.02, 0.9, 0.135)], "lilas2|nada", 0.022, 4); o["pintura"] = "pelinho"
    # the ruff: tufts of fluff round the neck
    for j, (r, y, n, k) in enumerate(((0.15, 1.10, 11, 0.085), (0.175, 1.02, 12, 0.075))):
        for i in range(n):
            a = TAU * (i + 0.5 * j) / n; x, z, _ = polar(r, a)
            o = torno(curva([(0.0, 0.0), (0.30, 0.25), (0.28, 0.6), (0.0, 1.25)], 3), (x, z, y), "manteiga|nada", 10); o.scale = (k, k, k * 1.35); d = P(math.sin(a), math.cos(a), -0.55); o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    for s in (-1, 1):
        for z0, dz in ((0.08, 0.13), (-0.02, 0.05)): fio([(s * 0.1, z0 + 0.04, 0.93), (s * 0.18, z0 + dz, 0.86), (s * 0.14, z0 + dz + 0.05, 0.77)], 0.018, "navy", 8); bola(0.026, (s * 0.14, z0 + dz + 0.05, 0.765), "navy|nada", segs=10)
def lam_lanterna():
    # glass and its brass cage
    torno(curva([(0.05, 0.0), (0.17, -0.05), (0.225, -0.2), (0.20, -0.36), (0.10, -0.46), (0.0, -0.48)], 5), (0, -0.05, 0.80), "lampada", 26)
    for i in range(6):
        a = TAU * i / 6
        fio([(math.sin(a) * r, -0.05 + math.cos(a) * r, 0.80 + y) for r, y in curva([(0.06, 0.0), (0.185, -0.05), (0.242, -0.2), (0.216, -0.36), (0.11, -0.47)], 5)], 0.014, "dourado", 6)
    for y, r in ((-0.005, 0.085), (-0.47, 0.105)): cil(r, 0.055, (0, -0.05, 0.80 + y - 0.02), "dourado", bevel=0.018, verts=22)
    torno(curva([(0.07, 0), (0.05, -0.07), (0.0, -0.15)], 4), (0, -0.05, 0.315), "dourado", 14)
def lam_cabeca():
    o = fofo([(0, 0.06, 1.25, 0.15), (0.05, 0.11, 1.21, 0.1), (-0.05, 0.11, 1.21, 0.1)], "lilas2|nada", 0.02, 4); o["pintura"] = "pelinho"
    for s in (-1, 1): # feathered antennae
        eixo = curva([(s * 0.06, 0.08, 1.37), (s * 0.12, 0.14, 1.50), (s * 0.24, 0.17, 1.58), (s * 0.36, 0.14, 1.57)], 5)
        fio(eixo, 0.013, "navy", 6)
        for i, p in enumerate(eixo[3:], 3):
            l = 0.085 * math.sin(math.pi * min(1, i / len(eixo) + 0.12))
            for d in (-1, 1): fio([p, (p[0] + s * 0.02, p[1] + d * l * 0.7, p[2] + l * 0.55)], 0.006, "dourado", 5)
def lam_olhos():
    for s in (-1, 1): olho(s * 0.085, 0.165, 1.245, 0.062, s * 0.5, "ceu", 1.3)
def _asa(v, cor, mw):
    # eyes of a moth's wing: rings round a spot, darker to the edge; reads the wing's own space
    x, y = np.abs(v[:, 0]), v[:, 2]
    alto = y.mean() > 1.0
    cx_, cy = (0.52, 1.30) if alto else (0.36, 0.74)
    r = np.hypot(x - cx_, (y - cy) * 1.1) / (0.17 if alto else 0.12)
    c = np.tile(np.array([0.74, 0.66, 0.95]), (len(v), 1))
    veia = np.clip(np.sin(np.arctan2(y - 1.05, x - 0.05) * 26) * 2 - 0.9, 0, 1)[:, None]
    c = c * (1 - 0.16 * veia)
    k = np.clip((x - (0.66 if alto else 0.46)) * 7 + 0.6 * np.sin(y * 22), 0, 1)[:, None]; c = c * (1 - k) + np.array([0.30, 0.28, 0.62]) * k
    for lim, q in ((1.0, (1.0, 0.91, 0.66)), (0.74, (0.24, 0.42, 1.0)), (0.40, (0.12, 0.14, 0.38))): c[r < lim] = q
    return c
PINTURAS["asa"] = _asa
def lam_asa(s, alto):
    def f():
        if alto: pts = curva([(0.10, 1.03), (0.22, 1.28), (0.44, 1.58), (0.74, 1.66), (0.84, 1.50), (0.78, 1.24), (0.66, 1.06), (0.38, 0.98), (0.12, 1.0)], 6)
        else: pts = curva([(0.10, 1.0), (0.34, 1.0), (0.58, 0.90), (0.60, 0.68), (0.46, 0.50), (0.34, 0.56), (0.24, 0.74), (0.12, 0.94)], 6)
        # a sheet of many points, so the painted rings are round
        P2 = [Vector(p) for p in pts[:-1]]
        bm = bmesh.new(); vs = [bm.verts.new((p.x, 0, p.y)) for p in P2]; bm.faces.new(vs)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        for _ in range(5):
            es = [e for e in bm.edges if e.calc_length() > 0.028]
            if not es: break
            bmesh.ops.subdivide_edges(bm, edges=es, cuts=1, use_grid_fill=False); bmesh.ops.triangulate(bm, faces=[x for x in bm.faces if len(x.verts) > 3])
        for v in bm.verts: v.co.y = 0.05 + 0.10 * math.sin(v.co.x * 2.4) + 0.02 * math.sin(v.co.z * 9)
        me = bpy.data.meshes.new("asa"); bm.to_mesh(me); bm.free()
        me.transform(Matrix.Diagonal((s, 1, 1, 1))); o = objeto("asa", me); me.materials.append(M("lilas|nada"))
        m = o.modifiers.new("g", "SOLIDIFY"); m.thickness = 0.022; m.offset = 0; aplicar(o); suave(o); o["pintura"] = "asa"
    return f
TODOS += partes("lampiro", [("corpo", None, (0, 0, 1.0), lam_corpo), ("lanterna", "corpo", (0, -0.03, 0.86), lam_lanterna), ("cabeca", "corpo", (0, 0.04, 1.14), lam_cabeca), ("olhos", "cabeca", (0, 0.16, 1.245), lam_olhos)] +
    [(f"asa{i}", "corpo", (s * 0.09, -0.05, 1.03 if alto else 0.98), lam_asa(s, alto)) for i, (s, alto) in enumerate(((1, True), (-1, True), (1, False), (-1, False)), 1)])

# ---------------------------------------------------------------- Sineiro: the keeper of the bells, a stone ibex of 4 m
R1, R2 = "basalto|rocha", "basalto2|rocha"
def sin_torso():
    cinzel((0, -0.35, 1.55), (0.70, 0.72, 0.58), R1, 1) # the hips
    cinzel((0, -0.16, 2.95), (1.16, 0.80, 0.46), R2, 2, musgo=1); cinzel((0, -0.66, 3.02), (0.72, 0.52, 0.46), R2, 4, musgo=1) # the shoulders' yoke
    for s in (-1, 1): # the ribs that hold the bell, open in front
        cinzel((s * 0.78, 0.02, 2.24), (0.27, 0.50, 0.62), R1, 5 + s, rot=(0, s * 0.10, 0))
        cinzel((s * 0.98, -0.1, 3.14), (0.44, 0.50, 0.40), R2, 8 + s, rot=(0, s * 0.25, 0), musgo=1)
        for i in range(3): cinzel((s * (0.56 - i * 0.03), 0.47, 2.52 - i * 0.30), (0.17, 0.10, 0.10), "creme2|nada", 20 + i + s * 3, 8, 9, rot=(0, s * 0.35, 0), sub=3)
    cinzel((0, -0.58, 2.25), (0.72, 0.42, 0.72), R1, 3)
    # what grew on it in a hundred years
    for x, z, y, k, c in ((-0.98, -0.16, 3.58, 0.9, "folha2"), (0.92, -0.35, 3.52, 0.7, "folha"), (-0.5, -0.52, 3.38, 0.6, "folha")): moita(x, z, y - 0.15, k, c, "flor", round(x * 9))
    for x, k, a in ((-0.42, 0.34, -0.3), (0.0, 0.46, 0.0), (0.42, 0.30, 0.3)):
        o = torno([(0.0, 0.0), (0.36, 0.2), (0.30, 1.15), (0.0, 1.8)], (x, -0.98, 3.12), "magia2", 6); o.scale = (k, k, k); suave(o, False); o.rotation_euler = Euler((0.75, a, 0.4))
    cx(2.1, 0.14, 0.16, (0, 0.10, 2.86), "madeira2", 0.05) # the beam the bell hangs from
def sin_sino():
    sino((0, 0.12, 2.80), 1.02, badalo=False)
    # a Σ cut on it
    o = sigma_forma(0.36, 0.2, "magia2"); o.location = P(0, 0.12 + 0.335, 2.42)
def sin_badalo():
    fio([(0, 0.12, 2.5), (0, 0.12, 1.98)], 0.045, "navy", 8); bola(0.155, (0, 0.12, 1.93), "navy", segs=18)
def sin_cabeca():
    cinzel((0, 0.52, 3.50), (0.37, 0.42, 0.34), R2, 11); cinzel((0, 0.96, 3.30), (0.25, 0.30, 0.22), R2, 12); cinzel((0, 1.17, 3.22), (0.19, 0.14, 0.15), "creme2|nada", 13)
    cinzel((0, 0.90, 3.08), (0.20, 0.27, 0.09), R1, 14)
    for s in (-1, 1):
        cinzel((s * 0.20, 0.84, 3.645), (0.21, 0.17, 0.085), R1, 15 + s, rot=(0.25, -s * 0.38, s * 0.1)) # brows
        bola(0.04, (s * 0.085, 1.285, 3.25), "navy|nada", (1, 0.8, 0.6), 10)
        # the horns: back, round and forward, ringed
        pts = [(s * (0.22 + 0.50 * t ** 0.8), 0.34 + (0.50 - 0.22 * t) * math.cos(1.0 + 5.3 * t), 3.56 + (0.50 - 0.22 * t) * math.sin(1.0 + 5.3 * t)) for t in [i / 26 for i in range(27)]]
        for i in range(26):
            r = 0.20 * (1 - i / 30) ** 0.75; a, b = P(*pts[i]), P(*pts[i + 1])
            o = cilindro("anel", r * (1.10 if i % 2 else 0.96), (b - a).length * 1.3, (0, 0, 0), M("dourado|nada" if i > 20 else "creme2|nada" if i % 2 else "creme|nada"), verts=16, bevel=r * 0.22, segs=2, base=False)
            o.location = (a + b) / 2; o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
        o = fofo([(s * 0.42, 0.46, 3.50, 0.10), (s * 0.55, 0.44, 3.46, 0.08), (s * 0.67, 0.42, 3.40, 0.05)], R1, 0.03, 4)
    # the beard of moss
    Q = random.Random(3)
    for i in range(16):
        x, z = Q.uniform(-0.16, 0.16), 0.98 + Q.uniform(-0.14, 0.14); o = torno(curva([(0.0, 0.0), (0.055, -0.08), (0.045, -0.26), (0.0, -0.46)], 3), (x, z, 3.06), ("folha2|nada", "folha|nada")[i % 2], 8); o.scale = (1, 1, 0.7 + 0.5 * Q.random()); o["pintura"] = "barba"
PINTURAS["barba"] = lambda v, c, m: np.tile(np.array([0.36, 0.66, 0.44]), (len(v), 1)) * (0.85 + 0.35 * ((v[:, 2] - v[:, 2].min()) / max(1e-3, np.ptp(v[:, 2])))[:, None])
def sin_olhos():
    for s in (-1, 1):
        bola(0.088, (s * 0.205, 0.885, 3.515), "navy|nada", (1.25, 0.8, 0.6), 16); o = bola(0.072, (s * 0.213, 0.918, 3.51), "janela", (1.2, 0.72, 0.6), 16)
        bola(0.030, (s * 0.216, 0.958, 3.512), "navy|nada", (0.62, 1.25, 0.5), 10)
# the face is what one reads: a third bigger than the body asks, and further out
K, DE, PARA = 1.34, (0, 0.25, 3.3), (0, 0.42, 3.42)
MAIOR = lambda x, z, y: tuple(b + (v - a) * K for v, a, b in zip((x, z, y), DE, PARA))
def maior(f): grupo(f, MAIOR(0, 0, 0), 0.0, K)
def sin_braco(s):
    def f(): cinzel((s * 1.42, 0.0, 2.50), (0.33, 0.35, 0.54), R1, 30 + s, rot=(0, s * -0.12, 0)); cinzel((s * 1.36, 0.0, 2.98), (0.36, 0.38, 0.32), R2, 32 + s, musgo=1)
    return f
def sin_ante(s):
    def f():
        cinzel((s * 1.52, 0.12, 1.42), (0.38, 0.40, 0.66), R2, 34 + s); cil(0.43, 0.15, (s * 1.50, 0.10, 1.72), "dourado", bevel=0.05, verts=26)
        cinzel((s * 1.54, 0.16, 0.50), (0.47, 0.50, 0.44), R1, 36 + s)
        for k in (-1, 0, 1): cinzel((s * 1.54 + k * 0.28, 0.58, 0.28), (0.155, 0.22, 0.27), R2, 38 + k + s, 9, 10, sub=3)
    return f
def sin_perna(s):
    def f():
        cinzel((s * 0.56, -0.42, 1.18), (0.33, 0.38, 0.44), R2, 50 + s); cinzel((s * 0.60, -0.36, 0.48), (0.31, 0.33, 0.44), R1, 52 + s); cinzel((s * 0.60, -0.20, 0.17), (0.34, 0.45, 0.19), R2, 54 + s)
    return f
TODOS += partes("sineiro", [("torso", None, (0, -0.35, 1.5), sin_torso), ("sino", "torso", (0, 0.12, 2.86), sin_sino), ("badalo", "sino", (0, 0.12, 2.5), sin_badalo), ("cabeca", "torso", (0, 0.40, 3.45), lambda: maior(sin_cabeca)), ("olhos", "cabeca", MAIOR(0, 0.9, 3.51), lambda: maior(sin_olhos))] +
    [p for n, s in (("E", 1), ("D", -1)) for p in ((f"braco{n}", "torso", (s * 1.26, -0.02, 2.98), sin_braco(s)), (f"ante{n}", f"braco{n}", (s * 1.46, 0.02, 2.02), sin_ante(s)), (f"perna{n}", None, (s * 0.52, -0.4, 1.45), sin_perna(s)))])

montar_bichos(TODOS, SAIDA, RAPIDO)
