# More rooms of the live's scenes, in the same kit as salas.py: the court, the school, the theatre, the podcast's studio,
# the analysis room and the therapist's office (`moveis.py -- <out.glb> <room>`). Besides salas.py's marks, the page reads
# `piso` (a stage one can climb on), `visor` (a picture it draws itself, bancada/cenarios.js) and `ponto` (something to do).
from __main__ import *
from salas import *
from salas import SALAS, solido, luz, porta_dupla, pendente, i_taca, i_bola, i_coracao
CORES.update(nogueira="#9a5f45", nogueira2="#7b4638", verde="#3f8f74", verde2="#2f6f5c", noite="#232a63", noite2="#1b2050", salvia="#b9d3bd", areia="#f2dcc0", ardosia="#2f5d54", feltro="#3b4590")
TEX_DE.update(nogueira="tabua", nogueira2="nada", verde="reboco", verde2="nada", noite="reboco", noite2="nada", salvia="reboco", areia="reboco", ardosia="nada", feltro="nada")

def piso_alto(x, z, larg, fundo, alto): marca("piso", (x, z, 0), tipo="piso", larg=larg, fundo=fundo, alto=alto)
def visor(x, z, y, oque, larg, alto): marca("tela", (x, z, y), tipo="visor", oque=oque, larg=larg, alto=alto)
def ponto(x, z, oque): marca("ponto", (x, z, 0), tipo="ponto", oque=oque)
def assento(x, z, h, giro=0.0): marca("assento", (x, z, 0), tipo="assento", giro=giro, alto=h - 0.46)
def deitado(o, rx=math.pi / 2, rz=0.0): o.rotation_euler = Euler((rx, 0, rz)); return o
def parede2(larg, alto, cima, baixo, friso, faixa=1.0, extra=None, teto=None):
    def f():
        grade(larg, alto - faixa, (0, 0, faixa), cima); grade(larg, faixa, (0, 0, 0), baixo)
        cx(larg, 0.07, 0.15, (0, 0.03, 0), friso, 0.02, segs=2); cx(larg, 0.1, 0.09, (0, 0.05, faixa - 0.03), friso, 0.03, segs=2); cx(larg, 0.2, 0.22, (0, 0.08, alto - 0.22), teto or friso, 0.05, segs=3)
        if extra: extra()
    return f
def quatro(W, D, fn, fs, fo, fl, piso, **mais):
    return dict(piso=piso, n=lambda: grupo(fn, (0, -D / 2, 0)), s=lambda: grupo(fs, (0, D / 2, 0), math.pi), o=lambda: grupo(fo, (-W / 2, 0, 0), math.pi / 2), l=lambda: grupo(fl, (W / 2, 0, 0), -math.pi / 2), **mais)
def cadeirinha(cor, encosto=0.95, h=0.48):
    """A chair whose sitter looks to +z."""
    cx(0.5, 0.48, 0.08, (0, 0, h - 0.08), cor, 0.03, segs=3); cx(0.5, 0.07, encosto - h, (0, -0.23, h), cor, 0.03, segs=3)
    for a in (-0.2, 0.2):
        for b in (-0.19, 0.19): cx(0.05, 0.05, h - 0.06, (a, b, 0), "madeira2", 0.012, segs=1)
def arandela(x, y=2.5, cor="#ffb36b"):
    cx(0.14, 0.1, 0.3, (x, 0.06, y - 0.2), "dourado", 0.04, segs=3); torno(curva([(0.05, 0), (0.15, 0.1), (0.19, 0.26), (0.17, 0.27), (0, 0.06)], 3), (x, 0.2, y), "lampada", 20); luz(x, 0.5, y + 0.2, cor, 2.6)
def tapete_(w, d, x, z, cor, cor2): cx(w, d, 0.014, (x, z, 0), cor, 0.005, segs=1); cx(w - 0.24, d - 0.24, 0.018, (x, z, 0), cor2, 0.005, segs=1); cx(w - 0.4, d - 0.4, 0.022, (x, z, 0), cor, 0.005, segs=1)
def relogio_(x, y, r=0.3):
    deitado(cil(r, 0.07, (x, 0, y), "madeira2", base=False, verts=36, bevel=0.02)); deitado(cil(r * 0.86, 0.09, (x, 0, y), "branco|nada", base=False, verts=36, bevel=0.01))
    fio([(x, 0.1, y), (x + r * 0.42, 0.1, y + r * 0.2)], 0.018, "navy"); fio([(x, 0.1, y), (x - 0.02, 0.1, y + r * 0.66)], 0.014, "navy"); bola(0.03, (x, 0.1, y), "coral|nada", segs=10)

# ---------------------------------------------------------------- the court
JW, JD, JH = 12.0, 10.4, 5.0
def balanca(k=1.0):
    torno(curva([(0.34, 0), (0.3, 0.06), (0.07, 0.14), (0.05, 0.3), (0.05, 1.2), (0.0, 1.32)], 4), (0, 0, 0), "dourado", 24); bola(0.08, (0, 0, 1.36), "dourado", segs=14)
    fio([(-0.62, 0, 1.06), (-0.3, 0, 1.2), (0, 0, 1.16), (0.3, 0, 1.2), (0.62, 0, 1.06)], 0.032, "dourado", 10)
    for s in (-1, 1):
        for a in (0.4, 2.5, 4.6): fio([(s * 0.62, 0, 1.06), (s * 0.62 + math.sin(a) * 0.22, math.cos(a) * 0.22, 0.58)], 0.008, "dourado", 5)
        torno(curva([(0.25, 0.12), (0.22, 0.04), (0.1, 0), (0, 0)], 3), (s * 0.62, 0, 0.48), "dourado", 24)
def bancada_juiz():
    """The judge's: on a platform with two steps, the back of the chair taller than anyone."""
    z0 = -JD / 2
    cx(7.0, 2.5, 0.36, (0, z0 + 1.25, 0), "nogueira", 0.04, segs=2); piso_alto(0, z0 + 1.25, 7.0, 2.5, 0.36)
    for s in (-1, 1): cx(1.0, 0.44, 0.18, (s * 2.7, z0 + 2.72, 0), "nogueira2", 0.03, segs=2); piso_alto(s * 2.7, z0 + 2.68, 1.0, 0.54, 0.18)
    cx(3.5, 0.72, 1.06, (0, z0 + 1.95, 0.36), "nogueira", 0.05, segs=3); cx(3.8, 0.92, 0.1, (0, z0 + 1.95, 1.42), "nogueira2", 0.035, segs=3); solido(0, z0 + 1.95, 3.7, 0.8)
    for i in range(3): cx(0.9, 0.05, 0.7, (-1.1 + i * 1.1, z0 + 2.32, 0.52), "nogueira2", 0.03, segs=2); cx(0.7, 0.06, 0.5, (-1.1 + i * 1.1, z0 + 2.335, 0.62), "nogueira", 0.02, segs=2)
    grupo(balanca, (0, z0 + 2.37, 0.66), 0, 0.3)
    def trono():
        cx(0.78, 0.66, 0.12, (0, 0, 0.36), "coral|nada", 0.05, segs=4); cx(0.86, 0.14, 1.5, (0, -0.36, 0.1), "nogueira2", 0.05, segs=3); cx(0.66, 0.1, 1.02, (0, -0.28, 0.5), "coral|nada", 0.05, segs=4); bola(0.1, (0, -0.36, 1.68), "dourado", segs=14)
        for s in (-1, 1): cx(0.1, 0.62, 0.66, (s * 0.44, -0.02, 0), "nogueira2", 0.03, segs=2); bola(0.065, (s * 0.38, -0.36, 1.6), "dourado", segs=12)
    grupo(trono, (0, z0 + 0.95, 0.36)); assento(0, z0 + 0.98, 0.84)
    # the gavel on its block, a book, a lamp
    cil(0.16, 0.05, (0.85, z0 + 2.0, 1.52), "nogueira2", bevel=0.015, verts=28); o = cil(0.075, 0.24, (0.85, z0 + 2.0, 1.645), "madeira", bevel=0.02, base=False, verts=20); o.rotation_euler = Euler((0, math.pi / 2, 0.3)); fio([(0.85, z0 + 2.0, 1.645), (1.18, z0 + 1.9, 1.62)], 0.022, "madeira2")
    livro(-0.9, z0 + 1.9, 1.52, 0.07, 0.42, 0.3, "coral", 1.0); cx(0.34, 0.26, 0.02, (-0.35, z0 + 1.95, 1.52), "papel", 0.005, segs=1); cx(0.34, 0.26, 0.02, (0.0, z0 + 1.95, 1.52), "papel", 0.005, segs=1); ponto(0.85, z0 + 3.0, "martelo"); luz(0, z0 + 1.9, 2.3, "#ffcf86", 3.2)
def tribuna(titulo, cor):
    """One side's table: two chairs behind, the name on its front."""
    cx(2.1, 0.7, 0.07, (0, 0, 0.74), "nogueira2", 0.025, segs=3); cx(1.95, 0.5, 0.74, (0, 0.05, 0), "nogueira", 0.03, segs=2); cx(1.5, 0.04, 0.3, (0, 0.32, 0.3), cor, 0.04, segs=3); letreiro(titulo, 0.17, (0, 0.35, 0.45), "lampada", 0.02)
    for s in (-1, 1): grupo(lambda: cadeirinha(cor), (s * 0.5, -0.72, 0)); assento(s * 0.5, -0.7, 0.48); cx(0.24, 0.32, 0.02, (s * 0.5, 0, 0.81), "papel", 0.004, rot=s * 0.1, segs=1)
    solido(0, 0, 2.1, 0.75)
def banco_igreja(w):
    cx(w, 0.46, 0.08, (0, 0, 0.4), "nogueira", 0.03, segs=3); cx(w, 0.08, 0.62, (0, -0.25, 0.4), "nogueira", 0.03, segs=3); cx(w, 0.12, 0.07, (0, -0.25, 1.0), "nogueira2", 0.03, segs=3)
    for s in (-1, 1): cx(0.1, 0.58, 0.78, (s * (w / 2 - 0.05), -0.03, 0), "nogueira2", 0.03, segs=3)
    n = round(w / 0.86)
    for i in range(n): assento((i + 0.5) * w / n - w / 2, 0.02, 0.48)
    solido(0, -0.16, w, 0.42)
def piso_tribunal():
    grade(JW, JD, (0, 0, 0), "madeira|tabua", "y"); tapete_(1.7, 6.4, 0, 1.9, "coral", "dourado")
    bancada_juiz()
    grupo(lambda: tribuna("DEFESA", "telha2|nada"), (-3.0, -0.35, 0), math.pi); grupo(lambda: tribuna("PROMOTORIA", "coral|nada"), (3.0, -0.35, 0), math.pi)
    # where the accused stands: a round rail, open behind
    for i in range(13):
        a = math.pi + (i - 6) * 0.3; x, z = math.sin(a) * 0.72, -1.0 + math.cos(a) * 0.72; torno(curva([(0.05, 0), (0.03, 0.2), (0.045, 0.5), (0.03, 0.9)], 3), (x, z, 0), "nogueira2", 10)
        if i % 2 == 0: solido(x, z, 0.2, 0.2)
    fio([(math.sin(math.pi + (i - 12) * 0.15) * 0.72, -1.0 + math.cos(math.pi + (i - 12) * 0.15) * 0.72, 0.94) for i in range(25)], 0.055, "nogueira", 10); cil(0.66, 0.02, (0, -1.0, 0), "coral|nada", bevel=0.005, verts=40)
    for z in (2.0, 3.35):
        for s in (-1, 1): grupo(lambda: banco_igreja(3.44), (s * 3.1, z, 0), math.pi)
    # the rail between the court and the public
    for s in (-1, 1):
        cx(4.3, 0.1, 0.1, (s * 3.35, 1.1, 0.8), "nogueira2", 0.035, segs=3); solido(s * 3.35, 1.1, 4.3, 0.2)
        for i in range(12): torno(curva([(0.045, 0), (0.03, 0.15), (0.05, 0.42), (0.03, 0.8)], 3), (s * (1.35 + i * 0.37), 1.1, 0), "nogueira", 10)
def tribunal():
    def n():
        cx(2.5, 0.08, 2.5, (0, 0.05, 1.9), "navy|nada", 0.08, segs=3); cx(2.25, 0.1, 2.25, (0, 0.05, 2.02), "telha2|nada", 0.06, segs=3); grupo(balanca, (0, 0.2, 2.3), 0, 1.2); luz(0, 1.0, 3.3, "#ffe0a0", 3.4)
        for x in (-5.0, -2.1, 2.1, 5.0):
            cx(0.5, 0.2, JH - 0.5, (x, 0.1, 0), "creme", 0.05, segs=3); cx(0.66, 0.3, 0.2, (x, 0.13, JH - 0.62), "dourado", 0.05, segs=3)
            for k in (-0.13, 0, 0.13): cx(0.05, 0.03, JH - 1.9, (x + k, 0.21, 0.9), "creme2|nada", 0.015, segs=1)
        for x in (-3.55, 3.55): grupo(janelao, (x, 0, 0.2)); arandela(x - 1.0, 2.2) if False else None
    p = lambda w, extra=None: parede2(w, JH, "telha2", "nogueira", "nogueira2", 1.5, extra, "creme")
    return quatro(JW, JD, p(JW, n), p(JW, lambda: (porta_dupla(0, "nogueira2", h=2.5), arandela(-2.2), arandela(2.2))), p(JD, lambda: [arandela(x) for x in (-3.2, 0, 3.2)]), p(JD, lambda: [arandela(x) for x in (-3.2, 0, 3.2)]), piso_tribunal)

# ---------------------------------------------------------------- the school
EW, ED, EH = 11.4, 9.4, 4.1
def carteira(cor):
    """A pupil's desk, whoever sits at it looking to -z."""
    cx(0.86, 0.5, 0.05, (0, -0.42, 0.7), "madeira", 0.02, segs=3); cx(0.74, 0.4, 0.12, (0, -0.42, 0.57), cor, 0.03, segs=2)
    for s in (-1, 1): fio([(s * 0.36, -0.24, 0), (s * 0.36, -0.24, 0.62)], 0.022, "navy"); fio([(s * 0.36, -0.6, 0), (s * 0.36, -0.6, 0.62)], 0.022, "navy")
    grupo(lambda: cadeirinha(cor, 0.9), (0, 0.24, 0), math.pi); assento(0, 0.22, 0.48, math.pi); solido(0, -0.42, 0.84, 0.44)
def piso_escola():
    grade(EW, ED, (0, 0, 0), "madeira|tabua", "y"); z0 = -ED / 2
    Q = random.Random(8); cores = ["coral", "dourado", "menta2", "ceu", "rosa2", "lilas2"]
    for j in range(3):
        for i in range(4):
            x, z = (-3.45, -1.45, 1.45, 3.45)[i], -0.75 + j * 1.5; c = cores[(i + j * 3) % 6] + "|nada"; grupo(lambda: carteira(c), (x, z, 0))
            if Q.random() < 0.7: livro(x + Q.uniform(-.15, .15), z - 0.42, 0.75, 0.05, 0.26, 0.2, Q.choice(cores), 1.0)
            if Q.random() < 0.4: bola(0.055, (x + 0.3, z - 0.5, 0.8), "coral|nada", segs=12)
    # the teacher's corner
    cx(1.7, 0.7, 0.07, (3.2, z0 + 1.35, 0.75), "nogueira2", 0.025, segs=3); cx(1.55, 0.55, 0.75, (3.2, z0 + 1.35, 0), "madeira", 0.03, segs=2); solido(3.2, z0 + 1.35, 1.7, 0.7); grupo(lambda: cadeirinha("telha2|nada", 1.1), (3.2, z0 + 0.62, 0)); assento(3.2, z0 + 0.64, 0.48)
    bola(0.07, (2.7, z0 + 1.35, 0.89), "coral|nada", (1, 1, 0.95), 16); fio([(2.7, z0 + 1.35, 0.95), (2.72, z0 + 1.35, 1.0)], 0.008, "madeira2"); livros(3.35, 3.85, z0 + 1.35, 0.82, 3, 0.24, 0.17)
    torno(curva([(0.13, 0), (0.1, 0.03), (0.02, 0.05), (0.02, 0.12)], 3), (3.1, z0 + 1.35, 0.82), "dourado", 18); bola(0.13, (3.1, z0 + 1.35, 1.07), "ceu|nada", segs=22)
    for a, b, c in ((0.3, 0.2, 0.05), (1.9, -0.3, 0.06), (3.6, 0.4, 0.05), (5.0, 0, 0.055)): bola(c, (3.1 + math.sin(a) * 0.105, z0 + 1.35 + math.cos(a) * 0.105, 1.07 + b * 0.13), "folha2|nada", segs=8)
    # lockers and a shelf at the back, a plant
    for i in range(5): x = -5.0 + i * 0.62; cx(0.58, 0.5, 0.95, (x, ED / 2 - 0.32, 0), cores[i] + "|nada", 0.03, segs=2); [cx(0.3, 0.02, 0.025, (x, ED / 2 - 0.58, 0.68 + k * 0.08), "navy|nada", 0.006, segs=1) for k in range(3)]; bola(0.03, (x - 0.19, ED / 2 - 0.59, 0.45), "branco", segs=8)
    solido(-3.76, ED / 2 - 0.3, 3.2, 0.6)
    cx(2.4, 0.42, 0.95, (3.8, ED / 2 - 0.3, 0), "madeira", 0.03, segs=2); cx(2.2, 0.03, 0.36, (3.8, ED / 2 - 0.5, 0.52), "nogueira2", 0.01, segs=1); cx(2.2, 0.03, 0.36, (3.8, ED / 2 - 0.5, 0.1), "nogueira2", 0.01, segs=1); livros(2.8, 4.8, ED / 2 - 0.42, 0.55, 5, 0.26, 0.16); livros(2.8, 4.8, ED / 2 - 0.42, 0.13, 9, 0.28, 0.16); solido(3.8, ED / 2 - 0.3, 2.4, 0.5)
    vaso(-5.15, z0 + 0.6, 0, 0.24, 0.36, "coral"); planta_folha(-5.15, z0 + 0.6, 0.34, 11, 0.3, "folha2", 4, 0.8, 0.2); solido(-5.15, z0 + 0.6, 0.5, 0.5)
    for x in (-2.5, 2.5): pendente(x, 0.6, 2.95, "menta2")
def escola():
    def n():
        cx(5.6, 0.1, 2.15, (-0.4, 0.05, 1.05), "nogueira2", 0.05, segs=3); visor(-0.4, 0.115, 2.13, "lousa", 5.3, 1.86); cx(5.3, 0.16, 0.05, (-0.4, 0.14, 1.06), "nogueira2", 0.015, segs=2)
        for i, c in enumerate(("branco", "flor", "rosa2")): cx(0.12, 0.03, 0.03, (-1.0 + i * 0.3, 0.17, 1.11), c + "|nada", 0.01, segs=1)
        cx(0.26, 0.09, 0.07, (1.3, 0.16, 1.11), "madeira2", 0.02, segs=2); relogio_(3.6, 2.9, 0.32); ponto(-0.4, 1.25, "licao"); luz(-0.4, 1.1, 2.9, "#fff0c8", 4.2)
        def sino_(): torno(curva([(0.0, 0.26), (0.08, 0.25), (0.11, 0.12), (0.17, 0.02), (0.16, 0), (0, 0.02)], 3), (0, 0, 0), "dourado", 20); bola(0.035, (0, 0, -0.01), "navy", segs=8)
        fio([(4.7, 0.02, 3.2), (4.7, 0.3, 3.24)], 0.025, "navy"); grupo(sino_, (4.7, 0.3, 2.94))
    def l():
        cx(2.9, 0.06, 1.7, (-1.2, 0.03, 1.55), "madeira2", 0.03, segs=2); visor(-1.2, 0.075, 2.4, "mapa", 2.75, 1.56)
        for i, c in enumerate(("coral", "dourado", "menta", "ceu", "rosa", "lilas")): cx(0.34, 0.03, 0.44, (1.2 + (i % 3) * 0.5, 0.03, 1.6 + (i // 3) * 0.62), c + "|nada", 0.01, rot=0, segs=1); cx(0.24, 0.04, 0.04, (1.2 + (i % 3) * 0.5, 0.03, 1.72 + (i // 3) * 0.62), "branco|nada", 0.008, segs=1); grupo([i_coracao, i_bola, i_taca][i % 3], (1.2 + (i % 3) * 0.5, 0.05, 1.87 + (i // 3) * 0.62 - (0.05 if i % 3 == 2 else 0)), 0, 0.22)
    p = lambda w, extra=None: parede2(w, EH, "manteiga", "verde", "branco", 1.05, extra)
    return quatro(EW, ED, p(EW, n), p(EW, lambda: porta_dupla(0, "coral")), p(ED, so_janela(-2.9, 0, 2.9)), p(ED, l), piso_escola)

# ---------------------------------------------------------------- the theatre
TW, TD, TH = 13.0, 12.4, 5.8
def cortina(w, h, cor="coral", n=9):
    vs, fs = [], []; m = n * 10
    for j in range(2):
        for i in range(m + 1): t = i / m; vs.append((t * w, math.sin(t * n * TAU) * (0.1 if j else 0.13) + 0.02 * math.sin(t * 31), j * h))
    for i in range(m): fs.append((i, i + 1, m + 2 + i, m + 1 + i))
    o = malha("cortina", vs, fs, M(cor + "|nada")); o["aberto"] = 1; s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = 0.03; aplicar(o); suave(o); return o
def poltrona_teatro():
    cx(0.72, 0.58, 0.16, (0, 0, 0.33), "coral|nada", 0.06, segs=4); cx(0.72, 0.15, 0.78, (0, -0.33, 0.3), "coral|nada", 0.07, segs=4); cx(0.5, 0.06, 0.1, (0, -0.34, 1.06), "dourado", 0.04, segs=3)
    for s in (-1, 1): cx(0.1, 0.6, 0.62, (s * 0.42, -0.06, 0), "vinho2", 0.04, segs=3)
def piso_teatro():
    grade(TW, TD, (0, 0, 0), "vinho2", "y"); z0 = -TD / 2; cx(1.4, 7.2, 0.014, (0, 2.5, 0), "coral|nada", 0.004, segs=1)
    # the stage: boards, a round front, its steps
    cx(9.2, 3.9, 0.54, (0, z0 + 1.95, 0), "madeira|tabua", 0.04, segs=2); cx(9.4, 0.12, 0.6, (0, z0 + 3.92, -0.02), "nogueira2", 0.04, segs=2); piso_alto(0, z0 + 1.95, 9.2, 3.9, 0.54)
    for s in (-1, 1):
        for k in range(2): cx(1.2, 0.42, 0.36 - k * 0.18, (s * 3.7, z0 + 4.16 + k * 0.4, 0), "nogueira2", 0.03, segs=2); piso_alto(s * 3.7, z0 + 4.1 + k * 0.4, 1.2, 0.62, 0.36 - k * 0.18)
    for i in range(9): x = -2.6 + i * 0.65; torno(curva([(0.13, 0), (0.15, 0.08), (0.05, 0.16)], 3), (x, z0 + 3.95, 0.56), "dourado", 14, achatar=0.8); bola(0.07, (x, z0 + 3.86, 0.64), "lampada", segs=10)
    solido(0, z0 + 4.0, 5.9, 0.25); luz(0, z0 + 4.2, 1.6, "#ffd58a", 5.4); luz(-4.2, z0 + 4.4, 2.0, "#ffb98a", 3.6); luz(4.2, z0 + 4.4, 2.0, "#ffb98a", 3.6); luz(0, z0 + 1.6, 2.6, "#ffe9c0", 3.6)
    fio([(0.9, z0 + 2.9, 0.56), (0.9, z0 + 2.9, 1.7)], 0.02, "navy"); cil(0.16, 0.03, (0.9, z0 + 2.9, 0.54), "navy", bevel=0.01); bola(0.065, (0.9, z0 + 2.9, 1.78), "dourado", (1, 1.3, 1), 14) # the microphone
    cil(0.24, 0.07, (-1.5, z0 + 1.7, 1.0), "madeira", bevel=0.02); [fio([(-1.5 + math.sin(a) * 0.2, z0 + 1.7 + math.cos(a) * 0.2, 0.54), (-1.5 + math.sin(a) * 0.14, z0 + 1.7 + math.cos(a) * 0.14, 1.0)], 0.02, "nogueira2") for a in (0.5, 2.1, 3.7, 5.2)] # a comic's stool
    ponto(0, z0 + 2.4, "palco")
    for j in range(4):
        for i in range(6): x = (-4.9, -3.6, -2.3, 2.3, 3.6, 4.9)[i] * (0.86 if False else 1); z = 0.0 + j * 1.42; grupo(poltrona_teatro, (x, z, 0), math.pi); assento(x, z - 0.03, 0.49, math.pi); solido(x, z + 0.25, 0.9, 0.36)
def boca_de_cena():
    """The proscenium: two pillars, the arch and its own drapes, in front of the stage."""
    for s in (-1, 1):
        cx(0.9, 0.5, 4.7, (s * 4.75, 0, 0), "creme", 0.08, segs=3); cx(0.5, 0.56, 3.9, (s * 4.75, 0, 0.5), "rosa2|nada", 0.05, segs=3); cx(1.1, 0.66, 0.3, (s * 4.75, 0, 0), "dourado", 0.07, segs=3); cx(1.1, 0.66, 0.26, (s * 4.75, 0, 4.5), "dourado", 0.07, segs=3)
        for k in range(5): bola(0.085, (s * 4.75, 0.3, 0.95 + k * 0.78), "lampada", segs=12)
        cx(1.3, 0.4, TH, (s * 5.85, -0.05, 0), "vinho", 0.03, segs=2)
    cx(10.4, 0.56, 0.95, (0, 0, 4.7), "creme", 0.1, segs=3); cx(9.6, 0.62, 0.55, (0, 0, 4.9), "navy|nada", 0.06, segs=3); letreiro("PALCO DA FOFOCA", 0.42, (0, 0.33, 5.18), "lampada", 0.05)
    for i in range(7): x = -3.6 + i * 1.2; torno(curva([(0.0, -0.62), (0.34, -0.5), (0.6, -0.1), (0.62, 0)], 4), (x, 0.06, 4.72), "coral|nada", 20, achatar=0.35); fio([(x + 0.6 * math.cos(math.pi * k / 10), 0.24, 4.7 - 0.6 * math.sin(math.pi * k / 10)) for k in range(11)], 0.03, "dourado", 8)
def teatro_():
    z0 = -TD / 2; p = lambda w, extra=None: parede2(w, TH, "vinho", "vinho2", "dourado", 1.1, extra)
    def n(): Q = random.Random(12); grade(9.0, 4.6, (0, 0.06, 0.5), "noite2|nada"); [grupo(lambda: F_estrela(0.06 + Q.random() * 0.11), (-4.0 + (i % 8) * 1.14 + Q.uniform(-.4, .4), 0.1, 1.9 + (i // 8) * 0.95 + Q.uniform(-.35, .35))) for i in range(24)]; bola(0.55, (2.6, 0.12, 3.9), "lampada", (1, 1, 0.2), 26)
    def F_estrela(k): o = contorno_plano("e", [(math.sin(TAU * i / 10) * (k if i % 2 == 0 else k * 0.45), math.cos(TAU * i / 10) * (k if i % 2 == 0 else k * 0.45)) for i in range(10)][::-1], 0.03, (0, 0, 0), M("lampada")); suave(o, False); deitado(o)
    lado = lambda: [arandela(x, 2.6) for x in (-1.6, 1.0, 3.6)]
    def camarote():
        for x in (-0.3, 2.4): cx(2.1, 0.5, 0.8, (x, 0.28, 3.25), "creme", 0.12, segs=4); cx(1.9, 0.56, 0.2, (x, 0.28, 3.5), "dourado", 0.05, segs=3); cx(2.2, 0.62, 0.1, (x, 0.28, 4.02), "coral|nada", 0.045, segs=3); cx(1.7, 0.04, 1.2, (x, 0.04, 4.1), "navy|nada", 0.1, segs=3)
    return quatro(TW, TD, p(TW, n), p(TW, lambda: (porta_dupla(0, "coral", h=2.5), arandela(-2.4), arandela(2.4))), p(TD, lambda: (lado(), grupo(camarote, (-2.0, 0, 0)))), p(TD, lambda: (lado(), grupo(camarote, (0, 0, 0)))), piso_teatro,
        boca=lambda: grupo(boca_de_cena, (0, z0 + 3.55, 0)), cortinaE=lambda: grupo(lambda: cortina(4.35, 4.2), (-4.35, z0 + 3.2, 0.55)), cortinaD=lambda: grupo(lambda: cortina(4.35, 4.2), (4.35, z0 + 3.2, 0.55), math.pi))

# ---------------------------------------------------------------- the podcast's studio
SW, SD, SH = 11.0, 9.0, 4.1
def microfone():
    """A microphone on its arm, over a table's edge."""
    cil(0.05, 0.06, (0, 0, 0), "navy", bevel=0.01); fio([(0, 0, 0.04), (0.08, -0.12, 0.42), (0.0, -0.05, 0.62), (0, 0.16, 0.5)], 0.016, "navy", 8); o = cil(0.055, 0.17, (0, 0.24, 0.47), "escuro|nada", bevel=0.02, base=False, verts=18); deitado(o); bola(0.06, (0, 0.33, 0.47), "cinza", segs=14); torno([(0.058, 0), (0.058, 0.02)], (0, 0.2, 0.47), "coral|nada", 16)
def piso_estudio():
    grade(SW, SD, (0, 0, 0), "madeira|tabua", "y"); cil(3.0, 0.014, (0, -0.75, 0), "feltro", bevel=0.004, verts=64); cil(2.8, 0.018, (0, -0.75, 0), "telha2|nada", bevel=0.004, verts=64)
    # the arc of the table, opened to the camera
    def arco(r0, r1, h, y, cor):
        n = 36; A = lambda i: math.pi + (i / n - 0.5) * 3.5; pts = [(math.sin(A(i)) * r1, math.cos(A(i)) * r1) for i in range(n + 1)] + [(math.sin(A(i)) * r0, math.cos(A(i)) * r0) for i in range(n, -1, -1)]; m = len(pts)
        o = malha("arco", [(x, z - 0.1, y) for x, z in pts] + [(x, z - 0.1, y + h) for x, z in pts], [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)] + [(m + i, m + i + 1, 2 * m - 2 - i, 2 * m - 1 - i) for i in range(n)] + [(i + 1, i, m - 1 - i, m - 2 - i) for i in range(n)], M(cor)); suave(o, False)
        import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); v = o.modifiers.new("b", "BEVEL"); v.width = 0.02; v.segments = 2; v.limit_method = "ANGLE"; aplicar(o)
    arco(0.95, 1.65, 0.07, 0.72, "madeira"); arco(1.02, 1.16, 0.72, 0, "navy|nada"); arco(1.0, 1.03, 0.05, 0.62, "magia2")
    for i in range(5):
        a = math.pi + (i - 2) * 0.72; x, z = math.sin(a), math.cos(a)
        grupo(microfone, (x * 1.5 + z * 0.24, -0.1 + z * 1.5 - x * 0.24, 0.79), a + math.pi + 0.0) if False else grupo(microfone, (x * 1.18 + z * 0.3, -0.1 + z * 1.18 - x * 0.3, 0.79), a)
        torno(curva([(0.05, 0), (0.055, 0.02), (0.055, 0.11), (0.045, 0.11), (0.042, 0.02), (0, 0.02)], 2), (x * 1.34 - z * 0.24, -0.1 + z * 1.34 + x * 0.24, 0.79), ("coral", "dourado", "menta2", "rosa2", "ceu")[i] + "|nada", 16)
        def giratoria():
            cx(0.6, 0.56, 0.12, (0, 0, 0.38), ("coral", "dourado", "menta2", "rosa2", "ceu")[i] + "|nada", 0.05, segs=4); cx(0.56, 0.11, 0.62, (0, -0.3, 0.46), ("coral", "dourado", "menta2", "rosa2", "ceu")[i] + "|nada", 0.05, segs=4); cil(0.035, 0.32, (0, 0, 0.08), "cinza"); [fio([(0, 0, 0.09), (math.sin(TAU * k / 5) * 0.27, math.cos(TAU * k / 5) * 0.27, 0.04)], 0.025, "navy") for k in range(5)]
        grupo(giratoria, (x * 2.12, -0.1 + z * 2.12, 0), a + math.pi); marca("assento", (x * 2.1, -0.1 + z * 2.1, 0), tipo="assento", giro=a + math.pi, alto=0.03)
    for i in range(11): a = math.pi + (i - 5) * 0.34; solido(math.sin(a) * 1.3, -0.1 + math.cos(a) * 1.3, 0.55, 0.55)
    def camera_():
        for k in range(3): a = TAU * k / 3; fio([(0, 0, 1.15), (math.sin(a) * 0.4, math.cos(a) * 0.4, 0)], 0.022, "navy")
        cx(0.26, 0.42, 0.26, (0, 0, 1.18), "navy|nada", 0.04, segs=3); deitado(cil(0.1, 0.2, (0, 0.28, 1.31), "escuro|nada", base=False, verts=22)); deitado(cil(0.075, 0.02, (0, 0.385, 1.31), "magia2", base=False, verts=22)); bola(0.025, (0.09, 0.2, 1.46), "luz1", segs=8); solido(0, 0, 0.5, 0.5)
    for x, z, a in ((-2.9, 2.2, 2.35), (2.9, 2.2, -2.35)): grupo(camera_, (x, z, 0), a)
    def luzona(): fio([(0, 0, 0), (0, 0, 2.3)], 0.025, "navy"); cil(0.24, 0.03, (0, 0, 0), "navy", bevel=0.01); deitado(torno([(0.26, 0), (0.26, 0.05), (0.36, 0.05), (0.36, 0)], (0, 0.05, 2.3), "lampada", 36)); luz(0, 0.6, 2.1, "#fff0d8", 3.0); solido(0, 0, 0.4, 0.4)
    for x, z, a in ((-4.2, 0.6, 1.9), (4.2, 0.6, -1.9)): grupo(luzona, (x, z, 0), a)
    grupo(sofa, (-4.0, SD / 2 - 0.75, 0), math.pi) if False else None
    for x, c in ((-4.5, "rosa2"), (-3.5, "dourado"), (3.5, "menta2"), (4.5, "coral")): grupo(lambda: torno(curva([(0.3, 0), (0.42, 0.06), (0.45, 0.2), (0.4, 0.36), (0.2, 0.43), (0.0, 0.42)]), (0, 0, 0), c + "|nada", 28), (x, 3.6, 0)); marca("assento", (x, 3.6, 0), tipo="assento", giro=math.pi, alto=0.06); solido(x, 3.6, 0.5, 0.5)
def estudio_():
    def hexas(larg, y0, y1, pula):
        r = 0.36; i = 0
        for j in range(20):
            y = y0 + j * r * 1.52
            if y > y1: break
            for k in range(40):
                x = -larg / 2 + 0.42 + k * r * 1.76 + (j % 2) * r * 0.88; i += 1
                if x > larg / 2 - 0.4: break
                if pula(x, y): continue
                o = cil(r * 0.95, 0.06 + (i * 7 % 5) * 0.022, (x, 0.04, y), ("roxo", "feltro", "roxo2", "noite", "lilas2|nada")[(i * 5 + j) % 5].replace("roxo2", "roxo2"), base=False, verts=6, bevel=0.02); deitado(o)
    def n():
        hexas(SW, 1.25, 3.5, lambda x, y: abs(x) < 1.75 and y > 1.9); cx(3.1, 0.1, 1.35, (0, 0.06, 2.1), "navy|nada", 0.06, segs=3); visor(0, 0.12, 2.775, "podcast", 2.9, 1.2); luz(0, 0.9, 2.4, "#9cb8ff", 3.4); ponto(0, 1.1, "noar")
    def no_ar(): cx(1.5, 0.16, 0.56, (0, 0.06, 2.9), "navy|nada", 0.06, segs=3); visor(0, 0.15, 3.18, "noar", 1.36, 0.44)
    p = lambda w, extra=None: parede2(w, SH, "roxo", "noite", "navy|nada", 1.0, extra)
    return quatro(SW, SD, p(SW, n), p(SW, lambda: (porta_dupla(0, "coral"), no_ar())), p(SD, lambda: hexas(SD, 1.3, 3.4, lambda x, y: False)), p(SD, lambda: hexas(SD, 1.3, 3.4, lambda x, y: False)), piso_estudio)

# ---------------------------------------------------------------- the analysis room
NW, ND, NH = 11.4, 9.6, 4.4
def piso_analise():
    grade(NW, ND, (0, 0, 0), "noite", "y"); z0 = -ND / 2
    for i in range(6): cx(0.03, ND - 0.6, 0.012, (-4.75 + i * 1.9, 0, 0), "magia", 0.004, segs=1)
    for j in range(5): cx(NW - 0.6, 0.03, 0.012, (0, -3.8 + j * 1.9, 0), "magia", 0.004, segs=1)
    # the table with the pitch on it
    cil(1.35, 0.5, (0, -1.1, 0), "navy|nada", r2=1.1, bevel=0.05, verts=8); cil(1.55, 0.14, (0, -1.1, 0.62), "feltro", bevel=0.05, verts=8); cil(1.2, 0.14, (0, -1.1, 0.5), "magia2", bevel=0.01, verts=8); solido(0, -1.1, 2.7, 2.7); visor_h = marca("mesa", (0, -1.1, 0.79), tipo="mesa"); luz(0, -1.1, 1.5, "#8fb0ff", 3.4); ponto(0, 0.75, "mesa")
    for s in (-1, 1): # the analysts' desks
        def posto():
            cx(2.3, 0.8, 0.08, (0, 0, 0.72), "branco|nada", 0.03, segs=3); [cx(0.08, 0.66, 0.72, (k * 1.05, 0, 0), "feltro", 0.02, segs=2) for k in (-1, 1)]
            for k, a in ((-0.52, 0.16), (0.52, -0.16)):
                grupo(lambda: (cx(0.96, 0.05, 0.58, (0, 0, 0.16), "navy|nada", 0.025, segs=2), cx(0.08, 0.06, 0.18, (0, -0.02, 0), "navy|nada", 0.01, segs=1), visor(0, 0.032, 0.45, "raio", 0.88, 0.5)), (k, -0.18, 0.8), a)
            cx(0.5, 0.17, 0.03, (0, 0.2, 0.8), "navy|nada", 0.01, segs=1); solido(0, 0, 2.4, 0.8); grupo(cadeira_gamer, (0, 0.85, 0), math.pi); marca("assento", (0, 0.85, 0), tipo="assento", giro=math.pi, alto=0.06)
        grupo(posto, (s * (NW / 2 - 0.55), -0.9, 0), -s * math.pi / 2)
    for j, z in enumerate((1.75, 3.15)): # where the torcida sits
        for s in (-1, 1):
            cx(3.2, 0.72, 0.3, (s * 2.75, z, 0.14), "telha2|nada", 0.08, segs=4); cx(3.2, 0.2, 0.62, (s * 2.75, z + 0.32, 0.3), "telha2|nada", 0.08, segs=4); cx(3.3, 0.8, 0.14, (s * 2.75, z + 0.02, 0), "navy|nada", 0.03, segs=2)
            for k in range(3): assento(s * 2.75 + (k - 1) * 1.02, z - 0.06, 0.45, math.pi); cx(0.02, 0.5, 0.02, (s * 2.75 + (k - 0.5) * 1.02, z - 0.1, 0.43), "navy|nada", 0.005, segs=1) if k < 2 else None
            solido(s * 2.75, z + 0.2, 3.2, 0.5)
def analise_():
    def n():
        cx(7.0, 0.12, 2.9, (0, 0.06, 0.95), "navy|nada", 0.08, segs=3); visor(0, 0.13, 2.4, "jogada", 6.7, 2.62); cx(7.0, 0.1, 0.05, (0, 0.1, 0.88), "magia2", 0.015, segs=1); luz(0, 1.2, 2.2, "#9cc0ff", 5.0)
        for s in (-1, 1): cx(1.35, 0.1, 2.9, (s * 4.45, 0.05, 0.95), "navy|nada", 0.06, segs=3); visor(s * 4.45, 0.11, 2.4, "numeros", 1.2, 2.7)
    faixa = lambda w: (cx(w, 0.05, 0.05, (0, 0.06, 3.3), "magia2", 0.015, segs=1), [cx(0.9, 0.08, 1.5, (x, 0.04, 1.4), "feltro", 0.08, segs=4) for x in [(-w / 2 + 0.9 + i * 1.3) for i in range(int((w - 1) / 1.3))]])
    p = lambda w, extra=None: parede2(w, NH, "noite", "navy|nada", "feltro", 0.8, extra)
    return quatro(NW, ND, p(NW, n), p(NW, lambda: (porta_dupla(0, "telha2"), grupo(lambda: letreiro("ANÁLISE", 0.3, (0, 0, 0), "luz2", 0.04), (0, 0.06, 2.95)))), p(ND, lambda: faixa(ND)), p(ND, lambda: faixa(ND)), piso_analise)

# ---------------------------------------------------------------- the therapist's office
CW2, CD2, CH2 = 9.6, 8.2, 3.9
def diva():
    cx(2.1, 0.86, 0.22, (0, 0, 0.24), "verde2", 0.1, segs=5); cx(2.16, 0.9, 0.1, (0, 0, 0.16), "nogueira", 0.04, segs=3); o = cx(0.72, 0.84, 0.18, (-0.82, 0, 0.42), "verde2", 0.08, segs=5); o.rotation_euler = Euler((0, 0.5, 0))
    o = cil(0.14, 0.7, (-0.98, 0, 0.72), "areia|nada", bevel=0.05, base=False, verts=24); deitado(o)
    for x in (-0.9, 0.9):
        for z in (-0.34, 0.34): torno(curva([(0.05, 0), (0.03, 0.06), (0.06, 0.17)], 3), (x, z, 0), "nogueira2", 12)
    cx(0.6, 0.9, 0.03, (0.65, 0, 0.455), "rosa|nada", 0.012, segs=2); solido(0, 0, 2.1, 0.7); marca("assento", (0.15, 0.2, 0), tipo="assento", giro=0.0, alto=0.0)
def estante_alta(w):
    cx(w, 0.06, 2.7, (0, -0.16, 0), "nogueira2", 0.02, segs=2)
    for s in (-1, 1): cx(0.08, 0.4, 2.75, (s * (w / 2 - 0.04), 0, 0), "nogueira", 0.02, segs=2)
    for k in range(6): cx(w - 0.1, 0.38, 0.06, (0, 0, 0.06 + k * 0.52), "nogueira", 0.015, segs=2)
    for k in range(5):
        a, b = -w / 2 + 0.16, w / 2 - 0.16; m = a + (b - a) * (0.35 + (k * 0.37 % 0.4)); livros(a, m - 0.1, 0.0, 0.13 + k * 0.52, 20 + k, 0.34, 0.22)
        if k % 2: vaso(m + 0.16, 0, 0.12 + k * 0.52, 0.09, 0.14, "areia"); planta_folha(m + 0.16, 0, 0.25 + k * 0.52, 7, 0.1, "folha2", k, 0.22, 0.07); livros(m + 0.36, b, 0, 0.13 + k * 0.52, 40 + k, 0.32, 0.22)
        else: bola(0.1, (m + 0.12, 0, 0.22 + k * 0.52), "dourado", segs=16); livros(m + 0.3, b, 0, 0.13 + k * 0.52, 30 + k, 0.33, 0.22)
def piso_consultorio():
    grade(CW2, CD2, (0, 0, 0), "nogueira|tabua", "y"); z0 = -CD2 / 2
    cil(2.1, 0.016, (-0.2, -0.3, 0), "areia|nada", bevel=0.005, verts=64); cil(1.9, 0.02, (-0.2, -0.3, 0), "rosa|nada", bevel=0.005, verts=64); cil(1.7, 0.024, (-0.2, -0.3, 0), "areia|nada", bevel=0.005, verts=64)
    grupo(diva, (-0.6, -1.25, 0)); grupo(poltrona, (1.75, -0.7, 0), -1.0); marca("assento", (1.75, -0.7, 0), tipo="assento", giro=-1.0, alto=0.0); solido(1.75, -0.7, 0.8, 0.8)
    for x, a in ((-1.5, 2.75), (0.3, 3.5)): grupo(poltrona, (x, 1.15, 0), a); marca("assento", (x, 1.15, 0), tipo="assento", giro=a, alto=0.0); solido(x, 1.2, 0.8, 0.7)
    cil(0.32, 0.05, (1.95, -1.7, 0.5), "nogueira", bevel=0.02); torno(curva([(0.2, 0), (0.05, 0.05), (0.04, 0.5)], 3), (1.95, -1.7, 0), "nogueira2", 18); torno(curva([(0.05, 0), (0.06, 0.02), (0.065, 0.1), (0.055, 0.1), (0.04, 0.02), (0, 0.02)], 2), (1.88, -1.66, 0.55), "branco|nada", 16); livro(2.05, -1.78, 0.55, 0.04, 0.22, 0.16, "coral", 1.0); solido(1.95, -1.7, 0.6, 0.6)
    def pedestal(): torno(curva([(0.2, 0), (0.18, 0.03), (0.025, 0.06), (0.022, 1.5)], 3), (0, 0, 0), "dourado", 20); torno(curva([(0.16, 0.34), (0.3, 0.02), (0.29, 0), (0.15, 0.32)], 3), (0, 0, 1.42), "areia|nada", 28); bola(0.09, (0, 0, 1.55), "lampada", segs=14); luz(0, 0.1, 1.5, "#ffc98a", 3.4); solido(0, 0, 0.3, 0.3)
    grupo(pedestal, (2.75, -1.3, 0)); grupo(pedestal, (-3.9, 3.1, 0))
    for x, z, k in ((-4.2, z0 + 0.6, 1.0), (4.2, 3.4, 1.15), (-4.25, 0.9, 0.8)): vaso(x, z, 0, 0.26 * k, 0.4 * k, "areia"); planta_folha(x, z, 0.38 * k, 13, 0.34 * k, "folha2", int(x * 7), 0.95 * k, 0.22); solido(x, z, 0.5, 0.5)
    grupo(lambda: estante_alta(3.2), (2.9, z0 + 0.25, 0)); solido(2.9, z0 + 0.25, 3.2, 0.45)
def consultorio():
    def n(): cx(2.2, 0.08, 2.2, (-1.6, 0.05, 1.25), "nogueira2", 0.08, segs=3); visor(-1.6, 0.1, 2.35, "respira", 2.0, 2.0); ponto(-1.6, 1.3, "respirar"); luz(-1.6, 0.9, 2.2, "#ffd0a8", 2.6)
    def l(): relogio_(1.9, 2.5, 0.28); [(cx(0.72, 0.05, 0.56, (x, 0.03, 1.75), "dourado", 0.02, segs=2), cx(0.6, 0.06, 0.44, (x, 0.03, 1.81), c, 0.01, segs=1), cx(0.4, 0.065, 0.1, (x, 0.03, 1.95), "branco|nada", 0.03, segs=3)) for x, c in ((-2.6, "ceu|nada"), (-1.6, "rosa|nada"))]; grupo(janelao, (0.3, 0, 0))
    p = lambda w, extra=None: parede2(w, CH2, "salvia", "nogueira", "creme", 1.0, extra)
    return quatro(CW2, CD2, p(CW2, n), p(CW2, lambda: porta_dupla(0, "verde2")), p(CD2, so_janela(-1.9, 1.4)), p(CD2, l), piso_consultorio)
SALAS.update(tribunal=tribunal, escola=escola, teatro=teatro_, estudio=estudio_, analise=analise_, consultorio=consultorio)
