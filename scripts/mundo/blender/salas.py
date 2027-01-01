# Behind the square's doors: the cinema and the arcade, each wall apart (moveis.py builds them: `… -- <out.glb> cinema`).
# Marks the page reads: `solido` what can't be walked through, `assento` a seat, `maquina` something one plays, `tela`
# a screen, `sair` the door, `luz` a lamp.
from __main__ import * # moveis.py, which runs this (the party house has a moveis too)
CORES.update(vinho="#a33b62", vinho2="#7a2b52", carpete="#5b2a5e", carpete2="#74386f", roxo="#4b3a8c", roxo2="#372a6e", piso1="#6a59b8", piso2="#514397")
TEX_DE.update(vinho="reboco", vinho2="nada", carpete="nada", carpete2="nada", roxo="reboco", roxo2="nada", piso1="nada", piso2="nada")

def solido(x, z, larg, fundo): marca("solido", (x, z, 0), tipo="solido", larg=larg, fundo=fundo)
def luz(x, z, y, cor="#ffcf86", raio=3.0): marca("luz", (x, z, y), tipo="luz", cor=cor, raio=raio)
def porta_dupla(x, cor, w=2.3, h=2.3):
    for s in (-1, 1): porta(x + s * (w / 4 + 0.02), 0.0, w / 2, h, cor, "dourado")
    marca("sair", (x, 0.9, 0), tipo="sair")

# ---------------------------------------------------------------- the cinema
CW, CD, CH = 12.0, 11.0, 4.7
def parede_cinema(larg, extra=None, vigas=None):
    def f():
        grade(larg, CH - 1.1, (0, 0, 1.1), "vinho"); grade(larg, 1.1, (0, 0, 0), "navy|nada")
        cx(larg, 0.06, 0.16, (0, 0.03, 0), "dourado", 0.02, segs=2); cx(larg, 0.08, 0.1, (0, 0.03, 1.06), "dourado", 0.03, segs=2); cx(larg, 0.16, 0.2, (0, 0.06, CH - 0.2), "dourado", 0.05, segs=3)
        for x in (vigas or []): # a pillar with a fan of light over it
            cx(0.44, 0.16, CH - 0.2, (x, 0.07, 0), "vinho2", 0.05, segs=3)
            for s in (-1, 1): cx(0.05, 0.05, CH - 1.7, (x + s * 0.12, 0.16, 1.25), "dourado", 0.015, segs=2)
            torno(curva([(0.05, 0), (0.16, 0.12), (0.22, 0.3), (0.2, 0.32), (0.12, 0.16), (0, 0.1)], 3), (x, 0.24, 2.55), "dourado", 20, achatar=0.8)
            bola(0.13, (x, 0.24, 2.86), "lampada", (1, 0.8, 0.8), 14); luz(x, 0.55, 2.9, "#ffb36b", 2.7)
        if extra: extra()
    return f
def cortina(x0, x1, y0, y1, n, cor="coral2|nada", z=0.0, amp=0.09):
    """Cloth in folds, from side to side."""
    vs, fs, m = [], [], n * 8
    for j in range(7):
        t = j / 6; y = y0 + (y1 - y0) * t
        for i in range(m + 1): a = i / m; vs.append(tuple(P(x0 + (x1 - x0) * a, z + math.sin(a * n * TAU) * amp * (1.15 - 0.35 * t), y)))
    for j in range(6):
        for i in range(m): k = j * (m + 1) + i; fs.append((k, k + 1, k + m + 2, k + m + 1))
    me = bpy.data.meshes.new("cortina"); me.from_pydata(vs, [], fs); me.update(); o = objeto("cortina", me); suave(o); me.materials.append(M(cor)); o["aberto"] = 1
def palco_cinema():
    L, A = 6.6, 3.71; y = 0.62
    cx(CW - 1.0, 1.1, 0.34, (0, 0.55, 0), "madeira|tabua", 0.06, segs=3); cx(CW - 0.96, 0.05, 0.2, (0, 1.1, 0.06), "dourado", 0.02, segs=2); solido(0, 0.55, CW, 1.2)
    marca("tela", (0, 0.24, y + A / 2), tipo="cinema", larg=L, alto=A)
    for s in (-1, 1): cx(0.16, 0.14, A + 0.3, (s * (L / 2 + 0.07), 0.24, y - 0.15), "navy|nada", 0.04, segs=3)
    for yy in (y - 0.15, y + A): cx(L + 0.3, 0.14, 0.16, (0, 0.24, yy), "navy|nada", 0.04, segs=3)
    for s in (-1, 1):
        cortina(s * (L / 2 + 0.05), s * (CW / 2 - 0.15), 0.34, 4.5, 6, z=0.42); torno(curva([(0.62, 0), (0.66, 0.05), (0.62, 0.1)], 3), (s * (L / 2 + 1.2), 0.42, 1.9), "dourado", 24, achatar=0.3)
    for i in range(7): # the swags on top
        x = -CW / 2 + (i + 0.5) * CW / 7; vs, fs = [], []
        for j in range(7):
            for k in range(13):
                a = k / 12; t = j / 6; vs.append(tuple(P(x + (a - 0.5) * CW / 7 * 1.04, 0.52 + math.sin(t * 15) * 0.045 + math.sin(a * math.pi) * 0.08, 4.62 - t * (0.22 + 0.55 * math.sin(a * math.pi)))))
        for j in range(6):
            for k in range(12): q = j * 13 + k; fs.append((q, q + 1, q + 14, q + 13))
        me = bpy.data.meshes.new("sanefa"); me.from_pydata(vs, [], fs); me.update(); o = objeto("sanefa", me); suave(o); me.materials.append(M("coral2|nada")); o["aberto"] = 1
    for i in range(11): bola(0.07, (-4.5 + i * 0.9, 1.06, 0.4), "lampada", (1, 0.8, 0.8), 10)
    for x in (-3, 0, 3): luz(x, 1.5, 0.5, "#ffe0a0", 3.0)
    luz(0, 2.2, 2.4, "#a8c4ff", 5.0)
def cartaz(x, cor, icone, y=2.35):
    cx(1.05, 0.06, 1.5, (x, 0.03, y - 0.75), "dourado", 0.03, segs=2); cx(0.92, 0.07, 1.37, (x, 0.03, y - 0.685), cor + "|nada", 0.01, segs=1); grupo(icone, (x, 0.075, y))
    for i in range(5): bola(0.035, (x - 0.4 + i * 0.2, 0.07, y + 0.83), "lampada", segs=8)
def i_taca(): torno(curva([(0.2, 0), (0.18, 0.04), (0.04, 0.1), (0.04, 0.22), (0.2, 0.36), (0.26, 0.6), (0.22, 0.6), (0, 0.4)], 3), (0, 0, -0.35), "dourado", 24, achatar=0.25)
def i_bola():
    bola(0.27, (0, 0, 0.1), "branco|nada", (1, 1, 0.16), 24)
    for i in range(5): a = TAU * i / 5; bola(0.07, (math.sin(a) * 0.17, 0.03, 0.1 + math.cos(a) * 0.17), "telha2|nada", (1, 1, 0.3), 12)
    for i in range(3): cx(0.5 - i * 0.12, 0.02, 0.03, (0, 0, -0.38 - i * 0.07), "magia2", 0.005, segs=1)
def i_sigma(): sigma_forma(0.62, 0.05, "magia")
def i_coracao():
    for s in (-1, 1): bola(0.16, (s * 0.12, 0, 0.1), "rosa2|nada", (1, 1, 0.16), 18)
    o = cx(0.3, 0.05, 0.3, (0, 0, -0.16), "rosa2|nada", 0.03); o.rotation_euler = Euler((0, math.pi / 4, 0)); o.location = P(0, 0, 0.02)
def poltrona_cinema(x, z):
    """Faces the screen (-z)."""
    def f():
        cx(0.74, 0.62, 0.2, (0, 0.03, 0.2), "coral2|nada", 0.09, segs=4); cx(0.7, 0.2, 0.74, (0, 0.33, 0.3), "coral2|nada", 0.1, rx=0.12, segs=5); cx(0.5, 0.1, 0.5, (0, 0.235, 0.46), "coral|nada", 0.05, rx=0.12, segs=4)
        for s in (-1, 1): cx(0.13, 0.6, 0.12, (s * 0.42, 0.04, 0.48), "dourado", 0.055, segs=4); cx(0.1, 0.5, 0.5, (s * 0.42, 0.06, 0), "vinho2", 0.03, segs=3)
    grupo(f, (x, z, 0)); marca("assento", (x, z - 0.03, 0), tipo="assento", giro=math.pi, alto=0.06); solido(x, z + 0.18, 0.8, 0.55)
def pipoqueira():
    cx(1.1, 0.66, 0.8, (0, 0, 0.22), "coral2|nada", 0.06, segs=3); cx(1.2, 0.74, 0.07, (0, 0, 1.0), "dourado", 0.03, segs=3)
    for i in range(5): cx(0.1, 0.03, 0.7, (-0.44 + i * 0.22, 0.335, 0.27), "branco|nada", 0.012, segs=1)
    for x in (-0.5, 0.5):
        for z in (-0.28, 0.28): cx(0.05, 0.05, 0.72, (x, z, 1.06), "dourado", 0.015, segs=1)
    Q = random.Random(2)
    for i in range(60): bola(Q.uniform(0.05, 0.075), (Q.uniform(-0.43, 0.43), Q.uniform(-0.22, 0.24), 1.1 + Q.uniform(0, 0.24)), Q.choice(["lampada", "branco|nada", "creme|nada"]), segs=7)
    cx(1.26, 0.8, 0.1, (0, 0, 1.78), "coral2|nada", 0.05, segs=3); torno(curva([(0.5, 0), (0.42, 0.16), (0.16, 0.24), (0, 0.26)]), (0, 0, 1.86), "branco|nada", 24, achatar=0.7); grupo(lambda: letreiro("PIPOCA", 0.2, (0, 0, 0), "lampada"), (0, 0.42, 1.83))
    for s in (-1, 1): o = cil(0.24, 0.07, (s * 0.6, 0.0, 0.24), "dourado", bevel=0.02, verts=28, base=False); o.rotation_euler = Euler((0, math.pi / 2, 0))
    luz(0, 0.5, 1.4, "#ffd27a", 2.6)
def piso_cinema():
    grade(CW, CD, (0, 0, 0), "carpete", "y")
    for i in range(13):
        for j in range(12):
            x, z = -CW / 2 + 0.5 + i * 0.92, -CD / 2 + 0.5 + j * 0.92
            if abs(x) > 0.95: cx(0.2, 0.2, 0.006, (x, z, 0), "carpete2", 0.002, rot=math.pi / 4, segs=1)
    cx(1.9, CD - 1.1, 0.012, (0, 0.55, 0), "coral2|nada", 0.004, segs=1)
    for s in (-1, 1): cx(0.07, CD - 1.1, 0.016, (s * 0.88, 0.55, 0), "dourado", 0.004, segs=1)
    for z in (-1.9, -0.2, 1.5, 3.2):
        for x in (-3.9, -2.8, -1.7, 1.7, 2.8, 3.9): poltrona_cinema(x, z)
        for s in (-1, 1): bola(0.05, (s * 1.13, z + 0.1, 0.1), "lampada", segs=8); luz(s * 1.0, z, 0.2, "#ffb35c", 1.5)
    grupo(pipoqueira, (4.6, 4.75, 0), math.pi); solido(4.6, 4.75, 1.3, 0.8)
def cinema():
    lado = [-3.6, 0.2, 4.0]
    return dict(piso=piso_cinema, n=lambda: grupo(parede_cinema(CW, palco_cinema), (0, -CD / 2, 0)),
        s=lambda: grupo(parede_cinema(CW, lambda: (porta_dupla(0, "coral"), cartaz(-3.3, "ceu", i_bola), cartaz(3.3, "navy", i_taca)), [-2.0, 2.0]), (0, CD / 2, 0), math.pi),
        o=lambda: grupo(parede_cinema(CD, lambda: (cartaz(-1.7, "navy", i_sigma), cartaz(2.1, "menta", i_bola)), lado), (-CW / 2, 0, 0), math.pi / 2),
        l=lambda: grupo(parede_cinema(CD, lambda: (cartaz(1.7, "rosa", i_coracao), cartaz(-2.1, "lilas", i_taca)), [-x for x in lado]), (CW / 2, 0, 0), -math.pi / 2))

# ---------------------------------------------------------------- the arcade
FW, FD, FH = 11.0, 9.0, 3.9
def parede_flip(larg, extra=None):
    def f():
        grade(larg, FH - 0.9, (0, 0, 0.9), "roxo"); grade(larg, 0.9, (0, 0, 0), "roxo2")
        cx(larg, 0.06, 0.14, (0, 0.03, 0), "navy|nada", 0.02, segs=2); cx(larg, 0.07, 0.07, (0, 0.03, 0.88), "magia", 0.02, segs=2); cx(larg, 0.09, 0.09, (0, 0.05, FH - 0.5), "luz1", 0.03, segs=2); cx(larg, 0.12, 0.16, (0, 0.05, FH - 0.16), "navy|nada", 0.04, segs=2)
        n = round(larg / 1.1)
        for i in range(n): # small shapes on the wall, of a pad's buttons
            x = (i + 0.5) * larg / n - larg / 2; y = 3.0 if i % 2 else 2.72; k = i % 4; c = ("rosa2", "menta2", "dourado", "ceu")[k] + "|nada"
            if k == 0: o = cx(0.2, 0.03, 0.2, (x, 0.02, y - 0.1), c, 0.02, segs=1)
            elif k == 1: o = cil(0.12, 0.03, (x, 0.02, y), c, base=False, verts=24, bevel=0.008); o.rotation_euler = Euler((math.pi / 2, 0, 0))
            elif k == 2: o = cil(0.15, 0.03, (x, 0.02, y), c, base=False, verts=3, bevel=0.005); o.rotation_euler = Euler((math.pi / 2, 0, 0))
            else: cx(0.26, 0.03, 0.08, (x, 0.02, y - 0.04), c, 0.01, segs=1); cx(0.08, 0.035, 0.26, (x, 0.02, y - 0.13), c, 0.01, segs=1)
        if extra: extra()
    return f
def maquina(nome, titulo, cor, cor2, tam=0.17):
    """An arcade cabinet; its screen is the page's."""
    def f():
        lado = [(0.44, 0), (0.44, 0.95), (0.3, 1.04), (0.14, 1.78), (0.36, 1.84), (0.36, 2.12), (-0.4, 2.12), (-0.4, 0)] # (front, up)
        for s in (-1, 1):
            o = contorno_plano("lado", [(-a, b) for a, b in reversed(lado)], 0.07, (0, 0, 0), M(cor)); o.rotation_euler = Euler((math.pi / 2, 0, math.pi / 2)); o.location = P(s * 0.43 - 0.035, 0, 0); suave(o, False)
        cx(0.8, 0.76, 0.94, (0, 0.0, 0), "navy|nada", 0.02, segs=1); cx(0.8, 0.34, 1.2, (0, -0.2, 0.9), "navy|nada", 0.02, segs=1)
        o = cx(0.8, 0.5, 0.07, (0, 0.28, 0.93), cor2, 0.02, rx=0.12, segs=2)
        cx(0.8, 0.5, 0.26, (0, 0.1, 1.85), "navy|nada", 0.03, segs=2); grupo(lambda: letreiro(titulo, tam, (0, 0, 0), "lampada", 0.03), (0, 0.365, 1.98))
        marca("tela", (0, 0.245, 1.41), tipo="maquina", jogo=nome, larg=0.76, alto=0.62)
        fio([(-0.22, 0.3, 0.98), (-0.22, 0.31, 1.1)], 0.016, "cinza", 8); bola(0.045, (-0.22, 0.31, 1.13), "coral", segs=14)
        for i, c in enumerate(("luz1", "luz2", "magia2", "lampada")): cil(0.032, 0.025, (0.06 + (i % 2) * 0.1 + (i // 2) * 0.04, 0.25 + (i // 2) * 0.1, 0.995 - (i // 2) * 0.01), c, verts=14, bevel=0.008)
        for s in (-1, 1): cx(0.13, 0.03, 0.17, (s * 0.13, 0.385, 0.42), cor2, 0.02, segs=2); cx(0.02, 0.035, 0.07, (s * 0.13, 0.39, 0.47), "lampada", 0.006, segs=1)
        for s in (-1, 1): cx(0.025, 0.025, 0.9, (s * 0.43, 0.445, 0.03), "magia2", 0.008, segs=1)
        luz(0, 0.7, 1.5, "#9cb8ff", 2.0)
    return f
MAQUINAS = [("duelo", "DUELO", "coral", "dourado", 0.2), ("corrida", "CORRIDA", "menta2", "ceu", 0.17), ("torre", "TORRE", "telha2", "magia2", 0.2), ("breve1", "EM BREVE", "rosa2", "lilas", 0.14)]
def de_hoquei():
    cx(2.0, 1.15, 0.2, (0, 0, 0.62), "ceu", 0.09, segs=4); cx(1.84, 0.99, 0.02, (0, 0, 0.815), "branco|nada", 0.008, segs=1); cx(0.03, 0.96, 0.024, (0, 0, 0.815), "coral|nada", 0.005, segs=1); o = torno([(0.2, 0.0), (0.2, 0.026), (0.23, 0.026), (0.23, 0)], (0, 0, 0.813), "coral|nada", 32)
    for x in (-0.75, 0.75):
        cx(0.2, 0.9, 0.62, (x, 0, 0), "telha2|nada", 0.05, segs=3); torno(curva([(0.1, 0), (0.1, 0.04), (0.035, 0.06), (0.04, 0.12), (0, 0.14)], 3), (x * 0.75, 0.16 * (1 if x > 0 else -1), 0.835), "coral" if x > 0 else "dourado", 18)
    cil(0.055, 0.018, (0.2, -0.2, 0.835), "magia2", verts=20, bevel=0.005); solido(0, 0, 2.1, 1.2); luz(0, 0, 1.3, "#a9c8ff", 2.6)
def balcao():
    cx(2.5, 0.6, 1.0, (0, 0, 0), "rosa2|nada", 0.07, segs=3); cx(2.64, 0.72, 0.08, (0, 0, 1.0), "branco|nada", 0.035, segs=3); cx(2.5, 0.02, 0.08, (0, 0.31, 0.2), "magia2", 0.01, segs=1); solido(0, 0, 2.6, 0.75)
    for i in range(5): bola(0.13, (-1.0 + i * 0.5, 0.33, 0.58), ("dourado", "branco", "menta", "ceu", "branco")[i] + "|nada", (1, 1, 0.3), 14)
    grupo(lambda: gata("escuro", False, 0.62), (-0.75, 0.05, 1.08)); grupo(lambda: gata("rosa2", False, 0.62), (0.0, 0.05, 1.08), -0.2)
    torno(curva([(0.16, 0), (0.18, 0.05), (0.18, 0.3), (0.13, 0.36), (0.13, 0.4), (0, 0.4)], 3), (0.8, 0, 1.08), "vidro", 20)
    Q = random.Random(5)
    for i in range(14): bola(0.055, (0.8 + Q.uniform(-.1, .1), Q.uniform(-.1, .1), 1.13 + Q.uniform(0, 0.2)), Q.choice(["coral", "dourado", "menta2", "lilas2"]) + "|nada", segs=8)
def piso_flip():
    grade(FW, FD, (0, 0, 0), "piso2", "y")
    for i in range(11):
        for j in range(9):
            if (i + j) % 2: cx(0.985, 0.985, 0.01, (-5 + i, -4 + j, 0), "piso1", 0.004, segs=1)
    grupo(de_hoquei, (0, 0.9, 0)); k = FD / 2 - 0.5
    for i, (n, t, c, c2, tam) in enumerate(MAQUINAS): x = -2.55 + i * 1.7; grupo(maquina(n, t, c, c2, tam), (x, -FD / 2 + 0.48, 0)); solido(x, -FD / 2 + 0.48, 1.0, 1.0)
    for i, (n, t, c, c2) in enumerate((("breve2", "EM BREVE", "dourado", "coral"), ("breve3", "EM BREVE", "ceu", "telha2|nada"))):
        z = -1.3 + i * 1.7; grupo(maquina(n, t, c, c2, 0.14), (-FW / 2 + 0.48, z, 0), math.pi / 2); solido(-FW / 2 + 0.48, z, 1.0, 1.0)
    grupo(balcao, (FW / 2 - 0.85, -0.2, 0), -math.pi / 2)
    for x, z, c in ((-3.9, 3.3, "coral"), (-3.0, 3.7, "dourado"), (3.3, 3.5, "menta2")): grupo(lambda: torno(curva([(0.3, 0), (0.42, 0.06), (0.45, 0.2), (0.4, 0.36), (0.2, 0.43), (0.0, 0.42)]), (0, 0, 0), c + "|nada", 28), (x, z, 0)); marca("assento", (x, z, 0), tipo="assento", giro=math.pi if x > 0 else math.pi * 0.7, alto=0.06); solido(x, z, 0.5, 0.5)
def neon_norte():
    grupo(lambda: letreiro("APERTE START", 0.42, (0, 0, 0), "luz1", 0.05), (0, 0.06, 2.62)); luz(0, 0.5, 2.6, "#ff9a7a", 4.5)
    for s in (-1, 1): grupo(lambda: sigma_forma(0.5, 0.06, "magia"), (s * 4.5, 0.07, 1.9)); luz(s * 4.5, 0.5, 1.9, "#6f97ff", 2.8)
def fliperama():
    return dict(piso=piso_flip, n=lambda: grupo(parede_flip(FW, neon_norte), (0, -FD / 2, 0)),
        s=lambda: grupo(parede_flip(FW, lambda: (porta_dupla(0, "coral"), luz(0, 0.8, 2.0, "#ffb36b", 3.0))), (0, FD / 2, 0), math.pi),
        o=lambda: grupo(parede_flip(FD), (-FW / 2, 0, 0), math.pi / 2), l=lambda: grupo(parede_flip(FD, lambda: grupo(lambda: letreiro("PRÊMIOS", 0.34, (0, 0, 0), "luz2", 0.05), (-0.2, 0.06, 2.1))), (FW / 2, 0, 0), -math.pi / 2))
SALAS = dict(cinema=cinema, fliperama=fliperama)

# ---------------------------------------------------------------- the workshop: where what comes next is made
OW, OD, OH = 11.0, 9.0, 4.1
CORES.update(giz="#35507e", papel="#f3efe2"); TEX_DE.update(giz="nada", papel="nada")
def parede_oficina(larg, extra=None):
    def f():
        grade(larg, OH - 1.0, (0, 0, 1.0), "manteiga"); grade(larg, 1.0, (0, 0, 0), "madeira|tabua")
        cx(larg, 0.07, 0.15, (0, 0.03, 0), "madeira2", 0.02, segs=2); cx(larg, 0.1, 0.09, (0, 0.05, 0.98), "madeira2", 0.03, segs=2); cx(larg, 0.2, 0.24, (0, 0.08, OH - 0.24), "madeira2", 0.05, segs=3)
        if extra: extra()
    return f
def pendente(x, z, y=2.75, cor="telha2"):
    fio([(x, z, OH), (x, z, y + 0.3)], 0.015, "navy"); torno(curva([(0.05, 0.32), (0.09, 0.26), (0.3, 0.04), (0.33, 0), (0.3, 0.01), (0.07, 0.23)], 3), (x, z, y), cor + "|nada", 28); bola(0.1, (x, z, y + 0.05), "lampada", segs=14); luz(x, z, y - 0.5, "#ffcf86", 2.5)
def ferramentas():
    """The pegboard over a bench."""
    cx(2.2, 0.05, 1.05, (0, 0.03, 1.55), "telha3|nada", 0.03, segs=2)
    for i in range(12):
        for j in range(5): cx(0.022, 0.056, 0.022, (-0.99 + i * 0.18, 0.03, 1.68 + j * 0.2), "escuro", 0.004, segs=1)
    def martelo(x, c): cx(0.05, 0.05, 0.5, (x, 0.09, 1.8), "madeira|nada", 0.02, segs=2); cx(0.24, 0.08, 0.1, (x, 0.09, 2.28), c, 0.025, segs=3)
    def fenda(x, c): cil(0.014, 0.28, (x, 0.09, 1.82), "cinza", verts=10, bevel=0.003); cil(0.035, 0.2, (x, 0.09, 2.08), c, verts=14, bevel=0.014)
    martelo(-0.86, "navy|nada"); martelo(-0.55, "coral2|nada")
    for i, c in enumerate(("coral", "dourado", "menta2|nada", "lilas2|nada")): fenda(-0.28 + i * 0.14, c if "|" in c else c + "|nada")
    cx(0.5, 0.03, 0.14, (0.62, 0.075, 1.72), "cinza", 0.01, segs=1); cx(0.16, 0.05, 0.18, (0.92, 0.08, 1.7), "coral|nada", 0.04, segs=3) # a saw
    for i, c in enumerate(("dourado", "ceu", "rosa2")): o = torno([(0.05, 0), (0.05, 0.06), (0.11, 0.06), (0.11, 0)], (0.45 + i * 0.25, 0.06, 2.3), c + "|nada", 22); o.rotation_euler = Euler((-math.pi / 2, 0, 0))
def bancada_de(n, monitor=True):
    def f():
        cx(2.3, 0.82, 0.1, (0, 0, 0.72), "madeira", 0.03, segs=3)
        for x in (-1.02, 1.02): cx(0.12, 0.66, 0.72, (x, 0, 0), "madeira2", 0.03, segs=2)
        cx(0.6, 0.6, 0.5, (0.66, 0.02, 0.2), ("coral", "menta2", "telha2")[n % 3] + "|nada", 0.03, segs=2)
        for j in range(2): cx(0.52, 0.03, 0.2, (0.66, 0.33, 0.24 + j * 0.23), "branco|nada", 0.015, segs=2); bola(0.026, (0.66, 0.36, 0.34 + j * 0.23), "dourado", segs=8)
        if monitor:
            cx(0.34, 0.2, 0.03, (-0.2, -0.16, 0.82), "navy|nada", 0.012, segs=2); cx(0.07, 0.05, 0.16, (-0.2, -0.2, 0.84), "navy|nada", 0.015, segs=1); cx(0.98, 0.06, 0.6, (-0.2, -0.16, 0.96), "navy|nada", 0.03, segs=2)
            marca("tela", (-0.2, -0.124, 1.265), tipo="maquina", jogo=f"obra{n}", larg=0.9, alto=0.52)
            cx(0.58, 0.19, 0.03, (-0.22, 0.17, 0.82), "branco|nada", 0.01, segs=1)
            for i in range(9):
                for j in range(3): cx(0.045, 0.036, 0.014, (-0.46 + i * 0.06, 0.115 + j * 0.05, 0.85), "ceu|nada" if (i + j * 3) % 7 else "coral|nada", 0.004, segs=1)
            bola(0.045, (0.2, 0.19, 0.835), "branco|nada", (0.8, 0.6, 1.3), 12); torno(curva([(0.05, 0), (0.06, 0.02), (0.06, 0.12), (0.05, 0.12), (0.048, 0.03), (0, 0.03)], 2), (-0.92, 0.1, 0.82), ("dourado", "rosa2", "menta2")[n % 3] + "|nada", 18)
            solido(0, 0, 2.4, 0.9); luz(-0.2, 0.5, 1.2, "#9cb8ff", 1.8)
            grupo(lambda: (cil(0.24, 0.09, (0, 0, 0.5), ("telha2", "coral", "menta2")[n % 3] + "|nada", bevel=0.035), [fio([(math.sin(a) * 0.2, math.cos(a) * 0.2, 0), (math.sin(a) * 0.14, math.cos(a) * 0.14, 0.5)], 0.02, "madeira2") for a in (0.5, 2.1, 3.7, 5.2)]), (-0.2, 0.95, 0))
            marca("assento", (-0.2, 0.95, 0), tipo="assento", giro=math.pi, alto=0.12)
    return f
def impressora():
    cx(0.7, 0.62, 0.1, (0, 0, 0), "navy|nada", 0.03, segs=2); cx(0.52, 0.46, 0.03, (0, 0, 0.13), "cinza", 0.01, segs=1)
    for x in (-0.31, 0.31): cx(0.06, 0.06, 0.72, (x, -0.1, 0.1), "navy|nada", 0.015, segs=1)
    cx(0.68, 0.08, 0.07, (0, -0.1, 0.8), "navy|nada", 0.02, segs=1); cx(0.62, 0.05, 0.05, (0, -0.1, 0.56), "cinza", 0.01, segs=1); cx(0.13, 0.12, 0.13, (0.05, -0.05, 0.5), "coral|nada", 0.02, segs=2); grupo(lambda: sigma_forma(0.3, 0.07, "magia"), (0.02, -0.04, 0.3)); luz(0, 0.3, 0.5, "#6f97ff", 1.6)
def maquete():
    """The table in the middle: the tower to come, standing in its own light over a tiny island."""
    cil(0.95, 0.1, (0, 0, 0.72), "madeira", bevel=0.03, verts=40); torno(curva([(0.5, 0), (0.42, 0.08), (0.2, 0.2), (0.18, 0.6), (0.4, 0.73)], 4), (0, 0, 0), "madeira2", 28); solido(0, 0, 1.9, 1.9)
    torno(curva([(0.6, 0.12), (0.62, 0.08), (0.5, 0.0), (0, 0.0)], 3), (0, 0, 0.82), "rocha|nada", 32); torno(curva([(0.6, 0), (0.5, 0.04), (0, 0.06)], 3), (0, 0, 0.93), "grama|nada", 32)
    for i, (r, a) in enumerate(((0.42, 0.3), (0.46, 1.5), (0.4, 2.8), (0.45, 4.0), (0.43, 5.2))): x, z, _ = polar(r, a); cil(0.012, 0.07, (x, z, 0.96), "madeira2", verts=8, bevel=0.002); bola(0.06, (x, z, 1.06), ("folha2", "cereja2")[i % 2] + "|nada", segs=10)
    for i in range(8): r = 0.26 - i * 0.027; torno([(r, 0), (r, 0.085), (r * 0.8, 0.1), (r * 0.8, 0.12), (0, 0.12)], (0, 0, 0.98 + i * 0.125), "magia2" if i % 2 else "magia", 8, rot=i * 0.39)
    torno([(0.06, 0), (0, 0.22)], (0, 0, 1.98), "magia", 8); fio([(math.cos(a) * 0.5, math.sin(a) * 0.5, 1.55 + math.sin(a + 0.4) * 0.14) for a in [TAU * i / 40 for i in range(41)]], 0.012, "magia2"); luz(0, 0, 1.5, "#6f97ff", 2.2)
def estante_rolos():
    for y in (0.08, 0.72, 1.36): cx(1.7, 0.42, 0.07, (0, 0, y), "madeira", 0.02, segs=2)
    for x in (-0.84, 0.84): cx(0.07, 0.42, 1.75, (x, 0, 0), "madeira2", 0.02, segs=2)
    Q = random.Random(4)
    for y in (0.15, 0.79, 1.43):
        x = -0.68
        while x < 0.65:
            t = Q.random(); c = Q.choice(["coral", "dourado", "menta", "ceu", "rosa", "lilas"]) + "|nada"
            if t < 0.35: cx(0.28, 0.3, 0.26, (x + 0.1, 0, y), c, 0.03, segs=2); cx(0.14, 0.02, 0.08, (x + 0.1, 0.155, y + 0.09), "branco|nada", 0.006, segs=1); x += 0.38
            elif t < 0.7: cil(0.09, 0.2, (x, 0, y), c, bevel=0.01); cil(0.095, 0.03, (x, 0, y + 0.2), "branco|nada", bevel=0.01); x += 0.24
            else:
                for k in range(3): o = cil(0.045, 0.36, (x + k * 0.1, 0.18, y + 0.05), "papel", base=False, bevel=0.006, verts=14); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(x + k * 0.1, 0, y + 0.05)
                x += 0.36
    solido(0, 0, 1.8, 0.5)
def mural_ideias():
    cx(4.9, 0.08, 2.2, (0, 0.04, 1.25), "madeira2", 0.04, segs=3); marca("tela", (0, 0.095, 2.35), tipo="quadro", larg=4.66, alto=1.98); luz(0, 1.0, 2.6, "#ffe7bd", 3.6)
    for s in (-1, 1): fio([(s * 1.3, 0.05, 3.55), (s * 1.3, 0.4, 3.66), (s * 1.3, 0.46, 3.56)], 0.018, "navy"); o = cil(0.09, 0.16, (s * 1.3, 0.46, 3.42), "coral|nada", bevel=0.02, verts=18)
def piso_oficina():
    grade(OW, OD, (0, 0, 0), "madeira|tabua", "y"); cx(3.6, 3.6, 0.014, (0, 0.35, 0), "telha2|nada", 0.005, segs=1, rot=0); cx(3.3, 3.3, 0.018, (0, 0.35, 0), "ceu|nada", 0.005, segs=1)
    grupo(maquete, (0, 0.35, 0))
    for i, (x, z, a) in enumerate(((-OW / 2 + 0.55, -1.6, math.pi / 2), (-OW / 2 + 0.55, 1.5, math.pi / 2), (OW / 2 - 0.55, -1.6, -math.pi / 2))): grupo(bancada_de(i), (x, z, 0), a)
    grupo(bancada_de(1, False), (OW / 2 - 0.55, 1.5, 0), -math.pi / 2); grupo(impressora, (OW / 2 - 0.5, 1.1, 0.82), -math.pi / 2); solido(OW / 2 - 0.55, 1.5, 0.9, 2.4)
    for k, c in enumerate(("coral", "dourado", "menta2")): torno(curva([(0.13, 0), (0.14, 0.02), (0.14, 0.24), (0.11, 0.26), (0, 0.26)], 3), (OW / 2 - 0.5 + 0.05 * (k % 2), 1.8 + k * 0.32, 0.82), c + "|nada", 20)
    grupo(estante_rolos, (3.7, -OD / 2 + 0.4, 0))
    for w, x, z, h, c, r in ((0.9, -3.8, -OD / 2 + 0.7, 0.56, "madeira", 0.1), (0.6, -3.0, -OD / 2 + 0.55, 0.42, "madeira", -0.15), (0.55, 4.6, 3.6, 0.5, "madeira", 0.3)): cx(w, w * 0.8, h, (x, z, 0), c + "|tabua", 0.03, rot=r, segs=2); cx(w + 0.05, w * 0.8 + 0.05, 0.06, (x, z, h * 0.45), "madeira2", 0.015, rot=r, segs=1); solido(x, z, w, w * 0.8)
    for x, z, c in ((-2.4, 0.2, "telha2"), (2.4, 0.2, "coral")): pendente(x, z, cor=c)
def oficina_dentro():
    return dict(piso=piso_oficina, n=lambda: grupo(parede_oficina(OW, mural_ideias), (0, -OD / 2, 0)),
        s=lambda: grupo(parede_oficina(OW, lambda: porta_dupla(0, "telha2")), (0, OD / 2, 0), math.pi),
        o=lambda: grupo(parede_oficina(OD, lambda: (grupo(ferramentas, (1.6, 0, 0)), grupo(ferramentas, (-1.5, 0, 0)))), (-OW / 2, 0, 0), math.pi / 2),
        l=lambda: grupo(parede_oficina(OD, lambda: (grupo(ferramentas, (-1.6, 0, 0)), grupo(lambda: letreiro("FEITO AQUI", 0.36, (0, 0, 0), "luz2", 0.05), (1.5, 0.06, 2.3)))), (OW / 2, 0, 0), -math.pi / 2))
SALAS.update(oficina=oficina_dentro)
