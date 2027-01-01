# The fronts of the places: the cinema, the arcade, the workshop, the gym and the party's gate (they stood round the square
# until each place got an island of its own: lugares.py).
from terra import *

def estrela(k, cor="lampada", esp=0.06):
    pts = [(math.sin(TAU * i / 10) * k * (1 if i % 2 == 0 else 0.5), math.cos(TAU * i / 10) * k * (1 if i % 2 == 0 else 0.5)) for i in range(10)]
    o = contorno_plano("estrela", list(reversed(pts)), esp, (0, 0, 0), M(cor)); o.rotation_euler = Euler((math.pi / 2, 0, 0))
def lampadas(a, b, n, r=0.07):
    """A row of bulbs from a to b."""
    for i in range(n): bola(r, tuple(a[c] + (b[c] - a[c]) * i / (n - 1) for c in range(3)), "lampada", segs=10)
def quadro_(x, z, y, w, h, cor):
    """A poster in its lit case."""
    cx(w + 0.22, 0.14, h + 0.22, (x, z, y - 0.11), "dourado", 0.05, segs=2)
    cx(w, 0.14, h, (x, z + 0.03, y), cor, 0.03, segs=2)

def cinema():
    """A picture palace: steps up to a lit pylon with its name, a round marquee over the doors."""
    cx(7.6, 5.0, 0.35, (0, 0, -0.1), "creme2", 0.1)
    cx(7.0, 4.3, 3.7, (0, 0, 0.1), "coral", 0.35, segs=5)
    for w, y, h in ((4.9, 3.6, 0.75), (3.5, 4.25, 0.75)): cx(w, 4.0, h, (0, 0.05, y), "coral", 0.22, segs=4)
    for w, y in ((7.1, 3.68), (5.0, 4.24), (3.6, 4.9)): cx(w, 4.2, 0.16, (0, 0.06, y), "creme", 0.06, segs=3)
    # fluted cream front, the ribs lit from below
    cx(4.4, 0.4, 3.9, (0, 2.0, 0.2), "creme", 0.18, segs=4)
    for i in range(9):
        x = -1.92 + 0.48 * i
        if abs(x) < 0.7: continue
        cx(0.2, 0.2, 1.75, (x, 2.2, 2.45), "branco", 0.08, segs=3)
    # the pylon with the name
    cx(1.25, 0.95, 5.2, (0, 2.0, 1.9), "navy", 0.2, segs=4)
    cx(1.42, 0.8, 5.05, (0, 1.95, 1.9), "dourado", 0.2, segs=4)
    for i, l in enumerate("CINEMA"): letreiro(l, 0.72, (0, 2.5, 6.38 - i * 0.62), "lampada", 0.08, 0.03)
    for s in (-1, 1): lampadas((s * 0.53, 2.49, 2.75), (s * 0.53, 2.49, 6.85), 16, 0.05)
    grupo(lambda: estrela(0.5, "lampada", 0.16), (0, 2.06, 7.5))
    # the marquee, half round
    def meia(r, h, y, cor, z=2.1, e=1.32):
        pts = [(math.cos(math.pi * i / 24) * r * e, -math.sin(math.pi * i / 24) * r) for i in range(25)]
        o = contorno_plano("marquise", list(reversed(pts)), h, (0, z, y), M(cor)); suave(o, False)
        b = o.modifiers.new("b", "BEVEL"); b.width = 0.06; b.segments = 3; b.limit_method = "ANGLE"; b.angle_limit = 0.9; aplicar(o)
    meia(1.95, 0.14, 1.98, "branco"); meia(1.86, 0.42, 2.1, "tela"); meia(2.0, 0.14, 2.5, "coral2")
    for y in (2.05, 2.57):
        for i in range(25):
            a = math.pi * i / 24
            bola(0.06, (math.cos(a) * 1.98 * 1.32, 2.1 + math.sin(a) * 1.98, y), "lampada", segs=10)
    for k in range(-4, 5): # what's on: a strip of film round it
        a = math.pi / 2 - k * 0.26
        grupo(lambda: cx(0.36, 0.05, 0.25, (0, 0, 0), ("magia2" if k % 3 == 0 else "luz1" if k % 3 == 1 else "luz2") if k else "lampada", 0.03, segs=2), (math.cos(a) * 1.87 * 1.32, 2.1 + math.sin(a) * 1.87, 2.18), math.atan2(math.cos(a), math.sin(a) * 1.32))
    porta(-0.62, 2.18, 1.0, 1.55, "coral2", "dourado"); porta(0.62, 2.18, 1.0, 1.55, "coral2", "dourado")
    for s in (-1, 1): # posters between slim columns
        quadro_(s * 2.75, 2.16, 0.75, 0.9, 1.35, ("ceu|nada", "lilas|nada")[s > 0])
        grupo(lambda: estrela(0.24, "flor", 0.05) if s < 0 else bola(0.24, (0, 0, 0), "luz1", (1, 1, 0.3), 14), (s * 2.75, 2.3, 1.5))
        cx(0.24, 0.24, 3.3, (s * 3.36, 2.08, 0.2), "creme", 0.09, segs=3)
        for i in range(3): vidraca(s * 2.72, 2.12, 2.65, 0.8, 0.62, "creme", luz=False) if i == 0 else None
        marca("luz", (s * 2.2, 3.4, 2.0), tipo="luz", cor="#ffd28c", raio=4.2)
    marca("luz", (0, 4.3, 2.2), tipo="luz", cor="#ffd28c", raio=5.2)
    for x in (-1.75, 1.75): # the rope posts
        cil(0.13, 0.05, (x, 4.0, 0.12), "dourado", bevel=0.02, verts=16); fio([(x, 4.0, 0.12), (x, 4.0, 0.95)], 0.035, "dourado"); bola(0.07, (x, 4.0, 0.98), "dourado", segs=12)
        fio([(x, 4.0 - 1.1 * t, 0.86 - 0.32 * (1 - (2 * t - 1) ** 2)) for t in [i / 8 for i in range(9)]], 0.035, "coral2|nada", 8)

def bloco(x, y, z, cor, k=0.2):
    cx(k * 0.9, 0.08, k * 0.9, (x, z, y), cor, 0.025, segs=1)
def fliperama():
    """The arcade: a cabinet you walk into, a game running on its big screen."""
    cx(5.6, 4.4, 0.35, (0, 0, -0.1), "creme2", 0.1)
    cx(4.7, 3.7, 3.7, (0, 0, 0.1), "lilas", 0.3, segs=5)
    cx(4.7, 3.3, 1.9, (0, -0.2, 3.5), "lilas", 0.35, segs=5)
    for s in (-1, 1): # the cabinet's sides, cut in its profile, with a stripe of light on the edge
        perfil = [(-1.95, 0), (2.25, 0), (2.25, 1.75), (2.75, 2.05), (2.0, 2.35), (1.75, 4.15), (2.35, 4.5), (2.2, 5.6), (-1.6, 5.6), (-1.95, 5.2)]
        o = contorno_plano("lado", perfil, 0.36, (0, 0, 0), M("lilas2")); suave(o, False)
        b = o.modifiers.new("b", "BEVEL"); b.width = 0.07; b.segments = 3; b.limit_method = "ANGLE"; b.angle_limit = 0.5; aplicar(o)
        o.matrix_basis = Matrix.Translation(P(s * 2.42 - 0.18, 0, 0.1)) @ Matrix(((0, 0, 1, 0), (-1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
        fio([(s * 2.42, z + 0.03, y + 0.1) for z, y in perfil[2:8]], 0.045, "luz1" if s < 0 else "luz2", 8)
    # the screen: a game of falling blocks
    cx(4.1, 0.4, 2.0, (0, 2.0, 2.2), "tela", 0.16, segs=4)
    cx(4.25, 0.3, 2.14, (0, 1.95, 2.13), "navy", 0.16, segs=3)
    k = 0.2
    pilha = ["1.22..33.4", "1122.3344.", "1.2255.44.", "..55......", "....6.....", "....66....", ".....6...."]
    cor_ = dict(zip("123456", ("luz1", "luz2", "magia2", "lampada", "luz1", "luz2")))
    for l, fila in enumerate(pilha):
        for i, ch in enumerate(fila):
            if ch != ".": bloco(-1.5 + i * k, 2.36 + l * k + (0.14 if l > 3 else 0), 2.22, cor_[ch], k)
    fio([(-1.68, 2.23, 3.98), (-1.68, 2.23, 2.33), (0.48, 2.23, 2.33), (0.48, 2.23, 3.98)], 0.02, "magia2", 6)
    letreiro("1UP", 0.3, (1.22, 2.23, 3.7), "luz1", 0.03); letreiro("12800", 0.3, (1.22, 2.23, 3.36), "lampada", 0.03)
    for i in range(4): bloco(1.02 + (i % 3) * k, 2.72 + (i // 3) * k, 2.22, "magia2", k)
    # its name in lights
    cx(4.5, 0.75, 0.86, (0, 1.98, 4.42), "coral", 0.16, segs=4)
    letreiro("FLIPERAMA", 0.6, (0, 2.39, 4.86), "lampada", 0.08, 0.03)
    for y in (4.5, 5.2): lampadas((-2.0, 2.37, y), (2.0, 2.37, y), 21, 0.045)
    # the panel over the door
    cx(4.3, 1.15, 0.24, (0, 2.05, 1.78), "navy", 0.08, rx=0.22, segs=3)
    for i, c in enumerate(("coral|nada", "dourado", "menta|nada", "ceu|nada", "coral|nada", "dourado")): cil(0.14, 0.14, (0.35 + (i % 3) * 0.46, 2.0 + (i // 3) * 0.38, 2.02 - (i // 3) * 0.08), c, bevel=0.05, rx=0.22, verts=20)
    fio([(-1.2, 2.15, 1.95), (-1.2, 2.22, 2.42)], 0.055, "branco"); bola(0.17, (-1.2, 2.23, 2.48), "coral|nada", segs=18)
    porta(-0.55, 1.83, 1.0, 1.5, "navy", "dourado"); porta(0.55, 1.83, 1.0, 1.5, "navy", "dourado")
    for s in (-1, 1): quadro_(s * 1.72, 1.8, 0.55, 0.62, 0.85, ("menta|nada", "rosa|nada")[s > 0])
    marca("luz", (0, 3.2, 2.0), tipo="luz", cor="#c9a2ff", raio=5.0)
    marca("luz", (0, 3.4, 3.4), tipo="luz", cor="#ff9f8a", raio=4.0)

def oficina(banco=True):
    """The workshop: brick, a saw-tooth roof of glass, its big door half open on the light inside."""
    cx(6.2, 4.4, 0.35, (0, 0, -0.1), "creme2", 0.1)
    cx(5.8, 3.9, 2.9, (0, 0, 0.1), "tijolo", 0.06, segs=2)
    for s in (-1, 1): cx(0.42, 0.42, 3.1, (s * 2.78, 1.86, 0.1), "creme2", 0.06, segs=2)
    cx(6.05, 4.15, 0.2, (0, 0, 2.95), "creme", 0.06, segs=2)
    for i in range(3): # each tooth: a slope of shingles, a wall of glass
        x0 = -2.85 + i * 1.9
        o = contorno_plano("dente", [(x0, 3.12), (x0 + 1.9, 3.12), (x0 + 1.9, 4.38)], 3.9, (0, 0, 0), M("tijolo")); suave(o, False)
        o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(0, 1.95, 0)
        g = lambda u, t, x0=x0: Vector((x0 - 0.06 + 1.96 * t, 2.05 - 4.1 * u, 3.14 + 1.28 * t))
        escamas(g, 7, lambda t: 12, "telha2", i, volta=False, solta=0.02)
        for k in range(4): cx(0.1, 0.82, 0.86, (x0 + 1.9, -1.4 + k * 0.94, 3.35), "janela", 0.03, segs=1)
        for z in (-2.0, 2.0): fio([(x0 - 0.06, z, 3.14), (x0 + 1.93, z, 4.44), (x0 + 1.93, z, 3.14)], 0.06, "branco", 8)
    # the door
    cx(3.0, 0.2, 2.3, (0.75, 1.92, 0.1), "branco", 0.06, segs=2)
    cx(2.7, 0.22, 2.1, (0.75, 1.93, 0.12), "janela", 0.03, segs=2)
    for i in range(3): cx(2.72, 0.12, 0.27, (0.75, 2.02, 1.92 - i * 0.3), "telha3|nada", 0.05, segs=2)
    if banco: cx(2.0, 0.5, 0.72, (0.5, 2.1, 0.12), "madeira", 0.05, segs=2) # a bench in the doorway
    for x, c in () if not banco else ((0.0, "coral|nada"), (0.45, "dourado"), (0.95, "menta2")): cx(0.3, 0.3, 0.26, (x, 2.12, 0.84), c, 0.06, segs=2)
    letreiro("OFICINA", 0.5, (0.75, 2.08, 2.72), "lampada", 0.07, 0.03)
    vidraca(-1.85, 1.95, 1.1, 1.1, 1.1, "creme")
    def roda(r, dentes, cor):
        pts = []
        for i in range(dentes * 4):
            a = TAU * i / (dentes * 4); q = r if i % 4 in (0, 1) else r * 0.8
            pts.append((math.cos(a) * q, math.sin(a) * q))
        o = contorno_plano("roda", pts, 0.16, (0, 0, 0), M(cor)); suave(o, False); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(0, 0.16, 0)
        o = cil(r * 0.3, 0.26, (0, 0.08, 0), "navy", bevel=0.03, base=False, verts=20); o.rotation_euler = Euler((math.pi / 2, 0, 0))
    grupo(lambda: roda(0.5, 9, "dourado"), (-1.95, 2.0, 2.72)); grupo(lambda: roda(0.32, 7, "telha3|nada"), (-1.28, 2.0, 2.45))
    for s, x in ((1, 2.45),):
        cil(0.3, 0.75, (x, 2.4, 0.1), "telha2|nada", bevel=0.06, verts=20); cil(0.3, 0.75, (x - 0.3, 2.85, 0.1), "coral|nada", bevel=0.06, verts=20)
    chamine(-2.2, -1.2, 3.3, 1.9)
    marca("luz", (0.75, 3.3, 1.2), tipo="luz", cor="#ffc676", raio=5.2)

def portal_festa():
    """The way to the party's house: a gate with the light on inside, balloons tied to it and its name in lights."""
    cx(4.3, 2.0, 0.24, (0, 0.1, -0.08), "creme2", 0.08); cx(3.0, 0.7, 0.14, (0, 1.35, -0.08), "creme", 0.06)
    for s in (-1, 1):
        torno(curva([(0.42, 0), (0.42, 0.36), (0.29, 0.5), (0.27, 2.5), (0.4, 2.72), (0.4, 2.92)]), (s * 1.62, 0, 0.14), "rosa", 22)
        for k in range(3): torno(curva([(0.3, 0), (0.335, 0.08), (0.3, 0.16)], 3), (s * 1.62, 0, 0.95 + k * 0.55), "branco", 22)
        bola(0.3, (s * 1.62, 0, 3.3), "dourado", segs=18)
        folhas([(s * 1.95, 0.15, 0.4, 0.42), (s * 2.1, -0.2, 0.3, 0.36)], "folha2", 60, 0.18, 3 + s)
    cx(2.72, 0.16, 2.62, (0, -0.2, 0.14), "janela", 0.05, segs=2)
    for s in (-1, 1): grupo(lambda: (cx(1.2, 0.1, 2.5, (-s * 0.6, 0, 0), "telha2|nada", 0.05, segs=2), cx(0.72, 0.13, 0.8, (-s * 0.6, 0, 1.4), "janela", 0.05, segs=2), cx(0.72, 0.13, 0.62, (-s * 0.6, 0, 0.35), "branco", 0.05, segs=2), bola(0.075, (-s * 1.05, 0.1, 1.15), "dourado", segs=12)), (s * 1.3, 0.02, 0.16), s * 1.15)
    fio([(-1.62 + 3.24 * k / 16, 0, 2.95 + math.sin(math.pi * k / 16) * 1.0) for k in range(17)], 0.2, "rosa", 12)
    for k in range(9): # bulbs along the arch
        t = (k + 0.5) / 9; bola(0.1, (-1.62 + 3.24 * t, 0.2, 2.95 + math.sin(math.pi * t) * 1.0), "lampada", segs=10)
    cx(2.5, 0.2, 0.76, (0, 0.14, 2.84), "navy", 0.14); letreiro("FESTA", 0.62, (0, 0.26, 3.22), "lampada", 0.06, 0.03)
    for X, lista in ((-1.75, ((-0.35, 0.1, 1.15, "coral"), (0.22, 0.25, 1.5, "flor"), (-0.05, -0.2, 1.9, "ceu"))), (1.75, ((0.35, 0.1, 1.2, "menta2"), (-0.2, 0.25, 1.62, "rosa2"), (0.12, -0.2, 2.0, "dourado")))):
        for dx, dz, dy, cor in lista:
            y = 3.1 + dy; bola(0.34, (X + dx, dz, y), cor + "|nada", (1, 1.16, 1), 20); torno([(0.0, 0.05), (0.06, 0), (0.0, 0.06)], (X + dx, dz, y - 0.44), cor + "|nada", 10)
            fio([(X + dx * (1 - u) ** 1.5, dz * (1 - u), y - 0.42 - u * (dy - 0.35)) for u in [k / 8 for k in range(9)]], 0.014, "branco", 6)
    marca("luz", (0, 1.6, 1.5), tipo="luz", cor="#ffb45e", raio=5.2)

def ginasio():
    """The gym: brick under a barrel roof, a pair of gloves over the door, a ring's corner each side of it."""
    L, D = 5.4, 4.2
    cx(L + 0.7, D + 1.5, 0.3, (0, 0.5, -0.1), "creme2", 0.1)
    cx(L, D, 2.5, (0, 0, 0.1), "tijolo", 0.06, segs=2)
    for s in (-1, 1):
        cx(0.44, 0.44, 2.75, (s * (L / 2 - 0.1), D / 2 - 0.08, 0.1), "creme2", 0.06, segs=2)
        vidraca(s * 1.95, D / 2 + 0.02, 1.15, 0.8, 0.95, "creme")
    R = L / 2 + 0.22
    arco_ = lambda r, k: (math.cos(k) * r, 2.6 + math.sin(k) * r * 0.66)
    o = contorno_plano("frontao", [arco_(R - 0.12, math.pi * i / 28) for i in range(29)], D - 0.1, (0, 0, 0), M("creme")); suave(o, False); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(0, -D / 2 + 0.06, 0)
    g = lambda u, t: Vector((math.cos(math.pi * t) * R, D / 2 + 0.3 - (D + 0.6) * u, 2.6 + math.sin(math.pi * t) * R * 0.66))
    for a, b in ((0.0, 0.5), (1.0, 0.5)): escamas(lambda u, t, a=a, b=b: g(u if a == 0 else 1 - u, a + (b - a) * t), 9, lambda t: 11, "telha2", 2, volta=False, solta=0.02)
    for z in (D / 2 + 0.3, -D / 2 - 0.3): fio([(*arco_(R, math.pi * i / 28)[:1], z, arco_(R, math.pi * i / 28)[1]) for i in range(29)], 0.12, "branco", 10)
    fio([(0, D / 2 + 0.34, 2.6 + R * 0.66), (0, -D / 2 - 0.34, 2.6 + R * 0.66)], 0.1, "dourado", 10)
    # the gloves over the door, tied by their laces
    def luva(cor, s):
        fofo([(0, 0, 0.0, 0.46), (0.05 * s, 0, 0.26, 0.4), (-0.06 * s, 0.02, -0.28, 0.34), (-0.34 * s, 0.16, 0.02, 0.2), (-0.3 * s, 0.18, 0.2, 0.17)], cor, 0.055, 3)
        torno(curva([(0.3, -0.72), (0.34, -0.62), (0.33, -0.42), (0.3, -0.36)], 3), (-0.06 * s, 0, 0), "branco", 24)
        for k in range(3): fio([(-0.2 * s, 0.3, -0.66 + k * 0.1), (0.08 * s, 0.32, -0.6 + k * 0.1)], 0.02, "navy", 6)
    grupo(lambda: luva("coral|nada", 1), (-0.52, D / 2 + 0.28, 3.72), 0.18); grupo(lambda: luva("telha2|nada", -1), (0.52, D / 2 + 0.28, 3.72), -0.18)
    fio([(-0.45, D / 2 + 0.3, 3.0), (-0.3, D / 2 + 0.34, 2.95), (0, D / 2 + 0.36, 3.02), (0.3, D / 2 + 0.34, 2.95), (0.45, D / 2 + 0.3, 3.0)], 0.03, "branco", 6)
    cx(3.5, 0.26, 0.66, (0, D / 2 + 0.16, 2.22), "navy", 0.12); letreiro("GINÁSIO", 0.52, (0, D / 2 + 0.31, 2.55), "lampada", 0.06, 0.03)
    porta(-0.48, D / 2 + 0.04, 0.9, 1.5, "coral", "branco"); porta(0.48, D / 2 + 0.04, 0.9, 1.5, "telha2", "branco")
    # a corner of the ring on each side
    for s, cor in ((-1, "coral"), (1, "telha2")):
        X, Z = s * 2.72, D / 2 + 1.0
        for x, z in ((X, Z), (s * 1.45, Z), (X, D / 2 + 0.1)):
            if (x, z) == (X, D / 2 + 0.1): continue
            torno(curva([(0.15, 0), (0.11, 0.08), (0.11, 1.05), (0.15, 1.1), (0.1, 1.2)], 3), (x, z, 0.16), cor + "|nada", 18)
        for k, kc in enumerate(("branco", "dourado", "branco")): fio([(X, Z, 0.5 + k * 0.28), (s * 2.1, Z, 0.47 + k * 0.28), (s * 1.45, Z, 0.5 + k * 0.28)], 0.032, kc, 8); fio([(X, Z, 0.5 + k * 0.28), (X, D / 2 + 0.05, 0.5 + k * 0.28)], 0.032, kc, 8)
    marca("luz", (0, D / 2 + 1.5, 1.9), tipo="luz", cor="#ffc98a", raio=5.0)

# ---------------------------------------------------------------- the later islands' fronts, at their real size: z is the wall
def coluna(x, z, y, h, r=0.3, cor="creme"):
    torno(curva([(r * 1.35, 0), (r * 1.35, 0.14), (r, 0.28), (r * 0.86, h - 0.35), (r * 1.25, h - 0.14), (r * 1.3, h)], 5), (x, z, y), cor, 26)
def janelas_(xs, z, y, w=1.0, h=1.3, moldura="creme"):
    for x in xs: cx(w + 0.24, 0.16, h + 0.24, (x, z, y - 0.12), moldura, 0.06, segs=3); cx(w, 0.22, h, (x, z, y), "janela", 0.04, segs=2); cx(0.07, 0.26, h, (x, z, y), moldura, 0.02, segs=1); cx(w, 0.26, 0.07, (x, z, y + h * 0.55), moldura, 0.02, segs=1); cx(w + 0.4, 0.34, 0.12, (x, z + 0.05, y - 0.2), moldura, 0.03, segs=2)
def portas_(z, cor, h=2.5):
    cx(2.7, 0.2, h + 0.26, (0, z, 0), "creme", 0.07, segs=3)
    for s in (-1, 1): porta(s * 0.6, z + 0.06, 1.12, h - 0.12, cor, "creme")
def placa_(txt, z, y, w, tam, fundo="navy"): cx(w, 0.24, tam * 1.75, (0, z, y - tam * 0.88), fundo, 0.12, segs=4); letreiro(txt, tam, (0, z + 0.14, y), "lampada", 0.06, 0.03)
def frontao(w, h, z, y, d, cor, moldura):
    o = contorno_plano("frontao", [(-w / 2, 0), (w / 2, 0), (0, h)], d, (0, 0, 0), M(cor)); suave(o, False); o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(0, z - d, y)
    fio([(-w / 2 - 0.15, z + 0.06, y), (0, z + 0.06, y + h + 0.1), (w / 2 + 0.15, z + 0.06, y)], 0.17, moldura, 8); fio([(-w / 2 - 0.15, z + 0.06, y), (w / 2 + 0.15, z + 0.06, y)], 0.17, moldura, 8)

def anel_de_vento():
    """The stone ring that throws whoever steps on it to the high island (the page draws the wind)."""
    cil(1.75, 0.2, (0, 0, -0.16), "creme2", bevel=0.05, verts=56); cil(1.5, 0.1, (0, 0, 0.0), "branco", bevel=0.03, verts=56)
    fio([(*polar(1.12, TAU * i / 48)[:2], 0.1) for i in range(49)], 0.05, "magia" if "magia" in CORES else "luz1", 8)
    for i in range(4):
        x, z, _ = polar(1.62, TAU * (i + .5) / 4); torno(curva([(0.17, -0.1), (0.15, 0.3), (0.2, 0.36)], 3), (x, z, 0), "creme", 16); bola(0.15, (x, z, 0.5), "luz1", segs=14)
    marca("luz", (0, 0, 1.2), tipo="luz", cor="#85a7ff", raio=4.5)
