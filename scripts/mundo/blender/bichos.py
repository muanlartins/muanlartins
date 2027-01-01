# The world's pets (mundo/bichinhos.md): each kind is one skin melted from balls and tufts of fur, with ears, eyes, nose,
# horns and wings laid on it, and the joints that bancada/bichos.js moves. No colours here: every vertex says what it is
# (skin, how far down the tail, how much of the head, how low on a leg…) and the page paints the coat from that, so one
# file serves every coat and the stripes stay sharp up close.
#   blender -b --factory-startup --python scripts/mundo/blender/bichos.py -- <folder> [kind…]     → bichos-<kind>.mundo
#
# Coordinates here are the page's: x to the animal's left, y up, z to where it looks.
import bpy, bmesh, json, math, os, struct, sys
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index("--") + 1:]
SAIDA, QUAIS = args[0], args[1:]
B = lambda p: Vector((p[0], -p[2], p[1]))          # page → Blender
V = lambda *p: np.array(p, float)
unit = lambda v: v / (np.linalg.norm(v) + 1e-9)
TAU = math.tau

OSSOS = ["quadril", "lombo", "peito", "pescoco", "cabeca", "orelhaE", "orelhaD", "cauda1", "cauda2", "cauda3", "cauda4", "cauda5",
         *[f"{p}{s}{l}" for p in ("f", "t") for l in "ED" for s in ("sup", "inf", "pe")], "asaE1", "asaE2", "asaD1", "asaD2", "lingua"]
PAI = dict(quadril=None, lombo="quadril", peito="lombo", pescoco="peito", cabeca="pescoco", orelhaE="cabeca", orelhaD="cabeca", cauda1="quadril", cauda2="cauda1", cauda3="cauda2", cauda4="cauda3", cauda5="cauda4",
           asaE1="peito", asaE2="asaE1", asaD1="peito", asaD2="asaD1", lingua="cabeca",
           **{f"{p}{s}{l}": {"sup": "peito" if p == "f" else "quadril", "inf": f"{p}sup{l}", "pe": f"{p}inf{l}"}[s] for p in ("f", "t") for l in "ED" for s in ("sup", "inf", "pe")})
PELE, ORELHA, NARIZ, TRACO, OLHO, CHIFRE, ASA, LINGUA, BIGODE, PLACA = range(10)

# ---------------------------------------------------------------- the skin
def bolas_em(bm, a, b, ra, rb, k=0.28):
    a, b = np.array(a, float), np.array(b, float)
    n = max(1, int(np.linalg.norm(b - a) / (min(ra, rb) * k)))
    for i in range(n + 1):
        t = i / n
        bola(bm, a + (b - a) * t, ra + (rb - ra) * t, sub=2)
def bola(bm, p, r, e=(1, 1, 1), sub=3):
    m = Matrix.Translation(B(p)) @ Matrix.Diagonal((e[0], e[2], e[1], 1))
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r, matrix=m)
def corrente(bm, pts):
    """Balls along a line of (x, y, z, r)."""
    for p, q in zip(pts, pts[1:]): bolas_em(bm, p[:3], q[:3], p[3], q[3])
def tufo(bm, p, d, comp, larg, chato=0.55, curva=0.25):
    """A lock of fur: a flat, bent spike that leaves the skin at `p` towards `d`."""
    d = unit(np.array(d, float)); p = np.array(p, float)
    lado = unit(np.cross(d, V(0, 1, 0.13))); cima = np.cross(lado, d)
    aneis, n = 6, 8
    vs = []
    for i in range(aneis):
        t = i / (aneis - 1)
        c = p + d * comp * t - cima * curva * comp * t * t
        r = larg * (1 - t) ** 0.8 * (1 if i else 0.85)
        vs.append([bm.verts.new(B(c + lado * math.cos(a) * r + cima * math.sin(a) * r * chato)) for a in [TAU * j / n for j in range(n)]] if i < aneis - 1 else [bm.verts.new(B(c))])
    for i in range(aneis - 2):
        for j in range(n): bm.faces.new((vs[i][j], vs[i][(j + 1) % n], vs[i + 1][(j + 1) % n], vs[i + 1][j]))
    for j in range(n): bm.faces.new((vs[-2][j], vs[-2][(j + 1) % n], vs[-1][0]))
    bm.faces.new(list(reversed(vs[0])))

def derreter(bm, voxel, lisura, faces):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("pele"); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("pele", me); bpy.context.scene.collection.objects.link(o)
    r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = voxel
    s = o.modifiers.new("s", "SMOOTH"); s.factor = 0.5; s.iterations = lisura
    saidas = []
    dg = bpy.context.evaluated_depsgraph_get(); n = len(o.evaluated_get(dg).data.polygons) * 2
    d = o.modifiers.new("d", "DECIMATE"); d.use_collapse_triangulate = True
    for f in faces:
        d.ratio = min(1.0, f / n); dg = bpy.context.evaluated_depsgraph_get(); dg.update()
        e = o.evaluated_get(dg).data; e.calc_loop_triangles()
        P = np.array([[v.co.x, v.co.z, -v.co.y] for v in e.vertices]); N = np.array([[v.normal.x, v.normal.z, -v.normal.y] for v in e.vertices])
        saidas.append((P, N, np.array([t.vertices for t in e.loop_triangles])))
    # the full surface, for laying things on it
    d.ratio = 1.0; dg = bpy.context.evaluated_depsgraph_get(); dg.update(); e = o.evaluated_get(dg).data
    arv = BVHTree.FromPolygons([(v.co.x, v.co.z, -v.co.y) for v in e.vertices], [tuple(p.vertices) for p in e.polygons])
    return saidas, arv

# ---------------------------------------------------------------- what's laid on it
class Pecas:
    def __init__(s): s.P, s.N, s.T, s.A, s.U, s.O = [], [], [], [], [], []; s.n = 0
    def por(s, P, T, zona, ossos, a=None, uv=None, N=None):
        """`ossos`: [(name, weight a vertex or 1)…]; `a`: the three other numbers of each vertex."""
        P, T = np.array(P, float), np.array(T, int)
        if N is None:
            N = np.zeros_like(P); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
            for k in range(3): np.add.at(N, T[:, k], f)
            N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
        W = np.zeros((len(P), len(OSSOS)))
        for nome, w in ossos: W[:, OSSOS.index(nome)] += w
        A = np.zeros((len(P), 4)); A[:, 0] = zona
        if a is not None: A[:, 1:1 + np.shape(a)[1]] = a
        s.P.append(P); s.N.append(N); s.T.append(T + s.n); s.A.append(A); s.U.append(np.zeros((len(P), 2)) if uv is None else np.array(uv, float)); s.O.append(W); s.n += len(P)
    def juntar(s): return [np.concatenate(x) for x in (s.P, s.N, s.T, s.A, s.U, s.O)]

def grade(na, nb, fecha_b=False):
    T = []
    for i in range(na - 1):
        for j in range(nb if fecha_b else nb - 1):
            a, b, c, d = i * nb + j, i * nb + (j + 1) % nb, (i + 1) * nb + (j + 1) % nb, (i + 1) * nb + j
            T += [(a, b, c), (a, c, d)]
    return T
def suaviza(pts, n):
    """Catmull-Rom through points of any size, n of them."""
    p = np.array(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for u in np.linspace(0, len(pts) - 1, n):
        i = min(int(u), len(pts) - 2); t = u - i; a, b, c, d = p[i:i + 4]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    return np.array(out)
def lamina(X, caminho, frente, zona, ossos, na=9, nb=14, oco=0.5, a3=0.0):
    """An ear or a fin: (x, y, z, half width, half thickness) along a line, its front hollowed."""
    c = suaviza(caminho, na); P, A, W = [], [], {o: [] for o in ossos}
    for i in range(na):
        t = i / (na - 1); eixo = unit(c[min(i + 1, na - 1), :3] - c[max(i - 1, 0), :3]); f = unit(np.array(frente, float) - eixo * np.dot(frente, eixo)); lado = np.cross(eixo, f)
        w, e = max(0.0008, c[i, 3]), max(0.0008, c[i, 4])
        for j in range(nb):
            g = TAU * j / nb; x, y = math.cos(g), math.sin(g)
            prof = y * e - (max(0.0, y) ** 0.5) * (1 - x * x) * oco * w * (1 - t * 0.5)
            P.append(c[i, :3] + lado * x * w + f * prof)
            A.append((max(0.0, y) * (1 - abs(x) ** 3) * min(1.0, t * 5 + 0.35) * min(1, (1 - t) * 5), a3, t))
            for k, o in enumerate(ossos): W[o].append(1.0 if len(ossos) == 1 else (min(1, max(0, 1.5 - 2 * t)) if k == 0 else 1 - min(1, max(0, 1.5 - 2 * t))))
    X.por(P, grade(na, nb, True), zona, [(o, np.array(w)) for o, w in W.items()], A)
def tubo(X, caminho, zona, osso, n=8, nb=6, a=(0, 0, 0)):
    c = suaviza(caminho, n); P = []
    for i in range(n):
        e = unit(c[min(i + 1, n - 1), :3] - c[max(i - 1, 0), :3]); u = unit(np.cross(e, V(0.13, 1, 0.2))); v = np.cross(e, u); r = max(0.0004, c[i, 3])
        P += [c[i, :3] + (u * math.cos(g) + v * math.sin(g)) * r for g in [TAU * j / nb for j in range(nb)]]
    X.por(P, grade(n, nb, True), zona, [(osso, 1.0)], np.tile((*a[:2], a[2]), (len(P), 1)))
def elipse(X, p, r, zona, osso, na=7, nb=10):
    P, T = [], grade(na, nb, True)
    for i in range(na):
        f = math.pi * i / (na - 1)
        P += [V(p[0] + math.sin(f) * math.cos(g) * r[0], p[1] + math.cos(f) * r[1], p[2] + math.sin(f) * math.sin(g) * r[2]) for g in [-TAU * j / nb for j in range(nb)]]
    X.por(P, T, zona, [(osso, 1.0)], N=[unit((q - np.array(p)) / (np.array(r) ** 2)) for q in P])
def olho(X, arv, centro, dir_, rx, ry, na=8, nb=20, giro=0.0, lado=1):
    """A patch that follows the head's own surface; the page paints the eye on it, lids and all. `dir_`: where it looks."""
    d = unit(np.array(dir_, float)); u = unit(np.cross(V(0, 1, 0), d)); v = np.cross(d, u)
    u, v = u * math.cos(giro) + v * math.sin(giro), v * math.cos(giro) - u * math.sin(giro)
    P, N, U = [], [], []
    for i in range(na):
        for j in range(nb):
            k, g = i / (na - 1), TAU * j / nb; x, y = math.cos(g) * k, math.sin(g) * k
            o = np.array(centro) + u * x * rx + v * y * ry + d * 0.25
            h, n, _, _ = arv.ray_cast(Vector(o), Vector(-d))
            h = np.array(h) if h else np.array(centro); n = unit(np.array(n)) if n else d
            P.append(h + d * (0.0015 + 0.011 * (1 - k * k) ** 1.0)); N.append(unit(n * 0.6 + d * 0.4)); U.append((x * lado, y))
    X.por(P, grade(na, nb, True), OLHO, [("cabeca", 1.0)], np.tile((0, 1, 0), (len(P), 1)), U, N)
def sobre(arv, p, d=(0, 0, 1), folga=0.0, longe=0.9):
    """The point of the skin in front of `p`."""
    h, n, _, _ = arv.ray_cast(Vector(np.array(p, float) + unit(np.array(d, float)) * longe), Vector(-unit(np.array(d, float))))
    return np.array(h) + np.array(n) * folga if h else np.array(p, float)
def espelho(f):
    for s in (1, -1): f(s)

# ---------------------------------------------------------------- the kinds
def pernas(bm, J, f, t, rf, rt, xf, xt, hf, ht, pata=0.042, coxa=1.0):
    """Four legs, their joints in J. f, t: the z of the front and the back ones."""
    for l, s in (("E", 1), ("D", -1)):
        x = s * xf
        J["fsup" + l], J["finf" + l], J["fpe" + l] = (x, hf, f - 0.005), (x, hf * 0.56, f - 0.018), (x, 0.062, f - 0.002)
        corrente(bm, [(x * 0.86, hf + 0.015, f - 0.005, rf * 1.35), (x, hf * 0.56, f - 0.014, rf), (x, 0.062, f - 0.004, rf * 0.84), (x, 0.036, f + 0.01, pata * 0.85)])
        bola(bm, (x, 0.032, f + 0.022), pata, (0.95, 0.74, 1.12))
        x = s * xt
        J["tsup" + l], J["tinf" + l], J["tpe" + l] = (x * 0.9, ht, t), (x, ht * 0.56, t + 0.045), (x, 0.09, t - 0.045)
        corrente(bm, [(x * 0.78, ht, t, rt * 1.75 * coxa), (x * 0.95, ht * 0.62, t + 0.03, rt * 1.35 * coxa), (x, 0.09, t - 0.042, rt * 0.84), (x, 0.036, t - 0.012, pata * 0.85)])
        bola(bm, (x, 0.032, t + 0.004), pata, (0.95, 0.74, 1.15))
def dedos(X, arv, J, pata=0.042):
    for p in ("f", "t"):
        for l in "ED":
            x, _, z = J[p + "pe" + l]; zc = z + (0.024 if p == "f" else 0.049)
            for d in (-1, 1):
                q = [(x + d * pata * 0.27, 0.03 + k * 0.012, zc + 0.06) for k in range(-1, 2)]
                tubo(X, [(*sobre(arv, a, (0, 0, 1), 0.0004, 0.05), 0.0019) for a in q], TRACO, f"{p}pe{l}", 4, 4)
def boca(X, arv, cx, y, abre, queda, r=0.0026, desce=0.02):
    """The w under the nose."""
    tubo(X, [(*sobre(arv, (0, y + desce, 0), folga=0.0008), r), (*sobre(arv, (0, y, 0), folga=0.0008), r)], TRACO, "cabeca", 3, 5)
    for s in (1, -1):
        tubo(X, [(*sobre(arv, (s * abre * k, y - queda * math.sin(math.pi * min(1, k * 1.1)) + (0.012 * max(0, k - 0.7) / 0.3), 0), (0, 0, 1), 0.0008), r * (1 - 0.5 * k)) for k in (0, 0.25, 0.5, 0.75, 1)], TRACO, "cabeca", 9, 5)
def bigodes(X, arv, y, x0, comp, r=0.0013):
    for s in (1, -1):
        for d in (-1, 1):
            p = sobre(arv, (s * x0, y + d * 0.008, 0))
            tubo(X, [(*p, r), (p[0] + s * comp * 0.55, p[1] + d * 0.012 + 0.006, p[2] + 0.004, r), (p[0] + s * comp, p[1] + d * 0.026 - 0.008, p[2] - 0.03, r * 0.2)], BIGODE, "cabeca", 7, 4)

def gato(longe=False):
    bm, J, X = bmesh.new(), {}, Pecas()
    J.update(quadril=(0, 0.285, -0.15), lombo=(0, 0.295, -0.03), peito=(0, 0.295, 0.09), pescoco=(0, 0.335, 0.155), cabeca=(0, 0.425, 0.2))
    corrente(bm, [(0, 0.28, -0.17, 0.078), (0, 0.288, -0.08, 0.074), (0, 0.282, 0.02, 0.079), (0, 0.29, 0.11, 0.084), (0, 0.345, 0.16, 0.064), (0, 0.42, 0.195, 0.066)])
    pernas(bm, J, 0.125, -0.165, 0.034, 0.037, 0.05, 0.056, 0.24, 0.25, 0.04)
    # the head: wide and a little flat, the muzzle short
    c = V(0, 0.475, 0.225); J["centro"] = c
    bola(bm, c, 0.125, (1.1, 0.93, 0.95)); bola(bm, c + V(0, 0.035, -0.015), 0.105, (1.08, 0.9, 1))
    espelho(lambda s: (bola(bm, c + V(s * 0.062, -0.036, 0.045), 0.073), bola(bm, c + V(s * 0.024, -0.046, 0.101), 0.036, (1.05, 0.85, 0.9))))
    bola(bm, c + V(0, -0.064, 0.085), 0.031)
    for s in (1, -1): # cheeks and chest
        for k, (dy, dz, l) in enumerate(((-0.03, 0.02, 0.06), (-0.058, 0.015, 0.058), (-0.08, 0.02, 0.046))): tufo(bm, c + V(s * (0.098 - k * 0.013), dy, dz), (s, -0.45 - 0.35 * k, -0.25), l, 0.03)
    for x, y, l in ((0, 0.335, 0.1), (0.034, 0.345, 0.074), (-0.034, 0.345, 0.074)): tufo(bm, (x, y, 0.17), (x * 5, -0.95, 0.6), l, 0.042, 0.7, 0.0)
    rabo = suaviza([(0, 0.3, -0.225), (0, 0.325, -0.3), (0, 0.345, -0.38), (0, 0.36, -0.46), (0, 0.375, -0.54), (0, 0.39, -0.61)], 18)
    corrente(bm, [(*p, r) for p, r in zip(rabo, np.interp(np.linspace(0, 1, 18), (0, 0.3, 0.8, 1), (0.034, 0.03, 0.033, 0.021)))])
    J["rabo"] = rabo
    peles, arv = derreter(bm, 0.0085, 5, (3300, 950))
    orelha = lambda s: lamina(X, [(c[0] + s * 0.066, c[1] + 0.07, c[2] - 0.02, 0.05, 0.02), (c[0] + s * 0.083, c[1] + 0.13, c[2] - 0.022, 0.048, 0.016), (c[0] + s * 0.1, c[1] + 0.19, c[2] - 0.028, 0.027, 0.011), (c[0] + s * 0.11, c[1] + 0.228, c[2] - 0.034, 0.002, 0.003)], (s * 0.28, 0.12, 1), ORELHA, ["orelha" + ("E" if s > 0 else "D")], oco=0.42)
    espelho(orelha)
    J["orelhaE"], J["orelhaD"] = tuple(c + V(0.066, 0.085, -0.02)), tuple(c + V(-0.066, 0.085, -0.02))
    espelho(lambda s: olho(X, arv, c + V(s * 0.057, 0.008, 0.1), (s * 0.34, 0.04, 1), 0.037, 0.039, giro=s * 0.12, lado=s))
    n = sobre(arv, c + V(0, -0.022, 0)); elipse(X, n + V(0, 0, -0.002), (0.0145, 0.0095, 0.009), NARIZ, "cabeca")
    boca(X, arv, 0, c[1] - 0.055, 0.036, 0.011)
    if not longe: bigodes(X, arv, c[1] - 0.042, 0.05, 0.125); dedos(X, arv, J, 0.04)
    return J, peles, X, dict(cab=c, r=0.125, barriga=0.25, prop=(0.78, 0.27, 1.13, (0, -0.022, 0.016)))

def cachorro(longe=False):
    bm, J, X = bmesh.new(), {}, Pecas()
    J.update(quadril=(0, 0.345, -0.17), lombo=(0, 0.355, -0.03), peito=(0, 0.355, 0.11), pescoco=(0, 0.405, 0.19), cabeca=(0, 0.505, 0.235))
    corrente(bm, [(0, 0.338, -0.19, 0.088), (0, 0.345, -0.08, 0.085), (0, 0.335, 0.03, 0.099), (0, 0.338, 0.12, 0.109), (0, 0.415, 0.185, 0.08), (0, 0.5, 0.23, 0.08)])
    pernas(bm, J, 0.145, -0.19, 0.04, 0.042, 0.064, 0.066, 0.285, 0.3, 0.048)
    c = V(0, 0.565, 0.255); J["centro"] = c
    bola(bm, c, 0.13, (1.06, 0.98, 1)); bola(bm, c + V(0, 0.03, -0.02), 0.115, (1.06, 0.95, 1))
    # the snout is a dog's: longer, with its own bridge
    corrente(bm, [(0, c[1] - 0.035, c[2] + 0.07, 0.075), (0, c[1] - 0.045, c[2] + 0.13, 0.055), (0, c[1] - 0.042, c[2] + 0.158, 0.047)])
    espelho(lambda s: (bola(bm, c + V(s * 0.065, -0.045, 0.035), 0.075), bola(bm, c + V(s * 0.026, -0.058, 0.142), 0.039, (1, 0.9, 1))))
    bola(bm, c + V(0, -0.085, 0.11), 0.036, (1, 0.8, 1.2))
    for s in (1, -1):
        for k, (dy, l) in enumerate(((-0.05, 0.055), (-0.085, 0.055))): tufo(bm, c + V(s * (0.1 - k * 0.018), dy, 0.0), (s, -0.7 - 0.3 * k, -0.35), l, 0.035)
        tufo(bm, (s * 0.07, 0.3, -0.24), (s * 0.2, -0.9, -0.55), 0.06, 0.035)
    for x, y, l in ((0, 0.4, 0.13), (0.045, 0.415, 0.095), (-0.045, 0.415, 0.095)): tufo(bm, (x, y, 0.205), (x * 5, -0.95, 0.58), l, 0.055, 0.7, 0.0)
    for x in (-0.02, 0.015): tufo(bm, c + V(x, 0.125, -0.02), (x * 8, 1, 0.35), 0.05, 0.022)
    rabo = suaviza([(0, 0.375, -0.255), (0, 0.415, -0.31), (0, 0.455, -0.365), (0, 0.495, -0.42), (0, 0.535, -0.475), (0, 0.57, -0.52)], 16)
    corrente(bm, [(*p, r) for p, r in zip(rabo, np.interp(np.linspace(0, 1, 16), (0, 0.25, 0.65, 1), (0.034, 0.042, 0.052, 0.026)))])
    tufo(bm, rabo[-2], (0, 0.75, -0.65), 0.07, 0.03, 0.9, 0.0)
    J["rabo"] = rabo
    peles, arv = derreter(bm, 0.0095, 5, (3500, 1000))
    def orelha(s): # up, then folding over by its own weight
        lamina(X, [(s * 0.078, c[1] + 0.1, c[2] - 0.028, 0.036, 0.016), (s * 0.118, c[1] + 0.128, c[2] - 0.018, 0.049, 0.017), (s * 0.155, c[1] + 0.088, c[2] - 0.002, 0.055, 0.015), (s * 0.166, c[1] + 0.022, c[2] + 0.01, 0.048, 0.013), (s * 0.158, c[1] - 0.04, c[2] + 0.016, 0.006, 0.006)], (-s, -0.25, -0.55), ORELHA, ["orelha" + ("E" if s > 0 else "D")], na=12, oco=0.1)
    espelho(orelha)
    J["orelhaE"], J["orelhaD"] = tuple(c + V(0.085, 0.095, -0.02)), tuple(c + V(-0.085, 0.095, -0.02))
    espelho(lambda s: olho(X, arv, c + V(s * 0.06, 0.018, 0.1), (s * 0.4, 0.06, 1), 0.031, 0.034, lado=s))
    n = sobre(arv, c + V(0, -0.022, 0)); elipse(X, n + V(0, 0.002, -0.004), (0.026, 0.019, 0.017), NARIZ, "cabeca")
    boca(X, arv, 0, c[1] - 0.077, 0.05, 0.012, 0.003, 0.03)
    l = sobre(arv, c + V(0, -0.085, 0)); J["lingua"] = tuple(l + V(0, 0.003, -0.012))
    lamina(X, [(0, l[1] + 0.004, l[2] - 0.02, 0.016, 0.005), (0, l[1] - 0.006, l[2] + 0.014, 0.019, 0.005), (0, l[1] - 0.034, l[2] + 0.026, 0.02, 0.005), (0, l[1] - 0.056, l[2] + 0.024, 0.006, 0.003)], (0, 0.5, 1), LINGUA, ["lingua"], 7, 8, 0.1)
    if not longe: dedos(X, arv, J, 0.048)
    return J, peles, X, dict(cab=c, r=0.13, barriga=0.3, prop=(0.78, 0.32, 1.1, (0, -0.024, 0.012)))

def nuvelo(longe=False):
    """A lamb of cloud: the islands' own animal."""
    import random
    bm, J, X, R = bmesh.new(), {}, Pecas(), random.Random(4)
    J.update(quadril=(0, 0.27, -0.12), lombo=(0, 0.28, -0.02), peito=(0, 0.28, 0.08), pescoco=(0, 0.32, 0.14), cabeca=(0, 0.385, 0.185))
    corrente(bm, [(0, 0.28, -0.12, 0.115), (0, 0.29, 0.0, 0.125), (0, 0.29, 0.09, 0.115), (0, 0.345, 0.15, 0.085), (0, 0.39, 0.18, 0.08)])
    pernas(bm, J, 0.095, -0.12, 0.028, 0.029, 0.062, 0.062, 0.21, 0.22, 0.031, 0.8)
    # puffs all over the trunk
    for i in range(46):
        z = -1 + 2 * (i + 0.5) / 46; a = i * 2.39996; r = math.sqrt(1 - z * z)
        d = V(math.cos(a) * r, math.sin(a) * r, z)
        if d[1] < -0.72: continue
        bola(bm, V(0, 0.292, -0.015) + d * V(0.125, 0.115, 0.185), 0.046 + 0.018 * R.random(), sub=2)
    c = V(0, 0.44, 0.215); J["centro"] = c
    bola(bm, c, 0.108, (1.05, 0.98, 0.98)); bola(bm, c + V(0, -0.035, 0.06), 0.066, (1.1, 0.85, 0.95))
    espelho(lambda s: bola(bm, c + V(s * 0.05, -0.032, 0.03), 0.062))
    for i in range(13): # a cap of cloud on the head
        a = i * 2.39996; r = 0.095 * math.sqrt((i + 0.5) / 13)
        bola(bm, c + V(math.cos(a) * r, 0.085 + 0.036 * (1 - (r / 0.095) ** 2) + 0.008 * R.random(), -0.025 + math.sin(a) * r * 0.85), 0.036 + 0.013 * R.random(), sub=2)
    rabo = suaviza([(0, 0.315, -0.235), (0, 0.325, -0.265), (0, 0.335, -0.29), (0, 0.345, -0.31), (0, 0.35, -0.33), (0, 0.355, -0.345)], 6)
    for p, r in zip(rabo, (0.04, 0.046, 0.055, 0.056, 0.046, 0.035)): bola(bm, p, r)
    for i in range(7): a = TAU * i / 7; bola(bm, rabo[3] + V(math.cos(a) * 0.042, math.sin(a) * 0.042, -0.004), 0.029, sub=2)
    J["rabo"] = rabo
    peles, arv = derreter(bm, 0.0085, 3, (3900, 1150))
    def lado(s):
        L = "E" if s > 0 else "D"
        lamina(X, [(s * 0.088, c[1] + 0.045, c[2] - 0.01, 0.014, 0.012), (s * 0.135, c[1] + 0.045, c[2] - 0.008, 0.032, 0.012), (s * 0.178, c[1] + 0.018, c[2] - 0.004, 0.031, 0.01), (s * 0.21, c[1] - 0.016, c[2], 0.003, 0.004)], (0, 0.25, 1), ORELHA, ["orelha" + L], oco=0.3)
        J["orelha" + L] = (s * 0.09, c[1] + 0.045, c[2] - 0.01)
        # a horn that curls
        q = []
        for k in range(9):
            t = k / 8; g = -0.7 + t * 4.4; r = 0.046 * (1 - 0.45 * t)
            q.append((s * (0.088 + 0.05 * t), c[1] + 0.088 + math.cos(g) * r, c[2] + 0.018 - math.sin(g) * r, 0.021 * (1 - t) ** 0.65 + 0.003))
        tubo(X, q, CHIFRE, "cabeca", 14, 8)
        olho(X, arv, c + V(s * 0.05, 0.008, 0.09), (s * 0.4, 0.03, 1), 0.029, 0.035, lado=s)
    espelho(lado)
    n = sobre(arv, c + V(0, -0.027, 0)); elipse(X, n + V(0, 0, -0.002), (0.012, 0.0075, 0.007), NARIZ, "cabeca")
    boca(X, arv, 0, c[1] - 0.052, 0.027, 0.008, 0.0023, 0.016)
    return J, peles, X, dict(cab=c, r=0.108, barriga=0.2, prop=(0.9, 0.22, 1.16, (0, -0.012, 0.016)))

def dragao(longe=False):
    """A small dragon the colour of the channel's magic, its tail ending in a diamond."""
    bm, J, X = bmesh.new(), {}, Pecas()
    J.update(quadril=(0, 0.25, -0.12), lombo=(0, 0.265, -0.02), peito=(0, 0.28, 0.07), pescoco=(0, 0.33, 0.115), cabeca=(0, 0.42, 0.15))
    corrente(bm, [(0, 0.245, -0.13, 0.095), (0, 0.25, -0.03, 0.106), (0, 0.275, 0.065, 0.097), (0, 0.345, 0.115, 0.066), (0, 0.42, 0.145, 0.066)])
    pernas(bm, J, 0.085, -0.12, 0.033, 0.041, 0.064, 0.07, 0.215, 0.215, 0.042, 1.05)
    c = V(0, 0.485, 0.18); J["centro"] = c
    bola(bm, c, 0.13, (1.06, 0.98, 0.98)); bola(bm, c + V(0, 0.02, -0.03), 0.118, (1.03, 0.95, 1))
    corrente(bm, [(0, c[1] - 0.04, c[2] + 0.06, 0.078), (0, c[1] - 0.045, c[2] + 0.108, 0.057)])
    espelho(lambda s: (bola(bm, c + V(s * 0.06, -0.042, 0.035), 0.077), bola(bm, c + V(s * 0.028, -0.03, 0.128), 0.032)))
    rabo = suaviza([(0, 0.225, -0.215), (0, 0.19, -0.29), (0, 0.165, -0.37), (0, 0.16, -0.45), (0, 0.175, -0.53), (0, 0.205, -0.6)], 20)
    corrente(bm, [(*p, r) for p, r in zip(rabo, np.interp(np.linspace(0, 1, 20), (0, 0.4, 1), (0.066, 0.038, 0.013)))])
    J["rabo"] = rabo
    peles, arv = derreter(bm, 0.0095, 6, (2500, 850))
    # the crest: soft plates from the forehead to the tail
    def placa(p, d, comp, larg, osso):
        d = unit(np.array(d, float))
        lamina(X, [(*(np.array(p) - d * 0.012), larg * 0.95, 0.011), (*(np.array(p) + d * comp * 0.5), larg, 0.01), (*(np.array(p) + d * comp + V(0, 0, -comp * 0.25)), 0.002, 0.003)], (1, 0, 0), PLACA, [osso], *((3, 4) if longe else (5, 8)), 0.0)
    for p, d, l, w, o in (((0, 0.6, 0.15), (0, 1, -0.5), 0.085, 0.036, "cabeca"), ((0, 0.57, 0.06), (0, 0.6, -1), 0.085, 0.038, "cabeca"), ((0, 0.46, 0.035), (0, 0.5, -1), 0.065, 0.033, "pescoco"), ((0, 0.37, 0.02), (0, 0.9, -0.75), 0.078, 0.038, "peito"), ((0, 0.352, -0.05), (0, 1, -0.6), 0.076, 0.038, "lombo"), ((0, 0.335, -0.13), (0, 1, -0.75), 0.066, 0.034, "quadril")): placa(p, d, l, w, o)
    for i, k, a in ((3, 0.07, 0.042), (7, 0.056, 0.03), (11, 0.044, 0.021), (14, 0.034, 0.015)): placa(rabo[i] + V(0, a, 0), (0, 1, -0.5), k, k * 0.55, f"cauda{1 + i // 4}")
    # the diamond
    q = rabo[-1] + V(0, 0.018, -0.03); dd = unit(rabo[-1] - rabo[-4]); up = unit(np.cross(V(1, 0, 0), dd)) * -1
    P = [q - dd * 0.062, q + dd * 0.095, q + up * 0.068, q - up * 0.068, q + V(0.032, 0, 0), q - V(0.032, 0, 0)]; T = []
    for a, b in ((0, 2), (2, 1), (1, 3), (3, 0)): T += [(a, b, 4), (b, a, 5)]
    P2 = [P[i] for t in T for i in t]; T2 = np.arange(len(P2)).reshape(-1, 3)
    for t in T2:
        if np.dot(np.cross(P2[t[1]] - P2[t[0]], P2[t[2]] - P2[t[0]]), (P2[t[0]] + P2[t[1]] + P2[t[2]]) / 3 - q) < 0: t[1], t[2] = t[2], t[1]
    X.por(P2, T2, PLACA, [("cauda5", 1.0)], np.tile((0, 0, 1), (len(P2), 1)), N=[unit(np.array(p) - q) for p in P2])
    def lado(s):
        L = "E" if s > 0 else "D"
        tubo(X, [(s * 0.062, c[1] + 0.1, c[2] - 0.035, 0.022), (s * 0.085, c[1] + 0.15, c[2] - 0.06, 0.018), (s * 0.095, c[1] + 0.19, c[2] - 0.1, 0.011), (s * 0.088, c[1] + 0.222, c[2] - 0.128, 0.002)], CHIFRE, "cabeca", *((5, 5) if longe else (9, 8)))
        lamina(X, [(s * 0.108, c[1] + 0.02, c[2] - 0.045, 0.021, 0.014), (s * 0.165, c[1] + 0.045, c[2] - 0.07, 0.046, 0.01), (s * 0.218, c[1] + 0.06, c[2] - 0.1, 0.036, 0.008), (s * 0.26, c[1] + 0.055, c[2] - 0.13, 0.002, 0.003)], (s * 0.3, 0.1, 1), ORELHA, ["orelha" + L], oco=0.35)
        J["orelha" + L] = (s * 0.108, c[1] + 0.02, c[2] - 0.045)
        olho(X, arv, c + V(s * 0.06, 0.012, 0.1), (s * 0.45, 0.05, 1), 0.037, 0.042, lado=s)
        # the wing: an arm with its elbow, three fingers, the skin sagging between them
        o = V(s * 0.055, 0.345, 0.03); J[f"asa{L}1"] = tuple(o)
        cot = o + V(s * 0.13, 0.1, -0.035); J[f"asa{L}2"] = tuple(cot)
        dd = [cot + V(s * 0.25, 0.075, -0.06), cot + V(s * 0.195, -0.055, -0.15), cot + V(s * 0.075, -0.115, -0.185), o + V(s * 0.012, -0.05, -0.16)]
        NR, NG = (4, 3) if longe else (7, 5); P, A, W2 = [], [], []
        linhas = []
        for a, b in zip(dd, dd[1:]):
            for g in range(NG): linhas.append((a + (b - a) * g / NG, math.sin(math.pi * g / NG)))
        linhas.append((dd[-1], 0))
        for lado_ in (1, -1):
            for i, (p, barriga) in enumerate(linhas):
                raiz = cot if i <= 2 * NG else cot + (o - cot) * (i - 2 * NG) / NG
                for k in range(NR):
                    t = k / (NR - 1); q = raiz + (p - raiz) * t * (1 - 0.13 * barriga * t); q = q + V(0, -0.018 * barriga * math.sin(t * math.pi * 0.8), 0) + V(0, 0.0022 * lado_, 0)
                    P.append(q); A.append((1 - barriga, 0, t)); W2.append(1.0 if i <= 2 * NG else max(0.0, 1 - (i - 2 * NG) / NG))
        m = len(linhas); T = []
        for f in (0, 1):
            for i in range(m - 1):
                for k in range(NR - 1):
                    a = f * m * NR + i * NR + k; T += [(a, a + 1, a + NR + 1), (a, a + NR + 1, a + NR)] if (f == 0) == (s < 0) else [(a, a + NR + 1, a + 1), (a, a + NR, a + NR + 1)]
        W2 = np.array(W2); X.por(P, T, ASA, [(f"asa{L}2", W2), (f"asa{L}1", 1 - W2)], A)
        tubo(X, [(*(o - V(s * 0.01, 0.01, 0)), 0.02), (*((o + cot) / 2 + V(0, 0.012, 0)), 0.015), (*cot, 0.014)], PLACA, f"asa{L}1", 6, 7)
        for d, r in zip(dd[:3], (0.013, 0.01, 0.009)): tubo(X, [(*(cot - (d - cot) * 0.03), r), (*((cot + d) / 2 + V(0, 0.01, 0)), r * 0.8), (*d, 0.002)], PLACA, f"asa{L}2", 7, 6)
        n = sobre(arv, c + V(s * 0.02, -0.018, 0)); elipse(X, n + V(0, 0, -0.0015), (0.005, 0.0038, 0.003), TRACO, "cabeca", 5, 7)
    espelho(lado)
    boca(X, arv, 0, c[1] - 0.06, 0.055, 0.006, 0.0027, 0.0)
    return J, peles, X, dict(cab=c, r=0.13, barriga=0.22, prop=(0.88, 0.22, 1.12, (0, -0.012, 0.01)))

# ---------------------------------------------------------------- who moves what
def segmentos(J):
    """Each bone as the lines it moves, with how thick it is there."""
    r = J["rabo"]; cr = [r[int(i * (len(r) - 1) / 5)] for i in range(6)]
    for i in range(5): J[f"cauda{i + 1}"] = tuple(cr[i])
    S = [("quadril", J["cauda1"], J["lombo"], 1.0), ("lombo", J["lombo"], J["peito"], 1.0), ("peito", J["peito"], J["pescoco"], 1.0), ("pescoco", J["pescoco"], J["cabeca"], 0.85), ("cabeca", J["cabeca"], tuple(J["centro"]), 1.35)]
    S += [(f"cauda{i + 1}", cr[i], cr[i + 1], 0.5) for i in range(5)]
    for p in "ft":
        for l in "ED":
            a, b, c = (J[p + k + l] for k in ("sup", "inf", "pe")); S += [(p + "sup" + l, tuple(V(*a) - V(0, 0.035, 0)), b, 0.62), (p + "inf" + l, b, c, 0.5), (p + "pe" + l, c, (c[0], 0.02, c[2] + 0.03), 0.5)]
    return S
def pesar(P, J, rc):
    S = segmentos(J); W = np.zeros((len(P), len(OSSOS)))
    for nome, a, b, k in S:
        a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(((P - a) @ d) / (d @ d + 1e-9), 0, 1)[:, None]
        q = np.linalg.norm(P - (a + d * t), axis=1) / k
        if nome == "cabeca": q = np.minimum(q, np.maximum(0.004, np.linalg.norm(P - J["centro"], axis=1) - rc * 0.95))
        # a leg never pulls the other side's skin
        if nome[-1] in "ED" and nome[0] in "ft": q = q + np.where(P[:, 0] * (1 if nome[-1] == "E" else -1) < -0.004, 9, 0)
        if nome.startswith("cauda"): q = q + np.where(P[:, 2] > J["cauda1"][2] + 0.01, 9, 0)
        W[:, OSSOS.index(nome)] = 1 / (q + 0.006) ** 4.5
    return W
def proporcao(P, w, J, k, y1, f, leva):
    """Legs `k` as long between the paw and y1; the head `f` bigger about its joint and taken by `leva`. w: how much head."""
    P = np.array(P, float); c = np.array(J["cabeca"], float); w = np.array(w)[:, None]
    P = P + w * ((P - c) * (f - 1) + np.array(leva))
    P[:, 2] -= 0.12 * (c[2] * w[:, 0] + P[:, 2] * (1 - w[:, 0])) # and a shorter back
    y = P[:, 1]; P[:, 1] = np.where(y < 0.07, y, np.where(y < y1, 0.07 + (y - 0.07) * k, y - (y1 - 0.07) * (1 - k)))
    return P
def quatro(W):
    i = np.argsort(-W, axis=1)[:, :4]; w = np.take_along_axis(W, i, 1); w /= w.sum(1, keepdims=True)
    w[w < 0.03] = 0; w /= w.sum(1, keepdims=True)
    u = np.round(w * 255).astype(int); u[:, 0] += 255 - u.sum(1)
    return i.astype(np.uint8), u.astype(np.uint8)

def gravar(nome, f):
    blocos, niveis, cab = {}, [], None
    for q in (0, 1):
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        J, peles, X, info = f(bool(q)); P, N, T = peles[q]
        W = pesar(P, J, info["r"])
        cabeca = np.clip(W[:, OSSOS.index("cabeca")] / W.sum(1) * 1.4 - 0.2, 0, 1)
        r = J["rabo"]; eixo = np.array([np.argmin(np.linalg.norm(r - p, axis=1)) for p in P]) / (len(r) - 1)
        ehrabo = W[:, [OSSOS.index(f"cauda{i}") for i in range(1, 6)]].sum(1) / W.sum(1) > 0.5
        perna = np.zeros(len(P))
        for o in OSSOS:
            if o[0] in "ft" and o[1:4] in ("sup", "inf") or o[1:3] == "pe" and o[0] in "ft": perna += W[:, OSSOS.index(o)] / W.sum(1)
        X.por(P, T, PELE, [(o, W[:, i]) for i, o in enumerate(OSSOS)], np.stack([np.where(ehrabo, 0.08 + 0.92 * eixo, 0), perna, cabeca], 1), None, N)
        P, N, T, A, U, W = X.juntar(); ib, wb = quatro(W)
        R = P; P = proporcao(P, np.clip(W[:, [OSSOS.index(o) for o in ("cabeca", "orelhaE", "orelhaD", "lingua")]].sum(1) / W.sum(1) * 1.25 - 0.12, 0, 1), J, *info["prop"])
        i16 = lambda x: np.clip(np.round(x * 32767), -32768, 32767).astype(np.int16)
        k = f"n{q}_"
        pos = np.zeros((len(P), 4), np.int16); pos[:, :3] = i16(P); pos[:, 3] = A[:, 0]
        nor = np.zeros((len(P), 4), np.int8); nor[:, :3] = np.round(N * 127)
        blocos.update({k + "pos": pos, k + "nor": nor, k + "a": np.clip(np.round(np.concatenate([A[:, 1:], np.zeros((len(P), 1))], 1) * 255), 0, 255).astype(np.uint8), k + "r": np.concatenate([i16(R), np.zeros((len(P), 1), np.int16)], 1), k + "uv": i16(U), k + "si": ib, k + "sw": wb, k + "idx": T.astype(np.uint16).ravel()})
        niveis.append(dict(vertices=len(P), triangulos=len(T)))
        if q == 0:
            J.setdefault("lingua", J["cabeca"])
            for l in "ED":
                for a in "12": J.setdefault(f"asa{l}{a}", J["peito"])
            segmentos(J); na = [o in ("cabeca", "orelhaE", "orelhaD", "lingua") for o in OSSOS]
            Q = proporcao([J[o] for o in OSSOS], [float(x) for x in na], J, *info["prop"]); J = {**J, **{o: tuple(Q[i]) for i, o in enumerate(OSSOS)}}
            topo = float(P[:, 1].max())
            cab = dict(topo=round(topo, 4), frente=round(float(P[:, 2].max()), 4)) | dict(v=1, tipo=nome, ossos=OSSOS, pais=[OSSOS.index(PAI[o]) if PAI[o] else -1 for o in OSSOS], juntas=[[round(float(x), 5) for x in J[o]] for o in OSSOS], cab=[float(x) for x in info["cab"]], r=info["r"], barriga=info["barriga"])
    de, dados = 0, b""
    cab["niveis"], cab["blocos"] = niveis, {}
    for n_, a in blocos.items():
        b = a.tobytes(); cab["blocos"][n_] = dict(de=de, bytes=len(b)); b += b"\0" * (-len(b) % 4); dados += b; de += len(b)
    t = json.dumps(cab, separators=(",", ":")).encode(); t += b" " * (-len(t) % 4)
    with open(os.path.join(SAIDA, f"bichos-{nome}.mundo"), "wb") as fp: fp.write(struct.pack("<I", len(t)) + t + dados)
    print(nome, niveis, (len(t) + len(dados)) // 1024, "KB", flush=True)

for nome, f in dict(gato=gato, cachorro=cachorro, nuvelo=nuvelo, dragao=dragao).items():
    if not QUAIS or nome in QUAIS: gravar(nome, f)
