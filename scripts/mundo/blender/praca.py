# The first island: the square (mundo/README.md). Builds it, bakes its occlusion into the vertices and exports one GLB.
#   blender -b --factory-startup --python scripts/mundo/blender/praca.py -- <out.glb> [--rapido]
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from terra import *
from trem import estacao
from fachadas import anel_de_vento, estrela, lampadas, quadro_

args = sys.argv[sys.argv.index("--") + 1:]
SAIDA, RAPIDO = os.path.abspath(args[0]), "--rapido" in args
limpar()
em("ilha")
T0 = time.time()
R = random.Random(7)
from mapa import borda_da_praca as borda, relevo_da_praca as relevo, SAIDAS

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

def arco_de_saida(nome, cor):
    """The arch over a way out, its name on both sides."""
    for s in (-1, 1):
        torno(curva([(0.4, -0.1), (0.4, 0.34), (0.27, 0.48), (0.24, 2.75), (0.38, 3.0)]), (s * 1.95, 0, 0), "branco|pedra", 22); bola(0.27, (s * 1.95, 0, 3.24), "dourado", segs=16)
        for k in range(2): torno(curva([(0.26, 0), (0.3, 0.07), (0.26, 0.14)], 3), (s * 1.95, 0, 1.1 + k * 0.9), cor, 22)
        folhas([(s * 1.95, 0.05, 2.62, 0.4), (s * 1.6, 0.05, 3.36, 0.36), (s * 2.15, -0.1, 0.5, 0.42)], ("cereja", "folha2")[s > 0], 90, 0.2, 5 + s)
    fio([(-1.95 + 3.9 * t, 0, 2.85 + math.sin(math.pi * t) * 1.05) for t in [k / 18 for k in range(19)]], 0.17, cor, 12)
    for k in range(11): t = (k + 0.5) / 11; [bola(0.075, (-1.95 + 3.9 * t, z, 2.87 + math.sin(math.pi * t) * 1.05), "lampada", segs=10) for z in (-0.17, 0.17)]
    larg = max(2.3, len(nome) * 0.36 + 0.5); cx(larg, 0.18, 0.72, (0, 0, 2.78), "navy", 0.13)
    for g in (0, math.pi): grupo(lambda: letreiro(nome, 0.5, (0, 0.12, 3.14), "lampada", 0.05, 0.03), (0, 0, 0), g)
    marca("luz", (0, 0.6, 2.4), tipo="luz", cor="#ffcb7a", raio=5.0)
def coreto():
    """The bandstand: a round stage three steps up, a striped roof on slim posts."""
    for k in range(3): cil(2.9 - k * 0.28, 0.17, (0, 0, -0.06 + k * 0.17), ("creme2", "branco", "creme")[k], bevel=0.05, verts=48)
    for i in range(8):
        a = TAU * (i + 0.5) / 8; x, z, _ = polar(2.1, a)
        torno(curva([(0.13, 0), (0.075, 0.14), (0.065, 1.9), (0.13, 2.1)], 4), (x, z, 0.45), "branco", 14)
        b = TAU * (i + 1.5) / 8
        if i not in (3, 7): # the rail, open to the front and the back
            X, Z, _ = polar(2.1, b); fio([(x, z, 1.1), (X, Z, 1.1)], 0.045, "dourado", 8)
            for t in (0.25, 0.5, 0.75): fio([(x + (X - x) * t, z + (Z - z) * t, 0.45), (x + (X - x) * t, z + (Z - z) * t, 1.1)], 0.025, "branco", 6)
    n = 16
    for i in range(n): # the roof, a slice of each colour
        a0, a1 = TAU * i / n, TAU * (i + 1) / n; vs, fs = [], []
        for j in range(9):
            t = j / 8; r = 2.65 * (1 - t) ** 0.8 + 0.02; y = 2.5 + 1.45 * t ** 1.5 + 0.14 * math.sin(t * math.pi)
            for k in range(5): x, z, _ = polar(r, a0 + (a1 - a0) * k / 4); vs.append((x, z, y + (0.05 * math.sin(k / 4 * math.pi) if j < 8 else 0)))
        for j in range(8):
            for k in range(4): q = j * 5 + k; fs.append((q, q + 1, q + 6, q + 5))
        o = malha("gomo", vs, fs, M(("coral", "branco")[i % 2])); o["aberto"] = 1
    fio([(*polar(2.66, TAU * i / 32)[:2], 2.5) for i in range(33)], 0.09, "dourado", 8); bola(0.2, (0, 0, 4.05), "dourado", segs=16)
    for i in range(8): x, z, _ = polar(2.3, TAU * (i + 0.5) / 8); bola(0.1, (x, z, 2.36), "lampada", segs=10)
    marca("luz", (0, 0, 2.2), tipo="luz", cor="#ffcf86", raio=5.0)
def barraca(nome, cor, semente):
    """A market stall: a counter under a striped awning, what it sells on top."""
    Q = random.Random(semente)
    cx(2.3, 0.85, 0.82, (0, 0, 0), "madeira|tabua", 0.06, segs=3); cx(2.5, 1.0, 0.1, (0, 0, 0.82), "branco", 0.04, segs=3)
    for s in (-1, 1):
        for z in (-0.75, 0.55): fio([(s * 1.15, z, 0), (s * 1.15, z, 2.25 + (z < 0) * 0.35)], 0.05, "branco", 8)
    for i in range(9):
        x = -1.2 + 2.4 * i / 8; c = (cor + "|nada", "branco")[i % 2]; pts = [(x, -0.9 + 1.8 * t, 2.72 - 0.52 * t - 0.1 * math.sin(t * math.pi)) for t in [k / 7 for k in range(8)]]; fio(pts, 0.15, c, 8); bola(0.15, pts[-1], c, segs=10)
    cx(1.5, 0.1, 0.42, (0, 0.95, 1.75), "navy", 0.08); letreiro(nome, 0.28, (0, 1.02, 1.96), "lampada", 0.04)
    for i in range(7):
        x = -0.95 + i * 0.32; z = Q.uniform(-0.15, 0.2)
        if nome == "FLORES": torno(curva([(0.09, 0), (0.12, 0.2), (0.1, 0.22)], 3), (x, z, 0.92), ("coral", "menta2", "ceu")[i % 3], 14); [bola(0.075, (x + Q.uniform(-.09, .09), z + Q.uniform(-.07, .07), 1.2 + Q.random() * 0.14), ("flor", "flor2", "flor3", "branco")[(i + k) % 4] + "|nada", segs=10) for k in range(5)]
        else: bola(0.11, (x, z, 1.02), ("dourado", "coral", "folha2")[i % 3] + "|nada", segs=12); cil(0.06, 0.24, (x + 0.12, z - 0.2, 0.92), ("luz1", "luz2", "lampada")[i % 3], verts=12, bevel=0.02)
    marca("luz", (0, 0.9, 1.7), tipo="luz", cor="#ffcf86", raio=3.6)
def placa_de_rumos():
    """The signpost: a board for each way out, pointing to it."""
    fio([(0, 0, 0), (0, 0, 2.95)], 0.075, "madeira2", 10); bola(0.13, (0, 0, 3.02), "dourado", segs=14); cil(0.28, 0.16, (0, 0, -0.03), "creme2", bevel=0.05)
    meu = math.radians(34) + math.pi; x0, z0, _ = polar(12.2, math.radians(34))
    for i, (nome, alvo, c) in enumerate((("FESTA", _ponta(0), "rosa2"), ("CINEMA", _ponta(138), "coral2"), ("FLIPERAMA", _ponta(219), "lilas2"), ("VIZINHANÇA", _ponta(72), "menta2"), ("MIRANTE", polar(18.4, math.radians(207))[:2], "ceu2" if "ceu2" in CORES else "navy"), ("ESTAÇÃO", (-19.6, 1.5), "telha2"))):
        rumo = math.atan2(alvo[0] - x0, alvo[1] - z0) - meu - math.pi / 2; L = 0.5 + len(nome) * 0.14
        def tabua():
            o = contorno_plano("rumo", [(0.05, 0), (L, 0), (L + 0.2, 0.15), (L, 0.3), (0.05, 0.3)], 0.07, (0, 0, 0), M(c + "|nada")); suave(o, False); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(0, 0.035, 0)
            letreiro(nome, 0.17, (L / 2 + 0.05, 0.05, 0.15), "branco", 0.02); grupo(lambda: letreiro(nome, 0.17, (-L / 2 - 0.05, 0.05, 0.15), "branco", 0.02), (0, 0, 0), math.pi)
        grupo(tabua, (0, 0, 2.5 - i * 0.36), rumo)
def _ponta(g): return polar(24, math.radians(g))[:2]

# ---------------------------------------------------------------- where everything stands
def por(f, r, graus, y=None, escala=1.0, giro=None):
    """A building at `r` from the middle, `graus` round (0: south), facing the square."""
    a = math.radians(graus)
    x, z, _ = polar(r, a)
    grupo(f, (x, z, relevo(x, z) if y is None else y), a + math.pi if giro is None else giro, escala)

por(torre, 14.0, 180, escala=1.12)
por(placa_obra, 17.6, 245, escala=0.9)
por(mural, 13.2, 44)
for g, nome, cor in SAIDAS: por(lambda: arco_de_saida(nome, cor), 12.5, g, 0.02)
por(coreto, 16.2, 100)
por(lambda: barraca("FLORES", "rosa2", 1), 14.8, 290)
por(lambda: barraca("SUCOS", "dourado", 2), 14.8, 318)
por(anel_de_vento, 18.4, 207, 0.0)
por(placa_de_rumos, 12.2, 34, 0.02)
for g in (180, 100, 44, 270, 318, 290): caminho(relevo, math.radians(g), 10.75, 12.2, semente=g)
caminho(relevo, math.radians(207), 10.75, 16.6, largura=1.3, semente=7)
for g, *_ in SAIDAS: caminho(relevo, math.radians(g), 10.75, 23.4, largura=1.9, semente=g)

# the bridge to the neighbourhood (bairro.py), leaving between the workshop and the works
PONTE = math.radians(72)
PONTE_R = borda(PONTE) - 1.6
PONTE_Y = (relevo(*polar(PONTE_R, PONTE)[:2]) + 0.12, 0.12)
grupo(lambda: ponte(13.0, *PONTE_Y), polar(PONTE_R, PONTE), PONTE)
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
           ((14, 180, 2.3), (16.2, 100, 3.3), (17.6, 245, 3.2), (13.2, 44, 1.2), (14.8, 318, 2.0), (14.8, 290, 2.0), (12.2, 34, 0.5), (18.4, 207, 2.1), (14.5, 207, 1.2))] + [(EST[0], z, 4.2) for z in (-4, -1, 2, 5, 7)]
def livre(x, z, folga):
    # the way to the bridge
    d = abs(x * math.sin(PONTE) + z * math.cos(PONTE)); de_lado = abs(x * math.cos(PONTE) - z * math.sin(PONTE))
    if x > 10 and de_lado < 1.9 + max(folga, 0): return False
    if math.hypot(x, z) < 11.3 + folga or math.hypot(x, z) > borda(math.atan2(x, z)) * 0.93: return False
    for g, *_ in SAIDAS:
        k = math.radians(g)
        if x * math.sin(k) + z * math.cos(k) > 0 and abs(x * math.cos(k) - z * math.sin(k)) < 1.75 + max(folga, 0): return False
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

gramado(SAIDA.replace(".glb", ".grama"), ((-26, -26), (26, 26)), lambda x, z: (livre(x, z, -0.35) or (z > 11 and abs(x) > 1.85 and math.hypot(x, z) < borda(math.atan2(x, z)) * 0.985 and all(math.hypot(x - a, z - b) > q - 0.35 for a, b, q in OCUPADO))), relevo)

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
for (x, z, y, k), t in (((-34, -84, 9, 2.5), estadio), ((92, -112, 20, 2.2), castelo), ((116, -74, 12, 1.9), moinho), ((-106, -92, 18, 2.0), castelo), ((14, -168, 30, 3.0), moinho)):
    grupo(ilhota(x, t), (x, z, y), 0.0, k)
for i in range(30): # the sea of clouds the islands float over
    a = R.random() * TAU; r = R.uniform(34, 120)
    x, z, _ = polar(r, a)
    nuvem(x, z, R.uniform(-22, -11), R.uniform(2.2, 4.6), i)
for i, (x, z, y, k) in enumerate(((-44, -66, 25, 2.6), (22, -88, 34, 3.4), (56, -76, 24, 3.0), (-48, -122, 17, 3.0), (-82, -80, 30, 4), (88, -60, 36, 4), (54, -60, 3, 1.8), (-10, -37, -5, 1.5), (30, -14, -3, 1.6))): nuvem(x, z, y, k, 100 + i)

terminar(SAIDA, RAPIDO)
