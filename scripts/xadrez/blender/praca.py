# The chess square (public/stream/xadrez.html, the "praça" views): a small Brazilian town's square on a late afternoon.
# The concrete table with its board in the middle, two stools, wave pavement in Portuguese stone, a little white church
# and a row of colonial houses behind, ipês in bloom, a bandstand, benches, iron lamps, the popcorn cart.
# Origin: the table's centre on the ground; +z toward the camera; metres, for people about 1.6 m tall. The two players
# face each other along x. The trees' crowns are baked per vertex (base.FOLHAS's reason).
import bpy, math, random
import base, rapido
_malha = base.malha
def malha(nome, verts, faces, material, liso=True, espessura=0.0):
    """base.py's, the thickness put on the mesh itself: a modifier evaluates the whole scene again."""
    o = _malha(nome, verts, faces, material, liso)
    if espessura: rapido.engrossar(o, espessura)
    return o
base.malha = malha
from base import P, caixa, cilindro, esfera, tubo, malha, mat, em, marca, almofada
import pecas as p
import moveis_frente as mf
import moveis_quintal as mq
import aniversario as an
import moveis
from mathutils import Matrix

def peca(nome, construir, x, z, giro=0.0, y=0.0):
    """Builds `construir` at the origin and moves it there, turned by `giro` (the page's: 0 faces +z)."""
    antes = set(bpy.data.objects)
    construir()
    M = Matrix.Translation(P(x, z, y)) @ Matrix.Rotation(giro, 4, "Z")
    for o in set(bpy.data.objects) - antes:
        if o.parent is None: o.matrix_basis = M @ o.matrix_basis

MESA_Y, ESPESSURA = 0.61, 0.052  # the top, and how thick it is
MEIA_X, MEIA_Z = 0.272, 0.35  # half its sides: short between the players, long for the clock and the pieces taken
BANCO_X, BANCO_Y, BANCO_R = 0.48, 0.385, 0.17
CASA = 0.056  # a square of the board (the page reads it off the mark)
COPAS = ("copa",)
RALOS = ("fora",)
METAIS = ("aco", "ouro", "cromo")

def m():
    return {
        "calcada": mat("calcada", "#e6dcc6", "pedra_portuguesa", cor2="#5d6273", onda=3.2, amplitude=0.34, periodo=1.5, pedras=21.0, junta="#a89e8b"),
        "rua": mat("rua", "#8f8577", "cal", escala=1.2),
        "grama": mat("grama", "#6fa548", "folha", cor2="#5d9440", escala=7),
        "terra": mat("terra", "#8a5f3f", "cal", escala=5),
        "concreto": mat("concreto", "#c9c3b6", "cal", escala=3.0),
        "concreto2": mat("concreto2", "#b3ada0", "cal", escala=4.0),
        "granito": mat("granito", "#9b9da6", "cal", escala=9.0),
        "branco": mat("parede_branca", "#f6efe0", "cal", escala=1.3),
        "azul": mat("parede_azul", "#4f7fd6", "cal", escala=1.3),
        "amarelo": mat("parede_amarela", "#f0b848", "cal", escala=1.3),
        "rosa": mat("parede_rosa", "#e58f83", "cal", escala=1.3),
        "verde": mat("parede_verde", "#79b795", "cal", escala=1.3),
        "moldura": mat("moldura", "#fbf7ec", "cal", escala=4),
        "porta_azul": mat("porta_azul", "#2346ab", "madeira", cor2="#1d3c97", escala=2.0, veio="z"),
        "porta_verde": mat("porta_verde", "#2f6b52", "madeira", cor2="#285d47", escala=2.0, veio="z"),
        "porta_vinho": mat("porta_vinho", "#8d3340", "madeira", cor2="#7c2b37", escala=2.0, veio="z"),
        "vidro": mat("vidro_casa", "#3b5674", "liso"),
        "janela_acesa": mat("janela_acesa", "#ffc878", "emissao", forca=2.4),
        "telha": mat("telha_praca", "#c7693e", "terracota", cor2="#b25a33", escala=3),
        "ferro": mat("ferro_praca", "#1f3350", "metal"),
        "ripa": mat("ripa_banco", "#a5673a", "madeira", cor2="#915830", escala=1.4),
        "globo": mat("globo", "#ffe3b0", "emissao", forca=7.0),
        "lampadinha": mat("lampadinha", "#ffcf7a", "emissao", forca=9.0),
        "fio": mat("fio_praca", "#2b2d36", "liso"),
        "bronze": mat("sino", "#b98a3e", "metal"),
        "casa_clara": mat("casa_clara", "#efe3c8", "cal", escala=14.0),
        "casa_escura": mat("casa_escura", "#2c4470", "cal", escala=14.0),
        "latao": mat("latao_mesa", "#c79a4a", "liso"),
        "f_amarela": mat("f_amarela", "#f6c52f", "liso"), "f_amarela2": mat("f_amarela2", "#ffdd62", "liso"), "f_amarela3": mat("f_amarela3", "#d99a1c", "liso"),
        "f_rosa": mat("f_rosa", "#ea8fbb", "liso"), "f_rosa2": mat("f_rosa2", "#f7b6d2", "liso"), "f_rosa3": mat("f_rosa3", "#c5658f", "liso"),
        "f_verde": mat("f_verde", "#4f9347", "liso"), "f_verde2": mat("f_verde2", "#7bb65a", "liso"), "f_verde3": mat("f_verde3", "#2f6b3c", "liso"),
        "tronco": mat("tronco", "#7a6250", "couro", cor2="#8b725e"),
        "flor_verm": mat("flor_verm", "#e9503f", "liso"),
        "morro": mat("morro", "#6f9a6a", "folha", cor2="#618d63", escala=0.5),
        "morro2": mat("morro2", "#8fb0a8", "folha", cor2="#84a69f", escala=0.4),
    }

# ------------------------------------------------------------ the table
def mesa():
    """Made to the players' measure (they're short in the arm): seated on the stool, whoever it is reaches every square
    with the trunk bent over the edge and never into it. The page reads the sizes from the mark `mesa`."""
    g = m()
    p.torno("outra_pe", [(0, 0), (0.16, 0), (0.16, 0.04), (0.135, 0.07), (0.09, 0.13), (0.075, 0.3), (0.095, 0.46), (0.17, MESA_Y - ESPESSURA), (0, MESA_Y - ESPESSURA)], (0, 0, 0), g["concreto2"], 36)
    caixa("mesa_tampo", 2 * MEIA_X, 2 * MEIA_Z, ESPESSURA, (0, 0, MESA_Y - ESPESSURA), g["concreto"], bevel=0.022, segs=4)
    # the board, inlaid in polished stone with a brass line round it; the dark corners are a1 and h8 whichever side is white
    caixa("mesa_latao", 8 * CASA + 0.026, 8 * CASA + 0.026, 0.02, (0, 0, MESA_Y - 0.0172), g["latao"], bevel=0.003, segs=2)
    for i in range(8):
        for j in range(8):
            caixa("mesa_casa", CASA - 0.0012, CASA - 0.0012, 0.02, ((i - 3.5) * CASA, (j - 3.5) * CASA, MESA_Y - 0.016), g["casa_escura" if (i + j) % 2 == 0 else "casa_clara"])
    for s in (-1, 1):
        p.torno("mesa_banco_pe", [(0, 0), (0.14, 0), (0.14, 0.03), (0.09, 0.07), (0.075, 0.17), (0.11, BANCO_Y - 0.08), (0, BANCO_Y - 0.08)], (s * BANCO_X, 0, 0), g["concreto2"], 28)
        cilindro("mesa_banco_tampo", BANCO_R, 0.08, (s * BANCO_X, 0, BANCO_Y - 0.08), g["concreto"], verts=40, bevel=0.022, segs=3)
        marca("jogador_" + ("e" if s < 0 else "d"), (s * BANCO_X, 0, BANCO_Y), -s * math.pi / 2, tipo="jogador", assento=BANCO_Y, giro=-s * math.pi / 2, raio=BANCO_R)
    marca("mesa", (0, 0, MESA_Y + 0.004), 0, tipo="mesa", casa=CASA, meia_x=MEIA_X, meia_z=MEIA_Z, espessura=ESPESSURA)

def mesa_vazia(x, z, rot):
    """Another table, waiting: same family, seen from afar."""
    g = m()
    def construir():
        p.torno("outra_pe", [(0, 0), (0.3, 0), (0.26, 0.08), (0.13, 0.16), (0.13, 0.5), (0.26, 0.58), (0, 0.58)], (0, 0, 0), g["concreto2"], 20)
        caixa("outra_tampo", 0.96, 0.96, 0.1, (0, 0, 0.58), g["concreto"], bevel=0.03, segs=2)
        for i in range(8):
            for j in range(8):
                if (i + j) % 2: caixa("outra_casa", 0.08, 0.08, 0.004, (-0.28 + i * 0.08, -0.28 + j * 0.08, 0.68), g["ferro"])
        for s in (-1, 1): cilindro("outra_banco", 0.2, 0.42, (s * 0.8, 0, 0), g["concreto"], verts=24, bevel=0.02, segs=2)
        return []
    peca("mesa_vazia", construir, x, z, rot)

# ------------------------------------------------------------ the houses and the church
def janela(x, z, y, w, h, folha, acesa=False, rot=0.0, arco=True):
    g = m()
    caixa("casa_moldura", w + 0.2, 0.1, h + 0.16, (x, z, y - 0.08), g["moldura"], bevel=0.02, segs=2)
    if arco: cilindro("casa_moldura", (w + 0.2) / 2, 0.1, (x, z, y + h + 0.05), g["moldura"], verts=28, rx=math.pi / 2, base=False)
    caixa("casa_vidro", w, 0.03, h, (x, z + 0.045, y), g["janela_acesa" if acesa else "vidro"])
    if arco: cilindro("casa_vidro", w / 2, 0.03, (x, z + 0.046, y + h + 0.01), g["janela_acesa" if acesa else "vidro"], verts=24, rx=math.pi / 2, base=False)
    for k in (-0.17, 0.17, 0.5): caixa("casa_caixilho", w, 0.02, 0.025, (x, z + 0.07, y + h * (0.5 + k * 0.9)), g["moldura"])
    caixa("casa_caixilho", 0.03, 0.02, h, (x, z + 0.07, y), g["moldura"])
    for s in (-1, 1):
        caixa("casa_folha", w * 0.5, 0.035, h, (x + s * (w * 0.78 + 0.02), z + 0.09, y), g[folha], bevel=0.008, segs=1)
        for i in range(6): caixa("casa_veneziana", w * 0.38, 0.02, h * 0.07, (x + s * (w * 0.78 + 0.02), z + 0.115, y + h * (0.1 + i * 0.145)), g[folha], bevel=0.004, segs=1)
    caixa("casa_peitoril", w + 0.34, 0.2, 0.07, (x, z + 0.06, y - 0.12), g["moldura"], bevel=0.015, segs=2)

def porta(x, z, w, h, folha):
    g = m()
    caixa("casa_moldura", w + 0.26, 0.12, h + 0.1, (x, z, 0), g["moldura"], bevel=0.02, segs=2)
    cilindro("casa_moldura", (w + 0.26) / 2, 0.12, (x, z, h), g["moldura"], verts=28, rx=math.pi / 2, base=False)
    for s in (-1, 1):
        caixa("casa_porta", w / 2 - 0.02, 0.06, h, (x + s * w / 4, z + 0.05, 0), g[folha], bevel=0.01, segs=1)
        for k in range(3): caixa("casa_almofada", w / 2 - 0.2, 0.03, h * 0.24, (x + s * w / 4, z + 0.085, 0.12 + k * h * 0.31), g[folha], bevel=0.012, segs=1)
    cilindro("casa_bandeira", w / 2, 0.05, (x, z + 0.045, h), g["janela_acesa"], verts=24, rx=math.pi / 2, base=False)
    caixa("casa_degrau", w + 0.5, 0.4, 0.1, (x, z + 0.25, -0.02), g["granito"], bevel=0.02, segs=2)

def telhado(nome, x0, x1, z0, z1, y, sobe, material):
    """Two slopes of tiles along x with their ridges modelled, and the eaves' end."""
    g = m()
    xc, zc = (x0 + x1) / 2, (z0 + z1) / 2
    n = max(4, int((x1 - x0) / 0.26))
    for i in range(n):
        x = x0 + (i + 0.5) * (x1 - x0) / n
        w = (x1 - x0) / n * 0.5
        tubo(nome, [(x, z1 + 0.25, y - 0.1), (x, zc, y + sobe)], w, material, 7)
    malha(nome, [(x0, z1 + 0.22, y - 0.12), (x1, z1 + 0.22, y - 0.12), (x1, zc, y + sobe), (x0, zc, y + sobe), (x0, z0, y), (x1, z0, y)], [(0, 1, 2, 3), (3, 2, 5, 4)], material, liso=False, espessura=0.05)
    tubo(nome, [(x0 - 0.05, zc, y + sobe + 0.03), (x1 + 0.05, zc, y + sobe + 0.03)], 0.11, material, 8)
    for i in range(int((x1 - x0) / 0.3)): caixa("casa_cachorro", 0.08, 0.26, 0.1, (x0 + 0.15 + i * 0.3, z1 + 0.1, y - 0.2), g["ripa"])

def casa(x0, x1, z, h, cor, folha, vaos, acesas=(), andar=None):
    g = m()
    fundo = 3.6
    caixa("casa_parede", x1 - x0, fundo, h, ((x0 + x1) / 2, z - fundo / 2, 0), g[cor], bevel=0.02)
    caixa("casa_barra", x1 - x0 + 0.02, 0.08, 0.6, ((x0 + x1) / 2, z, 0), g["granito"], bevel=0.01, segs=1)
    for x in (x0 + 0.13, x1 - 0.13): caixa("casa_cunhal", 0.26, 0.1, h, (x, z + 0.01, 0), g["moldura"], bevel=0.015, segs=2)
    caixa("casa_cimalha", x1 - x0 + 0.2, 0.26, 0.2, ((x0 + x1) / 2, z + 0.02, h - 0.2), g["moldura"], bevel=0.05, segs=3)
    n = len(vaos)
    for i, v in enumerate(vaos):
        x = x0 + (x1 - x0) * (i + 0.5) / n
        if v == "p": porta(x, z + 0.02, 0.95, 1.95, folha)
        else: janela(x, z + 0.02, 1.05, 0.72, 1.05, folha, i in acesas)
        if andar:
            janela(x, z + 0.02, andar, 0.7, 1.05, folha, (i + 1) in acesas)
            # a little iron balcony
            caixa("casa_sacada", 1.3, 0.42, 0.07, (x, z + 0.24, andar - 0.2), g["moldura"], bevel=0.02, segs=2)
            for k in range(9): tubo("casa_grade", [(x - 0.6 + k * 0.15, z + 0.42, andar - 0.13), (x - 0.6 + k * 0.15, z + 0.42, andar + 0.4)], 0.012, g["ferro"], 5)
            tubo("casa_grade", [(x - 0.62, z + 0.05, andar + 0.42), (x - 0.62, z + 0.42, andar + 0.42), (x + 0.62, z + 0.42, andar + 0.42), (x + 0.62, z + 0.05, andar + 0.42)], 0.02, g["ferro"], 6)
    telhado("casa_telha", x0 - 0.1, x1 + 0.1, z - fundo, z, h, 1.05, g["telha"])

def igreja(x, z):
    g = m()
    def caixa_(n, w, d, h, pos, mt, **k): return caixa(n, w, d, h, (x + pos[0], z + pos[1], pos[2]), mt, **k)
    caixa_("igreja_nave", 4.0, 6, 4.6, (0, -3, 0), g["branco"], bevel=0.02)
    # the curved gable, its blue trim
    pts = []
    for i in range(25):
        t = -1 + i / 12
        a = abs(t)
        pts.append((t * 2.1, 4.6 + (1.75 * (1 - a) ** 0.9 if a < 0.55 else 0.62 * (1 - ((a - 0.55) / 0.45) ** 2) + 0.18)))
    poligono = [(-2.1, 4.5)] + pts + [(2.1, 4.5)]
    vs = [(x + a, z + d, b) for d in (-0.15, 0.05) for a, b in poligono]
    n = len(poligono)
    malha("igreja_frontao", vs, [tuple(range(n, 2 * n)), tuple(reversed(range(n)))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], g["branco"], liso=False)
    tubo("igreja_friso", [(x + a, z + 0.06, b + 0.03) for a, b in pts], 0.075, g["azul"], 8)
    for s in (-1, 1): caixa_("igreja_cunhal", 0.34, 0.14, 4.7, (s * 1.9, 0.03, 0), g["azul"], bevel=0.02, segs=2)
    caixa_("igreja_cimalha", 4.4, 0.3, 0.22, (0, 0.05, 4.4), g["azul"], bevel=0.05, segs=3)
    porta(x, z + 0.04, 1.3, 2.25, "porta_azul")
    for s in (-1, 1): janela(x + s * 1.05, z + 0.02, 3.05, 0.5, 0.75, "porta_azul", True)
    cilindro("igreja_oculo", 0.34, 0.1, (x, z + 0.06, 5.25), g["azul"], verts=32, rx=math.pi / 2, base=False)
    cilindro("igreja_oculo", 0.25, 0.14, (x, z + 0.07, 5.25), g["janela_acesa"], verts=32, rx=math.pi / 2, base=False)
    # the bell tower
    tx = -2.95
    caixa_("igreja_torre", 1.7, 1.7, 6.3, (tx, -0.85, 0), g["branco"], bevel=0.02)
    for s in (-1, 1): caixa_("igreja_cunhal", 0.24, 0.1, 6.3, (tx + s * 0.74, 0.03, 0), g["azul"], bevel=0.02, segs=2)
    for y in (4.4, 6.2): caixa_("igreja_cimalha", 1.95, 1.95, 0.2, (tx, -0.85, y), g["azul"], bevel=0.05, segs=3)
    caixa_("igreja_vao", 0.72, 0.04, 0.95, (tx, 0.02, 4.85), g["vidro"])
    cilindro("igreja_vao", 0.36, 0.04, (x + tx, z + 0.03, 5.8), g["vidro"], verts=28, rx=math.pi / 2, base=False)
    p.torno("igreja_sino", [(0, 0.4), (0.07, 0.4), (0.12, 0.34), (0.15, 0.14), (0.22, 0), (0, 0)], (x + tx, z + 0.08, 5.15), g["bronze"], 22)
    p.torno("igreja_cupula", [(0.92, 0), (0.95, 0.12), (0.8, 0.5), (0.5, 0.9), (0.2, 1.15), (0.1, 1.4), (0, 1.42)], (x + tx, z - 0.85, 6.4), g["azul"], 8)
    for cx, cy, cz in ((x, 6.35, z), (x + tx, 7.8, z - 0.85)):
        caixa("igreja_cruz", 0.07, 0.07, 0.62, (cx, cz, cy), g["bronze"]); caixa("igreja_cruz", 0.34, 0.07, 0.07, (cx, cz, cy + 0.36), g["bronze"])
    for i in range(3): caixa_("igreja_degrau", 2.6 - i * 0.35, 1.2 - i * 0.32, 0.1, (0, 0.55 - i * 0.16, i * 0.1 - 0.02), g["granito"], bevel=0.02, segs=2)
    telhado("igreja_telha", x - 2.05, x + 2.05, z - 6, z - 0.2, 4.6, 0.9, g["telha"])

def coreto(x, z):
    g = m()
    R, n = 1.75, 8
    pt = lambda r, k, y: (x + math.sin((k + 0.5) / n * math.tau) * r, z + math.cos((k + 0.5) / n * math.tau) * r, y)
    cilindro("coreto_base", R + 0.25, 0.62, (x, z, 0), g["branco"], verts=n, bevel=0.03, segs=2, rot=0)
    cilindro("coreto_piso", R + 0.34, 0.09, (x, z, 0.62), g["granito"], verts=n, bevel=0.02, segs=2)
    for k in range(n):
        a, b = pt(R, k, 0), pt(R, k + 1, 0)
        tubo("coreto_coluna", [(a[0], a[1], 0.7), (a[0], a[1], 2.95)], 0.05, g["ferro"], 10)
        # the brackets under the roof, a lace of iron
        for t, outro in ((0.16, b), (0.16, pt(R, k - 1, 0))):
            q = (a[0] + (outro[0] - a[0]) * t * 1.6, a[1] + (outro[1] - a[1]) * t * 1.6)
            tubo("coreto_mao", [(a[0], a[1], 2.5), ((a[0] * 2 + q[0]) / 3, (a[1] * 2 + q[1]) / 3, 2.78), (q[0], q[1], 2.9)], 0.018, g["ferro"], 6)
        if k != 0:
            for y in (0.86, 1.42): tubo("coreto_corrimao", [(a[0], a[1], y), (b[0], b[1], y)], 0.022, g["ferro"], 6)
            for i in range(1, 9):
                t = i / 9
                xx, zz = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
                tubo("coreto_grade", [(xx, zz, 0.86), (xx, zz, 1.42)], 0.01, g["ferro"], 5)
    p.torno("coreto_telhado", [(R + 0.55, 0), (R + 0.5, 0.1), (R * 0.72, 0.52), (0.5, 0.95), (0.28, 1.08), (0.26, 1.35), (0.34, 1.4), (0.1, 1.72), (0, 1.75)], (x, z, 2.95), g["azul"], n)
    p.torno("coreto_beiral", [(R + 0.58, 0), (R + 0.6, 0.06), (R + 0.52, 0.13), (R + 0.5, 0)], (x, z, 2.9), g["moldura"], n)
    for i in range(3): caixa("coreto_degrau", 1.1, 0.32, 0.2 * (3 - i), (x, z + R + 0.35 + i * 0.3, 0), g["granito"], bevel=0.02, segs=2)

# ------------------------------------------------------------ the square's furniture
def banco(x, z, rot):
    g = m()
    def construir():
        for s in (-1, 1):
            tubo("banco_ferro", [(s * 0.72, 0.24, 0), (s * 0.72, 0.2, 0.2), (s * 0.72, 0.22, 0.4), (s * 0.72, -0.14, 0.4), (s * 0.72, -0.26, 0.82)], 0.026, g["ferro"], 8)
            tubo("banco_ferro", [(s * 0.72, -0.14, 0.4), (s * 0.72, -0.16, 0.2), (s * 0.72, -0.28, 0)], 0.026, g["ferro"], 8)
            tubo("banco_ferro", [(s * 0.72, 0.22, 0.4), (s * 0.72, 0.24, 0.58), (s * 0.72, 0.02, 0.62), (s * 0.72, -0.2, 0.6)], 0.02, g["ferro"], 8)
        for i in range(5): caixa("banco_ripa", 1.6, 0.062, 0.03, (0, 0.2 - i * 0.08, 0.41), g["ripa"], bevel=0.01, segs=2)
        for i in range(4): caixa("banco_ripa", 1.6, 0.03, 0.07, (0, -0.165 - i * 0.028, 0.5 + i * 0.09), g["ripa"], bevel=0.01, segs=2, rx=-0.26)
        return []
    peca("banco", construir, x, z, rot)

def lampiao(x, z, h=3.1):
    g = m()
    p.torno("lampiao", [(0, 0), (0.2, 0), (0.2, 0.1), (0.13, 0.16), (0.11, 0.42), (0.14, 0.47), (0.06, 0.56), (0.045, h - 0.25), (0.08, h - 0.2), (0.05, h - 0.12), (0.12, h), (0, h)], (x, z, 0), g["ferro"], 16)
    esfera("lampiao_globo", 0.2, (x, z, h + 0.16), g["globo"], segs=20)
    p.torno("lampiao_tampa", [(0.16, 0), (0.1, 0.07), (0.03, 0.1), (0.02, 0.2), (0, 0.21)], (x, z, h + 0.3), g["ferro"], 16)

def canteiro(x, z, w, d, rot=0.0):
    g = m()
    caixa("canteiro_guia", w, d, 0.16, (x, z, 0), g["granito"], bevel=0.03, segs=2, rot=rot)
    caixa("canteiro_grama", w - 0.24, d - 0.24, 0.035, (x, z, 0.15), g["grama"], bevel=0.02, segs=2, rot=rot)

def varal_de_luz(a, b, n=14, flecha=0.5):
    g = m()
    pts = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - flecha * 4 * t * (1 - t)) for t in (i / 20 for i in range(21))]
    tubo("varal", pts, 0.008, g["fio"], 5)
    for i in range(1, n):
        t = i / n
        k = [a[j] + (b[j] - a[j]) * t for j in range(3)]
        esfera("varal_luz", 0.042, (k[0], k[1], k[2] - flecha * 4 * t * (1 - t) - 0.06), g["lampadinha"], segs=8)

def folhagem(tufos, cores, folha=0.11, densidade=300, semente=1):
    """A crown: round clumps (x, z, y, r) each with a dark core and a shell of leaves (bent diamonds) laid on it like
    tiles, the light ones on top. One mesh per colour, baked per vertex."""
    random.seed(semente)
    V = [[], [], []]; F = [[], [], []]
    for cx, cz, cy, r in tufos:
        n, m_ = 8, 5
        b = len(V[2])
        for j in range(m_ + 1):
            for i in range(n):
                t, a = j / m_ * math.pi, i / n * math.tau
                V[2].append((cx + math.sin(t) * math.cos(a) * r * 0.8, cz + math.sin(t) * math.sin(a) * r * 0.8, cy + math.cos(t) * r * 0.68))
        for j in range(m_):
            for i in range(n): F[2].append((b + j * n + i, b + j * n + (i + 1) % n, b + (j + 1) * n + (i + 1) % n, b + (j + 1) * n + i))
        for k in range(int(densidade * r * r * 4)):
            u = random.uniform(-0.8, 1); a = random.uniform(0, math.tau); q = math.sqrt(1 - u * u)
            nx, nz, ny = q * math.cos(a), q * math.sin(a), u
            d = r * random.uniform(0.82, 1.06)
            px, pz, py = cx + nx * d, cz + nz * d, cy + ny * d * 0.86
            # the leaf points outward and down the clump
            tx, tz, ty = nx * 0.55 + random.uniform(-0.6, 0.6), nz * 0.55 + random.uniform(-0.6, 0.6), -0.55 * q + random.uniform(-0.3, 0.5)
            L = math.sqrt(tx * tx + tz * tz + ty * ty) or 1; tx, tz, ty = tx / L, tz / L, ty / L
            sx, sz, sy = tz * ny - ty * nz, ty * nx - tx * ny, tx * nz - tz * nx
            L = math.sqrt(sx * sx + sz * sz + sy * sy) or 1; sx, sz, sy = sx / L, sz / L, sy / L
            c = folha * random.uniform(0.75, 1.25); w = c * 0.36; e = c * 0.14
            g = 1 if random.random() < 0.18 + 0.5 * max(0, ny) else 0 if random.random() < 0.8 else 2
            b = len(V[g])
            for al, la, al2 in ((-0.5, 0, 0), (0.05, 1, e), (0.5, 0, -e), (0.05, -1, e)):
                V[g].append((px + tx * c * al + sx * w * la + nx * al2, pz + tz * c * al + sz * w * la + nz * al2, py + ty * c * al + sy * w * la + ny * al2))
            F[g].append((b, b + 1, b + 2, b + 3))
    for g in range(3):
        if F[g]: malha("copa", V[g], F[g], cores[g], liso=g == 2)

def arvore(altura, raio, cores, semente, folha=0.12, tufos=26, densidade=300, galhos=6):
    """A tree: a trunk that leans a little, limbs in a vase, clumps of leaves at their ends and over the dome."""
    g = m()
    random.seed(semente)
    dx, dz = random.uniform(-0.15, 0.15), random.uniform(-0.1, 0.1)
    h = altura * 0.42
    p.torno("arv_tronco", [(0.34, -0.05), (0.24, 0.1), (0.18, 0.4), (0.16, h * 0.6), (0.15, h), (0, h + 0.02)], (0, 0, 0), g["tronco"], 14)
    pontas = []
    for k in range(galhos):
        a = k / galhos * math.tau + random.uniform(-0.3, 0.3); q = raio * random.uniform(0.45, 0.72); y = altura - raio * random.uniform(0.55, 0.95)
        fim = (math.cos(a) * q + dx, math.sin(a) * q + dz, y)
        tubo("arv_galho", [(0, 0, h - 0.15), (fim[0] * 0.35, fim[1] * 0.35, h + (y - h) * 0.5), fim], 0.07, g["tronco"], 8)
        for s in (-1, 1):
            b = (fim[0] * 1.25 - s * fim[1] * 0.35, fim[1] * 1.25 + s * fim[0] * 0.35, y + 0.4)
            tubo("arv_galho", [fim, b], 0.03, g["tronco"], 6); pontas.append(b)
        pontas.append(fim)
    bolas = [(x, z, y, raio * random.uniform(0.2, 0.3)) for x, z, y in pontas]
    while len(bolas) < tufos + len(pontas):
        a, u = random.uniform(0, math.tau), random.uniform(0, 1) ** 0.5
        x, z = math.cos(a) * u * raio * 0.95, math.sin(a) * u * raio * 0.95
        bolas.append((x, z, altura - raio * 0.55 + raio * 0.62 * math.sqrt(1 - min(1, u * u)) * random.uniform(0.55, 1.0), raio * random.uniform(0.2, 0.32)))
    folhagem(bolas, cores, folha, densidade, semente + 1)

def arbusto(r, semente, flores=True):
    g = m()
    random.seed(semente)
    b = [(0, 0, r * 0.55, r * 0.8)] + [(math.cos(a) * r * 0.55, math.sin(a) * r * 0.45, r * random.uniform(0.35, 0.55), r * random.uniform(0.45, 0.6)) for a in (k / 5 * math.tau for k in range(5))]
    folhagem(b, [g["f_verde"], g["f_verde2"], g["f_verde3"]], 0.09, 520, semente)
    if flores:
        for k in range(9):
            a, u = random.uniform(0, math.tau), random.uniform(0.2, 0.9)
            x, z = math.cos(a) * r * u, math.sin(a) * r * u
            for q in range(5): esfera("moita_flor", 0.022, (x + math.cos(q * 1.257) * 0.025, z + math.sin(q * 1.257) * 0.025, r * (1.28 - 0.55 * u * u)), g["flor_verm"], segs=6)

def chao():
    g = m()
    em("chao")
    n = 2
    malha("chao_calcada", [(-9, -8.2, 0), (9, -8.2, 0), (9, 7, 0), (-9, 7, 0)], [(3, 2, 1, 0)], g["calcada"], liso=False)
    em("moveis")
    caixa("fora_rua", 44, 5.0, 0.04, (0, -10.9, -0.1), g["rua"])
    caixa("fora_guia", 44, 0.22, 0.1, (0, -8.3, -0.08), g["granito"], bevel=0.02, segs=1)
    caixa("fora_passeio", 44, 1.3, 0.1, (0, -13.0, -0.08), g["concreto"], bevel=0.02, segs=1)
    for s in (-1, 1): caixa("fora_grama", 13, 18, 0.05, (s * 15.5, 0.0, -0.05), g["grama"])
    random.seed(4)
    for k, (z, y, mt) in enumerate(((-34, 7.5, "morro"), (-48, 11.5, "morro2"))):
        pts, n = [], 40
        for i in range(n + 1):
            x = -60 + 120 * i / n
            pts.append((x, z, -2)); pts.append((x, z, y * (0.55 + 0.3 * math.sin(x * 0.09 + k * 2) + 0.15 * math.sin(x * 0.23 + k))))
        malha("fora_morro", pts, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], g[mt])

def construir():
    chao()
    em("moveis")
    mesa()
    mesa_vazia(4.3, -2.6, 0.35)
    mesa_vazia(-4.5, -1.6, -0.5)
    Z = -13.6
    igreja(0.6, Z)
    casa(-8.9, -4.6, Z, 3.3, "amarelo", "porta_verde", "jpj", (0,))
    casa(-13.2, -9.0, Z, 4.9, "azul", "porta_azul", "jpj", (1, 2), andar=3.05)
    casa(-17.4, -13.3, Z, 3.2, "verde", "porta_vinho", "pjj", (2,))
    casa(3.0, 7.2, Z, 4.9, "rosa", "porta_vinho", "jpj", (0, 3), andar=3.05)
    casa(7.3, 11.4, Z, 3.3, "branco", "porta_azul", "jjp", (1,))
    casa(11.5, 15.8, Z, 3.4, "amarelo", "porta_verde", "pjj", (1,))
    # the side streets' houses close the square
    for k, (x, z, giro, cor, folha, h, andar) in enumerate(((-18.5, -6.5, 1, "rosa", "porta_azul", 4.9, 3.05), (-18.5, -1.9, 1, "amarelo", "porta_vinho", 3.3, None), (-18.5, 2.8, 1, "azul", "porta_verde", 3.4, None),
                                                          (18.5, -6.5, -1, "verde", "porta_vinho", 3.3, None), (18.5, -1.9, -1, "azul", "porta_azul", 4.9, 3.05), (18.5, 2.8, -1, "rosa", "porta_verde", 3.3, None))):
        peca("lado", lambda: casa(-2.36, 2.36, 0, h, cor, folha, "jpj", (k % 3,), andar=andar), x, z, giro * math.pi / 2)
    coreto(-5.3, -5.9)
    for x, z, w, d in ((3.9, -5.6, 3.4, 1.7), (-7.6, 0.4, 1.7, 4.2), (7.7, -0.6, 1.7, 4.6), (0.1, -7.1, 2.6, 1.1)): canteiro(x, z, w, d)
    em("copas")
    g = m()
    am, ro, ve = ([g["f_" + c + k] for k in ("", "2", "3")] for c in ("amarela", "rosa", "verde"))
    peca("ipe_a", lambda: arvore(5.0, 2.3, am, 5), 4.3, -5.6, 0, 0.16)
    peca("ipe_b", lambda: arvore(4.7, 2.0, ro, 9), -7.6, -0.4, 0.6, 0.16)
    peca("ipe_c", lambda: arvore(4.9, 2.1, am, 12), 7.8, 0.3, 1.2, 0.16)
    for i, (x, z, h, r) in enumerate(((-11.0, -6.2, 5.2, 2.3), (11.4, -6.4, 5.4, 2.4), (-12.0, 2.5, 5.0, 2.2), (12.2, 3.0, 5.0, 2.2), (-15.5, -2.0, 5.6, 2.5), (15.8, -2.2, 5.8, 2.6))):
        peca("arvore", lambda i=i, h=h, r=r: arvore(h, r, ve, 20 + i, 0.17, 22, 130), x, z, i * 0.8)
    for i, (x, z, r) in enumerate(((2.9, -5.4, 0.42), (5.3, -5.9, 0.36), (-7.5, 1.9, 0.4), (-7.8, -1.5, 0.34), (7.6, -2.3, 0.4), (7.9, 1.2, 0.36), (-0.75, -7.1, 0.36), (0.1, -7.15, 0.42), (0.95, -7.05, 0.34))):
        peca("arbusto", lambda i=i, r=r: arbusto(r, 30 + i), x, z, 0, 0.16)
    # trees behind the camera: nobody sees them, their shadows fall on the square
    em("so_sombra")
    peca("sombra_a", lambda: arvore(5.6, 2.5, ve, 41, 0.2, 20, 110), -8.4, 7.6, 0)
    peca("sombra_b", lambda: arvore(5.2, 2.2, ve, 42, 0.2, 20, 110), -2.6, 9.6, 0)
    em("moveis")
    # petals on the pavement, under the crowns
    for cx, cz, cor in ((4.1, -3.9, "ipe_amarelo"), (-6.0, 0.0, "ipe_rosa"), (6.2, 0.6, "ipe_amarelo")):
        for k in range(90):
            a, r = random.uniform(0, math.tau), random.uniform(0, 1) ** 0.6 * 2.3
            cilindro("ipe_flor_caida", random.uniform(0.022, 0.042), 0.005, (cx + math.cos(a) * r, cz + math.sin(a) * r * 0.8, 0.002), g["f_amarela" if cor == "ipe_amarelo" else "f_rosa"], verts=6)
    em("moveis")
    banco(2.3, -4.3, -0.12); banco(-2.4, -4.5, 0.1); banco(-6.0, 1.8, math.pi / 2); banco(6.1, -1.0, -math.pi / 2)
    for x, z in ((-3.3, -3.3), (3.4, -3.5), (-5.3, 2.9), (5.3, 2.7)): lampiao(x, z)
    L = 3.55
    for a, b in (((-3.3, -3.3), (3.4, -3.5)), ((-3.3, -3.3), (-5.3, 2.9)), ((3.4, -3.5), (5.3, 2.7))): varal_de_luz((*a, L), (*b, L))
    peca("carrinho", lambda: (an.carrinho(), an.despejar()), 3.15, -2.35, -0.55)
    # where people stand: an arc behind the table, two rows, and the sides
    i = 0
    for fila, (r, n, a0) in enumerate(((1.62, 7, 62), (2.3, 8, 58))):
        for k in range(n):
            a = math.radians(-a0 + 2 * a0 * k / (n - 1))
            x, z = math.sin(a) * r * 1.12, -math.cos(a) * r
            marca(f"plateia_{i}", (x, z, 0), math.atan2(-x, -z), tipo="plateia", fila=fila, giro=math.atan2(-x, -z)); i += 1

# ------------------------------------------------------------ the light
def _luz(tipo, nome, onde, alvo, energia, cor, **k):
    l = bpy.data.lights.new(nome, tipo); l.energy, l.color = energia, cor
    for a, b in k.items(): setattr(l, a, b)
    o = bpy.data.objects.new(nome, l); o.location = P(*onde)
    if alvo: o.rotation_euler = (P(*alvo) - P(*onde)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o

def luzes():
    """{state: ([lights], sky's colour, strength, lamps on)}: `tarde` the low sun from the front left, `noite` the lamps."""
    w = bpy.data.worlds.new("ceu"); bpy.context.scene.world = w; w.use_nodes = True
    sol = _luz("SUN", "sol", (-11, 8.2, 7.2), (0, 0, 0), 5.2, (1.0, 0.70, 0.40), angle=0.03)
    lua = _luz("SUN", "lua", (7, 8, 12), (0, 0, 0), 0.22, (0.55, 0.70, 1.0), angle=0.05)
    quente = (1.0, 0.70, 0.38)
    postes = [_luz("POINT", "poste", (x, z, 3.25), None, 170, quente, shadow_soft_size=0.2) for x, z in ((-3.3, -3.3), (3.4, -3.5), (-5.3, 2.9), (5.3, 2.7))]
    mesa_l = _luz("SPOT", "mesa", (0.4, 1.6, 4.4), (0, -0.2, 0.6), 420, (1.0, 0.82, 0.58), spot_size=1.15, spot_blend=0.9, shadow_soft_size=0.3)
    casario = [_luz("AREA", "casario", (x, -9.2, 0.5), (x, -13.6, 2.6), 130, quente, shape="RECTANGLE", size=5, size_y=0.6) for x in (-11, -4, 3, 10)]
    return {"tarde": ([sol], (0.58, 0.62, 0.92), 0.85, False), "noite": ([lua, mesa_l] + postes + casario, (0.07, 0.11, 0.30), 0.8, True)}
