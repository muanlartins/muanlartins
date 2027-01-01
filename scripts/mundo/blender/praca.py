# The first island: the square (mundo/README.md). Builds it, bakes its occlusion into the vertices and exports one GLB.
#   blender -b --factory-startup --python scripts/mundo/blender/praca.py -- <out.glb> [--rapido]
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from terra import *
from trem import estacao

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

terreno(borda, relevo)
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
    grupo(lambda: sigma_forma(1.55), (0, 0, 3.55), 0.0)
    for k, (r, y, inc) in enumerate(((1.62, 3.55, 0.2), (1.9, 3.55, -0.15))): # two rings of light round it
        n = 60
        pts = [(math.sin(TAU * i / n) * r, math.cos(TAU * i / n) * r, y + math.sin(TAU * i / n + k) * r * inc) for i in range(n + 1)]
        fio(pts, 0.026, "magia2", 6)
        for i in (8, 31, 47): bola(0.085, pts[i], "magia2", segs=12)
fonte()
marca("luz", (0, 0, 3.2), tipo="magia", cor="#5a8bff", raio=8)

# ---------------------------------------------------------------- buildings. Each faces +z from the origin.
def estrela(k, cor="lampada", esp=0.06):
    pts = [(math.sin(TAU * i / 10) * k * (1 if i % 2 == 0 else 0.5), math.cos(TAU * i / 10) * k * (1 if i % 2 == 0 else 0.5)) for i in range(10)]
    o = contorno_plano("estrela", list(reversed(pts)), esp, (0, 0, 0), M(cor)); o.rotation_euler = Euler((math.pi / 2, 0, 0))
def lampadas(a, b, n, r=0.07):
    """A row of bulbs from a to b."""
    for i in range(n): bola(r, tuple(a[c] + (b[c] - a[c]) * i / (n - 1) for c in range(3)), "lampada", segs=10)
def quadro_(x, z, y, w, h, cor):
    """A poster in its lit case."""
    cx(w + 0.22, 0.14, h + 0.22, (x, z, y - 0.11), "dourado", 0.05, segs=2)
    cx(w, 0.14, h, (x, z + 0.03, y), cor, 0.03, segs=2)

def cinema():
    """A picture palace: steps up to a lit pylon with its name, a round marquee over the doors."""
    cx(7.6, 5.0, 0.35, (0, 0, -0.1), "creme2", 0.1)
    cx(7.0, 4.3, 3.7, (0, 0, 0.1), "coral", 0.35, segs=5)
    for w, y, h in ((4.9, 3.6, 0.75), (3.5, 4.25, 0.75)): cx(w, 4.0, h, (0, 0.05, y), "coral", 0.22, segs=4)
    for w, y in ((7.1, 3.68), (5.0, 4.24), (3.6, 4.9)): cx(w, 4.2, 0.16, (0, 0.06, y), "creme", 0.06, segs=3)
    # fluted cream front, the ribs lit from below
    cx(4.4, 0.4, 3.9, (0, 2.0, 0.2), "creme", 0.18, segs=4)
    for i in range(9):
        x = -1.92 + 0.48 * i
        if abs(x) < 0.7: continue
        cx(0.2, 0.2, 1.75, (x, 2.2, 2.45), "branco", 0.08, segs=3)
    # the pylon with the name
    cx(1.25, 0.95, 5.2, (0, 2.0, 1.9), "navy", 0.2, segs=4)
    cx(1.42, 0.8, 5.05, (0, 1.95, 1.9), "dourado", 0.2, segs=4)
    for i, l in enumerate("CINEMA"): letreiro(l, 0.72, (0, 2.5, 6.38 - i * 0.62), "lampada", 0.08, 0.03)
    for s in (-1, 1): lampadas((s * 0.53, 2.49, 2.75), (s * 0.53, 2.49, 6.85), 16, 0.05)
    grupo(lambda: estrela(0.5, "lampada", 0.16), (0, 2.06, 7.5))
    # the marquee, half round
    def meia(r, h, y, cor, z=2.1, e=1.32):
        pts = [(math.cos(math.pi * i / 24) * r * e, -math.sin(math.pi * i / 24) * r) for i in range(25)]
        o = contorno_plano("marquise", list(reversed(pts)), h, (0, z, y), M(cor)); suave(o, False)
        b = o.modifiers.new("b", "BEVEL"); b.width = 0.06; b.segments = 3; b.limit_method = "ANGLE"; b.angle_limit = 0.9; aplicar(o)
    meia(1.95, 0.14, 1.98, "branco"); meia(1.86, 0.42, 2.1, "tela"); meia(2.0, 0.14, 2.5, "coral2")
    for y in (2.05, 2.57):
        for i in range(25):
            a = math.pi * i / 24
            bola(0.06, (math.cos(a) * 1.98 * 1.32, 2.1 + math.sin(a) * 1.98, y), "lampada", segs=10)
    for k in range(-4, 5): # what's on: a strip of film round it
        a = math.pi / 2 - k * 0.26
        grupo(lambda: cx(0.36, 0.05, 0.25, (0, 0, 0), ("magia2" if k % 3 == 0 else "luz1" if k % 3 == 1 else "luz2") if k else "lampada", 0.03, segs=2), (math.cos(a) * 1.87 * 1.32, 2.1 + math.sin(a) * 1.87, 2.18), math.atan2(math.cos(a), math.sin(a) * 1.32))
    porta(-0.62, 2.18, 1.0, 1.55, "coral2", "dourado"); porta(0.62, 2.18, 1.0, 1.55, "coral2", "dourado")
    for s in (-1, 1): # posters between slim columns
        quadro_(s * 2.75, 2.16, 0.75, 0.9, 1.35, ("ceu|nada", "lilas|nada")[s > 0])
        grupo(lambda: estrela(0.24, "flor", 0.05) if s < 0 else bola(0.24, (0, 0, 0), "luz1", (1, 1, 0.3), 14), (s * 2.75, 2.3, 1.5))
        cx(0.24, 0.24, 3.3, (s * 3.36, 2.08, 0.2), "creme", 0.09, segs=3)
        for i in range(3): vidraca(s * 2.72, 2.12, 2.65, 0.8, 0.62, "creme", luz=False) if i == 0 else None
        marca("luz", (s * 2.2, 3.4, 2.0), tipo="luz", cor="#ffd28c", raio=4.2)
    marca("luz", (0, 4.3, 2.2), tipo="luz", cor="#ffd28c", raio=5.2)
    for x in (-1.75, 1.75): # the rope posts
        cil(0.13, 0.05, (x, 4.0, 0.12), "dourado", bevel=0.02, verts=16); fio([(x, 4.0, 0.12), (x, 4.0, 0.95)], 0.035, "dourado"); bola(0.07, (x, 4.0, 0.98), "dourado", segs=12)
        fio([(x, 4.0 - 1.1 * t, 0.86 - 0.32 * (1 - (2 * t - 1) ** 2)) for t in [i / 8 for i in range(9)]], 0.035, "coral2|nada", 8)

def bloco(x, y, z, cor, k=0.2):
    cx(k * 0.9, 0.08, k * 0.9, (x, z, y), cor, 0.025, segs=1)
def fliperama():
    """The arcade: a cabinet you walk into, a game running on its big screen."""
    cx(5.6, 4.4, 0.35, (0, 0, -0.1), "creme2", 0.1)
    cx(4.7, 3.7, 3.7, (0, 0, 0.1), "lilas", 0.3, segs=5)
    cx(4.7, 3.3, 1.9, (0, -0.2, 3.5), "lilas", 0.35, segs=5)
    for s in (-1, 1): # the cabinet's sides, cut in its profile, with a stripe of light on the edge
        perfil = [(-1.95, 0), (2.25, 0), (2.25, 1.75), (2.75, 2.05), (2.0, 2.35), (1.75, 4.15), (2.35, 4.5), (2.2, 5.6), (-1.6, 5.6), (-1.95, 5.2)]
        o = contorno_plano("lado", perfil, 0.36, (0, 0, 0), M("lilas2")); suave(o, False)
        b = o.modifiers.new("b", "BEVEL"); b.width = 0.07; b.segments = 3; b.limit_method = "ANGLE"; b.angle_limit = 0.5; aplicar(o)
        o.matrix_basis = Matrix.Translation(P(s * 2.42 - 0.18, 0, 0.1)) @ Matrix(((0, 0, 1, 0), (-1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
        fio([(s * 2.42, z + 0.03, y + 0.1) for z, y in perfil[2:8]], 0.045, "luz1" if s < 0 else "luz2", 8)
    # the screen: a game of falling blocks
    cx(4.1, 0.4, 2.0, (0, 2.0, 2.2), "tela", 0.16, segs=4)
    cx(4.25, 0.3, 2.14, (0, 1.95, 2.13), "navy", 0.16, segs=3)
    k = 0.2
    pilha = ["1.22..33.4", "1122.3344.", "1.2255.44.", "..55......", "....6.....", "....66....", ".....6...."]
    cor_ = dict(zip("123456", ("luz1", "luz2", "magia2", "lampada", "luz1", "luz2")))
    for l, fila in enumerate(pilha):
        for i, ch in enumerate(fila):
            if ch != ".": bloco(-1.5 + i * k, 2.36 + l * k + (0.14 if l > 3 else 0), 2.22, cor_[ch], k)
    fio([(-1.68, 2.23, 3.98), (-1.68, 2.23, 2.33), (0.48, 2.23, 2.33), (0.48, 2.23, 3.98)], 0.02, "magia2", 6)
    letreiro("1UP", 0.3, (1.22, 2.23, 3.7), "luz1", 0.03); letreiro("12800", 0.3, (1.22, 2.23, 3.36), "lampada", 0.03)
    for i in range(4): bloco(1.02 + (i % 3) * k, 2.72 + (i // 3) * k, 2.22, "magia2", k)
    # its name in lights
    cx(4.5, 0.75, 0.86, (0, 1.98, 4.42), "coral", 0.16, segs=4)
    letreiro("FLIPERAMA", 0.6, (0, 2.39, 4.86), "lampada", 0.08, 0.03)
    for y in (4.5, 5.2): lampadas((-2.0, 2.37, y), (2.0, 2.37, y), 21, 0.045)
    # the panel over the door
    cx(4.3, 1.15, 0.24, (0, 2.05, 1.78), "navy", 0.08, rx=0.22, segs=3)
    for i, c in enumerate(("coral|nada", "dourado", "menta|nada", "ceu|nada", "coral|nada", "dourado")): cil(0.14, 0.14, (0.35 + (i % 3) * 0.46, 2.0 + (i // 3) * 0.38, 2.02 - (i // 3) * 0.08), c, bevel=0.05, rx=0.22, verts=20)
    fio([(-1.2, 2.15, 1.95), (-1.2, 2.22, 2.42)], 0.055, "branco"); bola(0.17, (-1.2, 2.23, 2.48), "coral|nada", segs=18)
    porta(-0.55, 1.83, 1.0, 1.5, "navy", "dourado"); porta(0.55, 1.83, 1.0, 1.5, "navy", "dourado")
    for s in (-1, 1): quadro_(s * 1.72, 1.8, 0.55, 0.62, 0.85, ("menta|nada", "rosa|nada")[s > 0])
    marca("luz", (0, 3.2, 2.0), tipo="luz", cor="#c9a2ff", raio=5.0)
    marca("luz", (0, 3.4, 3.4), tipo="luz", cor="#ff9f8a", raio=4.0)

def torre():
    """The clock tower: stone below, a lantern room over the clock, a tall shingled roof."""
    torno(curva([(1.9, -0.1), (1.8, 0.35), (1.45, 0.75), (1.36, 0.8)], 4), (0, 0, 0), "creme2|tijolo", 48)
    torno([(1.36, 0.78), (1.2, 4.6)], (0, 0, 0), "creme", 48)
    for i in range(8): # stone quoins up the shaft
        for j in range(9):
            if (i + j) % 2: continue
            y = 0.9 + j * 0.42; r = 1.36 - 0.16 * (y - 0.78) / 3.82
            x, z, _ = polar(r - 0.03, TAU * (i + 0.5) / 8)
            cx(0.34, 0.14, 0.26, (x, z, y), "creme2", 0.035, rot=TAU * (i + 0.5) / 8, segs=2)
    torno(curva([(1.2, -0.12), (1.5, 0.1), (1.62, 0.3), (1.5, 0.36)], 4), (0, 0, 4.55), "branco", 48)
    cx(2.75, 2.6, 2.5, (0, 0, 4.85), "creme", 0.14, segs=3)
    for sx in (-1, 1):
        for sz in (-1, 1): cx(0.4, 0.4, 2.6, (sx * 1.27, sz * 1.2, 4.85), "creme2", 0.07, segs=2)
    def relogio():
        o = cil(1.08, 0.16, (0, 0, 0), "dourado", bevel=0.05, base=False, verts=48); o.rotation_euler = Euler((math.pi / 2, 0, 0))
        o = cil(0.95, 0.2, (0, 0.02, 0), "mostrador", bevel=0.02, base=False, verts=48); o.rotation_euler = Euler((math.pi / 2, 0, 0))
        for i in range(12):
            a = TAU * i / 12
            o = cx(0.075 if i % 3 == 0 else 0.045, 0.05, 0.2 if i % 3 == 0 else 0.12, (0, 0, 0), "navy", 0.01, segs=1)
            o.matrix_basis = Matrix.Translation(P(math.sin(a) * 0.8, 0.13, math.cos(a) * 0.8)) @ Matrix.Rotation(a, 4, "Y") @ Matrix.Translation((0, 0, -0.1))
        for a, L, r in ((math.radians(305), 0.45, 0.05), (math.radians(60), 0.68, 0.035)): # ten past ten
            fio([(-math.sin(a) * 0.12, 0.16, -math.cos(a) * 0.12), (math.sin(a) * L, 0.16, math.cos(a) * L)], r, "navy")
        bola(0.08, (0, 0.17, 0), "dourado", segs=14)
    for g in range(4): grupo(relogio, (math.sin(g * math.pi / 2) * 1.34, math.cos(g * math.pi / 2) * 1.27, 6.15), g * math.pi / 2)
    cx(3.15, 3.0, 0.2, (0, 0, 7.35), "branco", 0.07, segs=3)
    # the lantern room
    torno([(0.62, 7.5), (0.62, 8.5)], (0, 0, 0), "lampada", 24)
    for i in range(8):
        x, z, _ = polar(1.0, TAU * i / 8 + TAU / 16)
        torno(curva([(0.13, 0), (0.08, 0.1), (0.08, 0.85), (0.14, 1.0)], 3), (x, z, 7.52), "branco", 12)
    fio([(math.sin(TAU * i / 32) * 1.0, math.cos(TAU * i / 32) * 1.0, 7.9) for i in range(33)], 0.045, "dourado")
    marca("luz", (0, 0, 8.0), tipo="brilho", cor="#ffd98a", raio=5)
    telhado_redondo(curva([(1.62, 0), (1.25, 0.32), (0.75, 1.3), (0.3, 2.6), (0.05, 3.6)]), 8.5, "telha1", semente=3)
    fio([(0, 0, 12.0), (0, 0, 12.75)], 0.035, "dourado"); grupo(lambda: estrela(0.36, "lampada", 0.12), (0, -0.06, 12.95))
    porta(0, 1.36, 1.05, 1.6, "telha2", "branco")
    for y in (2.55, 3.65): janela(0, 1.27 - (y - 2.5) * 0.045, y, 0.24)
    for s in (-1, 1): # lanterns by the door
        cx(0.2, 0.2, 0.32, (s * 0.92, 1.42, 1.35), "lampada", 0.05, segs=2); cx(0.28, 0.28, 0.08, (s * 0.92, 1.42, 1.68), "navy", 0.03, segs=2)
    marca("luz", (0, 2.6, 1.7), tipo="luz", cor="#ffcf86", raio=4.2)

def oficina():
    """The workshop: brick, a saw-tooth roof of glass, its big door half open on the light inside."""
    cx(6.2, 4.4, 0.35, (0, 0, -0.1), "creme2", 0.1)
    cx(5.8, 3.9, 2.9, (0, 0, 0.1), "tijolo", 0.06, segs=2)
    for s in (-1, 1): cx(0.42, 0.42, 3.1, (s * 2.78, 1.86, 0.1), "creme2", 0.06, segs=2)
    cx(6.05, 4.15, 0.2, (0, 0, 2.95), "creme", 0.06, segs=2)
    for i in range(3): # each tooth: a slope of shingles, a wall of glass
        x0 = -2.85 + i * 1.9
        o = contorno_plano("dente", [(x0, 3.12), (x0 + 1.9, 3.12), (x0 + 1.9, 4.38)], 3.9, (0, 0, 0), M("tijolo")); suave(o, False)
        o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(0, 1.95, 0)
        g = lambda u, t, x0=x0: Vector((x0 - 0.06 + 1.96 * t, 2.05 - 4.1 * u, 3.14 + 1.28 * t))
        escamas(g, 7, lambda t: 12, "telha2", i, volta=False, solta=0.02)
        for k in range(4): cx(0.1, 0.82, 0.86, (x0 + 1.9, -1.4 + k * 0.94, 3.35), "janela", 0.03, segs=1)
        for z in (-2.0, 2.0): fio([(x0 - 0.06, z, 3.14), (x0 + 1.93, z, 4.44), (x0 + 1.93, z, 3.14)], 0.06, "branco", 8)
    # the door
    cx(3.0, 0.2, 2.3, (0.75, 1.92, 0.1), "branco", 0.06, segs=2)
    cx(2.7, 0.22, 2.1, (0.75, 1.93, 0.12), "janela", 0.03, segs=2)
    for i in range(3): cx(2.72, 0.12, 0.27, (0.75, 2.02, 1.92 - i * 0.3), "telha3|nada", 0.05, segs=2)
    cx(2.0, 0.5, 0.72, (0.5, 2.1, 0.12), "madeira", 0.05, segs=2) # a bench in the doorway
    for x, c in ((0.0, "coral|nada"), (0.45, "dourado"), (0.95, "menta2")): cx(0.3, 0.3, 0.26, (x, 2.12, 0.84), c, 0.06, segs=2)
    letreiro("OFICINA", 0.5, (0.75, 2.08, 2.72), "lampada", 0.07, 0.03)
    vidraca(-1.85, 1.95, 1.1, 1.1, 1.1, "creme")
    def roda(r, dentes, cor):
        pts = []
        for i in range(dentes * 4):
            a = TAU * i / (dentes * 4); q = r if i % 4 in (0, 1) else r * 0.8
            pts.append((math.cos(a) * q, math.sin(a) * q))
        o = contorno_plano("roda", pts, 0.16, (0, 0, 0), M(cor)); suave(o, False); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(0, 0.16, 0)
        o = cil(r * 0.3, 0.26, (0, 0.08, 0), "navy", bevel=0.03, base=False, verts=20); o.rotation_euler = Euler((math.pi / 2, 0, 0))
    grupo(lambda: roda(0.5, 9, "dourado"), (-1.95, 2.0, 2.72)); grupo(lambda: roda(0.32, 7, "telha3|nada"), (-1.28, 2.0, 2.45))
    for s, x in ((1, 2.45),):
        cil(0.3, 0.75, (x, 2.4, 0.1), "telha2|nada", bevel=0.06, verts=20); cil(0.3, 0.75, (x - 0.3, 2.85, 0.1), "coral|nada", bevel=0.06, verts=20)
    chamine(-2.2, -1.2, 3.3, 1.9)
    marca("luz", (0.75, 3.3, 1.2), tipo="luz", cor="#ffc676", raio=5.2)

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

def portal_festa():
    """The way to the party's house: a gate with the light on inside, balloons tied to it and its name in lights."""
    cx(4.3, 2.0, 0.24, (0, 0.1, -0.08), "creme2", 0.08); cx(3.0, 0.7, 0.14, (0, 1.35, -0.08), "creme", 0.06)
    for s in (-1, 1):
        torno(curva([(0.42, 0), (0.42, 0.36), (0.29, 0.5), (0.27, 2.5), (0.4, 2.72), (0.4, 2.92)]), (s * 1.62, 0, 0.14), "rosa", 22)
        for k in range(3): torno(curva([(0.3, 0), (0.335, 0.08), (0.3, 0.16)], 3), (s * 1.62, 0, 0.95 + k * 0.55), "branco", 22)
        bola(0.3, (s * 1.62, 0, 3.3), "dourado", segs=18)
        folhas([(s * 1.95, 0.15, 0.4, 0.42), (s * 2.1, -0.2, 0.3, 0.36)], "folha2", 60, 0.18, 3 + s)
    cx(2.72, 0.16, 2.62, (0, -0.2, 0.14), "janela", 0.05, segs=2)
    for s in (-1, 1): grupo(lambda: (cx(1.2, 0.1, 2.5, (-s * 0.6, 0, 0), "telha2|nada", 0.05, segs=2), cx(0.72, 0.13, 0.8, (-s * 0.6, 0, 1.4), "janela", 0.05, segs=2), cx(0.72, 0.13, 0.62, (-s * 0.6, 0, 0.35), "branco", 0.05, segs=2), bola(0.075, (-s * 1.05, 0.1, 1.15), "dourado", segs=12)), (s * 1.3, 0.02, 0.16), s * 1.15)
    fio([(-1.62 + 3.24 * k / 16, 0, 2.95 + math.sin(math.pi * k / 16) * 1.0) for k in range(17)], 0.2, "rosa", 12)
    for k in range(9): # bulbs along the arch
        t = (k + 0.5) / 9; bola(0.1, (-1.62 + 3.24 * t, 0.2, 2.95 + math.sin(math.pi * t) * 1.0), "lampada", segs=10)
    cx(2.5, 0.2, 0.76, (0, 0.14, 2.84), "navy", 0.14); letreiro("FESTA", 0.62, (0, 0.26, 3.22), "lampada", 0.06, 0.03)
    for X, lista in ((-1.75, ((-0.35, 0.1, 1.15, "coral"), (0.22, 0.25, 1.5, "flor"), (-0.05, -0.2, 1.9, "ceu"))), (1.75, ((0.35, 0.1, 1.2, "menta2"), (-0.2, 0.25, 1.62, "rosa2"), (0.12, -0.2, 2.0, "dourado")))):
        for dx, dz, dy, cor in lista:
            y = 3.1 + dy; bola(0.34, (X + dx, dz, y), cor + "|nada", (1, 1.16, 1), 20); torno([(0.0, 0.05), (0.06, 0), (0.0, 0.06)], (X + dx, dz, y - 0.44), cor + "|nada", 10)
            fio([(X + dx * (1 - u) ** 1.5, dz * (1 - u), y - 0.42 - u * (dy - 0.35)) for u in [k / 8 for k in range(9)]], 0.014, "branco", 6)
    marca("luz", (0, 1.6, 1.5), tipo="luz", cor="#ffb45e", raio=5.2)

def ginasio():
    """The gym: brick under a barrel roof, a pair of gloves over the door, a ring's corner each side of it."""
    L, D = 5.4, 4.2
    cx(L + 0.7, D + 1.5, 0.3, (0, 0.5, -0.1), "creme2", 0.1)
    cx(L, D, 2.5, (0, 0, 0.1), "tijolo", 0.06, segs=2)
    for s in (-1, 1):
        cx(0.44, 0.44, 2.75, (s * (L / 2 - 0.1), D / 2 - 0.08, 0.1), "creme2", 0.06, segs=2)
        vidraca(s * 1.95, D / 2 + 0.02, 1.15, 0.8, 0.95, "creme")
    R = L / 2 + 0.22
    arco_ = lambda r, k: (math.cos(k) * r, 2.6 + math.sin(k) * r * 0.66)
    o = contorno_plano("frontao", [arco_(R - 0.12, math.pi * i / 28) for i in range(29)], D - 0.1, (0, 0, 0), M("creme")); suave(o, False); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(0, -D / 2 + 0.06, 0)
    g = lambda u, t: Vector((math.cos(math.pi * t) * R, D / 2 + 0.3 - (D + 0.6) * u, 2.6 + math.sin(math.pi * t) * R * 0.66))
    for a, b in ((0.0, 0.5), (1.0, 0.5)): escamas(lambda u, t, a=a, b=b: g(u if a == 0 else 1 - u, a + (b - a) * t), 9, lambda t: 11, "telha2", 2, volta=False, solta=0.02)
    for z in (D / 2 + 0.3, -D / 2 - 0.3): fio([(*arco_(R, math.pi * i / 28)[:1], z, arco_(R, math.pi * i / 28)[1]) for i in range(29)], 0.12, "branco", 10)
    fio([(0, D / 2 + 0.34, 2.6 + R * 0.66), (0, -D / 2 - 0.34, 2.6 + R * 0.66)], 0.1, "dourado", 10)
    # the gloves over the door, tied by their laces
    def luva(cor, s):
        fofo([(0, 0, 0.0, 0.46), (0.05 * s, 0, 0.26, 0.4), (-0.06 * s, 0.02, -0.28, 0.34), (-0.34 * s, 0.16, 0.02, 0.2), (-0.3 * s, 0.18, 0.2, 0.17)], cor, 0.055, 3)
        torno(curva([(0.3, -0.72), (0.34, -0.62), (0.33, -0.42), (0.3, -0.36)], 3), (-0.06 * s, 0, 0), "branco", 24)
        for k in range(3): fio([(-0.2 * s, 0.3, -0.66 + k * 0.1), (0.08 * s, 0.32, -0.6 + k * 0.1)], 0.02, "navy", 6)
    grupo(lambda: luva("coral|nada", 1), (-0.52, D / 2 + 0.28, 3.72), 0.18); grupo(lambda: luva("telha2|nada", -1), (0.52, D / 2 + 0.28, 3.72), -0.18)
    fio([(-0.45, D / 2 + 0.3, 3.0), (-0.3, D / 2 + 0.34, 2.95), (0, D / 2 + 0.36, 3.02), (0.3, D / 2 + 0.34, 2.95), (0.45, D / 2 + 0.3, 3.0)], 0.03, "branco", 6)
    cx(3.5, 0.26, 0.66, (0, D / 2 + 0.16, 2.22), "navy", 0.12); letreiro("GINÁSIO", 0.52, (0, D / 2 + 0.31, 2.55), "lampada", 0.06, 0.03)
    porta(-0.48, D / 2 + 0.04, 0.9, 1.5, "coral", "branco"); porta(0.48, D / 2 + 0.04, 0.9, 1.5, "telha2", "branco")
    # a corner of the ring on each side
    for s, cor in ((-1, "coral"), (1, "telha2")):
        X, Z = s * 2.72, D / 2 + 1.0
        for x, z in ((X, Z), (s * 1.45, Z), (X, D / 2 + 0.1)):
            if (x, z) == (X, D / 2 + 0.1): continue
            torno(curva([(0.15, 0), (0.11, 0.08), (0.11, 1.05), (0.15, 1.1), (0.1, 1.2)], 3), (x, z, 0.16), cor + "|nada", 18)
        for k, kc in enumerate(("branco", "dourado", "branco")): fio([(X, Z, 0.5 + k * 0.28), (s * 2.1, Z, 0.47 + k * 0.28), (s * 1.45, Z, 0.5 + k * 0.28)], 0.032, kc, 8); fio([(X, Z, 0.5 + k * 0.28), (X, D / 2 + 0.05, 0.5 + k * 0.28)], 0.032, kc, 8)
    marca("luz", (0, D / 2 + 1.5, 1.9), tipo="luz", cor="#ffc98a", raio=5.0)

# ---------------------------------------------------------------- where everything stands
def por(f, r, graus, y=None, escala=1.0, giro=None):
    """A building at `r` from the middle, `graus` round (0: south), facing the square."""
    a = math.radians(graus)
    x, z, _ = polar(r, a)
    grupo(f, (x, z, relevo(x, z) if y is None else y), a + math.pi if giro is None else giro, escala)

por(torre, 14.0, 180, escala=1.12)
por(cinema, 14.6, 138)
por(fliperama, 14.4, 219)
por(oficina, 15.6, 97, escala=0.95)
por(placa_obra, 17.6, 245, escala=0.9)
por(mural, 13.2, 44)
por(portal_festa, 13.6, 318)
por(ginasio, 15.2, 293, escala=0.92)
for g, c in ((180, 0), (138, 0), (219, 0), (97, 0), (44, 0), (270, 0), (318, 0), (293, 0), (0, 0.0)): caminho(relevo, math.radians(g), 10.75, 12.2 if g not in (0,) else 22.5, semente=g, curva_=0.12 if g == 0 else 0)

# the bridge to the neighbourhood (bairro.py), leaving between the workshop and the works
PONTE = math.radians(72)
def ponte():
    """Stone over the gap, from the edge here to the neighbourhood's: along +z from the origin, 13 long."""
    L, h = 13.0, 0.95
    alt = lambda t: h * math.sin(math.pi * t) + PONTE_Y[0] * (1 - t) + PONTE_Y[1] * t
    n = 26
    for i in range(n):
        t = (i + 0.5) / n
        inc = math.atan2(alt(t + .01) - alt(t - .01), 0.02 * L)
        cx(2.7, L / n - 0.03, 0.2, (0, t * L, alt(t) - 0.2), ("creme", "creme2", "branco")[i * 7 % 3], 0.04, rx=-inc, segs=2)
    for s in (-1, 1):
        # the arch's side
        pts = [(t * L, alt(t) - 0.12) for t in [i / 20 for i in range(21)]] + [(t * L, alt(t) - 0.42 - 2.0 * (2 * t - 1) ** 4) for t in [1 - i / 20 for i in range(21)]]
        o = contorno_plano("arco", pts, 0.3, (0, 0, 0), M("creme2|tijolo")); suave(o, False)
        o.matrix_basis = Matrix.Translation(P(s * 1.32 - 0.15, 0, 0)) @ Matrix(((0, 0, 1, 0), (-1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
        for i in range(1, 20):
            t = i / 20
            torno(curva([(0.1, 0), (0.06, 0.08), (0.1, 0.26), (0.05, 0.44), (0.09, 0.52)], 3), (s * 1.32, t * L, alt(t) - 0.02), "branco", 10)
        fio([(s * 1.32, t * L, alt(t) + 0.54) for t in [i / 20 for i in range(21)]], 0.095, "branco", 8)
        for t in (0.0, 1.0): # it rests on the rock at each end
            cx(0.62, 2.0, 2.6, (s * 1.3, t * L + (1.0 if t else -1.0) * 0.72, alt(t) - 2.72), "creme2|tijolo", 0.05, segs=2)
            cx(0.46, 0.46, 1.15, (s * 1.32, t * L, alt(t) - 0.3), "creme", 0.06, segs=2); cx(0.58, 0.58, 0.12, (s * 1.32, t * L, alt(t) + 0.82), "branco", 0.04, segs=2)
            cx(0.24, 0.24, 0.34, (s * 1.32, t * L, alt(t) + 0.93), "lampada", 0.06, segs=2); cx(0.34, 0.34, 0.08, (s * 1.32, t * L, alt(t) + 1.26), "navy", 0.03, segs=2)
    for t in (0.0, 1.0): marca("luz", (0, t * L, alt(t) + 1.0), tipo="luz", cor="#ffcb7a", raio=5.0)
PONTE_R = borda(PONTE) - 1.6
PONTE_Y = (relevo(*polar(PONTE_R, PONTE)[:2]) + 0.12, 0.12)
grupo(ponte, polar(PONTE_R, PONTE), PONTE)
caminho(relevo, PONTE, 10.75, PONTE_R - 0.4, largura=1.7, semente=77)

# the station on the west edge; the train and its track are trem.py's
EST = (-19.6, 1.5)
grupo(estacao, (EST[0], EST[1], 0.45), math.pi / 2)

# lamps round the square and lanterns between them
PO = [math.radians(g) for g in (30, 66, 102, 160, 200, 245, 306, 331)]
for a in PO:
    x, z, _ = polar(10.9, a)
    poste(x, z, 0.0, 2.7)
    marca("luz", (x, z, 2.9), tipo="luz", cor="#ffcb7a", raio=6.0)
for i in (0, 1, 2, 3, 4, 5, 6, 7):
    if i == 7: continue
    a, b = polar(10.9, PO[i], 2.75), polar(10.9, PO[(i + 1) % 8], 2.75)
    varal(a, b, 0.55, 12)
for g, c in ((40, "coral"), (82, "menta2"), (118, "coral"), (240, "menta2"), (305, "coral"), (325, "menta2")):
    a = math.radians(g); x, z, _ = polar(9.2, a)
    grupo(lambda: banco(c), (x, z, 0.13), a + math.pi)
por(correio, 9.4, 160, 0.13)
# Lumi, on the fountain's rim, and Zosia, asleep on the bench by the cinema, are the page's: bancada/gatas.js

# ---------------------------------------------------------------- trees, bushes and flowers, off what's built
OCUPADO = [(polar(r, math.radians(g))[0], polar(r, math.radians(g))[1], q) for r, g, q in
           ((14, 180, 2.3), (14.6, 138, 4.6), (14.4, 219, 3.8), (15.6, 97, 4.2), (17.6, 245, 3.2), (13.2, 44, 1.2), (13.6, 318, 2.9), (15.2, 293, 4.0))] + [(EST[0], z, 4.2) for z in (-4, -1, 2, 5, 7)]
def livre(x, z, folga):
    # the way to the bridge
    d = abs(x * math.sin(PONTE) + z * math.cos(PONTE)); de_lado = abs(x * math.cos(PONTE) - z * math.sin(PONTE))
    if x > 10 and de_lado < 1.9 + max(folga, 0): return False
    if math.hypot(x, z) < 11.3 + folga or math.hypot(x, z) > borda(math.atan2(x, z)) * 0.93: return False
    if abs(x - 0.06 * z) < 1.6 + folga and z > 0: return False
    # the square stays open to whoever arrives: trees only on the flanks
    if folga > 1 and z > 5 and abs(x) < 10.5: return False
    return all(math.hypot(x - a, z - b) > q + folga for a, b, q in OCUPADO)
n = 0
for t in range(900):
    if n >= 30: break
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

gramado(SAIDA.replace(".glb", ".grama"), ((-26, -26), (26, 26)), lambda x, z: (livre(x, z, -0.35) or (z > 11 and abs(x - 0.06 * z) > 1.7 and math.hypot(x, z) < borda(math.atan2(x, z)) * 0.985 and all(math.hypot(x - a, z - b) > q - 0.35 for a, b, q in OCUPADO))), relevo)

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
for (x, z, y, k), t in (((-34, -84, 9, 2.5), estadio), ((92, -112, 20, 2.2), castelo), ((98, -58, 5, 1.7), moinho), ((-70, -52, 16, 1.6), castelo), ((14, -168, 30, 3.0), moinho)):
    grupo(ilhota(x, t), (x, z, y), 0.0, k)
for i in range(30): # the sea of clouds the islands float over
    a = R.random() * TAU; r = R.uniform(34, 120)
    x, z, _ = polar(r, a)
    nuvem(x, z, R.uniform(-22, -11), R.uniform(2.2, 4.6), i)
for i, (x, z, y, k) in enumerate(((-44, -66, 25, 2.6), (22, -88, 34, 3.4), (56, -76, 24, 3.0), (-48, -122, 17, 3.0), (-82, -80, 30, 4), (88, -60, 36, 4), (40, -50, 6, 1.8), (-32, -30, -2, 1.5), (30, -14, -3, 1.6))): nuvem(x, z, y, k, 100 + i)

terminar(SAIDA, RAPIDO)
