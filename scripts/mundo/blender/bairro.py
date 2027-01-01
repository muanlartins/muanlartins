# The neighbourhood: an island of its own past the square's bridge (mundo/README.md). A street with lawns, white fences
# and mailboxes that ends in a turning circle round a big tree; each lot is somebody's.
#   blender -b --factory-startup --python scripts/mundo/blender/bairro.py -- <out.glb> [--rapido]
# Its own middle is the origin; the street comes from the west (-x), where the bridge lands.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from terra import *
from trem import estacao, EST_BAIRRO

args = sys.argv[sys.argv.index("--") + 1:]
SAIDA, RAPIDO = os.path.abspath(args[0]), "--rapido" in args
limpar()
em("ilha")
R = random.Random(21)

def borda(a):
    c, s = math.cos(a), math.sin(a) # a: 0 to the south
    r = (abs(s / 34.0) ** 2.5 + abs(c / 25.0) ** 2.5) ** (-1 / 2.5)
    return r * (1 + 0.022 * math.sin(a * 4 + 0.6) + 0.022 * math.sin(a * 7 + 1.2))
def relevo(x, z):
    a = math.atan2(x, z); q = math.hypot(x, z) / borda(a)
    fora = max(0.0, min(1.0, (abs(z) - 13.5) / 5)) if x < 14 else max(0.0, min(1.0, (math.hypot(x - 14, z) - 17) / 4))
    h = fora * (0.5 + 0.5 * math.sin(x * 0.33 + 1.1 * (z > 0) * 2)) * 0.7
    h *= max(0.0, min(1.0, (math.hypot((x - EST_BAIRRO[0]) / 7.5, (z - EST_BAIRRO[1]) / 5.5) - 0.8) / 0.6)) # level where the train stops
    return h - max(0.0, q - 0.93) ** 2 * 170
terreno(borda, relevo, 19.0)
recolher()

# ---------------------------------------------------------------- the street
XF, RF = 14.0, 7.6 # the turning circle's middle and its radius
MEIA = 2.35 # half the road
X0 = -31.5
def rua():
    def faixa(meia, raio, y, h, cor):
        a0 = math.asin(meia / raio)
        pts = [(X0, -meia)] + [(XF - math.cos(a) * raio, -math.sin(a) * raio) for a in [a0 + (TAU - 2 * a0) * i / 72 for i in range(73)]] + [(X0, meia)]
        o = contorno_plano("rua", [(x, -z) for x, z in reversed(pts)], h, (0, 0, y), M(cor)); suave(o, False)
        if o.data.polygons[0].normal.z == 0: pass
    faixa(MEIA + 1.55, RF + 1.55, -0.1, 0.24, "creme2") # the pavement
    faixa(MEIA + 0.16, RF + 0.16, -0.1, 0.27, "branco") # its kerb
    faixa(MEIA, RF, -0.1, 0.285, "asfalto")
rua()
def ladrilhos():
    """The pavement's slabs, along both sides and round the circle."""
    c = MEIA + 0.86
    x = X0 + 0.5
    lim = XF - math.sqrt((RF + 0.86) ** 2 - c * c)
    while x < lim - 0.2:
        for s in (-1, 1): cx(0.94, 1.24, 0.07, (x, s * c, 0.12), R.choice(["creme", "creme2", "branco", "creme"]) + "|pedra", 0.03, segs=2)
        x += 0.99
    n = 50
    a0 = math.asin(c / (RF + 0.86)) + 0.03
    for i in range(n + 1):
        a = a0 + (TAU - 2 * a0) * i / n
        cx(0.94, 1.24, 0.07, (XF - math.cos(a) * (RF + 0.86), -math.sin(a) * (RF + 0.86), 0.12), R.choice(["creme", "creme2", "branco", "creme"]) + "|pedra", 0.03, rot=math.atan2(-math.cos(a), -math.sin(a)), segs=2)
ladrilhos()
for i in range(16): cx(1.1, 0.16, 0.02, (X0 + 5.4 + i * 1.95, 0, 0.18), "branco|nada", 0.01, segs=1) # the dashes
for i in range(7): cx(1.5, 0.42, 0.02, (X0 + 2.4, -1.95 + i * 0.65, 0.18), "branco|nada", 0.01, segs=1) # a crossing by the bridge
recolher()

# the green in the circle: the neighbourhood's oldest tree, a bench round it
def roda():
    torno(curva([(3.15, -0.1), (3.15, 0.34), (3.0, 0.4), (2.85, 0.3)], 3), (0, 0, 0), "branco", 56)
    o = torno([(2.9, 0.26), (1.5, 0.42), (0.0, 0.5)], (0, 0, 0), "grama", 48); o["aberto"] = 0
    arvore(0, 0, 0.4, 2.15, "cereja", 12)
    for i in range(10): # the bench
        a = TAU * i / 10
        x, z, _ = polar(1.5, a)
        cx(0.94, 0.46, 0.09, (x, z, 0.84), "madeira|madeira", 0.03, rot=a, segs=2)
        x, z, _ = polar(1.5, a + TAU / 20); cil(0.05, 0.45, (x, z, 0.42), "navy", bevel=0.01, verts=10)
    for i in range(26):
        a = R.random() * TAU; r = R.uniform(2.1, 2.7); x, z, _ = polar(r, a); florzinha(x, z, 0.33, R.choice(["flor", "flor2", "flor3", "branco"]), 1.4)
    for g in (20, 140, 260): marca("luz", polar(2.4, math.radians(g), 1.4), tipo="luz", cor="#ffb8d0", raio=4.0)
grupo(roda, (XF, 0, 0.06))

# ---------------------------------------------------------------- the lots
E = 1.22
OCUPADO, RETOS, BLOQUEIO = [], [], [] # circles (x, z, r); boxes turned (x, z, half w, half d, turn)
def lote(casa, x, z, giro, frente, larg, semente, extra=None, viva=False, corr=0.0):
    """A house at (x, z) turned to its street, `frente` from its middle to the pavement, on a lot `larg` wide."""
    Q = random.Random(semente)
    y = relevo(x, z)
    grupo(casa, (x, z, y + 0.03), giro, E)
    C, S = math.cos(giro), math.sin(giro)
    L = lambda a, b: (x + a * C + b * S, z - a * S + b * C) # the lot's own right and front
    RETOS.append((x, z, 3.35, 2.75, giro))
    # the path from the door
    pt = corr
    b = 2.75
    while b < frente - 0.2:
        px, pz = L(pt + math.sin(b * 1.3) * 0.08, b)
        cx(1.05, 0.62, 0.12, (px, pz, relevo(px, pz) - 0.06), Q.choice(["creme", "creme2", "branco"]) + "|pedra", 0.05, rot=giro + Q.uniform(-.05, .05), segs=2)
        BLOQUEIO.append((px, pz, 0.62)); b += 0.72
    f, m = frente - 0.12, larg / 2
    vao = 0.75
    lados = [((-m, f), (pt - vao, f)), ((pt + vao, f), (m, f))]
    if extra != "garagem":
        for a, b_ in lados:
            if viva: cerca_viva(L(*a), L(*b_), relevo, semente=semente)
            else: cerca(L(*a), L(*b_), relevo)
    else: # the drive takes the garage's side
        gx = -1.68 * E
        k = 2.2
        while k < frente:
            px, pz = L(gx, k); cx(1.75, 0.52, 0.1, (px, pz, relevo(px, pz) - 0.045), "asfalto|pedrinhas", 0.03, rot=giro, segs=2); BLOQUEIO.append((px, pz, 1.0)); k += 0.55
        cerca(L(pt + vao, f), L(m, f), relevo)
        grupo(cesta, (*L(gx - 1.55, 2.5), 0.0), giro)
    # the sides, back to the house's line
    for s in (-1, 1):
        if extra == "garagem" and s < 0: continue
        (cerca_viva if viva else cerca)(L(s * m, f), L(s * m, f - 3.0), relevo)
    grupo(lambda: caixa_carta(Q.choice(["coral|nada", "telha2|nada", "telha3|nada", "dourado", "branco"])), (*L(pt + vao + 0.38, frente + 0.12), 0.12), giro)
    # beds under the windows, bushes at the corners
    for s in (-1, 1):
        px, pz = L(pt + s * 1.75, 2.95 if extra != "garagem" or s > 0 else 9)
        if extra == "garagem" and s < 0: continue
        grupo(lambda: canteiro(1.5, 0.5, semente + s), (px, pz, relevo(px, pz)), giro); BLOQUEIO.append((px, pz, 0.7))
        px, pz = L(s * (m - 0.75), 2.4); moita(px, pz, relevo(px, pz), Q.uniform(0.8, 1.1), Q.choice(["folha2", "folha"]), Q.choice(["flor2", "flor", "flor3"]), semente + s)
        BLOQUEIO.append((px, pz, 0.5))
    recolher()

FR = 5.75
Zr = MEIA + 1.6 + FR
ruas = [ # x, casa, extra, hedge, door's x
    (-23.6, -1, casa_chale("ceu", "telha1", "dourado", "telha2", 1), None, False, 0.0), (-14.2, -1, casa_cogumelo("creme", "telha3", "coral", 2), None, True, 0.0), (-4.8, -1, casa_terrea("manteiga", "telha2", "coral", "telha2", 3), "garagem", False, -0.42 * E),
    (-23.6, 1, casa_torreta("rosa", "telha4", "menta2", "lilas2", 4), None, False, -0.85 * E), (-14.2, 1, casa_terrea("menta", "telha5", "dourado", "telha5", 5), "garagem", False, -0.42 * E), (-4.8, 1, casa_chale("creme", "telha3", "coral", "telha3", 6), None, True, 0.0)]
for x, s, casa, extra, viva, cp in ruas:
    lote(casa, x, s * Zr, 0.0 if s < 0 else math.pi, FR, 8.4, round(x * 10 + s), extra, viva, cp)
for g, casa, viva, cp in ((-62, casa_cogumelo("rosa", "telha2", "dourado", 7), False, 0.0), (-20.5, casa_torreta("ceu", "telha1", "dourado", "telha1", 8), False, -0.85 * E), (20.5, casa_chale("menta", "telha4", "coral", "telha4", 9), False, 0.0), (62, casa_cogumelo("manteiga", "telha5", "telha3|nada", 10), True, 0.0)):
    a = math.radians(g); r = RF + 1.6 + FR
    lote(casa, XF + math.cos(a) * r, math.sin(a) * r, -a - math.pi / 2, FR, 7.6 if abs(g) < 40 else 7.6, 200 + g, None, viva, cp)

# lamps on the pavement, a hydrant, the street's sign
for x, s in ((-27.6, 1), (-18.9, -1), (-9.5, 1), (-0.4, -1), (2.6, 1)):
    z = s * (MEIA + 0.38); poste(x, z, 0.16, 2.9); marca("luz", (x, z, 3.1), tipo="luz", cor="#ffcb7a", raio=6.6)
for g in (-41, 0, 41):
    a = math.radians(g); x, z = XF + math.cos(a) * (RF + 0.4), math.sin(a) * (RF + 0.4); poste(x, z, 0.16, 2.9); marca("luz", (x, z, 3.1), tipo="luz", cor="#ffcb7a", raio=6.6)
grupo(hidrante, (-9.4, -(MEIA + 0.45), 0.17))
def placa():
    fio([(0, 0, 0), (0, 0, 2.5)], 0.05, "navy"); bola(0.08, (0, 0, 2.55), "dourado", segs=12)
    cx(1.75, 0.07, 0.36, (0, 0.03, 2.05), "telha3|nada", 0.05, segs=2); letreiro("RUA DA TORCIDA", 0.17, (0, 0.08, 2.23), "branco", 0.02)
grupo(placa, (X0 + 1.2, MEIA + 0.5, 0.15), -math.pi / 2 + 0.5)

# the train's stop behind the houses, and the stones to it between two lots
grupo(lambda: estacao("VIZINHANÇA"), (*EST_BAIRRO, 0.45), math.pi)
z = MEIA + 1.9
while z < EST_BAIRRO[1] - 2.6:
    px, pz = EST_BAIRRO[0] + math.sin(z * 1.1) * 0.05, z
    cx(0.86, 0.6, 0.12, (px, pz, relevo(px, pz) - 0.06), R.choice(["creme", "creme2", "branco"]) + "|pedra", 0.05, rot=R.uniform(-.06, .06), segs=2); BLOQUEIO.append((px, pz, 0.6)); z += 0.72
for x in range(-4, 5, 2): BLOQUEIO.append((EST_BAIRRO[0] + x, EST_BAIRRO[1] + 0.3, 2.3)); OCUPADO.append((EST_BAIRRO[0] + x, EST_BAIRRO[1], 2.0))
recolher()

# ---------------------------------------------------------------- what grows
def no_reto(x, z, folga):
    for a, b, w, d, g in RETOS:
        u, v = x - a, z - b
        p, q = u * math.cos(g) - v * math.sin(g), u * math.sin(g) + v * math.cos(g)
        if abs(p) < w + folga and abs(q) < d + folga: return True
    return False
def livre(x, z, folga=0.0):
    if math.hypot(x, z) > borda(math.atan2(x, z)) * (0.985 if folga <= 0 else 0.93): return False
    if x < XF and abs(z) < MEIA + 1.62 + folga: return False
    if math.hypot(x - XF, z) < RF + 1.62 + folga: return False
    if no_reto(x, z, folga): return False
    return all(math.hypot(x - a, z - b) > q + folga for a, b, q in BLOQUEIO) and all(math.hypot(x - a, z - b) > q + folga for a, b, q in OCUPADO)
n = 0
for t in range(1500): # trees behind the houses and between the lots
    if n >= 26: break
    x, z = R.uniform(-32, 32), R.uniform(-24, 24)
    if abs(z) < 13.2 and x < 12: continue
    if math.hypot(x - XF, z) < 16.5 or not livre(x, z, 1.0): continue
    arvore(x, z, relevo(x, z), R.uniform(0.95, 1.5), R.choice(["folha", "folha", "folha2", "cereja"]), t); OCUPADO.append((x, z, 1.5)); n += 1; recolher()
for x, z, k, c in ((-18.9, 9.2, 1.0, "folha"), (-18.9, -9.6, 1.15, "cereja2"), (-9.5, -9.4, 0.95, "folha2"), (-0.6, 9.4, 1.0, "cereja"), (-29.6, -8.4, 1.1, "folha2"), (-29.8, 8.0, 1.0, "folha")):
    arvore(x, z, relevo(x, z), k, c, round(x * 7 + z)); OCUPADO.append((x, z, 0.35)); recolher()
n = 0
for t in range(1500):
    if n >= 40: break
    x, z = R.uniform(-33, 33), R.uniform(-24, 24)
    if (abs(z) < 12.5 and x < 12) or not livre(x, z, 0.5): continue
    moita(x, z, relevo(x, z), R.uniform(0.7, 1.2), R.choice(["folha2", "folha"]), R.choice([None, "flor2", "flor", "flor3"]), t); OCUPADO.append((x, z, 0.4)); n += 1; recolher()
for t in range(420):
    x, z = R.uniform(-33, 33), R.uniform(-24, 24)
    if livre(x, z, 0.1): florzinha(x, z, relevo(x, z), R.choice(["flor", "flor2", "flor3", "branco"]), R.uniform(0.9, 1.5))
gramado(SAIDA.replace(".glb", ".grama"), ((-35, -26), (35, 26)), lambda x, z: livre(x, z, -0.05), relevo)
terminar(SAIDA, RAPIDO)
