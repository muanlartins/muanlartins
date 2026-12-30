# The dance battle's club: a dance floor of light tiles on a round-cornered stage, a DJ's booth up at the back between two
# walls of speakers, the crowd's risers on both sides, and three frames cut at 45° closing on a wall of light bars. What
# moves or changes colour is the page's (danca.js): the tiles, the bars, the mirror ball, the moving heads' beams.
import math, os, random
from base import caixa, cilindro, esfera, tubo, malha, mat, em, marca, contorno_plano
import bpy
from pecas import letra, painel, spot, trelica, juntos, origem

GRUPOS = {"palco": 4096, "fundo": 4096, "soltos": 1024}
SOLTOS = ("soltos",)
CAMERAS = [("larga", (0, 8.6, 2.6), (0, -0.6, 1.75), 32), ("perto", (-2.2, 4.2, 1.7), (-1.2, -0.6, 1.4), 32), ("lado", (6.2, 4.6, 2.4), (-1, -2.0, 1.5), 28), ("dj", (0.6, 1.6, 2.4), (0, -3.4, 1.9), 34)]
MUNDO = ((0.06, 0.06, 0.28), 0.10)
AR = (0.030, 0.034, 0.120)
EXPOR = {"palco": 1.7, "fundo": 1.75, "soltos": 1.6}
PESO = [("piso", 0.7), ("parede", 0.35), ("teto", 0.05), ("degrau", 0.7), ("frente", 0.8), ("arco", 0.7), ("trelica", 0.25), ("caixa_som", 0.9), ("cone", 1.0), ("cabine", 1.3), ("prato", 1.6)]
FONTE = os.path.expanduser("~/.local/share/muanlartins/podio/SG-Bold.ttf")
W, D, ALTO = 7.2, 4.2, 0.34  # the dance floor
rnd = random.Random(3)


def ms():
    return dict(
        navy=mat("navy", "#0b1a4d", "metal"), navy2=mat("navy2", "#142b80", "metal"), klein=mat("klein", "#0b3bc4", "couro", escala=5), klein2=mat("klein2", "#2a5cf0", "liso"),
        papel=mat("papel", "#eef1fb", "cal"), ouro=mat("ouro", "#ffc94d", "metal"), aco=mat("aco", "#5a6796", "metal"), preto=mat("preto", "#0a1130", "couro", escala=9),
        piso=mat("piso", "#101f5e", "tabuas", cor2="#14276f", comprido=1.4, largura=0.7, desloca=0.0, junta="#0a1440"), carpete=mat("carpete", "#1a2f86", "tecido"),
        cone=mat("cone", "#16204d", "couro", escala=12), cone2=mat("cone2", "#ffc94d", "metal"), rosa=mat("rosa", "#ff5fa2", "liso"),
        led=mat("led", "#cfe0ff", "emissao", forca=5.0), ledk=mat("ledk", "#4f7dff", "emissao", forca=5.0), ledo=mat("ledo", "#ffd07a", "emissao", forca=5.0), ledr=mat("ledr", "#ff5fa2", "emissao", forca=5.0), ledc=mat("ledc", "#ff8a7a", "emissao", forca=4.0))


def octogono(w, h, k):
    """A frame's outline standing on the ground, its top corners cut at 45°."""
    return [(-w, 0), (w, 0), (w, h - k), (w - k, h), (-w + k, h), (-w, h - k)]


def arco(nome, w, h, k, larg, fundo, z, material, luz):
    fora, dentro = octogono(w, h, k), octogono(w - larg, h - larg, k - larg * 0.414)
    n = len(fora)
    for i in range(1, n):  # not along the ground
        a, b, c, d = fora[i], fora[(i + 1) % n], dentro[(i + 1) % n], dentro[i]
        vs = [(x, z + s * fundo / 2, y) for s in (1, -1) for x, y in (a, b, c, d)]
        malha(nome, vs, [(0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0), (3, 2, 6, 7)], material, liso=False)
        # a line of light down the middle of its face
        meio = lambda p, q: ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
        p, q = meio(a, d), meio(b, c)
        tubo("luz_arco", [(p[0], z + fundo / 2 + 0.01, p[1]), (q[0], z + fundo / 2 + 0.01, q[1])], 0.035, luz, 8)


def caixa_som(x, z, y, w, h, m, giro=0.0):
    c, s = math.cos(giro), math.sin(giro)
    onde = lambda dx, dz: (x + dx * c + dz * s, z - dx * s + dz * c)
    caixa("caixa_som", w, 0.72, h, (x, z, y), m["preto"], bevel=0.035, segs=3, rot=giro)
    fx, fz = onde(0, 0.37)
    caixa("moldura_som", w - 0.1, 0.03, h - 0.1, (fx, fz, y + 0.05), m["navy2"], bevel=0.02, rot=giro)
    cones = [(0.0, 0.34, 0.33 * min(w, h * 0.62))] + [(s_ * w * 0.24, 0.8, 0.1 * w) for s_ in (-1, 1)] if h > 0.9 else [(s_ * w * 0.24, 0.5, 0.145 * w) for s_ in (-1, 1)]
    for dx, k, r in cones:
        for raio, prof, mm in ((r, 0.05, m["aco"]), (r * 0.86, 0.065, m["cone"]), (r * 0.34, 0.095, m["cone2"])):
            px, pz = onde(dx, 0.385 + prof / 2)
            # a cylinder lying on its side, facing the floor
            cilindro("cone", raio, prof, (px, pz, y + h * k), mm, 28, bevel=0.012, rx=math.pi / 2, rot=giro)


def construir():
    m = ms()
    em("palco")
    malha("piso", [(-10, 7, 0), (10, 7, 0), (10, -7.4, 0), (-10, -7.4, 0)], [(0, 1, 2, 3)], m["piso"], liso=False)
    k = 0.5
    a, b = W / 2 + 0.34, D / 2 + 0.34
    borda = [(-a + k, -b), (a - k, -b), (a, -b + k), (a, b - k), (a - k, b), (-a + k, b), (-a, b - k), (-a, -b + k)]
    contorno_plano("borda", borda, ALTO, (0, 0, 0), m["navy2"])
    for i in range(8):
        p, q = borda[i], borda[(i + 1) % 8]
        # base's outlines are (x, up): laid flat, up is towards the page's back
        for y, luz, r in ((0.09, m["ledk"], 0.022), (ALTO - 0.08, m["ledo"], 0.016)):
            tubo("luz_borda", [(p[0] * 1.004, -p[1] * 1.004, y), (q[0] * 1.004, -q[1] * 1.004, y)], r, luz, 8)
    caixa("moldura", W + 0.16, D + 0.16, 0.03, (0, 0, ALTO - 0.012), m["papel"], bevel=0.012)
    marca("pista", (0, 0, ALTO + 0.02), 0.0, w=W, d=D)
    marca("danca", (-1.62, 0.55, ALTO + 0.035), 0.0, i=0)
    marca("danca", (1.62, 0.55, ALTO + 0.035), 0.0, i=1)
    for s in (-1, 1):  # steps up to it
        caixa("degrau", 1.0, 0.36, 0.17, (s * 2.4, D / 2 + 0.52, 0), m["klein"], bevel=0.02)

    em("fundo")
    # the DJ's booth, on its own platform
    Z = -3.55
    contorno_plano("tablado_dj", [(-1.65, -0.95), (1.65, -0.95), (2.0, -0.6), (2.0, 0.95), (-2.0, 0.95), (-2.0, -0.6)], 0.78, (0, Z, 0), m["navy2"])
    for i in range(9):
        caixa("ripa", 0.3, 0.05, 0.62, (-1.52 + i * 0.38, Z + 0.96, 0.08), m["klein"], bevel=0.02)
    frente = [(-1.35, 0), (1.35, 0), (1.35, 0.52), (1.13, 0.74), (-1.13, 0.74), (-1.35, 0.52)]
    contorno_plano("cabine", frente, 0.5, (0, Z + 0.25, 0.78), m["papel"], rx=math.pi / 2)
    contorno_plano("cabine_f", [(x * 0.9, 0.05 + y * 0.86) for x, y in frente], 0.03, (0, Z + 0.755, 0.78), m["navy"], rx=math.pi / 2)
    letra("cabine_letra", "Σ", 0.44, 0.06, (0, Z + 0.8, 0.93), m["ouro"], chanfro=0.01)
    for s in (-1, 1):
        for j in range(3):
            tubo("luz_cabine", [(s * (0.42 + j * 0.24), Z + 0.775, 0.92), (s * (0.62 + j * 0.24), Z + 0.775, 1.12), (s * (0.42 + j * 0.24), Z + 0.775, 1.32)], 0.017, m["ledr"], 8)
        cilindro("prato", 0.27, 0.035, (s * 0.72, Z + 0.46, 1.52), m["preto"], 40, bevel=0.008)
        cilindro("prato", 0.09, 0.04, (s * 0.72, Z + 0.46, 1.525), m["ouro"], 24, bevel=0.004)
        tubo("braco_prato", [(s * 0.72 + 0.32, Z + 0.3, 1.56), (s * 0.72 + 0.27, Z + 0.45, 1.58), (s * 0.72 + 0.16, Z + 0.52, 1.57)], 0.012, m["papel"], 8)
    caixa("mesa_som", 0.5, 0.36, 0.05, (0, Z + 0.46, 1.52), m["navy2"], bevel=0.01)
    for i in range(5):
        caixa("fader", 0.035, 0.09, 0.03, (-0.16 + i * 0.08, Z + 0.46 + rnd.uniform(-0.08, 0.08), 1.565), m["ledo"] if i % 2 else m["led"], bevel=0.004)
    marca("dj", (0, Z + 0.02, 0.78), 0.0)
    # the walls of speakers, turned to the floor
    for s in (-1, 1):
        g = -s * 0.24
        x = s * 3.35
        caixa_som(x, Z - 0.1, 0, 1.5, 1.5, m, g)
        caixa_som(x, Z - 0.1, 1.51, 1.5, 1.22, m, g)
        caixa_som(x, Z - 0.1, 2.74, 1.5, 0.52, m, g)
    # the crowd's risers, both sides, three rows each, stepping up away from the floor
    for s in (-1, 1):
        for f in range(3):
            h, x = 0.28 + f * 0.42, s * (5.05 + f * 0.88)
            comp = 5.6
            z0 = -0.6
            caixa("degrau", 0.9, comp, 0.08, (x + s * 0.44 - s * 0.45, z0, h - 0.08), m["carpete"], bevel=0.015)
            caixa("frente", 0.05, comp, h - 0.08, (x - s * 0.44, z0, 0), m["navy2"], bevel=0.01)
            caixa("luz_degrau", 0.03, comp - 0.1, 0.028, (x - s * 0.475, z0, h - 0.075), (m["ledk"], m["ledr"], m["ledk"])[f])
            for i in range(6):
                marca("lugar", (x, z0 - 2.3 + i * 0.92 + (0.46 if f % 2 else 0) * (i < 5), h), 0.0, fila=f, lado=s)
        tubo("grade", [(s * 4.52, -3.3, 0.2), (s * 4.52, -3.3, 0.86), (s * 4.52, 2.1, 0.86), (s * 4.52, 2.1, 0.0)], 0.028, m["ouro"], 10)
        for i in range(6):
            cilindro("grade_pe", 0.02, 0.86, (s * 4.52, -2.6 + i * 0.86, 0), m["ouro"], 12)
    # the frames, one inside the other, and the wall of bars at the end
    arco("arco", 7.6, 6.3, 1.7, 0.5, 0.5, -4.55, m["klein"], m["led"])
    arco("arco", 6.2, 5.55, 1.5, 0.42, 0.45, -5.15, m["papel"], m["ledr"])
    arco("arco", 5.0, 4.9, 1.3, 0.36, 0.4, -5.7, m["klein2"], m["ledo"])
    malha("parede", [(-10, -6.5, 0), (10, -6.5, 0), (10, -6.5, 8), (-10, -6.5, 8)], [(0, 1, 2, 3)], m["navy"], liso=False)
    marca("barras", (0, -6.35, 0.95), 0.0, w=8.6, h=3.4)
    for s in (-1, 1):
        malha("parede_lado", [(s * 9, 7, 0), (s * 9, -6.5, 0), (s * 9, -6.5, 8), (s * 9, 7, 8)], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], m["navy"], liso=False)
    trelica("trelica", (-7, 1.4, 5.9), (7, 1.4, 5.9), m["aco"])
    trelica("trelica", (-7, -2.6, 6.1), (7, -2.6, 6.1), m["aco"])
    for i in range(4):
        marca("canhao", (-4.8 + i * 3.2, -2.6, 5.75), 0.0, fila=1)
        marca("canhao", (-4.2 + i * 2.8, 1.4, 5.55), 0.0, fila=0)
    marca("globo", (0, -0.5, 4.35), 0.0)
    # neon notes on the side walls, seen in the close shots
    for s in (-1, 1):
        letra("neon", "Σ", 1.2, 0.06, (s * 6.9, -4.1, 3.6), m["ledc"], rot=-s * 0.3, chanfro=0.02)

    em("soltos")
    antes = set(bpy.data.objects)
    esfera("cabeca", 0.2, (0, 0, 0), m["preto"], segs=20)
    cilindro("cabeca", 0.17, 0.3, (0, 0, -0.32), m["preto"], 24, bevel=0.03)
    cilindro("cabeca", 0.15, 0.02, (0, 0, -0.335), m["led"], 24)
    o = juntos("refletor", antes)  # not a marker's name
    origem(o, (0, 0, 0))


def luzes():
    # the dancers' key and rim, then the club's colours: rose on one side, blue on the other, gold on the booth
    for s in (-1, 1):
        spot((s * 2.6, 5.4, 5.6), (s * 1.5, 0.5, 0.4), 760, "#fff0dc", 38, 0.8, 0.12)
        spot((s * 3.6, -3.6, 5.8), (s * 1.4, 0.4, 0.5), 520, ("#ff6fb0", "#5f8dff")[s > 0], 46, 0.8, 0.12)
        painel((s * 5.0, 1.8, 5.4), (s * 6.2, -0.8, 0.8), 330, ("#ff9ac8", "#9db8ff")[s > 0], 2.6, 1.2)
        spot((s * 6.2, -3.4, 0.3), (s * 6.4, -5.2, 6), 380, ("#ff4f9a", "#3b6bff")[s > 0], 80, 0.9, 0.15)
        spot((s * 2.2, -1.6, 5.6), (s * 3.3, -3.5, 1.5), 430, "#ffd9a0", 48, 0.8, 0.1)
    spot((0, -0.6, 5.7), (0, -3.4, 1.3), 560, "#ffe2b0", 42, 0.7, 0.1)
    painel((0, 6.5, 5.5), (0, -1, 1), 260, "#dfe4ff", 9, 1.4)
    painel((0, -6.2, 3.0), (0, 0, 1.4), 170, "#7f8cff", 8, 3)
    # the tiles' own light, up onto everything around
    painel((0, 0, 0.5), (0, 0, 5), 120, "#b79bff", 6.4, 3.4)
