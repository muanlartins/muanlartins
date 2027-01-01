# What goes inside: the furniture, each piece apart, and the house's empty room (mundo/README.md).
#   blender -b --factory-startup --python scripts/mundo/blender/moveis.py -- <out.glb> moveis|quarto|cinema|fliperama [--rapido] [only,these]
# A piece stands at the origin with its front to +z. "tinta" is the part whose colour its owner picks (white here): it goes
# as its own mesh. One empty a piece, named as in bancada/catalogo.js.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from terra import *
import pecas
CORES.update(tinta="#ffffff", vidro="#bfe4ff", preto="#2b2f4d", cinza="#c9cbe0", noite="#1b2350")
GRUPO["tinta"] = "tinta"; GRUPO["vidro"] = "brilho"
TEX_DE.update(tinta="nada", preto="nada", cinza="nada", noite="nada", vidro="nada")

def grade(w, h, pos, cor, normal="z", passo=0.4, rot=0.0):
    """A flat sheet cut in squares, so the baked light has where to land. Centred in x, its foot at `pos` (normal z: a wall facing +z; y: a floor)."""
    a, b = max(1, round(w / passo)), max(1, round(h / passo))
    vs = [((i / a - 0.5) * w, 0.0, j / b * h) if normal == "z" else ((i / a - 0.5) * w, (j / b - 0.5) * h, 0.0) for j in range(b + 1) for i in range(a + 1)]
    fs = [(j * (a + 1) + i, j * (a + 1) + i + 1, (j + 1) * (a + 1) + i + 1, (j + 1) * (a + 1) + i) for j in range(b) for i in range(a)]
    me = bpy.data.meshes.new("grade"); me.from_pydata(vs, [], fs); me.update()
    o = objeto("grade", me); suave(o, False); me.materials.append(M(cor)); o["aberto"] = 1
    o.location = P(*pos); o.rotation_euler = Euler((0, 0, rot)); return o

def almofada(x, z, y, k=0.42, cor="coral", tomba=0.5, giro=0.0):
    o = bola(1.0, (x, z, y), cor + "|nada", (k * 0.62, k * 0.55, k * 0.26), 18); o.rotation_euler = Euler((-tomba, 0, giro)); return o
def pe(x, z, h=0.16, cor="madeira2"): torno(curva([(0.05, 0), (0.035, h * 0.4), (0.05, h)], 3), (x, z, 0), cor, 12)
def planta_folha(x, z, y, n, r, cor, semente=0, alto=0.5, larga=0.16):
    """Broad leaves that arch out of a pot."""
    Q = random.Random(semente)
    for i in range(n):
        a = TAU * i / n + Q.uniform(-.25, .25); k = Q.uniform(0.75, 1.1); h = alto * Q.uniform(0.8, 1.15); L = r * k
        vs, fs = [], []
        for j in range(8):
            t = j / 7; d = L * t; y_ = h * math.sin(min(1, t * 1.25) * math.pi * 0.62); w = larga * math.sin(math.pi * min(1, t * 0.94 + 0.06)) ** 0.8 * k
            for s in (-1, 0, 1):
                px = math.sin(a) * d + math.cos(a) * w * s; pz = math.cos(a) * d - math.sin(a) * w * s
                vs.append(tuple(P(px, pz, y_ + (0.03 if s else -0.01))))
        for j in range(7):
            for s in (0, 1): k0 = j * 3 + s; fs += [(k0, k0 + 1, k0 + 4, k0 + 3)]
        me = bpy.data.meshes.new("folha"); me.from_pydata(vs, [], fs); me.update(); o = objeto("folha", me); suave(o); me.materials.append(M(cor)); o.location = P(x, z, y)
        m = o.modifiers.new("s", "SOLIDIFY"); m.thickness = 0.012; aplicar(o)
def vaso(x, z, y, r=0.16, h=0.24, cor="coral"): torno(curva([(r * 0.7, 0), (r * 0.9, h * 0.5), (r * 1.05, h * 0.9), (r * 1.1, h), (r * 0.92, h), (r * 0.85, h * 0.85), (0, h * 0.85)], 3), (x, z, y), cor, 22)
def livro(x, z, y, e, h, d, cor, deita=0.0):
    o = cx(e, d, h, (x, z, y), cor + "|nada", 0.012, segs=1)
    if deita: o.rotation_euler = Euler((0, deita, 0))
def livros(x0, x1, z, y, semente=0, h=0.3, d=0.2):
    Q = random.Random(semente); x = x0
    while x < x1 - 0.05:
        e = Q.uniform(0.035, 0.07); livro(x + e / 2, z + Q.uniform(-.01, .01), y, e, h * Q.uniform(0.72, 1), d, Q.choice(["coral", "menta2", "telha2", "dourado", "rosa2", "lilas2", "ceu", "creme2", "telha3"])); x += e + 0.004

# ---------------------------------------------------------------- the pieces
def cama():
    for x in (-0.62, 0.62):
        for z in (-0.98, 0.98): pe(x, z, 0.14)
    cx(1.5, 2.2, 0.2, (0, 0, 0.13), "madeira", 0.07, segs=3)
    cx(1.5, 0.14, 0.95, (0, -1.05, 0.13), "madeira", 0.14, segs=4); cx(1.26, 0.17, 0.5, (0, -1.04, 0.42), "madeira2", 0.1, segs=3); cx(1.5, 0.13, 0.5, (0, 1.06, 0.13), "madeira", 0.12, segs=4)
    cx(1.38, 2.0, 0.22, (0, 0, 0.3), "branco|nada", 0.1, segs=4)
    cx(1.46, 1.36, 0.22, (0, 0.33, 0.35), "tinta", 0.11, segs=5); cx(1.47, 0.26, 0.24, (0, -0.3, 0.355), "branco|nada", 0.1, segs=4)
    for s in (-1, 1):
        o = bola(1.0, (s * 0.33, -0.74, 0.6), "branco|nada", (0.3, 0.12, 0.2), 20); o.rotation_euler = Euler((-0.25, 0, s * 0.06))
    for i in range(3): bola(0.05, (-0.45 + i * 0.45, 0.35, 0.57), "branco|nada", (1, 0.35, 1), 10)
def sofa():
    for x in (-0.82, 0.82):
        for z in (-0.3, 0.3): pe(x, z, 0.12)
    cx(1.95, 0.82, 0.22, (0, 0, 0.11), "tinta", 0.1, segs=4)
    for s in (-1, 1): cx(0.84, 0.66, 0.17, (s * 0.42, 0.07, 0.3), "tinta", 0.08, segs=5)
    for s in (-1, 1): cx(0.84, 0.24, 0.5, (s * 0.42, -0.3, 0.42), "tinta", 0.11, rx=0.1, segs=5)
    for s in (-1, 1): cx(0.24, 0.84, 0.5, (s * 0.95, 0, 0.12), "tinta", 0.115, segs=5)
    almofada(-0.58, -0.06, 0.62, 0.42, "dourado", 0.5, 0.25); almofada(0.6, -0.06, 0.62, 0.4, "branco", 0.5, -0.3)
def poltrona():
    for x in (-0.3, 0.3):
        for z in (-0.25, 0.25): pe(x, z, 0.14)
    cx(0.86, 0.8, 0.2, (0, 0, 0.13), "tinta", 0.095, segs=4); cx(0.58, 0.62, 0.16, (0, 0.06, 0.31), "tinta", 0.075, segs=5)
    cx(0.72, 0.24, 0.66, (0, -0.29, 0.3), "tinta", 0.12, rx=0.13, segs=5)
    for s in (-1, 1): cx(0.2, 0.76, 0.44, (s * 0.37, 0.01, 0.14), "tinta", 0.095, segs=5)
    almofada(0, -0.05, 0.56, 0.34, "creme", 0.5, 0.1)
def puff():
    torno(curva([(0.3, 0), (0.42, 0.06), (0.45, 0.2), (0.4, 0.36), (0.2, 0.43), (0.0, 0.42)]), (0, 0, 0), "tinta", 28); bola(0.035, (0, 0, 0.43), "dourado", segs=10)
def cadeira():
    for x in (-0.17, 0.17): fio([(x, 0.17, 0), (x * 0.94, 0.16, 0.42)], 0.028, "madeira", 8); fio([(x, -0.19, 0), (x, -0.18, 0.45), (x * 0.95, -0.24, 0.95)], 0.028, "madeira", 8)
    cx(0.44, 0.42, 0.05, (0, 0, 0.41), "madeira", 0.02, segs=2); cx(0.4, 0.37, 0.07, (0, 0.01, 0.45), "tinta", 0.03, segs=4)
    for i in range(3): cx(0.05, 0.03, 0.34, (-0.1 + i * 0.1, -0.215, 0.5), "madeira", 0.012, rx=0.1, segs=1)
    cx(0.44, 0.05, 0.14, (0, -0.24, 0.82), "madeira", 0.03, rx=0.1, segs=3)
def mesa():
    cx(1.5, 0.86, 0.07, (0, 0, 0.66), "madeira|tabua", 0.035, segs=3); cx(1.28, 0.66, 0.09, (0, 0, 0.58), "madeira2", 0.02, segs=1)
    for x in (-0.6, 0.6):
        for z in (-0.3, 0.3): torno(curva([(0.035, 0), (0.03, 0.1), (0.055, 0.4), (0.06, 0.62)], 3), (x, z, 0), "madeira", 12)
    cx(0.5, 0.88, 0.012, (0, 0, 0.729), "tinta", 0.005, segs=1)
    vaso(0, 0, 0.74, 0.075, 0.14, "branco|nada")
    for i in range(6): a = i * 1.05; fio([(0, 0, 0.84), (math.sin(a) * 0.05, math.cos(a) * 0.05, 1.0), (math.sin(a) * 0.11, math.cos(a) * 0.11, 1.06 + 0.02 * (i % 2))], 0.008, "folha2", 5); bola(0.042, (math.sin(a) * 0.11, math.cos(a) * 0.11, 1.08 + 0.02 * (i % 2)), ("flor2", "flor", "flor3")[i % 3] + "|nada", (1, 0.7, 1), 10)
def mesinha():
    cil(0.46, 0.05, (0, 0, 0.36), "madeira", bevel=0.025, verts=36); cil(0.36, 0.03, (0, 0, 0.16), "madeira2", bevel=0.012, verts=32)
    for i in range(3): a = TAU * i / 3; fio([(math.sin(a) * 0.38, math.cos(a) * 0.38, 0), (math.sin(a) * 0.3, math.cos(a) * 0.3, 0.37)], 0.026, "madeira2", 8)
    livro(-0.1, 0.05, 0.41, 0.26, 0.035, 0.2, "ceu"); livro(-0.08, 0.04, 0.445, 0.22, 0.03, 0.17, "coral")
    torno(curva([(0.045, 0), (0.06, 0.03), (0.062, 0.1), (0.05, 0.1), (0.045, 0.03), (0, 0.03)], 3), (0.18, 0.1, 0.41), "tinta", 18); fio([(0.24, 0.1, 0.49), (0.285, 0.1, 0.47), (0.24, 0.1, 0.435)], 0.01, "tinta", 6)
def estante():
    cx(1.1, 0.34, 1.75, (0, 0, 0), "madeira", 0.05, segs=3)
    Q = random.Random(4)
    for j in range(4):
        y = 0.1 + j * 0.41; cx(0.98, 0.3, 0.36, (0, 0.035, y), "madeira2", 0.02, segs=1); cx(1.0, 0.33, 0.035, (0, 0.03, y - 0.03), "madeira", 0.012, segs=1)
        if j == 1: livros(-0.47, 0.06, 0.1, y, 8); vaso(0.3, 0.12, y, 0.07, 0.1, "branco|nada"); planta_folha(0.3, 0.12, y + 0.08, 7, 0.13, "folha2", 2, 0.12, 0.035)
        elif j == 2: bola(0.1, (-0.32, 0.12, y + 0.1), "branco|nada", segs=18); livros(-0.14, 0.46, 0.1, y, 5)
        elif j == 3: livros(-0.47, 0.2, 0.1, y, 2); torno(curva([(0.07, 0), (0.05, 0.02), (0.015, 0.05), (0.015, 0.1), (0.07, 0.17), (0.085, 0.25), (0.07, 0.25), (0, 0.16)], 3), (0.35, 0.12, y), "dourado", 20)
        else: cx(0.42, 0.26, 0.24, (-0.24, 0.08, y), "tinta", 0.05, segs=3); cx(0.42, 0.26, 0.24, (0.24, 0.08, y), "tinta", 0.05, segs=3)
def guarda_roupa():
    for x in (-0.48, 0.48): pe(x, 0.15, 0.1); pe(x, -0.15, 0.1)
    cx(1.2, 0.56, 1.85, (0, 0, 0.08), "madeira", 0.08, segs=4); cx(1.3, 0.64, 0.1, (0, 0, 1.9), "madeira2", 0.045, segs=3)
    for s in (-1, 1): cx(0.53, 0.05, 1.3, (s * 0.28, 0.275, 0.5), "tinta", 0.06, segs=4); cx(0.37, 0.05, 1.1, (s * 0.28, 0.29, 0.6), "madeira", 0.05, segs=3); bola(0.03, (s * 0.055, 0.33, 1.1), "dourado", segs=10)
    cx(1.08, 0.05, 0.28, (0, 0.275, 0.17), "tinta", 0.05, segs=4); bola(0.03, (0, 0.33, 0.31), "dourado", segs=10)
def espelho():
    for s in (-1, 1): fio([(s * 0.3, 0.1, 0), (s * 0.26, -0.02, 0.9), (s * 0.22, -0.05, 1.5)], 0.028, "tinta", 8)
    o = cil(0.36, 0.05, (0, 0, 0.0), "tinta", bevel=0.022, verts=40, base=False); o.scale = (1, 1.9, 1); o.rotation_euler = Euler((math.pi / 2 - 0.06, 0, 0)); o.location = P(0, 0.0, 0.9)
    o = cil(0.31, 0.06, (0, 0, 0.0), "vidro", bevel=0.01, verts=40, base=False); o.scale = (1, 1.95, 1); o.rotation_euler = Euler((math.pi / 2 - 0.06, 0, 0)); o.location = P(0, 0.006, 0.9)
def tapete_redondo():
    for r, h, c in ((1.1, 0.02, "tinta"), (0.94, 0.024, "branco|nada"), (0.82, 0.028, "tinta"), (0.3, 0.032, "branco|nada")): cil(r, h, (0, 0, 0), c, bevel=0.009, verts=64)
def tapete():
    cx(2.3, 1.5, 0.022, (0, 0, 0), "tinta", 0.01, segs=1); cx(2.06, 1.26, 0.027, (0, 0, 0), "branco|nada", 0.01, segs=1); cx(1.94, 1.14, 0.031, (0, 0, 0), "tinta", 0.01, segs=1)
    for i in range(5): o = cx(0.2, 0.2, 0.035, (-0.72 + i * 0.36, 0, 0), "branco|nada", 0.01, segs=1, rot=math.pi / 4)
    for s in (-1, 1):
        for i in range(19): cx(0.09, 0.03, 0.014, (s * 1.19, -0.7 + i * 0.078, 0), "branco|nada", 0.005, segs=1)
def abajur():
    torno(curva([(0.22, 0), (0.2, 0.03), (0.03, 0.06), (0.02, 0.3), (0.02, 1.25)], 3), (0, 0, 0), "dourado", 22)
    torno(curva([(0.27, 1.14), (0.24, 1.3), (0.16, 1.48), (0.155, 1.48), (0.22, 1.3), (0.255, 1.14)], 3), (0, 0, 0), "tinta", 28); bola(0.09, (0, 0, 1.25), "lampada", segs=14)
    fio([(0.1, 0, 1.2), (0.1, 0, 1.0)], 0.005, "branco", 5); bola(0.018, (0.1, 0, 0.99), "dourado", segs=8); marca("luz", (0, 0.1, 1.35), tipo="luz", cor="#ffcf86", raio=3.0)
def luzinha():
    torno(curva([(0.1, 0), (0.09, 0.02), (0.05, 0.05), (0.075, 0.12), (0.05, 0.19), (0.015, 0.22)], 3), (0, 0, 0), "tinta", 20)
    torno(curva([(0.16, 0.2), (0.13, 0.3), (0.09, 0.38), (0.0, 0.4)], 3), (0, 0, 0), "lampada", 22); marca("luz", (0, 0.05, 0.4), tipo="luz", cor="#ffcf86", raio=2.0)
def criado():
    for x in (-0.18, 0.18): pe(x, 0.13, 0.12); pe(x, -0.13, 0.12)
    cx(0.5, 0.42, 0.4, (0, 0, 0.1), "madeira", 0.045, segs=3)
    for j in range(2): cx(0.42, 0.04, 0.145, (0, 0.205, 0.14 + j * 0.175), "tinta", 0.03, segs=3); bola(0.02, (0, 0.24, 0.21 + j * 0.175), "dourado", segs=8)
def planta():
    vaso(0, 0, 0, 0.21, 0.32, "tinta"); planta_folha(0, 0, 0.27, 9, 0.5, "folha2", 3, 0.75, 0.13); planta_folha(0, 0, 0.27, 6, 0.28, "folha", 9, 1.0, 0.1)
def cacto():
    vaso(0, 0, 0, 0.13, 0.17, "tinta")
    torno(curva([(0.08, 0), (0.1, 0.12), (0.09, 0.28), (0.0, 0.36)]), (0, 0, 0.13), "folha2", 14); fio([(0.08, 0, 0.28), (0.16, 0, 0.29), (0.165, 0, 0.38)], 0.04, "folha2", 10); bola(0.04, (0.165, 0, 0.385), "folha2", segs=10)
    for i in range(6): a = i * 1.05; bola(0.03, (math.sin(a) * 0.035, math.cos(a) * 0.035, 0.49), "flor2|nada", (1, 0.8, 1), 8)
def suculentas():
    cx(0.5, 0.17, 0.11, (0, 0, 0), "tinta", 0.03, segs=3)
    for i, c in enumerate(("folha2", "lilas2", "folha")):
        for k in range(3):
            for j in range(7 - k): a = TAU * j / (7 - k) + k; r = 0.05 - k * 0.015; o = bola(0.028, (-0.16 + i * 0.16 + math.sin(a) * r, math.cos(a) * r, 0.12 + k * 0.018), c + "|nada", (1, 0.6, 1), 8)
def televisao():
    for x in (-0.6, 0.6): pe(x, 0.1, 0.1); pe(x, -0.1, 0.1)
    cx(1.5, 0.42, 0.34, (0, 0, 0.09), "madeira", 0.05, segs=3)
    for s in (-1, 1): cx(0.44, 0.04, 0.24, (s * 0.48, 0.205, 0.14), "tinta", 0.035, segs=3); bola(0.02, (s * 0.48, 0.24, 0.26), "dourado", segs=8)
    cx(0.4, 0.34, 0.24, (0, 0.05, 0.14), "madeira2", 0.02, segs=1); cx(0.26, 0.2, 0.05, (0, 0.1, 0.15), "preto", 0.015, segs=2)
    cx(0.4, 0.16, 0.03, (0, -0.02, 0.43), "preto", 0.012, segs=1); cx(0.07, 0.05, 0.12, (0, -0.03, 0.44), "preto", 0.012, segs=1)
    cx(1.25, 0.07, 0.74, (0, -0.02, 0.52), "preto", 0.03, segs=3)
    marca("tela", (0, 0.021, 0.89), tipo="tela", larg=1.17, alto=0.66)
    marca("luz", (0, 0.5, 0.9), tipo="luz", cor="#8fb4ff", raio=2.2)
def setup():
    cx(1.5, 0.66, 0.05, (0, 0, 0.66), "tinta", 0.022, segs=3)
    for s in (-1, 1): cx(0.06, 0.56, 0.64, (s * 0.68, 0, 0.02), "preto", 0.02, segs=2); cx(0.1, 0.62, 0.04, (s * 0.68, 0, 0), "preto", 0.015, segs=1)
    cx(0.28, 0.18, 0.02, (-0.05, -0.14, 0.71), "preto", 0.008, segs=1); cx(0.05, 0.04, 0.16, (-0.05, -0.18, 0.71), "preto", 0.01, segs=1)
    cx(0.82, 0.05, 0.47, (-0.05, -0.16, 0.82), "preto", 0.022, segs=3); marca("tela", (-0.05, -0.131, 1.055), tipo="tela", larg=0.76, alto=0.41)
    cx(0.46, 0.16, 0.025, (-0.08, 0.14, 0.71), "branco|nada", 0.01, segs=2)
    for j in range(3):
        for i in range(11): cx(0.033, 0.036, 0.014, (-0.28 + i * 0.04, 0.095 + j * 0.045, 0.733), ("luz2" if (i + j) % 7 == 0 else "cinza"), 0.005, segs=1)
    cx(0.28, 0.24, 0.006, (0.32, 0.14, 0.71), "navy|nada", 0.002, segs=1); bola(0.04, (0.32, 0.14, 0.73), "branco|nada", (0.75, 0.6, 1.25), 12)
    cx(0.22, 0.46, 0.46, (0.53, -0.04, 0.0), "preto", 0.03, segs=2); cx(0.012, 0.36, 0.34, (0.418, -0.02, 0.06), "magia2", 0.004, segs=1); cx(0.18, 0.012, 0.36, (0.53, 0.19, 0.05), "magia", 0.004, segs=1)
    cx(0.1, 0.1, 0.17, (-0.6, -0.12, 0.71), "branco|nada", 0.03, segs=3); cx(0.1, 0.1, 0.17, (0.5, -0.12, 0.71), "branco|nada", 0.03, segs=3)
    for i in range(7): bola(0.011, (-0.6 + i * 0.2, -0.325, 0.69), "magia2", segs=6)
def cadeira_gamer():
    for i in range(5): a = TAU * i / 5; fio([(0, 0, 0.1), (math.sin(a) * 0.3, math.cos(a) * 0.3, 0.07)], 0.028, "preto", 8); bola(0.04, (math.sin(a) * 0.3, math.cos(a) * 0.3, 0.04), "preto", segs=10)
    fio([(0, 0, 0.08), (0, 0, 0.36)], 0.035, "cinza", 10)
    cx(0.54, 0.5, 0.12, (0, 0.02, 0.34), "preto", 0.055, segs=4); cx(0.34, 0.46, 0.05, (0, 0.03, 0.42), "tinta", 0.022, segs=3)
    cx(0.52, 0.14, 0.78, (0, -0.25, 0.4), "preto", 0.065, rx=0.12, segs=4); cx(0.3, 0.05, 0.62, (0, -0.185, 0.48), "tinta", 0.022, rx=0.12, segs=3)
    for s in (-1, 1): cx(0.1, 0.12, 0.5, (s * 0.24, -0.2, 0.48), "tinta", 0.045, rx=0.12, segs=3); cx(0.07, 0.3, 0.05, (s * 0.32, 0.0, 0.6), "preto", 0.022, segs=3); fio([(s * 0.32, -0.02, 0.6), (s * 0.29, -0.02, 0.4)], 0.02, "preto", 8)
    o = bola(1, (0, -0.19, 1.08), "tinta", (0.15, 0.08, 0.05), 14)
def geladeira():
    cx(0.76, 0.68, 1.6, (0, 0, 0.05), "tinta", 0.13, segs=6); cx(0.77, 0.69, 0.02, (0, 0.0, 1.13), "cinza", 0.008, segs=1)
    for y, h in ((1.24, 0.24), (0.75, 0.3)): fio([(-0.28, 0.35, y), (-0.28, 0.4, y + 0.03), (-0.28, 0.4, y + h - 0.03), (-0.28, 0.35, y + h)], 0.02, "cinza", 8)
    for x in (-0.28, 0.28): cil(0.04, 0.06, (x, 0.2, 0), "preto", verts=12, bevel=0.01); cil(0.04, 0.06, (x, -0.2, 0), "preto", verts=12, bevel=0.01)
    for x, y, c in ((0.1, 0.95, "coral"), (0.2, 0.85, "dourado"), (0.02, 0.82, "menta2")): bola(0.03, (x, 0.345, y), c + "|nada", (1, 1, 0.4), 10)
    cx(0.16, 0.01, 0.2, (0.16, 0.345, 0.56), "branco|nada", 0.003, rot=0.0, segs=1)
def cozinha():
    cx(1.7, 0.62, 0.74, (0, 0, 0.06), "tinta", 0.04, segs=3); cx(1.62, 0.5, 0.1, (0, -0.02, 0), "madeira2", 0.02, segs=1); cx(1.78, 0.68, 0.06, (0, 0, 0.79), "madeira|tabua", 0.025, segs=3)
    for i in range(2): cx(0.4, 0.04, 0.6, (-0.62 + i * 0.44, 0.305, 0.13), "branco|nada", 0.03, segs=3); cx(0.12, 0.03, 0.02, (-0.62 + i * 0.44, 0.34, 0.66), "dourado", 0.008, segs=2)
    cx(0.66, 0.04, 0.5, (0.45, 0.305, 0.1), "cinza", 0.03, segs=3); cx(0.5, 0.04, 0.28, (0.45, 0.315, 0.16), "janela", 0.03, segs=3); cx(0.54, 0.035, 0.025, (0.45, 0.35, 0.53), "branco|nada", 0.01, segs=2)
    for i in range(4): cil(0.025, 0.03, (0.25 + i * 0.13, 0.33, 0.66), "preto", base=False, verts=12, bevel=0.006).rotation_euler = Euler((math.pi / 2, 0, 0))
    cx(0.62, 0.5, 0.012, (0.45, -0.01, 0.85), "preto", 0.004, segs=1)
    for x in (0.3, 0.6):
        for z in (-0.13, 0.11): cil(0.085, 0.014, (x, z, 0.86), "cinza", verts=20, bevel=0.004)
    torno(curva([(0.1, 0), (0.125, 0.03), (0.125, 0.13), (0.11, 0.13), (0.11, 0.03), (0, 0.03)], 3), (0.3, -0.13, 0.875), "coral|nada", 24); cil(0.128, 0.018, (0.3, -0.13, 1.0), "coral|nada", verts=24, bevel=0.008); bola(0.022, (0.3, -0.13, 1.035), "dourado", segs=8)
    cx(0.5, 0.36, 0.02, (-0.45, 0.0, 0.845), "cinza", 0.008, segs=1); cx(0.42, 0.28, 0.02, (-0.45, 0.0, 0.852), "agua", 0.005, segs=1); fio([(-0.45, -0.22, 0.85), (-0.45, -0.22, 1.08), (-0.45, -0.12, 1.13), (-0.45, -0.03, 1.06)], 0.018, "cinza", 8)
def quadro(desenho, w=0.7, h=0.9):
    def f():
        cx(w, 0.05, h, (0, 0.025, -h / 2), "tinta", 0.02, segs=2); cx(w - 0.1, 0.06, h - 0.1, (0, 0.025, -h / 2 + 0.05), "branco|nada", 0.008, segs=1); grupo(desenho, (0, 0.06, 0))
    return f
def d_montanha():
    cx(0.58, 0.012, 0.78, (0, 0, -0.39), "ceu|nada", 0.003, segs=1); o = bola(0.09, (0.14, 0.008, 0.2), "dourado|nada", (1, 1, 0.12), 18)
    for x, k, c, e in ((-0.1, 0.34, "lilas2", 0.012), (0.12, 0.27, "telha2", 0.018), (-0.2, 0.2, "menta2", 0.024)):
        o = contorno_plano("m", [(-k * 0.8, 0), (k * 0.8, 0), (0, k)], e, (0, 0, 0), M(c + "|nada")); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(max(-0.29 + k * 0.8, min(0.29 - k * 0.8, x)), e, -0.39)
def d_bola():
    cx(0.58, 0.012, 0.78, (0, 0, -0.39), "navy|nada", 0.003, segs=1); bola(0.19, (0, 0.0, 0.05), "branco|nada", (1, 1, 0.2), 24)
    for i in range(5): a = TAU * i / 5; bola(0.055, (math.sin(a) * 0.12, 0.02, 0.05 + math.cos(a) * 0.12), "ceu|nada", (1, 1, 0.4), 12)
    for i in range(3): cx(0.34 - i * 0.08, 0.016, 0.02, (-0.02, 0.0, -0.2 - i * 0.05), ("magia2", "luz1", "branco|nada")[i], 0.004, segs=1)
def d_gatas():
    cx(0.78, 0.012, 0.48, (0, 0, -0.24), "rosa|nada", 0.003, segs=1)
    for s, c, n in ((-1, "branco", "escuro"), (1, "creme2", "rosa2")):
        bola(0.13, (s * 0.17, 0.0, -0.02), c + "|nada", (1, 0.9, 0.25), 20); bola(0.1, (s * 0.17, 0.006, -0.2), c + "|nada", (1.1, 0.8, 0.2), 16)
        for t in (-1, 1): o = torno([(0.05, 0), (0, 0.1)], (s * 0.17 + t * 0.075, 0.01, 0.06), "escuro|nada" if t == s else "dourado|nada", 10, achatar=1.0); bola(0.014, (s * 0.17 + t * 0.045, 0.034, -0.005), "navy|nada", segs=8)
        bola(0.013, (s * 0.17, 0.038, -0.045), n + "|nada", segs=8)
def prateleira():
    cx(1.1, 0.24, 0.05, (0, 0.12, 0), "madeira", 0.02, segs=2)
    for s in (-1, 1): fio([(s * 0.4, 0.02, -0.16), (s * 0.4, 0.06, -0.04), (s * 0.4, 0.2, 0.0)], 0.016, "dourado", 7)
    def taca(x, k, c): torno(curva([(0.07, 0), (0.07, 0.03), (0.02, 0.05), (0.015, 0.1), (0.075, 0.17), (0.09, 0.27), (0.075, 0.27), (0, 0.17)], 3), (x, 0.12, 0.05), c, 22).scale = (k, k, k); [fio([(x + s * 0.085 * k, 0.12, 0.05 + 0.25 * k), (x + s * 0.13 * k, 0.12, 0.05 + 0.23 * k), (x + s * 0.06 * k, 0.12, 0.05 + 0.15 * k)], 0.01, c, 6) for s in (-1, 1)]
    taca(-0.36, 1.0, "dourado"); taca(-0.1, 0.8, "cinza"); livros(0.08, 0.3, 0.11, 0.05, 3, 0.22, 0.16); vaso(0.42, 0.12, 0.05, 0.06, 0.09, "tinta"); planta_folha(0.42, 0.12, 0.12, 8, 0.14, "folha2", 5, 0.05, 0.03)
def relogio():
    o = cil(0.26, 0.07, (0, 0.035, 0), "tinta", bevel=0.03, verts=36, base=False); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o = cil(0.215, 0.08, (0, 0.037, 0), "branco|nada", bevel=0.006, verts=36, base=False); o.rotation_euler = Euler((math.pi / 2, 0, 0))
    for i in range(12): a = TAU * i / 12; bola(0.011 if i % 3 else 0.018, (math.sin(a) * 0.175, 0.08, math.cos(a) * 0.175), "navy|nada", (1, 1, 0.5), 8)
    fio([(0, 0.088, 0), (-0.07, 0.088, 0.07)], 0.011, "navy|nada", 6); fio([(0, 0.092, 0), (0.05, 0.092, 0.14)], 0.008, "navy|nada", 6); bola(0.016, (0, 0.094, 0), "coral|nada", segs=8)
def varal_luzes():
    pts = [(-1.2 + 2.4 * i / 24, 0.05, -0.28 * (1 - (2 * (i / 24 * 2 % 1) - 1) ** 2)) for i in range(25)]; fio(pts, 0.008, "navy|nada", 6)
    for i in range(1, 24, 2): x, z, y = pts[i]; bola(0.035, (x, z, y - 0.045), ("lampada", "luz1", "luz2")[i // 2 % 3], (1, 1.25, 1), 10)
    for x in (-1.2, 0, 1.2): bola(0.022, (x, 0.03, 0), "dourado", segs=8)
    marca("luz", (0, 0.3, -0.1), tipo="luz", cor="#ffcf9a", raio=2.2)
def violao():
    for y, r in ((0.3, 0.2), (0.52, 0.155)): o = cil(r, 0.1, (0, 0, 0), "tinta", bevel=0.025, verts=32, base=False); o.rotation_euler = Euler((math.pi / 2 - 0.16, 0, 0)); o.location = P(0, 0.05 - y * 0.16, y)
    o = cil(0.06, 0.012, (0, 0, 0), "escuro|nada", bevel=0.003, verts=24, base=False); o.rotation_euler = Euler((math.pi / 2 - 0.16, 0, 0)); o.location = P(0, 0.11 - 0.47 * 0.16 - 0.004, 0.47)
    cx(0.06, 0.03, 0.62, (0, 0.02, 0.6), "madeira2", 0.01, rx=0.16, segs=2).location = P(0, -0.035, 0.6); cx(0.1, 0.035, 0.16, (0, -0.118, 1.09), "madeira2", 0.02, rx=0.16, segs=2)
    for s in (-1, 1): fio([(s * 0.14, 0.18, 0), (s * 0.13, 0.05, 0.2), (s * 0.06, -0.2, 0.62)], 0.016, "preto", 7)
def bau():
    cx(0.86, 0.5, 0.34, (0, 0, 0.02), "madeira|tabua", 0.03, segs=2)
    o = cil(0.25, 0.86, (0, 0, 0), "madeira|tabua", bevel=0.02, verts=32, base=False); o.rotation_euler = Euler((0, math.pi / 2, 0)); o.scale = (0.72, 1, 1); o.location = P(0, 0, 0.36)
    for x in (-0.3, 0.3): cx(0.09, 0.53, 0.36, (x, 0, 0.01), "tinta", 0.02, segs=2); o = cil(0.264, 0.09, (0, 0, 0), "tinta", bevel=0.01, verts=32, base=False); o.rotation_euler = Euler((0, math.pi / 2, 0)); o.scale = (0.74, 1, 1); o.location = P(x, 0, 0.36)
    cx(0.14, 0.05, 0.16, (0, 0.26, 0.28), "dourado", 0.025, segs=3)
def caixa_brinquedos():
    cx(0.66, 0.46, 0.34, (0, 0, 0), "tinta", 0.05, segs=3); cx(0.56, 0.36, 0.05, (0, 0, 0.305), "escuro|nada", 0.01, segs=1)
    bola(0.13, (-0.15, 0.02, 0.42), "branco|nada", segs=18); bola(0.1, (0.05, 0.08, 0.38), "coral|nada", segs=14); cx(0.14, 0.14, 0.14, (0.18, -0.02, 0.33), "ceu|nada", 0.025, rot=0.4, segs=2); bola(0.09, (0.0, -0.1, 0.4), "dourado|nada", segs=14)
def bola_grande():
    bola(0.22, (0, 0, 0.22), "branco|nada", segs=28)
    for v in ((0, 0, 1), (0.89, 0, 0.45), (0.28, 0.85, 0.45), (-0.72, 0.53, 0.45), (-0.72, -0.53, 0.45), (0.28, -0.85, 0.45), (0.72, 0.53, -0.45), (-0.28, 0.85, -0.45), (-0.89, 0, -0.45), (-0.28, -0.85, -0.45), (0.72, -0.53, -0.45)):
        o = cil(0.075, 0.02, (0, 0, 0), "tinta", bevel=0.006, verts=6, base=False); n = Vector((v[0], v[1], v[2])).normalized(); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = n.to_track_quat("Z", "Y"); o.location = Vector((0, 0, 0.22)) + n * 0.213
def carrinho():
    cx(0.3, 0.62, 0.1, (0, 0, 0.1), "tinta", 0.045, segs=4); cx(0.26, 0.3, 0.1, (0, -0.06, 0.18), "tinta", 0.045, segs=4); cx(0.22, 0.05, 0.07, (0, 0.085, 0.19), "ceu|nada", 0.02, rx=0.5, segs=2); cx(0.24, 0.12, 0.05, (0, 0.27, 0.15), "tinta", 0.02, segs=3)
    for s in (-1, 1):
        for z in (-0.2, 0.2): o = cil(0.095, 0.08, (s * 0.165, z, 0.095), "preto", bevel=0.02, verts=22, base=False); o.rotation_euler = Euler((0, math.pi / 2, 0)); o = cil(0.05, 0.09, (s * 0.165, z, 0.095), "dourado", bevel=0.01, verts=16, base=False); o.rotation_euler = Euler((0, math.pi / 2, 0))
        fio([(s * 0.11, -0.28, 0.2), (s * 0.11, -0.29, 0.32)], 0.012, "preto", 6)
    cx(0.34, 0.1, 0.02, (0, -0.29, 0.32), "tinta", 0.008, segs=2); o = cil(0.035, 0.05, (0, -0.33, 0.13), "magia2", bevel=0.008, verts=14, base=False); o.rotation_euler = Euler((math.pi / 2, 0, 0)); fio([(0.09, -0.1, 0.27), (0.09, -0.12, 0.45)], 0.005, "preto", 5); bola(0.025, (0.09, -0.12, 0.46), "branco|nada", segs=8)
def sigma_mesa():
    cil(0.2, 0.06, (0, 0, 0), "navy", bevel=0.02, verts=32); cil(0.15, 0.03, (0, 0, 0.06), "dourado", bevel=0.01, verts=32); grupo(lambda: sigma_forma(0.36, 0.3, "magia"), (0, 0, 0.4)); marca("luz", (0, 0.1, 0.5), tipo="luz", cor="#7aa0ff", raio=2.0)
def aquario():
    cx(0.9, 0.4, 0.5, (0, 0, 0), "madeira", 0.04, segs=3); cx(0.38, 0.04, 0.38, (-0.21, 0.19, 0.06), "tinta", 0.03, segs=3); cx(0.38, 0.04, 0.38, (0.21, 0.19, 0.06), "tinta", 0.03, segs=3)
    cx(0.84, 0.34, 0.05, (0, 0, 0.5), "creme2|nada", 0.015, segs=1)
    for x, z in ((-0.41, -0.16), (0.41, -0.16), (-0.41, 0.16), (0.41, 0.16)): cx(0.02, 0.02, 0.44, (x, z, 0.5), "preto", 0.005, segs=1)
    cx(0.86, 0.36, 0.05, (0, 0, 0.93), "preto", 0.015, segs=2); cx(0.82, 0.02, 0.36, (0, -0.155, 0.54), "agua", 0.005, segs=1)
    for i in range(5): fio([(-0.34 + i * 0.09, -0.06, 0.54), (-0.32 + i * 0.09, -0.05, 0.66), (-0.35 + i * 0.09, -0.06, 0.74 + 0.02 * (i % 3))], 0.014, ("folha2", "menta2", "folha")[i % 3] + "|nada", 6)
    bola(0.07, (0.26, -0.04, 0.57), "lilas2|nada", (1.2, 0.8, 0.8), 12)
    for x, y, c, s in ((-0.1, 0.72, "coral", 1), (0.15, 0.8, "dourado", -1), (0.05, 0.63, "coral", -1)): bola(0.04, (x, 0.0, y), c + "|nada", (1.3, 0.9, 0.55), 12); torno([(0.035, 0), (0, 0.06)], (x - s * 0.085, 0.0, y - 0.03), c + "|nada", 8, achatar=0.4)
    marca("luz", (0, 0.2, 0.8), tipo="luz", cor="#8fe0ff", raio=2.0)
def caminha_pet():
    for i in range(18): a = TAU * i / 18; bola(0.11, (math.sin(a) * 0.28, math.cos(a) * 0.24, 0.1), "tinta", (1.15, 0.85, 1.15), 12)
    cil(0.25, 0.09, (0, 0, 0), "branco|nada", bevel=0.04, verts=28); bola(0.05, (0.1, 0.06, 0.12), "coral|nada", segs=12)
def lareira():
    cx(1.3, 0.5, 1.05, (0, 0, 0), "tijolo", 0.03, segs=1); cx(1.46, 0.6, 0.1, (0, 0.02, 1.03), "madeira", 0.035, segs=3); cx(1.44, 0.72, 0.08, (0, 0.06, 0), "creme2", 0.03, segs=2); cx(0.72, 0.4, 0.66, (0, 0.07, 0.08), "escuro|nada", 0.1, segs=4)
    cx(0.7, 0.45, 1.3, (0, -0.03, 1.1), "tijolo", 0.03, segs=1)
    for s, r in ((-1, 0.3), (1, -0.3)): o = cil(0.06, 0.5, (0, 0, 0), "madeira2", bevel=0.01, verts=14, base=False); o.rotation_euler = Euler((0, math.pi / 2, r)); o.location = P(0, 0.18, 0.15 + 0.03 * s)
    for x, h, c in ((-0.14, 0.24, "luz1"), (0.0, 0.36, "lampada"), (0.13, 0.27, "luz1"), (0.05, 0.2, "lampada")): torno(curva([(0.05, 0), (0.085, h * 0.3), (0.04, h * 0.7), (0.0, h)], 3), (x, 0.2, 0.17), c, 12)
    for x, c in ((-0.45, "coral"), (0.45, "tinta")): vaso(x, 0.05, 1.13, 0.06, 0.12, c)
    marca("luz", (0, 0.6, 0.4), tipo="luz", cor="#ff9a4a", raio=3.4)
def piano():
    cx(1.3, 0.34, 1.02, (0, -0.1, 0), "tinta", 0.04, segs=3); cx(1.3, 0.36, 0.12, (0, 0.2, 0.56), "tinta", 0.035, segs=3); cx(1.36, 0.42, 0.05, (0, -0.1, 1.0), "tinta", 0.02, segs=2)
    for s in (-1, 1): cx(0.07, 0.07, 0.56, (s * 0.58, 0.3, 0), "tinta", 0.02, segs=2)
    cx(1.14, 0.2, 0.03, (0, 0.25, 0.675), "branco|nada", 0.006, segs=1)
    for i in range(24): i % 7 in (2, 6) or cx(0.022, 0.12, 0.03, (-0.54 + i * 0.047, 0.21, 0.695), "preto", 0.005, segs=1)
    cx(0.44, 0.02, 0.26, (0, 0.09, 0.74), "branco|nada", 0.005, rx=0.15, segs=1)
    cx(0.6, 0.3, 0.08, (0, 0.72, 0.38), "coral2|nada", 0.035, segs=3)
    for x in (-0.24, 0.24):
        for z in (0.62, 0.82): fio([(x, z, 0), (x, z, 0.4)], 0.02, "preto", 7)
PECAS = dict(cama=cama, sofa=sofa, poltrona=poltrona, puff=puff, cadeira=cadeira, mesa=mesa, mesinha=mesinha, estante=estante, guarda_roupa=guarda_roupa, espelho=espelho, tapete_redondo=tapete_redondo, tapete=tapete, abajur=abajur, luzinha=luzinha, criado=criado, planta=planta, cacto=cacto, suculentas=suculentas, televisao=televisao, setup=setup, cadeira_gamer=cadeira_gamer, geladeira=geladeira, cozinha=cozinha, quadro_montanha=quadro(d_montanha), quadro_bola=quadro(d_bola), quadro_gatas=quadro(d_gatas, 0.9, 0.6), prateleira=prateleira, relogio=relogio, varal_luzes=varal_luzes, violao=violao, bau=bau, caixa_brinquedos=caixa_brinquedos, bola_grande=bola_grande, carrinho=carrinho, sigma_mesa=sigma_mesa, aquario=aquario, caminha_pet=caminha_pet, lareira=lareira, piano=piano)

# ---------------------------------------------------------------- the empty room: 8 by 6.4 metres, each wall apart so the one in front of the camera steps aside
W, D, H = 8.0, 6.4, 3.0
def janelao(w=1.5, h=1.35):
    """A wide window looking at the sky: the page paints what's outside (marca `vista`)."""
    marca("vista", (0, 0.03, 1.0 + h / 2), tipo="vista", larg=w, alto=h)
    for s in (-1, 1): cx(0.1, 0.14, h + 0.2, (s * (w / 2 + 0.03), 0.05, 0.9), "branco|nada", 0.03, segs=2)
    for y in (0.9, 0.98 + h): cx(w + 0.26, 0.16, 0.1, (0, 0.05, y), "branco|nada", 0.03, segs=2)
    cx(0.05, 0.07, h, (0, 0.05, 1.0), "branco|nada", 0.012, segs=1); cx(w, 0.07, 0.05, (0, 0.05, 1.0 + h * 0.55), "branco|nada", 0.012, segs=1)
    cx(w + 0.4, 0.26, 0.07, (0, 0.1, 0.86), "madeira", 0.025, segs=2)
    fio([(-w / 2 - 0.4, 0.13, 2.56), (w / 2 + 0.4, 0.13, 2.56)], 0.025, "dourado", 8)
    for s in (-1, 1):
        bola(0.05, (s * (w / 2 + 0.42), 0.13, 2.56), "dourado", segs=10)
        for i in range(5): torno(curva([(0.055, 0), (0.05, 0.5), (0.036, 1.0), (0.05, 1.7)], 3), (s * (w / 2 + 0.02 + i * 0.075), 0.14, 0.84), "branco|nada", 8)
        torno(curva([(0.2, 0), (0.21, 0.04), (0.2, 0.08)], 3), (s * (w / 2 + 0.17), 0.14, 1.6), "dourado", 14, achatar=0.4)
def parede(larg, extra=None, vao=None):
    def f():
        grade(larg, 1.95, (0, 0, 1.05), "tinta|reboco")
        grade(larg, 1.05, (0, 0, 0.0), "branco|nada")
        cx(larg, 0.05, 0.14, (0, 0.02, 0), "branco|nada", 0.02, segs=2); cx(larg, 0.06, 0.07, (0, 0.025, 1.02), "branco|nada", 0.02, segs=2); cx(larg, 0.07, 0.12, (0, 0.03, H - 0.12), "branco|nada", 0.03, segs=2)
        n = round(larg / 0.8)
        for i in range(n): cx(larg / n - 0.16, 0.025, 0.66, ((i + 0.5) * larg / n - larg / 2, 0.01, 0.25), "branco|nada", 0.012, segs=1)
        if extra: extra()
    return f
def so_janela(*xs): return lambda: [grupo(janelao, (x, 0, 0)) for x in xs]
def so_porta():
    porta(2.4, 0.0, 1.05, 1.95, "coral", "branco"); cx(0.9, 0.5, 0.03, (2.4, 0.55, 0), "menta2|nada", 0.012, segs=1)
def quarto():
    return dict(piso=lambda: [grade(W, D, (0, 0, 0), "tinta|tabua", "y")], n=lambda: grupo(parede(W, so_janela(-1.9, 1.9)), (0, -D / 2, 0)), s=lambda: grupo(parede(W, so_porta), (0, D / 2, 0), math.pi), o=lambda: grupo(parede(D, so_janela(0)), (-W / 2, 0, 0), math.pi / 2), l=lambda: grupo(parede(D), (W / 2, 0, 0), -math.pi / 2))

# ---------------------------------------------------------------- each built, joined and baked apart
if __name__ == "__main__" and "--" in sys.argv:
    args = sys.argv[sys.argv.index("--") + 1:]
    saida, oque, rapido = os.path.abspath(args[0]), args[1], "--rapido" in args
    so = [a for a in args[2:] if not a.startswith("--")]
    limpar(); em("moveis")
    guardados = []
    tudo, alvos = (PECAS if oque == "moveis" else quarto() if oque == "quarto" else __import__("salas2").SALAS[oque]()), []
    for nome, f in tudo.items():
        if so and nome not in so[0].split(","): continue
        pecas.GUARDADO.clear(); luzes = set(o for o in bpy.data.objects if o.type == "EMPTY")
        f(); recolher()
        raiz = bpy.data.objects.new(nome, None); bpy.context.scene.collection.objects.link(raiz)
        for o in list(bpy.data.objects):
            if o.type == "EMPTY" and o not in luzes and o is not raiz and o.parent is None: o.parent = raiz
        for g, o in montar().items(): # set aside as a mesh: recolher() would take it again with the next piece
            o.data.use_fake_user = True; guardados.append((raiz, f"{nome}.{g}", g, o.data)); bpy.data.objects.remove(o)
    for raiz, nome, g, me in guardados:
        o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); o.parent = raiz
        if g in ("solido", "tinta"): alvos.append((raiz, o))
    sc = bpy.context.scene; sc.render.engine = "CYCLES"
    pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "CUDA"; pr.get_devices()
    for d in pr.devices: d.use = True
    sc.cycles.device = "GPU"; sc.cycles.samples = 24 if rapido else 96
    sc.world = bpy.data.worlds.new("w"); sc.world.light_settings.distance = 0.9 if oque == "moveis" else 1.6; sc.render.bake.margin = 0; sc.render.bake.target = "VERTEX_COLORS"
    for raiz, o in alvos: # a piece sees only itself and its floor; the room's walls see each other
        for p in bpy.data.objects: p.type == "MESH" and setattr(p, "hide_render", oque == "moveis" and p.parent is not raiz)
        ao = o.data.color_attributes.new("AO", "FLOAT_COLOR", "POINT"); o.data.color_attributes.active_color = ao
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type="AO")
        n = len(o.data.vertices); a, c = [0.0] * (n * 4), [0.0] * (n * 4)
        o.data.color_attributes["AO"].data.foreach_get("color", a); o.data.color_attributes["Col"].data.foreach_get("color", c); c[3::4] = a[0::4]
        o.data.color_attributes["Col"].data.foreach_set("color", c); o.data.color_attributes.remove(o.data.color_attributes["AO"])
    for o in bpy.data.objects:
        if o.type == "MESH": o.hide_render = False; o.data.color_attributes.active_color = o.data.color_attributes["Col"]; o.data.color_attributes.render_color_index = 0
    bpy.ops.object.select_all(action="SELECT"); os.makedirs(os.path.dirname(saida), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=saida, export_format="GLB", use_selection=True, export_yup=True, export_texcoords=True, export_extras=True, export_normals=True, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_materials="EXPORT")
    print("done", os.path.getsize(saida) // 1024, "KB", flush=True)
