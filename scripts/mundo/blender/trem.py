# The sky train: its stations, its carriages and the track of light that goes round the three islands (mundo/README.md).
#   blender -b --factory-startup --python scripts/mundo/blender/trem.py -- <out.glb> loco|carro|trilho [--rapido]
# `trilho` also writes <out>.json: the way the train goes, a point every metre, and where it stops (bancada/trem.js).
# praca.py and bairro.py take the station from here.
import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from terra import *

def estacao(nome="PRAÇA"):
    """The platform (the train along its -z side), its scalloped canopy, the sign and the steps up from the ground."""
    for i in range(5): cx(3.4, 0.5, 1.4 - 0.19 * i, (0, 1.6 + 0.42 * i, -0.9 - 0.0), "creme2", 0.05, segs=2)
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
        cx(2.1, 0.16, 0.62, (0, 0, 0), "navy", 0.12); [grupo(lambda: letreiro(nome, min(0.42, 2.5 / len(nome)), (0, 0.1, 0.31), "lampada", 0.04), (0, 0, 0), g) for g in (0, math.pi)]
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
            def cabine(): # a wide windscreen, a brass lamp, a stripe
                cx(1.5, 0.1, 0.86, (0, 0.0, 1.12), "branco", 0.16, segs=4); cx(1.34, 0.12, 0.7, (0, 0.03, 1.2), "janela", 0.12, segs=4); cx(0.06, 0.06, 0.7, (0, 0.1, 1.2), "branco", 0.015, segs=1)
                o = cil(0.24, 0.16, (0, 0.06, 0.66), "dourado", bevel=0.05, base=False, verts=24); o.rotation_euler = Euler((math.pi / 2, 0, 0))
                o = cil(0.17, 0.2, (0, 0.08, 0.66), "lampada", bevel=0.04, base=False, verts=24); o.rotation_euler = Euler((math.pi / 2, 0, 0))
                for s in (-1, 1): bola(0.085, (s * 0.66, 0.06, 0.66), "luz1", (1, 1, 0.6), 12)
            grupo(cabine, (1.69, 0, 0.0), math.pi / 2)
            torno(curva([(0.22, 0), (0.17, 0.3), (0.3, 0.6), (0.24, 0.66)]), (0.9, 0, 2.65), "navy", 18)
            cx(0.4, 1.7, 0.3, (1.75, 0, 0.2), "coral2", 0.12)
    return f

def carro(cor="coral", faixa="creme"):
    """An open carriage: a boarded floor, two benches looking ahead, a striped roof on four turned posts."""
    cx(3.3, 1.9, 0.35, (0, 0, -0.02), "navy", 0.15)
    for i in range(8): cx(3.1, 0.2, 0.06, (0, -0.74 + i * 0.211, 0.3), ("madeira", "madeira2")[i % 2] + "|tabua", 0.015, segs=1)
    for x in (-1.0, 1.0):
        for s in (-1, 1):
            o = cil(0.34, 0.2, (x, s * 0.82, 0.05), "dourado", bevel=0.06, base=False, verts=24); o.rotation_euler = Euler((math.pi / 2, 0, 0))
    for s in (-1, 1): # the sides, low, with a way in between the benches
        for x0, w in ((-1.08, 1.0), (1.22, 0.72)):
            cx(w, 0.14, 0.52, (x0, s * 0.93, 0.28), cor, 0.06, segs=3); cx(w + 0.04, 0.18, 0.08, (x0, s * 0.93, 0.78), faixa, 0.035, segs=3)
            cx(w - 0.24, 0.17, 0.16, (x0, s * 0.935, 0.46), faixa, 0.05, segs=2)
    cx(0.14, 1.72, 0.52, (1.6, 0, 0.28), cor, 0.06, segs=3); cx(0.18, 1.78, 0.08, (1.6, 0, 0.78), faixa, 0.035, segs=3)
    cx(0.14, 1.72, 0.52, (-1.6, 0, 0.28), cor, 0.06, segs=3)
    for x in (-0.98, 0.5): # the benches: the seat's top 0.37 over the floor, as the square's
        cx(0.52, 1.56, 0.12, (x, 0, 0.58), "madeira", 0.05); cx(0.1, 1.56, 0.46, (x - 0.3, 0, 0.72), "madeira", 0.045, segs=3)
        for s in (-1, 1): cx(0.36, 0.1, 0.3, (x, s * 0.62, 0.31), "navy", 0.03, segs=2)
    for x in (-1.5, 1.5):
        for s in (-1, 1): torno(curva([(0.055, 0), (0.035, 0.12), (0.035, 1.3), (0.06, 1.45)], 3), (x, s * 0.86, 0.8), "dourado", 10)
    n = 13
    for i in range(n): # the roof, striped and soft
        x = -1.68 + 3.36 * i / (n - 1)
        pts = [(x, -1.05 + 2.1 * t, 2.2 + math.sin(math.pi * (0.13 + 0.74 * t)) * 0.36) for t in [k / 8 for k in range(9)]]
        c = (cor, "branco")[i % 2]
        fio(pts, 0.15, c, 10); bola(0.15, pts[0], c, segs=10); bola(0.15, pts[-1], c, segs=10)
    for x in (-1.0, 0.0, 1.0): torno(curva([(0.03, 0), (0.1, 0.05), (0.11, 0.16), (0.04, 0.22)], 3), (x, 0, 2.2), "lampada", 12)

# ---------------------------------------------------------------- the way round
TREM_Y = 0.62 # a carriage's origin over the track's height at the stations
BX, BZ, BG = 65.3, 21.2, math.radians(-18) # the neighbourhood in the world (bancada/ilha.html)
def do_bairro(x, z): return (BX + x * math.cos(BG) + z * math.sin(BG), BZ - x * math.sin(BG) + z * math.cos(BG))
EST_BAIRRO = (-9.5, 20.2) # the neighbourhood's station, in its own metres; the train passes 3.3 beyond
MIRANTE = (16.0, -88.0, 9.0) # the high island in the world: x, z and how high (bancada/ilha.html)
EST_MIRANTE = (-23.4, 0.6) # its station, in its own metres; the train passes 3.3 beyond, to the west
def caminho_do_trem():
    b = lambda d: (*do_bairro(EST_BAIRRO[0] - d, EST_BAIRRO[1] + 3.3), 0.55)
    mx, mz, my = MIRANTE[0] + EST_MIRANTE[0] - 3.3, MIRANTE[1] + EST_MIRANTE[1], MIRANTE[2] + 0.55
    return [(-22.9, 9, 0.55), (-22.9, 1.15, 0.55), (-22.9, -7, 0.55), (-25.2, -19, 2.9), (-17.5, -33, 5.0), (-13.5, -52, 7.4), (mx, mz + 9, my), (mx, mz, my), (mx, mz - 9, my), (-3, -114, my + 0.8), (18, -120, my + 1.3), (41, -113, my + 1.2), (55, -90, my + 0.6),
            (68, -66, 8.6), (88, -52, 7.0), (98, -28, 5.4), (107, 4, 3.8), (108, 34, 2.4), (89, 51, 1.5), b(-9), b(0), b(8), (30, 37.5, 2.6), (10, 32.6, 4.3), (-8, 30.6, 4.3), (-20, 22, 2.2)]
def volta():
    """The closed curve, a point a metre: [x, z, y]."""
    c = caminho_do_trem(); n = len(c); fino = []
    for i in range(n):
        p = [Vector(c[(i + k - 1) % n]) for k in range(4)]
        # centripetal, so the ends of the straights don't swing out
        t = [0.0]
        for k in range(3): t.append(t[-1] + max(1e-4, (p[k + 1] - p[k]).length) ** 0.5)
        for s in range(60):
            u = t[1] + (t[2] - t[1]) * s / 60
            L = lambda a, b, ta, tb: a * ((tb - u) / (tb - ta)) + b * ((u - ta) / (tb - ta))
            a1, a2, a3 = L(p[0], p[1], t[0], t[1]), L(p[1], p[2], t[1], t[2]), L(p[2], p[3], t[2], t[3])
            b1, b2 = L(a1, a2, t[0], t[2]), L(a2, a3, t[1], t[3])
            fino.append(L(b1, b2, t[1], t[2]))
    d = [0.0]
    for i in range(len(fino)): d.append(d[-1] + (fino[(i + 1) % len(fino)] - fino[i]).length)
    N = round(d[-1]); out, j = [], 0
    for k in range(N):
        alvo = d[-1] * k / N
        while d[j + 1] < alvo: j += 1
        f = (alvo - d[j]) / (d[j + 1] - d[j]); out.append(fino[j].lerp(fino[(j + 1) % len(fino)], f))
    return out, d[-1]
def trilho(saida):
    pts, total = volta(); n = len(pts)
    lado = []
    for i in range(n):
        d = pts[(i + 1) % n] - pts[i - 1]; lado.append(Vector((-d.y, d.x, 0)).normalized())
    for s in (-0.62, 0.62):
        for k in range(0, n, 40): # in stretches, so what's out of the picture isn't drawn
            fio([tuple(pts[i % n] + lado[i % n] * s) for i in range(k, min(k + 41, n + 1))], 0.075, "magia", 8)
    for i in range(n):
        d = pts[(i + 1) % n] - pts[i]
        for t in (0, 0.5): cx(1.5, 0.16, 0.06, tuple(pts[i] + d * t), "magia2", 0.025, rot=math.atan2(d.x, d.y), segs=2)
    perto = lambda x, z: min(range(n), key=lambda i: (pts[i].x - x) ** 2 + (pts[i].y - z) ** 2)
    json.dump(dict(total=total, altura=TREM_Y - 0.55, paradas=[dict(id="praca", em=perto(-22.9, 1.15)), dict(id="mirante", em=perto(MIRANTE[0] + EST_MIRANTE[0] - 3.3, MIRANTE[1] + EST_MIRANTE[1])), dict(id="bairro", em=perto(*do_bairro(EST_BAIRRO[0], EST_BAIRRO[1] + 3.3)))], pontos=[[round(v, 3) for v in p] for p in pts]), open(saida.replace(".glb", ".json"), "w"))

if __name__ == "__main__" and "--" in sys.argv:
    args = sys.argv[sys.argv.index("--") + 1:]
    limpar(); em("trem")
    saida = os.path.abspath(args[0])
    if args[1] == "loco": vagao("creme", True)()
    elif args[1] == "carro": carro()
    else: trilho(saida)
    recolher(); terminar(saida, "--rapido" in args)
