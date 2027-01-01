# The tower's first floor, the Garden of Bells: a round stone ring on its own island, arches with bells behind it, the
# gate to the next floor and the tower going up into the clouds. Whoever looks stands south (+z).
#   blender -b --factory-startup --python scripts/mundo/aincrad/blender/andar1.py -- <out.glb> [--rapido]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pedras import *
args = sys.argv[sys.argv.index("--") + 1:]
SAIDA, RAPIDO = os.path.abspath(args[0]), "--rapido" in args
limpar(); em("andar1")
R = random.Random(11)
CORES["basalto"] = "#8b83b0"; CORES["basalto2"] = "#b0a8cf"

def borda(a): return 20.0 * (1 + 0.05 * math.sin(a * 3 + 2) + 0.035 * math.sin(a * 5 + 1) + 0.02 * math.sin(a * 11))
def relevo(x, z):
    r, a = math.hypot(x, z), math.atan2(x, z)
    h = max(0.0, min(1.0, (r - 10.2) / 5)) * (0.45 + 0.35 * math.sin(a * 5 + 1.2)) * (1.0 if z < 3 else 0.35)
    return h - max(0.0, r / borda(a) - 0.93) ** 2 * 120
terreno(borda, relevo); recolher()

# ---------------------------------------------------------------- the ring: slabs in circles, a diamond laid in it
def laje(pts, cor, h, y=0.07):
    o = contorno_plano("laje", pts, h, (0, 0, y), M(cor)); b = o.modifiers.new("b", "BEVEL"); b.width = 0.03; b.segments = 2; b.limit_method = "ANGLE"; b.angle_limit = 0.9; aplicar(o)
def piso():
    cil(8.95, 0.1, (0, 0, -0.02), "areia", bevel=0.05, verts=96)
    r, k = 1.5, 0
    while r < 8.5:
        prof = 0.86 if k % 3 else 0.62; n = round(TAU * (r + prof / 2) / (1.35 if k % 3 else 0.9))
        for i in range(n):
            a0, a1 = TAU * (i + 0.5 * (k % 2)) / n + 0.035 / r, TAU * (i + 1 + 0.5 * (k % 2)) / n - 0.035 / r
            pts = [(math.sin(a0 + (a1 - a0) * t / 4) * (r + 0.03), -math.cos(a0 + (a1 - a0) * t / 4) * (r + 0.03)) for t in range(5)] + [(math.sin(a1 - (a1 - a0) * t / 4) * (r + prof - 0.03), -math.cos(a1 - (a1 - a0) * t / 4) * (r + prof - 0.03)) for t in range(5)]
            laje(pts, ("basalto2|pedra" if i % 2 else "navy|pedra") if k % 3 == 0 else R.choices(["creme", "creme2", "branco", "pessego"], [6, 3, 3, 1])[0], 0.05 + R.random() * 0.014)
        r += prof; k += 1
    # the middle: the mark's diamond in light, four points round it
    cil(1.48, 0.06, (0, 0, 0.065), "navy|pedra", bevel=0.02, verts=64)
    for k_, l in ((1.22, 0.07), (0.72, 0.05)):
        for i in range(4):
            a = TAU * i / 4; p, q = polar(k_, a), polar(k_, a + TAU / 4)
            cx(math.hypot(q[0] - p[0], q[1] - p[1]) + l, l, 0.045, ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.105), "magia2", 0.012, rot=a + TAU / 8, segs=1)
    for i in range(44): # the kerb, lower to the south
        a = TAU * (i + 0.5) / 44; x, z, _ = polar(8.95, a); cx(1.18, 0.42, 0.24, (x, z, 0.0), "branco", 0.09, rot=a)
piso(); recolher()

# ---------------------------------------------------------------- the arches and their bells
def coluna(x, z, h, quebrada=False, sem=0):
    y = relevo(x, z)
    cx(1.15, 1.15, 0.42, (x, z, y - 0.12), "creme2|pedra", 0.1); cil(0.50, 0.16, (x, z, y + 0.3), "branco", bevel=0.06, verts=26)
    n = int(h / 0.72)
    for i in range(n): # drums, one over the other, never quite true
        cil(0.40 - 0.05 * i / n, 0.70, (x + R.uniform(-.018, .018), z + R.uniform(-.018, .018), y + 0.45 + i * 0.71), ("creme", "branco", "creme2")[(i + sem) % 3] + "|pedra", bevel=0.045, verts=22)
    topo = y + 0.45 + n * 0.71
    if quebrada: cinzel((x, z, topo + 0.05), (0.36, 0.36, 0.2), "creme2|pedra", sem, 9, 8, sub=3); return topo
    cil(0.48, 0.14, (x, z, topo), "dourado", bevel=0.05, verts=26); cx(1.02, 1.02, 0.26, (x, z, topo + 0.13), "branco|pedra", 0.08)
    return topo + 0.39
ALT = 4.35
ang = [104, 126, 148, 212, 234, 256]
topos = {g: coluna(*polar(11.3, math.radians(g))[:2], ALT, sem=g) for g in ang}
for a_, b_, k in ((104, 126, 1.05), (126, 148, 1.35), (212, 234, 1.35), (234, 256, 1.05)):
    p, q_ = polar(11.3, math.radians(a_)), polar(11.3, math.radians(b_)); y = min(topos[a_], topos[b_])
    gi = math.atan2(-(q_[1] - p[1]), q_[0] - p[0]); L = math.hypot(q_[0] - p[0], q_[1] - p[1]); m = ((p[0] + q_[0]) / 2, (p[1] + q_[1]) / 2)
    n = 13
    for i in range(n): # the arch's own stones
        t = math.pi * (i + 0.5) / n; u, v = -math.cos(t) * L / 2, math.sin(t) * L * 0.34
        o = cx(0.62 if i != n // 2 else 0.5, 0.74, 0.56 if i != n // 2 else 0.86, (m[0] + math.cos(gi) * u, m[1] - math.sin(gi) * u, y + v - 0.22), ("creme", "branco")[i % 2] + "|pedra" if i != n // 2 else "dourado", 0.07)
        o.rotation_euler = (Matrix.Rotation(gi, 3, "Z") @ Matrix.Rotation(-(math.pi / 2 - t) * -0.8 * -1, 3, "Y")).to_euler()
    yt = y + L * 0.34 - 0.30
    fio([(m[0], m[1], yt), (m[0], m[1], yt - 0.35)], 0.05, "navy", 8); sino((m[0], m[1], yt - 0.38), 1.25 * k)
    marca("luz", (m[0], m[1], yt - 1.3), tipo="luz", cor="#ffcb7a", raio=6.5)
recolher()
for g, h, s in ((82, 2.3, 1), (278, 1.5, 2), (66, 0.9, 3), (294, 2.0, 4)): coluna(*polar(11.5, math.radians(g))[:2], h, True, s)
for g, r, k, s in ((74, 12.2, 0.8, 5), (288, 12.6, 0.9, 6), (96, 13.4, 1.0, 7), (265, 13.6, 1.1, 8), (60, 10.6, 0.42, 9), (303, 10.7, 0.5, 10), (70, 10.3, 0.3, 11)):
    x, z, _ = polar(r, math.radians(g)); cinzel((x, z, relevo(x, z) + 0.25 * k), (0.72 * k, 0.6 * k, 0.5 * k), "basalto2|rocha", s, 11, 10, rot=(0.2 * (s % 3 - 1), 0.1, s), musgo=1)
recolher()

# ---------------------------------------------------------------- the tower: the gate in its foot, floor over floor up to the clouds
TZ = -21.5
def torre():
    r, y = 8.2, -3.0
    andares = [(8.2, 9.6, "creme"), (7.5, 6.4, "creme2"), (6.8, 6.6, "creme"), (6.1, 6.2, "pessego"), (5.4, 6.4, "creme"), (4.7, 6.0, "creme2"), (4.0, 6.2, "creme"), (3.2, 6.0, "pessego")]
    for i, (r, h, cor) in enumerate(andares):
        torno(curva([(r * 1.015, 0), (r, 0.5), (r * 0.965, h * 0.5), (r * 0.955, h - 0.9), (r * 0.99, h - 0.35)], 5), (0, 0, y), cor + "|reboco", 84)
        # the floor's own ledge, its crenels and the strip of light between floors
        torno(curva([(r * 0.95, 0), (r * 1.085, 0.10), (r * 1.10, 0.42), (r * 1.03, 0.55), (r * 0.9, 0.56)], 4), (0, 0, y + h - 0.45), "branco|pedra", 84)
        fio([(math.sin(TAU * j / 84) * r * 1.0, math.cos(TAU * j / 84) * r * 1.0, y + h - 0.72) for j in range(85)], 0.085, "magia2", 6)
        n = 34 - i * 2
        for j in range(n):
            a = TAU * j / n
            if math.cos(a) < -0.25: continue # nobody sees the back
            x, z, _ = polar(r * 1.06, a); cx(0.62, 0.34, 0.46, (x, z, y + h + 0.06), "creme|pedra", 0.07, rot=a, segs=2)
        # windows, and pilasters between them
        m = 16 - i
        for j in range(m):
            a = TAU * (j + 0.5) / m
            if math.cos(a) < -0.15: continue
            x, z, _ = polar(r * 0.965, a)
            if i == 0 and abs(math.sin(a) * r) < 4.4 and math.cos(a) > 0: continue
            grupo(lambda: vidraca(0, 0, 0, 0.95, 1.9, "branco"), (x, z, y + h * 0.34), a)
            x, z, _ = polar(r * 0.985, a + math.pi / m); cx(0.34, 0.24, h - 1.3, (x, z, y + 0.3), "branco|pedra", 0.08, rot=a + math.pi / m, segs=2)
        if i in (1, 3, 5): # gardens hang from some floors
            for j in range(9):
                a = -1.35 + 2.7 * j / 8 + R.uniform(-.1, .1); x, z, _ = polar(r * 1.04, a); moita(x, z, y + h + 0.05, R.uniform(0.9, 1.5), R.choice(["folha", "folha2", "cereja"]), "flor", i * 20 + j)
                for q_ in range(3): xx, zz, _ = polar(r * 1.10, a + R.uniform(-.07, .07)); fio([(xx, zz, y + h), (xx, zz + 0.1, y + h - 0.6), (xx, zz + 0.06, y + h - R.uniform(1.0, 2.4))], 0.06, "folha2|folhagem", 6)
        y += h
    torno(curva([(3.5, 0), (3.3, 0.4), (1.7, 3.0), (0.5, 6.2), (0.0, 8.4)], 7), (0, 0, y), "telha2", 48); torno(curva([(3.6, -0.1), (3.75, 0.12), (3.4, 0.3)], 3), (0, 0, y), "dourado", 48)
    for i in range(4): # wings of light round the top floors
        n = 70; rr = 9.5 - i * 1.5; yy = 20 + i * 9
        fio([(math.sin(TAU * j / n) * rr, math.cos(TAU * j / n) * rr, yy + math.sin(TAU * j / n + i) * rr * 0.16) for j in range(n + 1)], 0.075, "magia2", 6)
    # a skirt of rock down to the clouds
    o = torno(curva([(0.4, -24), (3.2, -17), (5.2, -10), (7.6, -4), (8.9, -0.6), (8.5, 0.2)], 7), (0, 0, -2.6), "rocha", 60)
    for v in o.data.vertices: k = 1 + 0.16 * noise.noise(Vector(v.co) * 0.35); v.co.x *= k; v.co.y *= k
    o["pintura"] = "rocha2"
    for a, rr, k in ((0.9, 9.2, 0), (-0.85, 9.0, 1), (1.45, 9.4, 2), (-1.5, 9.2, 3)): # turrets at its foot
        x, z, _ = polar(rr, a); h = 9.5 + 2.2 * (k % 2)
        torno(curva([(1.5, 0), (1.25, 1.0), (1.2, h - 1.2), (1.5, h - 0.4), (1.5, h)], 5), (x, z, -3.0), "lilas|reboco", 30); torno(curva([(1.85, 0), (1.7, 0.3), (0.7, 2.0), (0, 3.6)], 6), (x, z, h - 3.0), ("telha1", "telha4")[k % 2], 30)
        for y_ in (3.0, 6.0): grupo(lambda: vidraca(0, 0, 0, 0.7, 1.2, "branco"), (x + math.sin(a * 0.4) * 1.18, z + math.cos(a * 0.4) * 1.18, y_ - 1.2), a * 0.4)
grupo(torre, (0, TZ, 0.0)); recolher()

# the gate: a doorway twice a giant's size, two leaves of navy and gold, steps up to it
def portao():
    def arco(w, h, e, zz, cor, y=0.0):
        r = w / 2; pts = [(-r, 0), (r, 0)] + [(r * math.cos(a), h - r + r * math.sin(a)) for a in [math.pi * i / 22 for i in range(23)]]
        o = contorno_plano("arco", pts, e, (0, 0, 0), M(cor)); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(0, zz, y)
        b = o.modifiers.new("b", "BEVEL"); b.width = 0.07; b.segments = 3; b.limit_method = "ANGLE"; b.angle_limit = 0.9; aplicar(o); suave(o)
    arco(6.6, 7.3, 0.9, -0.3, "branco|pedra"); arco(5.7, 6.85, 0.9, -0.12, "creme2|pedra"); arco(4.9, 6.45, 0.9, 0.02, "dourado"); arco(4.6, 6.3, 0.9, 0.08, "navy|madeira")
    cx(0.09, 0.1, 5.9, (0, 1.0, 0.1), "escuro", 0.03, segs=2)
    for s in (-1, 1):
        for y in (0.9, 2.5, 4.1): cx(1.9, 0.1, 0.17, (s * 1.12, 1.0, y), "dourado", 0.05, segs=2)
        for y in (1.6, 3.2): bola(0.10, (s * 0.42, 1.06, y), "dourado", segs=12)
    # the lock: a diamond with a gem in it
    for k_, cor, e, zz in ((1.15, "dourado", 0.2, 1.0), (0.98, "navy|nada", 0.2, 1.05)):
        o = contorno_plano("losango", [(0, -k_), (k_, 0), (0, k_), (-k_, 0)], e, (0, 0, 0), M(cor)); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(0, zz + e, 3.15); suave(o, False)
    for k_, e, cor in ((0.62, 0.2, "magia"), (0.34, 0.3, "magia2")): # a gem: blue around a light heart
        o = contorno_plano("gema", [(0, -k_), (k_, 0), (0, k_), (-k_, 0)], e, (0, 0, 0), M(cor)); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(0, 1.25 + e, 3.15); suave(o, False)
    for i in range(4): cx(7.6 - i * 0.55, 0.9, 0.3, (0, 3.5 - i * 0.75, -0.14 + i * 0.16), ("creme2", "creme")[i % 2] + "|pedra", 0.08)
    for s in (-1, 1):
        cil(0.30, 1.1, (s * 3.9, 2.6, 0.1), "creme|pedra", r2=0.24, bevel=0.06); torno(curva([(0.1, 0), (0.52, 0.16), (0.58, 0.36), (0.44, 0.42)], 4), (s * 3.9, 2.6, 1.2), "dourado", 24); torno(curva([(0.30, 0), (0.36, 0.25), (0.16, 0.75), (0.0, 1.15)], 5), (s * 3.9, 2.6, 1.55), "lampada", 18)
        marca("luz", (s * 3.9, 2.8, 2.2), tipo="luz", cor="#ffb25a", raio=7.5)
        # banners
        for dx, k in ((4.55, 1.0),):
            cx(1.3, 0.1, 0.12, (s * dx, 0.95, 6.6), "dourado", 0.04); o = contorno_plano("faixa", [(-0.52, 0), (0.52, 0), (0.52, -3.0), (0, -3.6), (-0.52, -3.0)][::-1], 0.05, (0, 0, 0), M("navy|nada")); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(s * dx, 1.0, 6.6)
            o = contorno_plano("losango", [(0, -0.34), (0.34, 0), (0, 0.34), (-0.34, 0)], 0.05, (0, 0, 0), M("dourado")); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(s * dx, 1.06, 5.1); suave(o, False)
grupo(portao, (0, TZ + 7.75, 0.05)); recolher()
marca("portao", (0, TZ + 8.9, 3.15))

# ---------------------------------------------------------------- what grows
LIVRE = [(polar(11.3, math.radians(g))[0], polar(11.3, math.radians(g))[1], 1.0) for g in ang + [82, 278, 66, 294]]
def livre(x, z, folga=0.0):
    r = math.hypot(x, z)
    if r < 9.45 + folga or r > borda(math.atan2(x, z)) * 0.95: return False
    if abs(x) < 4.6 and z < 0: return False
    if math.hypot(x, z - TZ) < 9.3: return False
    return all(math.hypot(x - a, z - b) > q + folga for a, b, q in LIVRE)
for i, (g, r, k, c) in enumerate(((112, 15.0, 1.25, "cereja"), (136, 15.6, 1.1, "folha2"), (224, 15.4, 1.2, "cereja"), (248, 15.2, 1.3, "folha"), (92, 16.5, 1.1, "folha"), (270, 16.6, 1.15, "cereja2"), (74, 16.2, 0.9, "cereja2"), (288, 16.4, 0.95, "folha2"))):
    x, z, _ = polar(r, math.radians(g)); arvore(x, z, relevo(x, z), k, c, i); LIVRE.append((x, z, 0.5))
    if i % 2 == 0: # small bells in the blossom trees
        for j in range(3): a = TAU * j / 3 + i; sino((x + math.sin(a) * 1.0 * k, z + math.cos(a) * 1.0 * k, relevo(x, z) + 2.0 * k), 0.34)
    recolher()
i = 0
while i < 46:
    a = R.random() * TAU; r = R.uniform(9.8, 18.2); x, z, _ = polar(r, a)
    if not livre(x, z, 0.4): continue
    if z > 2 and r < 12: florzinha(x, z, relevo(x, z), R.choice(["flor", "flor2", "flor3", "branco"]), R.uniform(0.8, 1.2))
    else: moita(x, z, relevo(x, z), R.uniform(0.55, 1.0) * (0.7 if z > 0 else 1), R.choice(["folha", "folha2", "folha"]), R.choice(["flor", "flor2", "flor3"]), 300 + i)
    i += 1
recolher()
gramado(SAIDA.replace(".glb", ".grama"), ((-21, -21), (21, 21)), lambda x, z: livre(x, z, -0.3), relevo)

# ---------------------------------------------------------------- the sky's furniture: crumbs of the island, clouds
for i, (x, z, y, k) in enumerate(((-19, -12, 3.0, 1.3), (20, -15, 5.5, 1.6), (-24, -24, 9, 2.0), (26, -30, 12, 2.3), (-15, -30, 17, 1.5), (16, -36, 22, 1.8), (-33, -44, 20, 3.0))):
    def pedaco():
        cinzel((0, 0, -0.9), (1.0, 0.9, 1.2), "rocha|rocha", 60 + i, 14, 9); torno(curva([(0.95, -0.1), (1.05, 0.06), (0.8, 0.2), (0, 0.24)], 4), (0, 0, 0), "grama", 26); arvore(0, 0, 0.1, 0.42, ("cereja", "folha2", "folha")[i % 3], 70 + i)
    grupo(pedaco, (x, z, y), i * 1.3, k)
for i in range(26):
    a = R.random() * TAU; r = R.uniform(30, 105); x, z, _ = polar(r, a); nuvem(x, z, R.uniform(-22, -9), R.uniform(2.0, 4.4), i)
for i, (x, z, y, k) in enumerate(((-26, -40, 7, 2.2), (30, -48, 16, 2.8), (-44, -62, 28, 3.4), (18, -44, 33, 1.7), (-15, -38, 30, 1.5), (52, -70, 8, 3.2), (-60, -60, 10, 3.0), (9, -34, 46, 1.6))): nuvem(x, z, y, k, 100 + i)
terminar(SAIDA, RAPIDO)
