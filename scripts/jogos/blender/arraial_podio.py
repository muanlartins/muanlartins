# The bomb's podium, set down in the São João (arraial.py, whose pieces and lights these are) once the last one is left:
# three steps of straw bales with a plank deck and a printed cloth over each, a number on a painted board, corn and
# pumpkins at the sides and an arch of little flags and bulbs behind. A file of its own, at the origin and facing the
# camera, so the square's bake never changes; bomba.js puts it where the ring was. `degrau` marks: where each one stands.
import math
import bpy
import arraial as A
from base import cilindro, contorno_plano, em, esfera, malha, marca, mat, tubo
from pecas import Monte, letra, luz, painel

GRUPOS = {"podio": 2048, "arco": 1024}
CAMERAS = [("frente", (0, 7.2, 2.2), (0, 0, 1.3), 34), ("tres_quartos", (3.6, 5.2, 2.0), (0, 0, 0.9), 38), ("perto", (0.5, 3.0, 1.2), (0, 0.3, 0.6), 34), ("lado", (6, 0.6, 1.6), (0, 0, 0.9), 36)]
MUNDO, AR = A.MUNDO, A.AR
EXPOR = {"podio": 1.65, "arco": 1.9}
PESO = [("fardo", 1.0), ("letra", 1.6), ("placa", 1.5), ("pano", 1.5), ("band", 1.0), ("milho", 0.6)]
W = 1.34
# x, height of the deck, bales under it, the board's colour
DEGRAUS = [(0.0, 1.06, 2, "ouro"), (-W, 0.76, 1, "prata"), (W, 0.53, 1, "bronze")]


def degrau(i, x, h, n, cor):
    m = A.MS
    for k in range(n):
        A.fardo(x, 0.0, k * 0.46, w=W - 0.04, giro=0.015 * (-1) ** (k + i))
        A.fardo(x, -0.6, k * 0.46, w=W - 0.04, giro=-0.012 * (-1) ** k)
    topo = n * 0.46
    if h - topo > 0.12:  # a crate makes up what the bale lacks
        a = Monte(0.01, 1)
        alt = h - topo - 0.06
        for k in range(2):
            a.soma(W - 0.1, 0.03, alt / 2 - 0.012, (x, 0.3, topo + alt * (k + 0.5) / 2))
        for s in (-1, 1):
            a.soma(0.07, 0.05, alt, (x + s * (W / 2 - 0.09), 0.31, topo + alt / 2))
            a.soma(0.03, 1.1, alt, (x + s * (W / 2 - 0.05), -0.28, topo + alt / 2))
        a.objeto("caixote", m["madc"], liso=False)
    a = Monte(0.012, 1)  # the deck, planks across
    for k in range(6):
        a.soma(W - 0.02, 0.2, 0.06, (x, 0.3 - k * 0.212, h - 0.03))
    a.objeto("tablado", m["mad"], liso=False)
    # the cloth: over the deck and down the front in soft folds, a lace hem, little flowers printed on it
    pano = m[("b0", "azul", "verde")[i]]
    w, cai, nx = W * 0.72, min(0.34, h - 0.2), 36
    dobra = lambda u, t: 0.018 * math.sin(u * 21 + i) * t
    linhas = [(-0.75, h + 0.004, 0), (0.404, h + 0.006, 0), (0.416, h - 0.008, 0), (0.418, h - 0.06, 0.3), (0.42, h - cai * 0.6, 0.8), (0.425, h - cai, 1)]
    vs = [(x - w / 2 + w * k / nx, z + dobra(k / nx, t), y) for z, y, t in linhas for k in range(nx + 1)]
    q = nx + 1
    malha("pano", vs, [(j * q + k, (j + 1) * q + k, (j + 1) * q + k + 1, j * q + k + 1) for j in range(len(linhas) - 1) for k in range(nx)], pano)
    for k in range(18):  # the hem
        u = (k + 0.5) / 18
        cilindro("pano_renda", w / 36, 0.008, (x - w / 2 + w * u, 0.428 + dobra(u, 1), h - cai), m["creme"], 12, rx=math.pi / 2, base=False)
    for k in range(16):  # the flowers
        u, t = (k % 8 + 0.5 + 0.25 * (-1) ** (k // 8)) / 8, (0.35, 0.72)[k // 8]
        if abs(u - 0.5) < 0.3 and h - cai * t < h:
            continue
        fx, fy, fz = x - w / 2 + w * u, h - cai * t, 0.425 + dobra(u, t)
        for p in range(5):
            g = 2 * math.pi * p / 5
            cilindro("pano_flor", 0.014, 0.006, (fx + 0.018 * math.cos(g), fz, fy + 0.018 * math.sin(g)), m["creme"], 8, rx=math.pi / 2, base=False)
        cilindro("pano_flor", 0.01, 0.009, (fx, fz + 0.001, fy), m["amar"], 8, rx=math.pi / 2, base=False)
    # the number on its painted board, cut at two corners like everything of the channel's
    bw, bh, k = 0.44, 0.42, 0.09
    y = h - (0.5 if h > 0.6 else 0.435)
    forma = lambda e: [(-bw / 2 - e + k, -e), (bw / 2 + e, -e), (bw / 2 + e, bh + e - k), (bw / 2 + e - k, bh + e), (-bw / 2 - e, bh + e), (-bw / 2 - e, k - e)]
    contorno_plano("placa", forma(0.03), 0.03, (x, 0.475, y), m[cor], rx=math.pi / 2)
    contorno_plano("placa", forma(0), 0.045, (x, 0.48, y), m["fundo"], rx=math.pi / 2)
    letra("letra", str(i + 1), 0.28, 0.03, (x, 0.525, y + 0.07), m[cor], chanfro=0.006, fonte=A.FONTE)
    marca("degrau", (x, -0.12, h + 0.004), 0.0, lugar=i + 1)


def construir():
    A.MS.update(A.ms())
    m = A.MS
    m.update(ouro=mat("ouro", "#ffc42e", "liso"), prata=mat("prata", "#dfe7f5", "liso"), bronze=mat("bronze", "#e08a4a", "liso"), fundo=mat("fundo", "#0b2a7a", "couro", escala=6))
    em("podio")
    for i, d in enumerate(DEGRAUS):
        degrau(i, *d)
    for s in (-1, 1):  # corn tied to the posts, pumpkins at their feet
        for k in range(4):
            A.milho(s * (2.42 + 0.13 * (k % 2)), -0.75 + 0.14 * k, 0.72 + 0.06 * k)
        for px, pz, r in ((2.38, 0.2, 1.0), (2.68, 0.02, 0.75)):
            for j in range(8):
                a = 2 * math.pi * j / 8
                esfera("abobora", 0.17 * r, (s * px + 0.12 * r * math.cos(a), pz + 0.12 * r * math.sin(a), 0.14 * r), m["b4"], escala=(0.8, 0.8, 0.95), segs=12)
            tubo("abobora", [(s * px, pz, 0.28 * r), (s * px + 0.03, pz, 0.4 * r)], 0.025, m["folha2"], 6)
    em("arco")
    for s in (-1, 1):
        A.poste(s * 2.5, -0.85, 3.25)
        A.balao(s * 2.5, -0.62, 2.45, 0.2, m["b0"] if s < 0 else m["b2"], m["b1"])
    A.varal((-2.5, -0.85, 3.2), (2.5, -0.85, 3.2), 0.22, passo=0.25, desde=2)
    A.varal((-2.5, -0.85, 2.98), (2.5, -0.85, 2.98), 0.2, "luz", 0.5)
    # the lantern's hanging thread would stick up over the post
    for o in [o for o in bpy.data.collections["arco"].objects if o.name.startswith("fio") and o.dimensions.z > 2 and o.dimensions.x < 0.1]:
        bpy.data.objects.remove(o, do_unlink=True)


def luzes():
    # the square's own, as they fall where the ring was: the fire in front, the moon, the strings' warm pools
    luz("SUN", (-9, 8, 14), (0, -2, 0), 1.1, "#8fb0ff", angle=math.radians(4))
    luz("POINT", (0, 3.9, 0.9), None, 430, "#ff8a3a", shadow_soft_size=0.4)
    luz("POINT", (0, 3.9, 1.9), None, 190, "#ffa04e", shadow_soft_size=0.5)
    for x, z in ((-3.4, 1.2), (3.4, 1.2), (0, -2.2)):
        luz("POINT", (x, z, 3.6), None, 110, "#ffc472", shadow_soft_size=0.5)
    painel((0, 9, 5), (0, 0, 1.0), 190, "#dfe6ff", 8, 4)
