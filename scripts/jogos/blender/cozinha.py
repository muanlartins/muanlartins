# Último de Pé's second trial, the biscuit (Luan, 2027-01-01): the top of a kitchen table as wide as a square for people a
# metre tall. They stand in rows at wooden easels, each with a biscuit bigger than their head; behind them three steps of
# chocolate bars for the crowd, and what the cook left out, all giant: the bowl and its whisk, the rolling pin, the eggs,
# the jar of sugar, the flour, the milk. Morning comes in by the window.
#
# Loose ("soltos"): the stand, repeated by the page (ultimodepe/biscoito.js) at each place, its biscuit's middle and tilt in
# the mark "biscoito".
import math, random
from base import caixa, cilindro, esfera, malha, mat, em, marca, contorno_plano, almofada
import bpy
from pecas import Monte, luz, painel, juntos, origem, cano as tubo
from templo import torno

GRUPOS = {"mesa": 4096, "fundo": 4096, "degraus": 2048, "coisas": 4096, "cavalete": 1024}
SOLTOS = ("cavalete",)
CAMERAS = [("geral", (0, 9.2, 3.6), (0, -1, 1.1), 30), ("larga", (0, 12.5, 4.4), (0, -3, 1.9), 28), ("esq", (3, 5, 1.8), (-7, -3, 1.6), 30), ("dir", (-3, 5, 1.8), (7, -3, 1.6), 30), ("cavalete", (1.2, 32.0, 1.3), (0, 30, 0.35), 40)]
MUNDO = ((1.0, 0.86, 0.68), 0.55)
AR = (0.17, 0.10, 0.07)
EXPOR = {"mesa": 1.15, "fundo": 1.2, "degraus": 1.35, "coisas": 1.25, "cavalete": 1.3}
PESO = [("tampo", 0.7), ("azulejo", 0.55), ("parede", 0.35), ("choco", 1.1)]
rnd = random.Random(11)
MS = {}


def ms():
    t = lambda n, c, **o: mat(n, c, "couro", escala=6, **o)
    return dict(
        tampo=mat("tampo", "#c68d55", "couro", escala=5, cor2="#b97d47"), friso=mat("friso", "#8f5a2e", "couro", escala=8), farinha=mat("farinha", "#fdf6e6", "cal"),
        parede=mat("parede", "#f6e3c0", "cal"), azul=mat("azul", "#f7f2e6", "liso"), azul2=mat("azul2", "#8fb4e6", "liso"), rejunte=mat("rejunte", "#d9cbb0", "cal"),
        branco=mat("branco", "#fbf8f0", "liso"), creme=mat("creme", "#f6e7c8", "liso"), klein=mat("klein", "#1f49d8", "liso"), klein2=mat("klein2", "#14308f", "tecido"),
        ceu=mat("ceu", "#8fc6f5", "emissao", forca=0.8), ceu2=mat("ceu2", "#eaf7ff", "emissao", forca=0.95), morro=mat("morro", "#6fb25f", "emissao", forca=0.6),
        choco=mat("choco", "#6b3a1f", "liso"), choco2=mat("choco2", "#8a5230", "liso"), choco3=mat("choco3", "#f2dfc0", "liso"), prata=mat("prata", "#cfd6e2", "metal"), prata2=mat("prata2", "#9aa4b8", "metal"),
        mad=t("mad", "#d6a465"), mad2=t("mad2", "#a8713b"), verm=mat("verm", "#dd3d3d", "liso"), verm2=mat("verm2", "#b02a30", "tecido"), ovo=mat("ovo", "#f3cda4", "liso"), ovo2=mat("ovo2", "#fbf1e2", "liso"),
        papelao=mat("papelao", "#b9b3a4", "cal"), ouro=mat("ouro", "#ffc42e", "liso"), acucar=mat("acucar", "#ffffff", "cal"), vidro=mat("vidro", "#d5ecf2", "liso"), massa=mat("massa", "#f3d79b", "liso"),
        verde=mat("verde", "#3f9a58", "liso"), pano=mat("pano", "#f4f1e8", "tecido"), leite=mat("leite", "#ffffff", "liso"))


def parede():
    """The wall at the table's back: tiles to above the steps, plaster over them, the window, the shelf of jars."""
    em("fundo")
    m = MS
    Z = -8.2
    caixa("parede", 30, 0.3, 12, (0, Z - 0.16, -1), m["parede"])
    caixa("rejunte", 30, 0.1, 4.1, (0, Z + 0.02, -0.6), m["rejunte"])
    az = {"azul": Monte(0.03, 1), "azul2": Monte(0.03, 1)}
    L = 0.96
    for j in range(4):
        for i in range(30):
            x = (i - 14.5) * L
            az["azul2" if (i + j) % 2 else "azul"].soma(L - 0.05, 0.1, L - 0.05, (x, Z + 0.06, -0.1 + j * L + L / 2 - 0.05))
    for k, o in az.items():
        o.objeto("azulejo", m[k])
    caixa("friso", 30, 0.22, 0.16, (0, Z + 0.08, 3.62), m["klein"], bevel=0.03)
    # the window, off to the left, the morning in it
    wx, wy, W, H = -4.6, 4.3, 5.2, 4.2
    caixa("ceu", W, 0.05, H, (wx, Z + 0.0, wy), m["ceu"])
    contorno_plano("morro", [(-W / 2, 0), (W / 2, 0), (W / 2, 0.9)] + [(W / 2 - W * i / 20, 0.95 + 0.35 * math.sin(i * 0.5) + 0.12 * math.sin(i * 1.3)) for i in range(21)], 0.02, (wx, Z + 0.06, wy), m["morro"], rx=math.pi / 2)
    for cx, cy, k in ((-1.2, 2.9, 0.5), (1.1, 3.3, 0.38)):
        for dx, r in ((-0.9, 0.5), (0, 0.8), (0.9, 0.55)):
            cilindro("ceu", r * k * 1.1, 0.02, (wx + cx + dx * k, Z + 0.05, wy + cy), m["ceu2"], 20, rx=math.pi / 2, base=False)
    for dx in (-W / 2, 0, W / 2):
        caixa("janela", 0.22, 0.3, H + 0.3, (wx + dx, Z + 0.14, wy - 0.1), m["branco"], bevel=0.04)
    for dy in (-0.14, H * 0.52, H):
        caixa("janela", W + 0.3, 0.3, 0.2, (wx, Z + 0.14, wy + dy), m["branco"], bevel=0.04)
    caixa("janela", W + 0.9, 0.9, 0.16, (wx, Z + 0.4, wy - 0.3), m["branco"], bevel=0.05)
    # its curtains, gathered
    for s in (-1, 1):
        n, vs = 48, []
        for j in range(9):
            t = j / 8
            larg = 1.35 - 0.35 * math.sin(t * math.pi * 0.9)
            for i in range(n + 1):
                u = i / n
                vs.append((wx + s * (W / 2 + 0.35 - larg * u), Z + 0.42 + 0.1 * math.sin(u * 30) * (1 - 0.4 * t), wy + H + 0.35 - t * (H + 0.3)))
        N = n + 1
        malha("cortina", vs, [(j * N + i, j * N + i + 1, (j + 1) * N + i + 1, (j + 1) * N + i)[::s] for j in range(8) for i in range(n)], m["verm2"], espessura=0.03)
    tubo("varao", [(wx - W / 2 - 0.8, Z + 0.45, wy + H + 0.42), (wx + W / 2 + 0.8, Z + 0.45, wy + H + 0.42)], 0.06, m["ouro"], 12)
    # pots of herbs on the sill
    for i, x in enumerate((-1.5, 1.2)):
        cilindro("vaso", 0.26, 0.42, (wx + x, Z + 0.55, wy - 0.14), m["verm"], 24, r2=0.34, bevel=0.02)
        for k in range(26):
            a, r = rnd.uniform(0, 6.28), rnd.uniform(0, 0.36)
            esfera("folha", rnd.uniform(0.07, 0.13), (wx + x + r * math.cos(a), Z + 0.55 + r * 0.6 * math.sin(a), wy + 0.38 + rnd.uniform(0, 0.42)), m["verde"], escala=(1, 0.7, 1), segs=8)
    # the shelf on the right, its jars; under it the utensils on their hooks
    sx, sy = 5.2, 6.1
    caixa("prateleira", 7.2, 1.1, 0.18, (sx, Z + 0.6, sy), m["mad2"], bevel=0.04)
    for s in (-1, 1):
        caixa("prateleira", 0.16, 0.8, 0.5, (sx + s * 2.9, Z + 0.5, sy - 0.5), m["mad2"], bevel=0.04)
    for i, (c, h, r) in enumerate((("massa", 1.5, 0.5), ("choco2", 1.1, 0.56), ("verm", 1.7, 0.46), ("ouro", 1.25, 0.54), ("branco", 1.5, 0.48))):
        x = sx - 2.7 + i * 1.34
        torno("pote", [(r * 0.9, 0), (r, 0.08), (r, h * 0.78), (r * 0.72, h * 0.9), (r * 0.72, h)], (x, Z + 0.62, sy + 0.18), m[c], 32)
        cilindro("tampa", r * 0.82, 0.2, (x, Z + 0.62, sy + 0.18 + h), m["mad"], 28, bevel=0.04)
        caixa("rotulo", r * 1.15, 0.05, h * 0.3, (x, Z + 0.62 + r * 0.98, sy + 0.18 + h * 0.28), m["creme"], bevel=0.02)
    tubo("varao", [(sx - 3.3, Z + 0.42, sy - 0.62), (sx + 3.3, Z + 0.42, sy - 0.62)], 0.05, m["prata"], 12)
    for i, x in enumerate((-2.6, -1.3, 0.1, 1.4, 2.6)):
        X, Y = sx + x, sy - 0.72
        tubo("gancho", [(X, Z + 0.42, Y + 0.12), (X, Z + 0.44, Y - 1.35)], 0.05, m["prata2" if i % 2 else "mad2"], 10)
        if i % 3 == 0:
            esfera("concha", 0.36, (X, Z + 0.5, Y - 1.6), m["prata"], escala=(1, 1, 0.5), segs=20)
        elif i % 3 == 1:
            caixa("espatula", 0.5, 0.06, 0.72, (X, Z + 0.46, Y - 2.05), m["prata"], bevel=0.025)
        else:
            for k in range(6):
                a = math.pi * k / 6
                tubo("fouet", [(X + 0.26 * math.sin(math.pi * q / 10) * math.cos(a), Z + 0.5 + 0.2 * math.sin(math.pi * q / 10) * math.sin(a), Y - 1.3 - 0.9 * q / 10) for q in range(11)], 0.018, m["prata"], 5)


def mesa():
    em("mesa")
    m = MS
    # boards across it, each its own shade by its place in the grain
    for i in range(7):
        caixa("tampo", 26, 2.26, 0.5, (0, -7.0 + i * 2.28, -0.5), m["tampo"], bevel=0.02)
    caixa("friso", 26, 0.5, 0.9, (0, 8.1, -0.92), m["friso"], bevel=0.12)
    def po(x, z, r, n=34):
        """Flour spilt: a flat patch with a ragged edge."""
        f = rnd.uniform(0, 9)
        vs = [(x, z, 0.012)] + [(x + r * q * math.cos(a), z + r * q * 0.8 * math.sin(a), 0.006) for a, q in ((2 * math.pi * i / n, 0.78 + 0.16 * math.sin(i * 1.7 + f) + 0.1 * math.sin(i * 3.1)) for i in range(n))]
        malha("farinha", vs, [(0, i + 1, (i + 1) % n + 1) for i in range(n)], m["farinha"], liso=False)
    for x, z, r in ((-6.2, 2.6, 1.5), (-7.6, 4.0, 0.7), (6.8, 1.2, 1.3), (5.4, 5.4, 0.8), (-2.2, 6.2, 0.9), (2.0, -3.6, 0.9), (8.1, 3.4, 0.5)):
        po(x, z, r)
        for _ in range(16):
            a, q = rnd.uniform(0, 6.28), r * rnd.uniform(0.9, 1.7)
            cilindro("farinha", rnd.uniform(0.02, 0.07), 0.008, (x + q * math.cos(a), z + q * math.sin(a), 0), m["farinha"], 9)
    for _ in range(90):  # crumbs
        esfera("migalha", rnd.uniform(0.02, 0.05), (rnd.uniform(-8, 8), rnd.uniform(-4, 7), 0.015), m["mad2"], escala=(1, 0.6, 1), segs=6)


def degraus():
    """Three steps of chocolate bars, the top one white, in their foil."""
    em("degraus")
    m = MS
    for k in range(3):
        h, z = 0.5 * (k + 1), -4.35 - k * 1.0
        caixa("papel", 12.6, 1.02, h - 0.14, (0, z, 0), m[("klein", "verm", "klein")[k]], bevel=0.04)
        caixa("papel", 12.62, 1.04, 0.1, (0, z, h * 0.35), m["ouro"], bevel=0.02)
        q = Monte(0.05, 2)
        n = 20
        caixa("choco", 12.4, 0.98, 0.1, (0, z, h - 0.16), m[("choco", "choco2", "choco3")[k]])
        for i in range(n):
            for j in range(2):
                q.soma(12.4 / n - 0.04, 0.45, 0.13, (-6.2 + 12.4 / n * (i + 0.5), z - 0.245 + j * 0.49, h - 0.065))
        q.objeto("choco", m[("choco", "choco2", "choco3")[k]])
        for i in range(10):
            marca("plateia", (-5.4 + i * 1.2 + (0.6 if k % 2 else 0) - (0.3 if k % 2 else 0), z + 0.05, h), 0.0, fila=k)


def coisas():
    em("coisas")
    m = MS
    # the bowl of dough and its whisk, on the left
    bx, bz = -8.4, -2.6
    torno("tigela", [(0.9, 0), (1.0, 0.08), (1.75, 0.75), (2.1, 1.65), (2.2, 1.75), (2.1, 1.8), (1.95, 1.66), (1.6, 1.3), (0.2, 1.3)], (bx, bz, 0), m["branco"], 56)
    torno("tigela", [(2.06, 1.1), (2.09, 1.4), (1.99, 1.42), (1.93, 1.12)], (bx, bz, 0), m["klein"], 56)
    esfera("massa", 1.72, (bx, bz, 1.32), m["massa"], escala=(1, 0.26, 1), segs=32)
    tubo("fouet_cabo", [(bx + 0.5, bz + 0.3, 2.3), (bx + 1.9, bz + 1.0, 4.5)], 0.15, m["mad"], 16)
    for k in range(7):
        a = math.pi * k / 7
        d = (0.535, 0.267, 0.8)
        tubo("fouet", [(bx + 0.5 - d[0] * 1.5 * q / 12 + 0.45 * math.sin(math.pi * q / 12) * math.cos(a), bz + 0.3 - d[1] * 1.5 * q / 12 + 0.45 * math.sin(math.pi * q / 12) * math.sin(a), 2.3 - d[2] * 1.3 * q / 12) for q in range(13)], 0.025, m["prata"], 6)
    # the rolling pin lies across the left front
    rx, rz, ang = -7.6, 2.3, 1.25
    c, s = math.cos(ang), math.sin(ang)
    eixo = lambda u: (rx + c * u, rz - s * u, 0.52)
    tubo("rolo", [eixo(-1.7), eixo(1.7)], 0.5, m["mad"], 32)
    for k in (-1, 1):
        tubo("rolo", [eixo(k * 1.7), eixo(k * 1.95)], 0.2, m["prata"], 20)
        tubo("rolo", [eixo(k * 1.95), eixo(k * 2.3), eixo(k * 2.85)], 0.24, m["verm"], 20)
        esfera("rolo", 0.25, eixo(k * 2.85), m["verm"], segs=18)
    # eggs in their carton, on the right at the back
    ex, ez = 8.2, -3.1
    caixa("caixa_ovo", 3.3, 2.3, 0.6, (ex, ez, 0), m["papelao"], bevel=0.14)
    for i in range(3):
        for j in range(2):
            X, Z = ex - 1.02 + i * 1.02, ez - 0.5 + j * 1.0
            torno("caixa_ovo", [(0.34, 0.5), (0.5, 0.72), (0.53, 0.72), (0.5, 0.55)], (X, Z, 0), m["papelao"], 20)
            if (i, j) != (2, 1):
                torno("ovo", [(0.02, 0), (0.24, 0.05), (0.38, 0.22), (0.43, 0.45), (0.38, 0.72), (0.25, 0.95), (0.1, 1.06), (0.01, 1.08)], (X, Z, 0.5), m["ovo" if (i + j) % 3 else "ovo2"], 28)
    # the sugar: a jar, and the scoop by it
    jx, jz = 7.9, 1.0
    torno("acucar", [(0.9, 0), (1.0, 0.1), (1.0, 1.35), (0.95, 1.5), (0.3, 1.85), (0.01, 1.9)], (jx, jz, 0), m["acucar"], 40)
    torno("vidro", [(1.02, 0), (1.1, 0.08), (1.1, 0.5), (1.03, 0.5)], (jx, jz, 0), m["klein"], 40)
    torno("vidro", [(1.0, 1.45), (1.1, 1.45), (1.1, 1.62), (1.0, 1.62)], (jx, jz, 0), m["klein"], 40)
    caixa("rotulo", 1.0, 0.06, 0.5, (jx - 0.45, jz + 0.98, 0.72), m["creme"], bevel=0.02, rot=-0.42)
    tubo("colher", [(jx - 0.1, jz + 0.1, 1.6), (jx - 1.0, jz + 0.5, 3.1)], 0.08, m["prata"], 12)
    # sugar cubes
    for x, z, r, y in ((6.5, 2.6, 0.3, 0), (7.1, 2.9, -0.2, 0), (6.8, 2.75, 0.6, 0.46), (-5.7, 4.6, 0.5, 0)):
        caixa("cubo", 0.46, 0.46, 0.46, (x, z, y), m["acucar"], bevel=0.05, rot=r)
    # flour in its sack and milk in its bottle, behind the steps' ends
    almofada("saco", 2.4, 1.5, 3.1, (-7.2, -6.3, 0), m["pano"], fofura=0.22)
    caixa("saco", 1.5, 0.05, 1.0, (-7.2, -5.42, 1.0), m["klein"], bevel=0.02)
    for k in range(9):
        a = k / 8
        esfera("farinha_saco", 0.34, (-7.95 + 1.5 * a, -6.3, 3.02 + 0.12 * math.sin(k)), m["farinha"], segs=14)
    torno("leite", [(0.8, 0), (0.92, 0.1), (0.92, 2.3), (0.8, 2.75), (0.42, 3.35), (0.4, 3.75), (0.47, 3.8), (0.47, 3.95)], (7.7, -6.4, 0), m["leite"], 40)
    torno("leite", [(0.5, 3.9), (0.52, 3.9), (0.52, 4.15), (0.4, 4.22)], (7.7, -6.4, 0), m["verm"], 32)
    # the cutters these biscuits were pressed with, leaning about
    def cortador(pontos, k, pos, rot, cor):
        P2 = [(a * k, b * k) for a, b in pontos]
        N = len(P2)
        vs = [(pos[0] + math.cos(rot) * a + math.sin(rot) * d, pos[1] - math.sin(rot) * a + math.cos(rot) * d, pos[2] + b) for d in (0, 0.42) for a, b in P2]
        malha("cortador", vs, [(i, (i + 1) % N, N + (i + 1) % N, N + i) for i in range(N)], m[cor], espessura=0.05)
    estrela = [((0.78 if i % 2 == 0 else 0.38) * math.sin(math.pi * i / 5), 0.66 + (0.78 if i % 2 == 0 else 0.38) * math.cos(math.pi * i / 5)) for i in range(10)]
    cortador(estrela, 1.0, (-5.6, 1.1, 0), 0.5, "prata")
    cortador([(0.62 * math.sin(2 * math.pi * i / 28), 0.62 + 0.62 * math.cos(2 * math.pi * i / 28)) for i in range(28)], 1.0, (6.1, -1.0, 0), -0.5, "ouro")
    # a cloth, folded
    for k in range(3):
        almofada("pano", 2.5 - k * 0.06, 1.7 - k * 0.05, 0.16, (8.4, 5.0, k * 0.14), m[("klein2", "pano", "klein2")[k]], rot=0.25, fofura=0.1)


def cavalete():
    """The stand at z = 30: two legs and a tilted board with a lip, its biscuit's middle and its tilt in "biscoito"."""
    em("cavalete")
    m = MS
    antes = set(bpy.data.objects)
    Z, T = 30, math.radians(60)  # from upright, leaning back: it stays under the chin of whoever stands behind it
    y0, L = 0.13, 0.84
    ponto = lambda u, d=0.0: (Z - math.sin(T) * u + math.cos(T) * d, y0 + math.cos(T) * u + math.sin(T) * d)
    z, y = ponto(L / 2, -0.03)
    caixa("prancha", 0.8, 0.05, L, (0, z, y), m["mad"], bevel=0.02, rx=-T, base=False)
    z, y = ponto(0.02, 0.05)
    caixa("prancha", 0.86, 0.16, 0.06, (0, z, y), m["mad2"], bevel=0.02, rx=-T, base=False)
    for s in (-1, 1):
        z, y = ponto(L * 0.9, -0.05)
        tubo("perna", [(s * 0.32, z, y), (s * 0.36, z - 0.2, 0.0)], 0.032, m["mad2"], 10)
        z, y = ponto(0.0, -0.02)
        tubo("perna", [(s * 0.34, z, y + 0.05), (s * 0.36, Z + 0.1, 0.0)], 0.032, m["mad2"], 10)
    z, y = ponto(0.44, 0.03)
    marca("biscoito", (0, z - Z, y), 0.0, rx=-T, r=0.37)
    origem(juntos("cavalete", antes), (0, Z, 0))


def construir():
    MS.update(ms())
    parede()
    mesa()
    degraus()
    coisas()
    cavalete()


def luzes():
    luz("SUN", (-7, 3, 11), (1, -1, 0), 3.0, "#ffe7bd", angle=math.radians(4))
    painel((-4.6, -7.4, 6.4), (0, 2, 0), 420, "#dff0ff", 5, 4)
    painel((0, 9, 8), (0, -2, 1), 520, "#fff0dc", 12, 4)
    painel((-3, 36, 4), (0, 30, 0.5), 160, "#fff3e0", 3, 3)
