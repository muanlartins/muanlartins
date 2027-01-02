# Último de Pé's last trial, the glass bridge (Luan, 2027-01-01: "aquele de caminhar no vidro"): under the dome of a circus at
# night, so high that there's only dark under it. The bridge comes towards the camera in rows of two panes; at its far end
# the platform where everybody waits, at the near one the one to reach, and at both sides the boxes, full of crowd.
#
# The page (ultimodepe/vidro.js) repeats a loose row of steel ("trecho", its two openings 1.12 m wide and `passo` apart) as
# many times as the bridge has rows, sets the far platform ("saida") behind them, and makes the glass itself.
import math, random
from base import caixa, cilindro, esfera, malha, mat, em, marca
import bpy
from pecas import Monte, luz, painel, spot, juntos, origem, trelica, cano as tubo

GRUPOS = {"tenda": 4096, "camarotes": 4096, "chegada": 2048, "saida": 2048, "trecho": 1024}
SOLTOS = ("saida", "trecho")
PASSO = 1.5
LARGO = 1.12
CAMERAS = [("geral", (0, 9.0, 3.4), (0, -5, 0.6), 30), ("larga", (0, 14, 6), (0, -6, 1), 24), ("lado", (2, 2, 1.6), (-9, -5, 1.4), 28), ("saida", (2, 46, 3), (0, 40, 0.3), 30), ("trecho", (1.6, 63.0, 2.4), (0, 60, 0), 32)]
MUNDO = ((0.10, 0.13, 0.42), 0.5)
AR = (0.02, 0.03, 0.13)
EXPOR = {"tenda": 1.6, "camarotes": 1.6, "chegada": 1.45, "saida": 1.45, "trecho": 1.5}
PESO = [("lona", 0.45), ("piso", 1.1), ("veludo", 1.0)]
MS = {}


def ms():
    t = lambda n, c, **o: mat(n, c, "couro", escala=6, **o)
    return dict(
        lona=mat("lona", "#1c3fc4", "tecido"), lona2=mat("lona2", "#0b1c63", "tecido"), lona3=mat("lona3", "#eef0f7", "tecido"), escuro=mat("escuro", "#070f38", "liso"),
        aco=mat("aco", "#8d9ac4", "metal"), aco2=mat("aco2", "#4b5890", "metal"), ouro=mat("ouro", "#ffc94d", "metal"), veludo=mat("veludo", "#b3273f", "tecido"), veludo2=mat("veludo2", "#7c1730", "tecido"),
        mad=t("mad", "#a56c3c"), mad2=t("mad2", "#6d4324"), branco=mat("branco", "#f4f5f7", "liso"), verm=mat("verm", "#e2383f", "liso"),
        lamp=mat("lamp", "#ffd98a", "emissao", forca=5.0), lampk=mat("lampk", "#9db8ff", "emissao", forca=4.0), faixa=mat("faixa", "#ffd166", "emissao", forca=1.4))


def tenda():
    """The dome: stripes of canvas from the top ring down and out, scalloped over the boxes, the mast's ring of lights."""
    em("tenda")
    m = MS
    N, topo, cx, cz = 40, 11.5, 0, -6
    perfil = [(0.9, topo), (4.5, topo - 1.5), (9.5, topo - 3.4), (15.5, topo - 4.9), (16.2, 3.4), (16.4, -3.0), (16.0, -12)]
    for i in range(N):
        a0, a1 = 2 * math.pi * i / N, 2 * math.pi * (i + 1) / N
        vs = []
        for r, y in perfil:
            for k in range(5):
                a = a0 + (a1 - a0) * k / 4
                q = r + (0.18 * math.sin(math.pi * k / 4) * (r / 16))
                vs.append((cx + q * math.sin(a), cz + q * math.cos(a), y))
        malha("lona", vs, [(j * 5 + k, j * 5 + k + 1, (j + 1) * 5 + k + 1, (j + 1) * 5 + k) for j in range(len(perfil) - 1) for k in range(4)], m["lona" if i % 2 else "lona2"])
    # the valance where the roof meets the wall, and its bulbs
    for i in range(N * 2):
        a0, a1 = math.pi * i / N, math.pi * (i + 1) / N
        R, y = 15.3, 6.5
        pts = [(R * math.sin(a), cz + R * math.cos(a)) for a in (a0, (a0 + a1) / 2, a1)]
        vs = [(*pts[0], y), (*pts[1], y), (*pts[2], y), (*pts[2], y - 0.45), (*pts[1], y - 0.95), (*pts[0], y - 0.45)]
        malha("lona", vs, [(0, 1, 2, 3, 4, 5)], m["lona3" if i % 2 else "veludo"], liso=False, espessura=0.03)
        esfera("lamp", 0.11, (pts[1][0] * 0.985, cz + (pts[1][1] - cz) * 0.985, y - 1.0), m["lamp"], segs=10)
    # a lattice ring overhead with its lamps, off the mast
    for r, y in ((3.6, 8.4),):
        n = 16
        for i in range(n):
            a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            trelica("aco", (r * math.sin(a), cz + r * math.cos(a), y), (r * math.sin(b), cz + r * math.cos(b), y), m["aco2"])
            cilindro("refletor", 0.17, 0.34, (r * math.sin(a), cz + r * math.cos(a), y - 0.5), m["aco"], 14, r2=0.12)
            cilindro("lamp", 0.14, 0.03, (r * math.sin(a), cz + r * math.cos(a), y - 0.52), m["lampk" if i % 2 else "lamp"], 14)
    # strings of bulbs from the ring to the wall
    for i in range(10):
        a = 2 * math.pi * (i + 0.5) / 10
        p0, p1 = (3.6 * math.sin(a), cz + 3.6 * math.cos(a), 8.3), (15 * math.sin(a), cz + 15 * math.cos(a), 6.4)
        fio = [tuple(p0[k] + (p1[k] - p0[k]) * q / 20 - (1.5 * math.sin(math.pi * q / 20) if k == 2 else 0) for k in range(3)) for q in range(21)]
        tubo("fio", fio, 0.015, m["escuro"], 4)
        for q in fio[1:-1]:
            esfera("lamp", 0.07, (q[0], q[1], q[2] - 0.08), m["lamp"], segs=8)


def camarotes():
    """A box at each side, in two tiers, looking across at the bridge; its velvet over the rail."""
    em("camarotes")
    m = MS
    for s in (-1, 1):
        for k in range(2):
            x, y = s * (4.9 + k * 1.15), -0.35 + k * 0.62
            caixa("piso", 1.2, 13.4, 0.16, (x, -6.0, y - 0.16), m["mad"], bevel=0.02)
            caixa("escuro", 1.2, 13.4, 1.6, (x, -6.0, y - 1.76), m["lona2"], bevel=0.02)
            for i in range(7):
                marca("plateia", (x, -11.4 + i * 1.75 + (0.85 if k else 0), y), -s * 1.1, fila=k, lado=s)
        # the rail, low, so nobody's face is behind it
        xr = s * 4.24
        n = 120
        vs = []
        for j in range(4):
            for i in range(n + 1):
                u = i / n
                queda = (0, 0.16, 0.42, 0.62)[j] * (1 + 0.14 * abs(math.sin(u * math.pi * 9)))
                vs.append((xr - s * (0.05 + 0.03 * math.sin(u * 150) * (j / 3)), -12.7 + 13.4 * u, 0.06 - queda))
        N = n + 1
        malha("veludo", vs, [(j * N + i, j * N + i + 1, (j + 1) * N + i + 1, (j + 1) * N + i)[::s] for j in range(3) for i in range(n)], m["veludo"], espessura=0.02)
        caixa("corrimao", 0.16, 13.5, 0.09, (xr, -6.0, 0.05), m["ouro"], bevel=0.03)
        for i in range(10):
            z = -12.7 + 13.4 * (i + 0.5) / 9 if i < 9 else 0.7
            esfera("borla", 0.07, (xr - s * 0.1, -12.7 + 13.4 * i / 9, -0.62), m["ouro"], segs=10)
        for z in (-12.7, -8.2, -3.8, 0.7):
            caixa("coluna", 0.24, 0.24, 9.0, (s * 7.3, z, -2.4), m["ouro"], bevel=0.04)
            tubo("coluna", [(xr, z, 0.05), (xr, z, -1.9)], 0.06, m["aco2"], 10)
        caixa("fundo", 0.1, 13.6, 4.6, (s * 7.45, -6.0, -0.4), m["veludo2"], bevel=0.02)
        for i in range(24):  # its folds
            tubo("fundo", [(s * 7.38, -12.5 + i * 0.57, -0.3), (s * 7.38, -12.5 + i * 0.57, 4.1)], 0.1, m["veludo2"], 8)
        for z in (-10.5, -6, -1.5):
            tubo("arandela", [(s * 7.3, z, 2.5), (s * 7.0, z, 2.5), (s * 6.95, z, 2.72)], 0.03, m["ouro"], 8)
            esfera("lamp", 0.12, (s * 6.95, z, 2.84), m["lamp"], segs=12)


def plataforma(z, d, w, nome, cor):
    """A deck of planks on a truss, a glowing edge towards the glass."""
    m = MS
    n = round(w / 0.3)
    q = [Monte(0.012, 1), Monte(0.012, 1)]
    for i in range(n):
        q[i % 2].soma(w / n - 0.015, d, 0.1, (-w / 2 + w / n * (i + 0.5), z, -0.05))
    q[0].objeto("piso", m["mad"])
    q[1].objeto("piso", m["mad2"] if cor == "verm" else m["mad"])
    caixa("aba", w + 0.16, d + 0.16, 0.2, (0, z, -0.3), m["aco2"], bevel=0.03)
    for s in (-1, 1):
        trelica("aco", (s * (w / 2 - 0.2), z - d / 2, -0.55), (s * (w / 2 - 0.2), z + d / 2, -0.55), m["aco"], lado=0.34)
        for k in (-1, 1):
            tubo("perna", [(s * (w / 2 - 0.2), z + k * (d / 2 - 0.2), -0.6), (s * (w / 2 - 0.2), z + k * (d / 2 - 0.2), -12)], 0.1, m["aco2"], 12)
    return m


def chegada():
    em("chegada")
    d, w = 3.4, 5.4
    z = PASSO * 0.5 + 0.1 + d / 2
    m = plataforma(z, d, w, "chegada", "verm")
    caixa("faixa", w, 0.07, 0.05, (0, z - d / 2 - 0.05, -0.04), m["faixa"])
    marca("chegada", (0, z - d / 2, 0))
    for s in (-1, 1):
        tubo("poste", [(s * 2.55, z - d / 2 + 0.1, 0), (s * 2.55, z - d / 2 + 0.1, 0.55)], 0.045, m["ouro"], 12)
        esfera("poste", 0.09, (s * 2.55, z - d / 2 + 0.1, 0.6), m["lamp"], segs=12)


def saida():
    """At z = 40: its edge at z = 40, the deck behind it."""
    em("saida")
    antes = set(bpy.data.objects)
    d, w = 4.4, 6.2
    m = plataforma(40 - d / 2, d, w, "saida", "mad")
    caixa("faixa", w, 0.07, 0.05, (0, 40 + 0.05, -0.04), m["faixa"])
    for s in (-1, 1):
        for z in (39.8, 37.7, 35.7):
            tubo("poste", [(s * 3.0, z, 0), (s * 3.0, z, 0.55)], 0.045, m["ouro"], 12)
            esfera("poste", 0.08, (s * 3.0, z, 0.6), m["ouro"], segs=12)
        tubo("corda", [(s * 3.0, 39.8 - 4.1 * q / 16, 0.5 - 0.13 * abs(math.sin(math.pi * q / 8))) for q in range(17)], 0.035, m["veludo"], 8)
    # the gate behind them
    for s in (-1, 1):
        caixa("porta", 0.3, 0.3, 2.9, (s * 1.5, 35.75, 0), m["ouro"], bevel=0.04)
    caixa("porta", 3.5, 0.34, 0.5, (0, 35.75, 2.8), m["veludo"], bevel=0.06)
    for i in range(9):
        esfera("lamp", 0.07, (-1.4 + i * 0.35, 35.95, 3.05), m["lamp"], segs=10)
    for s in (-1, 1):
        n, vs = 30, []
        for j in range(7):
            t = j / 6
            for i in range(n + 1):
                u = i / n
                vs.append((s * (1.38 - u * (1.34 - 0.75 * math.sin(t * math.pi / 2))), 35.72 + 0.05 * math.sin(u * 26), 2.8 - 2.78 * t))
        N = n + 1
        malha("veludo", vs, [(j * N + i, j * N + i + 1, (j + 1) * N + i + 1, (j + 1) * N + i)[::s] for j in range(6) for i in range(n)], m["veludo"], espessura=0.03)
    origem(juntos("saida", antes), (0, 40, 0))


def trecho():
    """One row's steel at z = 60: three rails along it, a bar at its near side, bolts and a bulb at each end."""
    em("trecho")
    antes = set(bpy.data.objects)
    m = MS
    Z = 60
    meio = LARGO / 2 + 0.09
    for x in (-2 * meio, 0, 2 * meio):
        caixa("trilho", 0.18 if x else 0.16, PASSO, 0.12, (x, Z, -0.14), m["aco"], bevel=0.02)
        for k in (-1, 1):
            cilindro("rebite", 0.03, 0.015, (x, Z + k * 0.55, -0.02), m["ouro"], 10)
    for k in (-1, 1):
        caixa("travessa", 4 * meio + 0.18, 0.16, 0.1, (0, Z + k * (PASSO / 2 - 0.08), -0.15), m["aco2"], bevel=0.02)
    for s in (-1, 1):
        trelica("aco", (s * 2 * meio, Z - PASSO / 2, -0.38), (s * 2 * meio, Z + PASSO / 2, -0.38), m["aco2"], lado=0.26, passo=0.5)
        cilindro("bocal", 0.06, 0.05, (s * (2 * meio + 0.02), Z, -0.02), m["ouro"], 12)
        esfera("lamp", 0.075, (s * (2 * meio + 0.02), Z, 0.07), m["lamp"], segs=12)
    marca("vidro", (meio, 0, 0), 0.0, passo=PASSO, largo=LARGO)
    origem(juntos("trecho", antes), (0, Z, 0))


def construir():
    MS.update(ms())
    tenda()
    camarotes()
    chegada()
    saida()
    trecho()


def luzes():
    spot((0, 1.5, 9.5), (0, -2, 0), 1500, "#ffe9c4", 60, 0.7, 0.3)
    spot((-4, -3, 9), (1, -8, 0), 1100, "#c9d8ff", 55, 0.7, 0.3)
    spot((4, -5, 9), (-1, -11, 0), 1100, "#ffdfb0", 55, 0.7, 0.3)
    painel((0, 9, 6), (0, -4, 0), 420, "#dfe7ff", 9, 4)
    for s in (-1, 1):
        spot((-s * 2, -6, 8.5), (s * 5.6, -6, 0), 1300, "#ffe2b8", 100, 0.9, 0.5)
    for z in (40, 60):
        painel((-2, z + 5, 5), (0, z, 0), 260, "#fff0da", 4, 4)
        painel((3, z - 5, 5), (0, z - 2, 0.5), 220, "#cfdcff", 4, 4)
