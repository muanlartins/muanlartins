# The tower seen from outside and from within: `castelo`, a castle of floors afloat in the world's sky, each plate a floor
# with its own land; `teto`, what whoever is on a floor has overhead, the next floor's underside, held by columns at the
# rim. Ours from the ground up: no name, floor or building of anybody's.
#   blender -b --factory-startup --python scripts/mundo/aincrad/blender/castelo.py -- <out.glb> castelo|teto [--rapido]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pedras import *
args = sys.argv[sys.argv.index("--") + 1:]
SAIDA, QUAL, RAPIDO = os.path.abspath(args[0]), args[1], "--rapido" in args
limpar(); em("andar1"); R = random.Random(5)
CORES.update(aco="#a9b2dc", aco2="#7f86bd", aco3="#c9d0ee", fundo="#4b4f8c")

def volta(n, r, y, raio, cor, fase=0.0, lados=6): fio([(math.sin(TAU * i / n + fase) * r, math.cos(TAU * i / n + fase) * r, y) for i in range(n + 1)], raio, cor, lados)
def frente(a): return math.cos(a) > -0.3 # whoever looks is always to the south

def castelo():
    N = 15; SAI = (0, .05, -.04, .07, 0, .06, -.05, .04, .08, -.03, .05, -.04, .07, 0, .04)
    perfil = lambda t: 13 + 38 * (1 - t) ** 0.9 * min(1.0, 0.82 + t * 2.0)
    y, ys = 0.0, []
    abertos = {1: "folha", 3: "cereja", 6: "folha2", 8: "cereja2", 11: "folha", 13: "cereja"}
    for i in range(N):
        t = i / (N - 1); r, h = perfil(t) * (1 + SAI[i]), (4.6, 6.6, 5.2)[i % 3] - 1.4 * t + (2.6 if i in abertos else 0); ys.append((y, r, h))
        # the floor's plate: a lip of light stone, a gold line, its underside going in
        torno(curva([(r * 0.80, -0.7), (r * 0.96, -0.35), (r * 1.015, 0.25), (r * 1.02, 0.85), (r * 0.97, 1.15), (r * 0.78, 1.2)], 3), (0, 0, y), ("aco3", "aco")[i % 2] + "|pedra", 72)
        if i % 2 == 0: volta(72, r * 1.022, y + 0.55, 0.16, "dourado")
        dentro = r * (0.70 if i in abertos else 0.90)
        torno([(dentro, 1.0), (dentro, h - 0.2)], (0, 0, y), ("aco2|pedra", "fundo|pedra")[i in abertos], 60)
        n = max(10, round(r * (0.34 if i in abertos else 0.62)))
        for j in range(n):
            a = TAU * (j + 0.5 * (i % 2)) / n
            if not frente(a): continue
            x, z, _ = polar(r * 0.945, a); e = 1.5 if i in abertos else 1.0; cx(e, e, h - 1.1, (x, z, y + 1.05), "aco3|pedra", 0.16, rot=a, segs=1); cx(e * 2.1, e * 1.4, e * 0.8, (x, z, y + h - 0.9 - e * 0.4), "aco3|pedra", 0.2, rot=a, segs=1)
            if i in abertos: continue
            b = a + math.pi / n; x, z, _ = polar(dentro + 0.06, b)
            w = 1.5; H_ = (h - 1.6) * 0.66; cx(w + 0.5, 0.2, H_ + 0.3, (x, z, y + 1.2), "aco3|pedra", 0.1, rot=b, segs=1); cx(w, 0.34, H_, (x, z, y + 1.3), "janela" if R.random() < 0.6 else "fundo|nada", 0.3, rot=b, segs=2)
        if i in abertos: # a floor with its land in the open: lawn, trees, a fall of water off the edge
            torno(curva([(r * 0.70, 1.55), (r * 0.9, 1.5), (r * 0.985, 1.3), (r * 0.99, 1.1)], 3), (0, 0, y), "grama", 60)
            for j in range(round(r * 1.1)):
                a = R.uniform(-1.9, 1.9); x, z, _ = polar(r * R.uniform(0.80, 0.93), a); k = R.uniform(1.2, 2.3); fofo([(x, z, y + 1.5 + k, k), (x + k * 0.6, z, y + 1.3 + k * 0.8, k * 0.7)], abertos[i] if R.random() < 0.7 else "folha2", 0.34, 2)
            a = (-0.55, 0.5, -0.2, 0.75, 0.1, -0.5)[list(abertos).index(i)]; x, z, _ = polar(r * 1.03, a); cx(1.7, 0.3, 11.0, (x, z, y - 9.8), "agua", 0.1, rot=a, segs=1)
        y += h
    topo = y; r = perfil(1) 
    # eight ribs run up the whole of it and stand over each other as towers
    for k in range(8):
        a = TAU * (k + 0.5) / 8
        if not frente(a): continue
        fio([(*polar(q * 1.035, a)[:2], yy) for yy, q, _ in ys] + [(*polar(r * 1.03, a)[:2], topo)], 0.95, "aco3|pedra", 8)
        for m in (0, 4, 9):
            yy, q, _ = ys[m]; x, z, _ = polar(q * 1.06, a); e = 1.25 - m * 0.05
            cil(2.1 * e, 11.5 * e, (x, z, yy - 2.0), "aco|pedra", bevel=0.2, verts=18); torno(curva([(2.7 * e, 0), (2.5 * e, 0.5), (1.0 * e, 4.0 * e), (0, 7.6 * e)], 4), (x, z, yy - 2.0 + 11.5 * e), "telha2", 18); bola(0.36, (x, z, yy + 17.3 * e - 2.0 + 1.9 * e), "dourado", segs=8)
            for s in (4.5, 7.5): cx(0.7, 0.2, 1.5, (x + math.sin(a) * 2.06 * e, z + math.cos(a) * 2.06 * e, yy - 2.0 + s * e), "janela", 0.04, rot=a, segs=1)
    # the crown: a palace of blue roofs
    torno(curva([(r * 0.8, -0.7), (r * 1.0, 0), (r * 1.03, 0.9), (r * 0.9, 1.3), (0, 1.35)], 3), (0, 0, topo), "aco3|pedra", 60); volta(60, r * 1.03, topo + 0.6, 0.18, "dourado")
    torno(curva([(r * 0.95, 1.2), (r * 0.9, 1.5), (0, 1.55)], 3), (0, 0, topo), "grama", 50)
    for x, z, q, h in ((0, 0, 4.0, 19), (-6.2, 2.4, 2.3, 11), (6.2, 2.0, 2.5, 13), (-2.9, 6.3, 1.7, 7.5), (3.3, 6.5, 1.7, 8.0), (-9.9, 5.0, 1.5, 6), (10, 4.8, 1.5, 7), (0, -6, 3, 15)):
        cil(q, h, (x, z, topo + 1.2), "branco|pedra", bevel=0.25, verts=24); volta(24, q * 1.04, topo + 1.0 + h * 0.96, 0.2, "dourado") if False else None
        torno(curva([(q * 1.3, 0), (q * 1.2, 0.5), (q * 0.5, q * 2.1), (0, q * 3.9)], 5), (x, z, topo + 1.2 + h), "telha2", 24); bola(q * 0.13, (x, z, topo + 1.3 + h + q * 3.9), "dourado", segs=8)
        for s in range(int(h / 3.4)): cx(q * 0.4, 0.3, 1.7, (x, z + q - 0.05, topo + 3.2 + s * 3.3), "janela", 0.05, segs=1)
    # under it: rock, and spires that hang
    o = torno(curva([(0.3, -58), (3.5, -46), (9, -33), (18, -19), (29, -7), (37, -0.8), (34, 0.3)], 7), (0, 0, 0), "rocha", 64)
    for v in o.data.vertices: q = 1 + 0.20 * noise.noise(Vector(v.co) * 0.09) + 0.05 * math.sin(v.co.z * 0.9); v.co.x *= q; v.co.y *= q
    o["pintura"] = "rocha2"
    for k in range(9):
        a = TAU * k / 9 + 0.2; x, z, _ = polar(25, a); h = 15 + 8 * ((k * 5) % 3)
        if frente(a): torno(curva([(0.0, -h), (0.9, -h * 0.6), (2.0, -h * 0.25), (2.6, 0)], 5), (x, z, -6), "aco|pedra", 16); bola(0.5, (x, z, -6.2 - h), "magia2", segs=10)
    recolher()
    for i in range(11): a = TAU * i / 11 + R.uniform(-.15, .15); x, z, _ = polar(R.uniform(54, 66), a); nuvem(x, z, R.uniform(-26, -10), R.uniform(5.0, 8.0), i)
    for x, z, y_, k in ((-46, 20, 44, 5.0), (40, 26, 58, 4.2)): nuvem(x, z, y_, k, 90 + int(k))

def teto():
    """The next floor, 54 m overhead, out to columns 150 m away: the sky shows all round between them."""
    Y, RR = 54.0, 150.0
    torno([(7.0, 0), (60, 0.6), (110, 1.4), (RR, 2.0), (RR + 3, 4.0), (RR + 3, 12.0), (RR - 2, 13.0)], (0, 0, Y), "aco|pedra", 96)["aberto"] = 1
    for r, e, c in ((22, 0.9, "aco3|pedra"), (44, 1.1, "aco3|pedra"), (72, 1.3, "aco3|pedra"), (106, 1.6, "aco3|pedra"), (RR, 2.3, "branco|pedra")): volta(84, r, Y + 0.2 + r * 0.01, e, c)
    for r, e in ((33, 0.3), (58, 0.38), (89, 0.5), (128, 0.6)): volta(84, r, Y - 0.1 + r * 0.008, e, "magia2")
    for k in range(24):
        a = TAU * k / 24; p, q = polar(9, a), polar(RR, a); fio([(p[0], p[1], Y - 0.2), (q[0], q[1], Y + 1.6)], 0.75, "aco2|pedra", 6)
    for k in range(40): # lamps of the sky: crystals by the beams' crossings
        r = (22, 44, 72, 106)[k % 4]; a = TAU * (k * 0.618); x, z, _ = polar(r, a); q = 0.9 + r * 0.012
        torno([(0, -2.6 * q), (0.7 * q, -1.0 * q), (0.45 * q, 0.2), (0, 0.3)], (x, z, Y - 0.9), "lampada", 6)
    for k in range(32):
        a = TAU * (k + 0.5) / 32; x, z, _ = polar(RR - 4, a)
        cil(2.3, 92, (x, z, Y - 92), "aco3|pedra", bevel=0.2, verts=14); torno(curva([(2.4, -9), (3.0, -5), (5.5, -1.5), (8.0, 0.8)], 4), (x, z, Y), "aco3|pedra", 16); cil(3.0, 1.0, (x, z, Y - 11), "dourado", bevel=0.2, verts=14)
    recolher()
{"castelo": castelo, "teto": teto}[QUAL]()
terminar(SAIDA, RAPIDO)
