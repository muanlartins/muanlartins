# What the birthday gives and keeps (festa/presentes.js, festa/varal.js; 2027-01-01, Luan: "distribuir o bolo e abrir os
# presentes, com aleatoriedade e raridade… mais uma cara de festa e menos de um evento temporário"), built with
# aniversario.py's tools and baked like it (construir.py lembrancas). Each piece is one object at its own origin, laid
# out apart here; the page puts them where they go:
#   caixa_0…3, tampa_0…3   the four gift boxes, open, and their lids with the bow (a lid's origin is its box's floor)
#   item_<id>              what's inside (presentes.js's ITENS has the same ids), standing on its origin, facing +z
#   coroa                  the crown of whoever's birthday it is, its rim at the origin (the party hat's place)
#   pedestal               the round stand a gift is opened on, PEDESTAL high
#   bolo_2, bolo_3         the cake as it's served: the top tiers gone; then most of the bottom ones
#   copo                   the toast's glass
# and, for the photographs, apart (construir.py varal): the two posts, the cord and its pegs.
import json, math, random
from base import caixa, mat, em, malha, marca, objeto, pintar, P
import aniversario as an
from aniversario import _m, torno, esfera, cilindro, tubo, letra, peca, TAU

MARGEM = 0.0012
PEDESTAL = 0.42

def mm():
    m = _m()
    m.update({
        "cinza": mat("cinza_brinq", "#8f97a8", "liso"),
        "grafite": mat("grafite_brinq", "#2b3040", "liso"),
        "branco": mat("branco_brinq", "#f4f5f7", "liso"),
        "marrom": mat("pelucia", "#b9793f", "tecido", cor2="#c98a4f"),
        "marrom_claro": mat("pelucia_clara", "#eccb98", "tecido"),
        "madeira_v": mat("madeira_violao", "#c9803a", "madeira", cor2="#e0a055", escala=2.0),
        "braco_v": mat("braco_violao", "#5a3420", "liso"),
        "barro": mat("barro_vaso", "#c9653c", "terracota"),
        "cacto": mat("cacto", "#4c9a55", "liso"),
        "terra_v": mat("terra_vaso", "#4b3226", "liso"),
        "ciano": mat("ciano_luz", "#49d6ff", "emissao", forca=1.1),
        "magenta": mat("magenta_luz", "#ff4fb0", "emissao", forca=1.1),
        "laranja_luz": mat("laranja_luz", "#ff9a3a", "emissao", forca=1.2),
        "roxo": mat("roxo_brinq", "#6b46c9", "liso"),
        "ouro_vivo": mat("ouro_vivo", "#f2bd3a", "metal"),
        "panetone": mat("panetone_massa", "#b8743a", "tecido", cor2="#cf8f4f"),
    })
    return m

# ---------------------------------------------------------------- small tools
def elipsoide(pos, rx, ry, rz, material, segs=18):
    """Radii across (x), up (y), deep (z)."""
    esfera("e", 1.0, pos, material, escala=(rx, rz, ry), segs=segs)

def placa(pontos, z0, z1, material, liso=False):
    """An outline [(x, y)…] (counter-clockwise from the front) given depth from z0 to z1."""
    n = len(pontos)
    vs = [(x, z1, y) for x, y in pontos] + [(x, z0, y) for x, y in pontos]
    fs = [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, n + i, n + (i + 1) % n, (i + 1) % n] for i in range(n)]
    malha("placa", vs, fs, material, liso=liso)

def disco_z(x, y, z, r, esp, material, n=28, r2=None):
    """A disc facing the front (+z), its back at z."""
    cilindro("d", r, esp, (x, z, y), material, verts=n, r2=r2, rx=math.pi / 2)

def aro(x, y, z, r, raio, material, plano="xy", n=36, verts=8):
    ps = []
    for i in range(n + 1):
        a = i / n * TAU
        c, s = math.cos(a) * r, math.sin(a) * r
        ps.append((x + c, z, y + s) if plano == "xy" else (x + c, z + s, y) if plano == "xz" else (x, z + c, y + s))
    tubo("aro", ps, raio, material, verts=verts)

def roda_x(x, y, z, r, larg, pneu, calota, n=24):
    """A wheel on the x axis."""
    vs, fs = [], []
    perfil = [(-larg / 2, r * 0.6), (-larg / 2, r * 0.92), (-larg * 0.3, r), (larg * 0.3, r), (larg / 2, r * 0.92), (larg / 2, r * 0.6)]
    k = len(perfil)
    for i in range(n):
        a = i / n * TAU
        for dx, rr in perfil:
            vs.append((x + dx, z + math.cos(a) * rr, y + math.sin(a) * rr))
    for i in range(n):
        j = (i + 1) % n
        for q in range(k):
            p = (q + 1) % k
            fs.append([i * k + q, j * k + q, j * k + p, i * k + p])
    malha("pneu", vs, fs, pneu)
    for s in (-1, 1):
        vs = [(x + s * larg * 0.42, z, y)] + [(x + s * larg * 0.36, z + math.cos(i / n * TAU) * r * 0.64, y + math.sin(i / n * TAU) * r * 0.64) for i in range(n)]
        malha("calota", vs, [[0, 1 + i, 1 + (i + 1) % n] if s > 0 else [0, 1 + (i + 1) % n, 1 + i] for i in range(n)], calota, liso=False)

def estrela(x, y, z, r, esp, material):
    est = []
    for i in range(10):
        a = i / 10 * TAU
        rr = r if i % 2 == 0 else r * 0.45
        est.append((x + math.sin(a) * rr, y + math.cos(a) * rr))
    vs = [(px, z, py) for px, py in est] + [(px, z + 0.001, py) for px, py in est] + [(x, z + esp, y)]
    malha("estrela", vs, [[10 + i, 10 + (i + 1) % 10, 20] for i in range(10)] + [list(range(10))], material, liso=False)

def sigma(altura, prof, material, x=0.0, y=0.0, z=0.0):
    """The channel's Σ, upright, its middle at (x, y): a polygon of our own (the font may lack it)."""
    h = altura / 2
    w = h * 0.74
    e = h * 0.3
    p = [(-w, h), (w, h), (w, h - e * 1.55), (w - e * 0.55, h - e * 1.55), (w - e * 0.75, h - e), (-w + e * 1.75, h - e), (w * 0.28, 0),
         (-w + e * 1.75, -h + e), (w - e * 0.75, -h + e), (w - e * 0.55, -h + e * 1.55), (w, -h + e * 1.55), (w, -h), (-w, -h), (-w, -h + e * 0.8), (-w * 0.28, 0), (-w, h - e * 0.8)]
    placa([(x + a, y + b) for a, b in reversed(p)], z, z + prof, material)

# ---------------------------------------------------------------- the boxes
CAIXAS = ((0.38, 0.34, 0.3, "fita", "amarelo", None), (0.3, 0.3, 0.36, "rosa", "glace", None), (0.44, 0.34, 0.24, "creme", "verm", "terra"), (0.32, 0.32, 0.28, "amarelo", "fita", None))

def caixa_aberta(w, d, h, papel, fita, bolinhas):
    m = mm()
    e, hh = 0.014, h * 0.8
    for s in (-1, 1):
        caixa("lado", e, d, hh, (s * (w - e) / 2, 0, 0), m[papel], bevel=0.003, segs=1)
        caixa("lado", w - 2 * e, e, hh, (0, s * (d - e) / 2, 0), m[papel], bevel=0.003, segs=1)
        caixa("fita", e, 0.036, hh + 0.001, (s * (w / 2 + 0.001), 0, 0), m[fita], bevel=0.002, segs=1)
        caixa("fita", 0.036, e, hh + 0.001, (0, s * (d / 2 + 0.001), 0), m[fita], bevel=0.002, segs=1)
    caixa("fundo", w - 2 * e, d - 2 * e, e, (0, 0, 0.002), m[papel])
    # tissue paper crumpled at the mouth
    for i in range(26):
        a = i / 26 * TAU
        px, pz = math.cos(a) * (w / 2 - 0.072), math.sin(a) * (d / 2 - 0.072)
        y = hh - 0.03 + random.uniform(0, 0.045)
        q = random.uniform(0.03, 0.05)
        malha("seda", [(px - q, pz, hh - 0.09), (px + q, pz + q, hh - 0.09), (px + q * 0.6, pz - q * 0.5, y), (px - q * 0.7, pz + q * 0.5, y + 0.012)], [[0, 1, 2, 3]], m["glace"], liso=False, espessura=0.002)
    if bolinhas:
        for s in (-1, 1):
            for i in range(3):
                for sx in (-1, 1):
                    for j in range(2):
                        cilindro("bola", 0.013, 0.004, (sx * w * (0.2 + 0.13 * j), s * (d / 2 + 0.0015), h * (0.13 + 0.22 * i)), m[bolinhas], verts=12, rx=math.pi / 2, base=False)

def tampa(w, d, h, papel, fita, bolinhas):
    m = mm()
    y0 = h * 0.77
    hh = h * 0.24
    e = 0.012
    W, D = w + 0.02, d + 0.02
    caixa("t", W, D, e, (0, 0, y0 + hh - e), m[papel], bevel=0.004, segs=2)
    for s in (-1, 1):
        caixa("t", e, D, hh, (s * (W - e) / 2, 0, y0), m[papel], bevel=0.003, segs=1)
        caixa("t", W, e, hh, (0, s * (D - e) / 2, y0), m[papel], bevel=0.003, segs=1)
    caixa("f", 0.038, D + 0.006, hh + 0.005, (0, 0, y0), m[fita], bevel=0.003, segs=1)
    caixa("f", W + 0.006, 0.038, hh + 0.005, (0, 0, y0), m[fita], bevel=0.003, segs=1)
    y = y0 + hh + 0.006
    for k in range(6):
        a = k / 6 * TAU
        c, s = math.cos(a), math.sin(a)
        R = min(w, d) * 0.34
        tubo("laco", [(0, 0, y), (c * R * 0.5, s * R * 0.5, y + R * 0.75), (c * R, s * R, y + R * 0.55), (c * R * 0.75, s * R * 0.75, y + R * 0.1), (0, 0, y)], 0.013, m[fita], verts=6)
    esfera("no", 0.024, (0, 0, y + 0.014), m[fita], segs=10)

# ---------------------------------------------------------------- what's inside
def i_meias(m):
    for s, c, c2 in ((-1, "fita", "amarelo"), (1, "fita", "amarelo")):
        x = s * 0.075
        perna = [(x, -0.02, 0.36), (x, -0.02, 0.25), (x, -0.02, 0.14), (x, 0.0, 0.075), (x, 0.06, 0.05), (x, 0.13, 0.05)]
        tubo("meia", perna, 0.047, m[c], verts=14)
        esfera("bico", 0.048, (x, 0.135, 0.05), m[c2], segs=14)
        esfera("calcanhar", 0.05, (x, -0.024, 0.07), m[c2], segs=14)
        for y in (0.2, 0.25, 0.3):
            torno("lista", [(0.0478, 0), (0.0495, 0.006), (0.0478, 0.022)], m[c2], n=18, pos=(x, -0.02, y))
        torno("cano", [(0.047, 0), (0.054, 0.004), (0.054, 0.04), (0.046, 0.045), (0.03, 0.03)], m["glace"], n=18, pos=(x, -0.02, 0.34))

def i_caneca(m):
    torno("caneca", [(0, 0), (0.1, 0), (0.112, 0.012), (0.112, 0.23), (0.106, 0.238), (0.098, 0.23), (0.098, 0.03), (0, 0.025)], m["branco"], n=36)
    torno("faixa", [(0.1125, 0.015), (0.1135, 0.02), (0.1135, 0.032), (0.1125, 0.036)], m["fita"], n=36)
    cilindro("cafe", 0.098, 0.004, (0, 0, 0.2), m["chocolate"], verts=30)
    tubo("asa", [(0.1, 0, 0.19), (0.15, 0, 0.195), (0.18, 0, 0.16), (0.18, 0, 0.1), (0.15, 0, 0.06), (0.1, 0, 0.055)], 0.016, m["fita"], verts=10)
    # the Σ bent round its front
    h = len(__import__("bpy").data.objects)
    antes = set(__import__("bpy").data.objects)
    sigma(0.12, 0.006, m["fita"], 0, 0.13, 0.109)

def i_panetone(m):
    torno("forma", [(0, 0), (0.13, 0), (0.145, 0.15), (0.142, 0.155), (0, 0.15)], m["fita"], n=40, ondas=lambda a, k, r, y: (r * (1 + (0.025 * math.sin(a * 20) if k in (1, 2) else 0)), y))
    torno("friso", [(0.1375, 0.06), (0.1435, 0.066), (0.1445, 0.096), (0.1405, 0.1)], m["ouro"], n=40)
    torno("massa", [(0.14, 0.14), (0.165, 0.18), (0.17, 0.22), (0.15, 0.275), (0.1, 0.315), (0.04, 0.332), (0, 0.334)], m["panetone"], n=32)
    for i in range(46):
        a, b = random.uniform(0, TAU), random.uniform(0.1, 1.35)
        r = 0.166
        esfera("fruta", random.uniform(0.008, 0.013), (math.sin(a) * math.cos(b) * r, math.cos(a) * math.cos(b) * r, 0.2 + math.sin(b) * 0.132), m[random.choice(["verm", "verde", "amarelo", "recheio"])], segs=7)

def i_cacto(m):
    torno("vaso", [(0, 0), (0.085, 0), (0.115, 0.12), (0.125, 0.12), (0.125, 0.15), (0.108, 0.15), (0.1, 0.13), (0, 0.13)], m["barro"], n=30)
    cilindro("terra", 0.102, 0.006, (0, 0, 0.13), m["terra_v"], verts=24)
    def gomos(x, y, z, r, h, n=9):
        torno("cacto", [(r * 0.8, 0), (r, h * 0.3), (r, h * 0.7), (r * 0.8, h * 0.88), (r * 0.4, h * 0.97), (0, h)], m["cacto"], n=n * 4, pos=(x, z, y), ondas=lambda a, k, rr, yy: (rr * (1 + 0.07 * math.cos(a * n)), yy))
        for i in range(n):
            a = i / n * TAU
            for q in range(4):
                esfera("espinho", 0.0048, (x + math.sin(a) * r * 1.06, z + math.cos(a) * r * 1.06, y + h * (0.25 + q * 0.15)), m["glace"], segs=5)
    gomos(0, 0.12, 0, 0.066, 0.26)
    for s, y, h in ((-1, 0.22, 0.1), (1, 0.26, 0.085)):
        tubo("braco", [(s * 0.05, 0, y), (s * 0.1, 0, y), (s * 0.118, 0, y + 0.03)], 0.03, m["cacto"], verts=10)
        gomos(s * 0.118, y + 0.015, 0, 0.034, h, 7)
    for i in range(7):
        a = i / 7 * TAU
        elipsoide((math.sin(a) * 0.022, math.cos(a) * 0.022, 0.388), 0.016, 0.01, 0.016, m["rosa"], 8)
    esfera("miolo", 0.014, (0, 0, 0.394), m["amarelo"], segs=8)

def i_despertador(m):
    cy = 0.19
    disco_z(0, cy, -0.05, 0.135, 0.09, m["verm"], 40)
    disco_z(0, cy, 0.04, 0.12, 0.006, m["branco"], 40)
    aro(0, cy, 0.042, 0.127, 0.013, m["ouro"], n=40)
    for i in range(12):
        a = i / 12 * TAU
        disco_z(math.sin(a) * 0.1, cy + math.cos(a) * 0.1, 0.045, 0.009 if i % 3 == 0 else 0.005, 0.003, m["grafite"], 10)
    tubo("hora", [(0, 0.052, cy), (-0.045, 0.052, cy + 0.03)], 0.007, m["grafite"], verts=6)
    tubo("minuto", [(0, 0.056, cy), (0.045, 0.056, cy + 0.07)], 0.005, m["grafite"], verts=6)
    disco_z(0, cy, 0.05, 0.012, 0.01, m["ouro"], 14)
    for s in (-1, 1):
        tubo("pe", [(s * 0.07, 0, 0.085), (s * 0.11, 0.01, 0.012)], 0.013, m["ouro"], verts=8)
        esfera("pe_b", 0.017, (s * 0.112, 0.01, 0.017), m["ouro"], segs=10)
        elipsoide((s * 0.075, 0, 0.335), 0.05, 0.036, 0.045, m["ouro"], 16)
        tubo("haste", [(s * 0.05, 0, 0.3), (s * 0.072, 0, 0.335)], 0.008, m["cinza"], verts=6)
    tubo("martelo", [(0, 0, 0.31), (0, 0, 0.37)], 0.007, m["cinza"], verts=6)
    esfera("martelo_b", 0.017, (0, 0, 0.375), m["cinza"], segs=10)
    tubo("alca", [(-0.06, 0, 0.365), (-0.035, 0, 0.4), (0.035, 0, 0.4), (0.06, 0, 0.365)], 0.008, m["ouro"], verts=6)

def i_bone(m):
    torno("copa", [(0.15, 0.03), (0.152, 0.07), (0.14, 0.12), (0.1, 0.165), (0.05, 0.188), (0, 0.194)], m["fita"], n=36)
    for i in range(6):
        a = i / 6 * TAU + 0.52
        tubo("costura", [(math.sin(a) * r, math.cos(a) * r, y) for r, y in ((0.1525, 0.04), (0.154, 0.07), (0.142, 0.121), (0.102, 0.166), (0.052, 0.189), (0.0, 0.196))], 0.003, m["azulc"], verts=5)
    esfera("botao", 0.014, (0, 0, 0.197), m["amarelo"], segs=10)
    # the peak: a curved tongue forward
    vs, fs, N, M = [], [], 14, 6
    for j in range(M + 1):
        for i in range(N + 1):
            a = -1.05 + 2.1 * i / N
            r = 0.148 + (0.13 * math.cos(a * 0.95) ** 0.7) * j / M
            x = math.sin(a) * r * (1.0 if j < 2 else 0.98)
            vs.append((x, math.cos(a) * r, 0.04 - 0.02 * (j / M) ** 1.5 - 1.3 * x * x))
    for j in range(M):
        for i in range(N):
            k = j * (N + 1) + i
            fs.append([k, k + 1, k + N + 2, k + N + 1])
    malha("aba", vs, fs, m["amarelo"], espessura=0.01)
    torno("carneira", [(0.151, 0.028), (0.155, 0.032), (0.155, 0.05), (0.152, 0.054)], m["glace"], n=36)
    sigma(0.085, 0.01, m["glace"], 0, 0.115, 0.138)

def i_urso(m):
    c, cl = m["marrom"], m["marrom_claro"]
    elipsoide((0, 0, 0.13), 0.105, 0.115, 0.09, c)
    elipsoide((0, 0.05, 0.13), 0.068, 0.078, 0.05, cl)
    elipsoide((0, 0.0, 0.305), 0.1, 0.09, 0.085, c)
    elipsoide((0, 0.075, 0.285), 0.045, 0.034, 0.03, cl)
    elipsoide((0, 0.104, 0.3), 0.016, 0.011, 0.01, m["preto"], 10)
    tubo("boca", [(-0.022, 0.1, 0.281), (-0.01, 0.104, 0.272), (0, 0.105, 0.278), (0.01, 0.104, 0.272), (0.022, 0.1, 0.281)], 0.003, m["preto"], verts=5)
    for s in (-1, 1):
        elipsoide((s * 0.075, -0.005, 0.38), 0.036, 0.036, 0.02, c, 14)
        elipsoide((s * 0.075, 0.01, 0.38), 0.022, 0.022, 0.012, cl, 12)
        esfera("olho", 0.0125, (s * 0.038, 0.077, 0.322), m["preto"], segs=10)
        esfera("olho_b", 0.004, (s * 0.038 + 0.004, 0.088, 0.327), m["branco"], segs=6)
        elipsoide((s * 0.115, 0.03, 0.17), 0.034, 0.068, 0.034, c, 14)
        elipsoide((s * 0.07, 0.085, 0.045), 0.043, 0.043, 0.07, c, 14)
        elipsoide((s * 0.07, 0.148, 0.048), 0.028, 0.028, 0.01, cl, 12)
    for s in (-1, 1):
        elipsoide((s * 0.036, 0.072, 0.215), 0.034, 0.022, 0.014, m["verm"], 12)
    esfera("gravata", 0.013, (0, 0.084, 0.215), m["verm"], segs=9)

def i_headset(m):
    cy = 0.18
    tubo("arco", [(math.cos(i / 20 * math.pi) * 0.14, 0, cy + math.sin(i / 20 * math.pi) * 0.16) for i in range(21)], 0.015, m["grafite"], verts=10)
    tubo("arco_almofada", [(math.cos((0.2 + 0.6 * i / 14) * math.pi) * 0.128, 0, cy + math.sin((0.2 + 0.6 * i / 14) * math.pi) * 0.145) for i in range(15)], 0.018, m["fita"], verts=10)
    for s in (-1, 1):
        n = 26
        for r, x0, x1, c in ((0.072, 0.112, 0.145, "preto"), (0.078, 0.14, 0.172, "grafite"), (0.05, 0.17, 0.178, "ciano")):
            vs = [(s * xx, math.cos(i / n * TAU) * r, 0.13 + math.sin(i / n * TAU) * r * 1.15) for xx in (x0, x1) for i in range(n)]
            malha("fone", vs, [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)] + [list(range(n)), list(range(n, 2 * n))], m[c], liso=False)
    tubo("mic", [(-0.16, 0.05, 0.1), (-0.15, 0.12, 0.07), (-0.09, 0.16, 0.055), (-0.05, 0.165, 0.055)], 0.007, m["grafite"], verts=7)
    elipsoide((-0.045, 0.165, 0.055), 0.022, 0.014, 0.014, m["preto"], 10)

def i_bola(m):
    R, cy = 0.16, 0.16
    esfera("nucleo", R * 0.925, (0, 0, cy), m["ciano"], segs=30)
    # a cage of hexagons and pentagons over a lit core: the 32 faces' middles, each a plate
    fi = (1 + 5 ** 0.5) / 2
    ico = []
    for a in (-1, 1):
        for b in (-fi, fi):
            ico += [(0, a, b), (a, b, 0), (b, 0, a)]
    def uni(v):
        n = math.sqrt(sum(c * c for c in v))
        return tuple(c / n for c in v)
    ico = [uni(v) for v in ico]
    faces = [(i, j, k) for i in range(12) for j in range(i + 1, 12) for k in range(j + 1, 12) if all(math.dist(ico[p], ico[q]) < 1.1 for p, q in ((i, j), (j, k), (i, k)))]
    cent = [(v, 5) for v in ico] + [(uni(tuple(sum(ico[q][c] for q in f) for c in range(3))), 6) for f in faces]
    from mathutils import Vector
    for c, n in cent:
        c = Vector(c)
        viz = sorted((Vector(o) for o in ico), key=lambda o: (o - c).length)
        ref = viz[1] if n == 5 else viz[0]
        u = (ref - c * ref.dot(c)).normalized()
        w = c.cross(u)
        ang = 0.31 if n == 5 else 0.375
        vs = []
        for rr, k in ((R * 0.97, 1.0), (R * 1.015, 0.93)):
            for i in range(n):
                g = i / n * TAU + (math.pi / 6 if n == 6 else 0)
                d = (c + (u * math.cos(g) + w * math.sin(g)) * math.tan(ang) * k).normalized() * rr
                vs.append((d.x, d.y, cy + d.z))
        malha("gomo", vs, [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)] + [list(range(n, 2 * n))], m["cinza"] if n == 6 else m["grafite"], liso=False)

def i_violao(m):
    def corpo(k=1.0):
        pts = []
        for i in range(48):
            a = i / 48 * TAU
            y = math.cos(a) * 0.135
            larg = 0.105 - 0.018 * (y / 0.135) - 0.03 * math.exp(-((y - 0.02) / 0.04) ** 2)
            pts.append((-math.sin(a) * larg * k * (1 if abs(math.sin(a)) > 0.02 else 1), 0.15 + y * k))
        return pts
    placa(corpo(), -0.035, 0.035, m["braco_v"])
    placa(corpo(0.96), 0.034, 0.039, m["madeira_v"])
    disco_z(0, 0.175, 0.037, 0.034, 0.004, m["preto"], 24)
    aro(0, 0.175, 0.041, 0.037, 0.0035, m["ouro"], n=28, verts=6)
    caixa("cavalete", 0.07, 0.014, 0.014, (0, 0.044, 0.09), m["braco_v"], bevel=0.003)
    caixa("braco", 0.032, 0.022, 0.24, (0, 0.036, 0.265), m["braco_v"], bevel=0.003)
    for i in range(9):
        caixa("traste", 0.033, 0.004, 0.003, (0, 0.049, 0.275 + i * 0.024), m["ouro"])
    placa([(-0.022, 0.5), (0.022, 0.5), (0.03, 0.58), (0.0, 0.592), (-0.03, 0.58)], 0.022, 0.04, m["madeira_v"])
    for s in (-1, 1):
        for i in range(3):
            cilindro("tarraxa", 0.007, 0.016, (s * 0.037, 0.03, 0.515 + i * 0.022), m["ouro"], verts=8)
    for i in range(6):
        x = (i - 2.5) * 0.0048
        tubo("corda", [(x, 0.056, 0.1), (x, 0.0525, 0.5)], 0.0011, m["glace"], verts=4)

def i_skate(m):
    # on its tail's end, showing the deck's art: tilted upright
    n = 18
    pts = []
    for i in range(n + 1):
        a = i / n * math.pi
        pts.append((math.cos(a) * 0.075, 0.45 + math.sin(a) * 0.075))
    for i in range(n + 1):
        a = math.pi + i / n * math.pi
        pts.append((math.cos(a) * 0.075, 0.085 + math.sin(a) * 0.075))
    def dobra(y):
        return 0.055 * max(0, (y - 0.43) / 0.095) ** 1.5 + 0.055 * max(0, (0.105 - y) / 0.095) ** 1.5
    k = len(pts)
    vs = [(x, 0.006 - dobra(y), y) for x, y in pts] + [(x, -0.006 - dobra(y), y) for x, y in pts]
    faixas = []
    # strips across so the tips can bend
    m2 = k // 2
    fs = []
    for i in range(m2 - 1):
        a, b, c, d = i, i + 1, k - 2 - i, k - 1 - i
    malha("shape", vs, [list(range(k)), list(range(2 * k - 1, k - 1, -1))] + [[i, k + i, k + (i + 1) % k, (i + 1) % k] for i in range(k)], m["roxo"], liso=False)
    placa([(-0.07, 0.36), (0.07, 0.40), (0.07, 0.43), (-0.07, 0.39)][::-1][::-1], 0.006, 0.009, m["amarelo"])
    placa([(-0.07, 0.13), (0.07, 0.17), (0.07, 0.2), (-0.07, 0.16)], 0.006, 0.009, m["rosa"])
    estrela(0, 0.275, 0.006, 0.055, 0.012, m["amarelo"])
    for y in (0.135, 0.4):
        caixa("truck", 0.05, 0.03, 0.03, (0, 0.024, y - 0.015), m["cinza"], bevel=0.004)
        tubo("eixo", [(-0.075, 0.042, y), (0.075, 0.042, y)], 0.007, m["cinza"], verts=6)
        for s in (-1, 1):
            roda_x(s * 0.065, y, 0.045, 0.028, 0.03, m["glace"], m["verm"], 16)

def i_controle(m):
    pts = []
    for i in range(60):
        a = i / 60 * TAU
        c, s = math.cos(a), math.sin(a)
        x = 0.165 * c
        y = 0.085 * s if s > 0 else 0.075 * s - 0.085 * max(0, abs(c) - 0.35) * (1 if abs(c) > 0.35 else 0) * (1 - max(0, abs(c) - 0.9) * 4)
        pts.append((x, 0.19 + y))
    placa(pts, -0.03, 0.03, m["fita"])
    placa([(x * 0.93, 0.19 + (y - 0.19) * 0.9) for x, y in pts], 0.03, 0.037, m["glace_klein"])
    for s in (-1, 1):
        elipsoide((s * 0.118, 0, 0.12), 0.042, 0.062, 0.036, m["fita"], 16)
    for x, y in ((-0.05, 0.155), (0.05, 0.155)):
        disco_z(x, y, 0.035, 0.03, 0.01, m["grafite"], 22)
        disco_z(x, y, 0.044, 0.014, 0.02, m["grafite"], 14)
        disco_z(x, y, 0.062, 0.024, 0.01, m["preto"], 20)
    caixa("dpad", 0.056, 0.014, 0.018, (-0.1, 0.042, 0.201), m["grafite"], bevel=0.003)
    caixa("dpad", 0.018, 0.014, 0.056, (-0.1, 0.042, 0.182), m["grafite"], bevel=0.003)
    for dx, dy, c in ((0, 0.024, "verde"), (0.024, 0, "verm"), (0, -0.024, "azulc"), (-0.024, 0, "amarelo")):
        disco_z(0.1 + dx, 0.212 + dy, 0.035, 0.0115, 0.013, m[c], 14)
    disco_z(0, 0.225, 0.036, 0.016, 0.006, m["ciano"], 18)
    for s in (-1, 1):
        caixa("gatilho", 0.07, 0.05, 0.022, (s * 0.1, -0.01, 0.258), m["grafite"], bevel=0.008)
    caixa("apoio", 0.12, 0.1, 0.05, (0, 0, 0.0), m["grafite"], bevel=0.01)
    caixa("apoio2", 0.05, 0.04, 0.08, (0, 0, 0.045), m["grafite"], bevel=0.008)

def i_luminaria(m):
    torno("base", [(0, 0), (0.1, 0), (0.1, 0.012), (0.055, 0.1), (0.075, 0.14), (0, 0.14)], m["ouro"], n=32)
    torno("vidro", [(0.073, 0.14), (0.086, 0.2), (0.08, 0.27), (0.058, 0.38), (0.048, 0.42), (0, 0.42)], m["roxo"], n=32)
    for x, y, r in ((0.05, 0.2, 0.036), (-0.045, 0.235, 0.042), (0.035, 0.29, 0.034), (-0.022, 0.335, 0.034), (0.02, 0.38, 0.024), (-0.04, 0.17, 0.03)):
        for z in (1, -1):
            elipsoide((x, z * 0.048, y), r, r * 1.15, 0.036, m["magenta"], 14)
    torno("tampa", [(0.05, 0.42), (0.05, 0.43), (0.032, 0.48), (0, 0.49)], m["ouro"], n=28)

def i_fliperama(m):
    w = 0.14
    perfil = [(-0.13, 0.0), (0.13, 0.0), (0.13, 0.17), (0.17, 0.2), (0.165, 0.225), (0.07, 0.26), (0.03, 0.42), (0.1, 0.44), (0.1, 0.52), (-0.13, 0.52)]
    n = len(perfil)
    vs = [(s * w, z, y) for s in (-1, 1) for z, y in perfil]
    malha("gabinete", vs, [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)], m["fita"], liso=False)
    for s in (-1, 1):
        tubo("friso", [(s * w, z, y) for z, y in perfil + perfil[:1]], 0.007, m["amarelo"], verts=6)
    def na(u, v, d):  # on the slanted screen: u across, v up it
        z = 0.07 + (0.03 - 0.07) * v
        return (u, z + d, 0.26 + 0.16 * v + d * 0.25)
    malha("tela", [na(-0.115, 0.08, 0.004), na(0.115, 0.08, 0.004), na(0.115, 0.92, 0.004), na(-0.115, 0.92, 0.004)], [[0, 1, 2, 3]], m["vidro_preto"], liso=False)
    desenho = ["X.........X", "XXX.....XXX", "XXXXXXXXXXX", "XX..XXX..XX", "XX..XXX..XX", "XXXXX.XXXXX", ".XXX.X.XXX.", "..XXXXXXX.."]  # a cat
    for j, linha in enumerate(desenho):
        for i, c in enumerate(linha):
            if c == "X":
                u, v = (i - 5.5) * 0.0145, 0.78 - j * 0.07
                malha("px", [na(u, v, 0.007), na(u + 0.0135, v, 0.007), na(u + 0.0135, v + 0.065, 0.007), na(u, v + 0.065, 0.007)], [[0, 1, 2, 3]], m["ciano"], liso=False)
    caixa("letreiro", 0.25, 0.006, 0.055, (0, 0.102, 0.452), m["magenta"], bevel=0.002, segs=1)
    letra("nome", "GOL!", 0.034, 0.004, m["branco"], y=0.462, z=0.106, chanfro=0.001, engorda=0.001)
    tubo("manche", [(-0.06, 0.12, 0.24), (-0.06, 0.125, 0.29)], 0.006, m["cinza"], verts=6)
    esfera("manche_b", 0.018, (-0.06, 0.126, 0.297), m["verm"], segs=12)
    for i, c in enumerate(("amarelo", "verde", "verm")):
        cilindro("botao", 0.014, 0.014, (0.01 + i * 0.04, 0.12, 0.24), m[c], verts=14)
    caixa("moedeiro", 0.08, 0.006, 0.08, (0, 0.132, 0.05), m["grafite"], bevel=0.003, segs=1)
    for s in (-1, 1):
        caixa("fenda", 0.012, 0.004, 0.02, (s * 0.018, 0.137, 0.09), m["laranja_luz"])

def i_vitrola(m):
    caixa("corpo", 0.34, 0.28, 0.09, (0, 0, 0.02), m["verm"], bevel=0.012)
    caixa("tampo", 0.325, 0.265, 0.01, (0, 0, 0.108), m["creme"], bevel=0.004)
    for sx in (-1, 1):
        for sz in (-1, 1):
            cilindro("pe", 0.014, 0.022, (sx * 0.14, sz * 0.11, 0), m["ouro"], verts=10)
    torno("disco", [(0, 0), (0.11, 0), (0.113, 0.004), (0.11, 0.008), (0, 0.008)], m["preto"], n=44, pos=(-0.04, 0, 0.12))
    for r in (0.06, 0.078, 0.096):
        torno("sulco", [(r, 0.0082), (r + 0.002, 0.0092), (r + 0.004, 0.0082)], m["grafite"], n=44, pos=(-0.04, 0, 0.12))
    cilindro("selo", 0.038, 0.002, (-0.04, 0, 0.128), m["amarelo"], verts=28)
    cilindro("pino", 0.004, 0.012, (-0.04, 0, 0.128), m["cinza"], verts=8)
    cilindro("braco_base", 0.022, 0.03, (0.125, -0.09, 0.118), m["ouro"], verts=18)
    tubo("braco", [(0.125, -0.09, 0.15), (0.12, 0.02, 0.15), (0.06, 0.07, 0.142)], 0.006, m["ouro"], verts=8)
    caixa("agulha", 0.02, 0.03, 0.012, (0.053, 0.077, 0.132), m["grafite"], bevel=0.003)
    # the lid up at the back
    caixa("tampa", 0.34, 0.02, 0.26, (0, -0.145, 0.11), m["verm"], bevel=0.008, rx=math.radians(-12))
    caixa("tampa_f", 0.3, 0.008, 0.2, (0, -0.137, 0.14), m["creme"], bevel=0.003, rx=math.radians(-12))
    for i, c in enumerate(("verde", "amarelo")):
        disco_z(0.1 + i * 0.035, 0.06, 0.14, 0.011, 0.01, m["ouro"], 14)

def i_robo(m):
    caixa("tronco", 0.17, 0.12, 0.16, (0, 0, 0.12), m["azulc"], bevel=0.015)
    caixa("peito", 0.11, 0.008, 0.08, (0, 0.062, 0.165), m["grafite"], bevel=0.004)
    for i, c in enumerate(("verm", "amarelo", "verde")):
        disco_z(-0.032 + i * 0.032, 0.222, 0.066, 0.01, 0.006, m[c], 12)
    sigma(0.036, 0.004, m["ciano"], 0, 0.187, 0.067)
    cilindro("pescoco", 0.025, 0.03, (0, 0, 0.275), m["cinza"], verts=14)
    caixa("cabeca", 0.15, 0.12, 0.12, (0, 0, 0.3), m["azulc"], bevel=0.02)
    for s in (-1, 1):
        disco_z(s * 0.035, 0.37, 0.058, 0.025, 0.008, m["glace"], 18)
        disco_z(s * 0.035, 0.37, 0.064, 0.014, 0.006, m["ciano"], 14)
        cilindro("orelha", 0.022, 0.018, (s * 0.083, 0, 0.36), m["verm"], verts=14, base=False)
        tubo("braco", [(s * 0.09, 0, 0.245), (s * 0.135, 0.01, 0.22), (s * 0.145, 0.05, 0.16)], 0.017, m["cinza"], verts=10)
        aro(s * 0.147, 0.135, 0.06, 0.02, 0.008, m["verm"], "yz", 16, 6)
        caixa("perna", 0.045, 0.05, 0.09, (s * 0.045, 0, 0.035), m["cinza"], bevel=0.006)
        caixa("pe", 0.065, 0.1, 0.04, (s * 0.047, 0.015, 0), m["verm"], bevel=0.012)
    for i in range(5):
        caixa("dente", 0.01, 0.006, 0.014, (-0.028 + i * 0.014, 0.06, 0.317), m["grafite"])
    tubo("antena", [(0, 0, 0.42), (0, 0, 0.46)], 0.005, m["cinza"], verts=6)
    esfera("antena_b", 0.015, (0, 0, 0.465), m["laranja_luz"], segs=12)

def i_roda(m):
    cy, r = 0.185, 0.18
    # facing the front
    n = 44
    vs, fs = [], []
    perfil = [(-0.05, 0.68), (-0.055, 0.93), (-0.035, 1.0), (0.035, 1.0), (0.055, 0.93), (0.05, 0.68)]
    k = len(perfil)
    for i in range(n):
        a = i / n * TAU
        for z, q in perfil:
            vs.append((math.cos(a) * r * q, z, cy + math.sin(a) * r * q))
    for i in range(n):
        j = (i + 1) % n
        for q in range(k):
            p = (q + 1) % k
            fs.append([i * k + q, i * k + p, j * k + p, j * k + q])
    malha("pneu", vs, fs, m["preto"])
    for i in range(22):
        a = i / 22 * TAU
        tubo("garra", [(math.cos(a) * r * 1.005, -0.03, cy + math.sin(a) * r * 1.005), (math.cos(a + 0.09) * r * 1.005, 0.03, cy + math.sin(a + 0.09) * r * 1.005)], 0.005, m["grafite"], verts=4)
    aro(0, cy, 0.048, r * 0.67, 0.012, m["ouro_vivo"], n=44)
    disco_z(0, cy, -0.01, r * 0.67, 0.012, m["grafite"], 40)
    for i in range(5):
        a = i / 5 * TAU + math.pi / 2
        c, s = math.cos(a), math.sin(a)
        def q(rr, l):
            return (c * rr - s * l, cy + s * rr + c * l)
        placa([q(0.02, -0.02), q(r * 0.67, -0.03), q(r * 0.67, -0.008), q(0.05, 0.0), q(r * 0.67, 0.008), q(r * 0.67, 0.03), q(0.02, 0.02)], 0.02, 0.05, m["ouro_vivo"])
    disco_z(0, cy, 0.02, 0.034, 0.045, m["ouro_vivo"], 24, r2=0.026)
    estrela(0, cy, 0.065, 0.02, 0.006, m["verm"])
    for s in (-1, 1):
        tubo("apoio", [(s * 0.11, -0.07, 0.01), (s * 0.1, 0.07, 0.01)], 0.012, m["ouro"], verts=6)

def i_corrente(m):
    # on a velvet bust
    torno("busto_pe", [(0, 0), (0.09, 0), (0.085, 0.02), (0.03, 0.035), (0.03, 0.08)], m["ouro"], n=28)
    n = 30
    vs, fs, anel = [], [], [(0.05, 0.06), (0.1, 0.1), (0.14, 0.2), (0.145, 0.27), (0.1, 0.33), (0.05, 0.36), (0.045, 0.43), (0.0, 0.435)]
    for rr, y in anel:
        for i in range(n):
            a = i / n * TAU
            vs.append((math.sin(a) * rr, math.cos(a) * rr * 0.58, y))
    for k in range(len(anel) - 1):
        for i in range(n):
            j = (i + 1) % n
            fs.append([k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i])
    malha("busto", vs, fs, m["tecido_klein"])
    L = 30
    for i in range(L):
        t = i / (L - 1) * 2 - 1
        x = math.sin(t * 2.35) * 0.085
        y = 0.382 - (1 - abs(t) ** 2.0) * 0.14
        z = 0.022 + 0.07 * (1 - abs(t) ** 2.4)
        if i % 2 == 0:
            aro(x, y, z, 0.0125, 0.0045, m["ouro_vivo"], "xy", 12, 5)
        else:
            aro(x, y, z, 0.0125, 0.0045, m["ouro_vivo"], "yz", 12, 5)
    sigma(0.11, 0.02, m["ouro_vivo"], 0, 0.165, 0.088)

def i_foguete(m):
    torno("corpo", [(0.045, 0.1), (0.075, 0.16), (0.085, 0.25), (0.078, 0.36), (0.06, 0.43)], m["branco"], n=36)
    torno("bico", [(0.0615, 0.425), (0.045, 0.48), (0.02, 0.535), (0, 0.555)], m["verm"], n=36)
    torno("faixa", [(0.082, 0.2), (0.0855, 0.206), (0.0865, 0.226), (0.0852, 0.232)], m["verm"], n=36)
    torno("bocal", [(0.03, 0.07), (0.048, 0.07), (0.04, 0.105), (0, 0.105)], m["grafite"], n=28)
    disco_z(0, 0.32, 0.07, 0.034, 0.018, m["ouro"], 26)
    disco_z(0, 0.32, 0.086, 0.025, 0.006, m["ciano"], 24)
    for i in range(4):
        a = i / 4 * TAU + TAU / 8
        c, s = math.sin(a), math.cos(a)
        vs = []
        for w in (-0.008, 0.008):
            for r, y in ((0.07, 0.22), (0.14, 0.1), (0.15, 0.0), (0.125, 0.0), (0.05, 0.115)):
                vs.append((c * r + s * w, s * r - c * w, y))
        malha("asa", vs, [[0, 1, 2, 3, 4], [9, 8, 7, 6, 5]] + [[j, 5 + j, 5 + (j + 1) % 5, (j + 1) % 5] for j in range(5)], m["verm"], liso=False)
    for r, h, c in ((0.03, 0.07, "laranja_luz"), (0.018, 0.055, "amarelo")):
        torno("fogo", [(r, 0.072), (r * 0.8, 0.045), (0, 0.072 - h)], m[c], n=14)

def i_carro(m):
    # a little battle-car of our own: wedge body, big wheels, a rocket at the back, in three-quarters
    L, W = 0.42, 0.22
    lado = [(-0.2, 0.07), (0.21, 0.06), (0.225, 0.085), (0.2, 0.115), (0.08, 0.14), (0.02, 0.2), (-0.09, 0.205), (-0.14, 0.155), (-0.205, 0.15)]
    n = len(lado)
    vs = []
    for s in (-1, 1):
        for z, y in lado:
            w = W / 2 * (0.72 if y > 0.18 else 0.97)
            vs.append((s * w, z, y))
    malha("lataria", vs, [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)], m["fita"], liso=False)
    # windows, stripe
    malha("parabrisa", [(-0.083, 0.084, 0.142), (0.083, 0.084, 0.142), (0.07, 0.026, 0.2), (-0.07, 0.026, 0.2)], [[0, 1, 2, 3]], m["vidro_preto"], liso=False, espessura=0.006)
    for s in (-1, 1):
        malha("janela", [(s * 0.1, 0.06, 0.148), (s * 0.1, -0.11, 0.155), (s * 0.081, -0.075, 0.198), (s * 0.081, 0.018, 0.196)], [[0, 1, 2, 3]], m["vidro_preto"], liso=False, espessura=0.006)
        tubo("faixa", [(s * 0.109, 0.2, 0.1), (s * 0.11, -0.2, 0.11)], 0.007, m["amarelo"], verts=6)
        disco_z(s * 0.07, 0.092, 0.215, 0.018, 0.01, m["glace"], 14)
        for z in (0.125, -0.13):
            roda_x(s * 0.115, 0.062, z, 0.062, 0.05, m["preto"], m["ouro_vivo"], 24)
    caixa("faixa_capo", 0.05, 0.12, 0.004, (0, 0.143, 0.1255), m["amarelo"], rx=math.radians(12))
    caixa("aerofolio", 0.23, 0.05, 0.01, (0, -0.19, 0.225), m["verm"], bevel=0.004)
    for s in (-1, 1):
        caixa("aero_pe", 0.01, 0.03, 0.08, (s * 0.07, -0.185, 0.148), m["verm"])
    for k, (r, z) in enumerate(((0.036, -0.215), (0.042, -0.24))):
        cilindro("bocal", r, 0.03, (0, z, 0.105), m["grafite"], verts=20, rx=math.pi / 2, base=False)
    for r, h, c in ((0.032, 0.14, "laranja_luz"), (0.02, 0.09, "amarelo")):
        vs = [(math.cos(i / 14 * TAU) * r, -0.255, 0.105 + math.sin(i / 14 * TAU) * r) for i in range(14)] + [(0, -0.255 - h, 0.105)]
        malha("fogo", vs, [[i, (i + 1) % 14, 14] for i in range(14)], m[c])

def i_gata(m):
    g = m["ouro_vivo"]
    caixa("base", 0.24, 0.2, 0.045, (0, 0, 0), m["grafite"], bevel=0.01)
    caixa("plaquinha", 0.13, 0.006, 0.024, (0, 0.101, 0.01), g, bevel=0.002)
    y = 0.045
    elipsoide((0, -0.02, y + 0.085), 0.078, 0.095, 0.085, g, 24)
    elipsoide((0, 0.02, y + 0.15), 0.056, 0.085, 0.055, g, 22)
    elipsoide((0, 0.035, y + 0.26), 0.068, 0.058, 0.058, g, 24)
    for s in (-1, 1):
        # ears, paws, haunches, whiskers
        malha("orelha", [(s * 0.02, 0.045, y + 0.305), (s * 0.064, 0.04, y + 0.285), (s * 0.055, 0.03, y + 0.36), (s * 0.042, 0.005, y + 0.295)], [[0, 1, 2], [1, 3, 2], [3, 0, 2], [0, 3, 1]], g, liso=False)
        elipsoide((s * 0.028, 0.062, y + 0.06), 0.02, 0.065, 0.02, g, 12)
        elipsoide((s * 0.03, 0.08, y + 0.012), 0.023, 0.014, 0.03, g, 12)
        elipsoide((s * 0.06, 0.0, y + 0.045), 0.032, 0.048, 0.06, g, 14)
        elipsoide((s * 0.026, 0.089, y + 0.27), 0.0115, 0.014, 0.006, m["verde"], 10)
        elipsoide((s * 0.026, 0.094, y + 0.27), 0.004, 0.012, 0.003, m["preto"], 8)
        for k in (-1, 0, 1):
            tubo("bigode", [(s * 0.02, 0.092, y + 0.245), (s * 0.085, 0.09, y + 0.245 + k * 0.014)], 0.0016, m["glace"], verts=4)
    elipsoide((0, 0.092, y + 0.247), 0.02, 0.013, 0.01, g, 12)
    elipsoide((0, 0.101, y + 0.254), 0.007, 0.005, 0.004, m["rosa"], 8)
    tubo("rabo", [(0.05, -0.08, y + 0.03), (0.11, -0.06, y + 0.03), (0.13, 0.0, y + 0.05), (0.12, 0.04, y + 0.1), (0.135, 0.04, y + 0.15)], 0.015, g, verts=10)
    esfera("rabo_p", 0.0155, (0.135, 0.04, y + 0.15), g, segs=10)
    torno("coleira", [(0.047, 0), (0.053, 0.006), (0.047, 0.014)], m["verm"], n=24, pos=(0, 0.027, y + 0.2))
    esfera("guizo", 0.012, (0, 0.082, y + 0.2), m["fita"], segs=10)

def i_trofeu(m):
    g = m["ouro_vivo"]
    caixa("base", 0.19, 0.19, 0.05, (0, 0, 0), m["grafite"], bevel=0.008)
    caixa("base2", 0.14, 0.14, 0.045, (0, 0, 0.05), m["grafite"], bevel=0.006)
    caixa("plaquinha", 0.11, 0.006, 0.028, (0, 0.096, 0.011), g, bevel=0.002)
    torno("taca", [(0, 0.095), (0.055, 0.095), (0.05, 0.11), (0.018, 0.135), (0.016, 0.17), (0.03, 0.185), (0.08, 0.22), (0.112, 0.29), (0.122, 0.38), (0.13, 0.39), (0.122, 0.397), (0.112, 0.385), (0.1, 0.3), (0.0, 0.24)], g, n=44)
    for s in (-1, 1):
        tubo("asa", [(s * 0.108, 0, 0.275), (s * 0.165, 0, 0.27), (s * 0.19, 0, 0.32), (s * 0.17, 0, 0.365), (s * 0.118, 0, 0.36)], 0.0115, g, verts=10)
    estrela(0, 0.325, 0.112, 0.05, 0.014, m["verm"])
    estrela(0, 0.45, -0.006, 0.055, 0.016, g)
    tubo("haste", [(0, 0, 0.25), (0, 0, 0.41)], 0.006, g, verts=6)

ITENS = [i_meias, i_caneca, i_panetone, i_cacto, i_despertador, i_bone, i_urso, i_headset, i_bola, i_violao, i_skate, i_controle, i_luminaria,
         i_fliperama, i_vitrola, i_robo, i_roda, i_corrente, i_foguete, i_carro, i_gata, i_trofeu]

# ---------------------------------------------------------------- the crown, the stand, the glass
def coroa():
    """As the party hat: its rim at the origin, made for a head 0.17 m across the brim."""
    m = mm()
    g = m["ouro_vivo"]
    N, r = 8, 0.098
    n = N * 8
    vs, fs = [], []
    for i in range(n):
        a = i / n * TAU
        u = (i % 8) / 8
        alto = 0.055 + 0.065 * (1 - abs(u * 2 - 1)) ** 1.15
        for rr, y in ((r, 0), (r * 1.13, alto), (r * 1.13 - 0.009, alto), (r - 0.009, 0)):
            vs.append((math.sin(a) * rr, math.cos(a) * rr, y))
    for i in range(n):
        j = (i + 1) % n
        for k in range(4):
            q = (k + 1) % 4
            fs.append([i * 4 + k, j * 4 + k, j * 4 + q, i * 4 + q])
    malha("coroa", vs, fs, g, liso=False)
    tubo("aro", [(math.sin(i / 40 * TAU) * (r + 0.002), math.cos(i / 40 * TAU) * (r + 0.002), 0.008) for i in range(41)], 0.0105, g, verts=8)
    tubo("aro2", [(math.sin(i / 40 * TAU) * (r * 1.045), math.cos(i / 40 * TAU) * (r * 1.045), 0.042) for i in range(41)], 0.005, g, verts=6)
    for i in range(N):
        a = (i + 0.5) / N * TAU
        esfera("ponta", 0.0145, (math.sin(a) * r * 1.13, math.cos(a) * r * 1.13, 0.128), m["glace"], segs=10)
        c = m["verm"] if i % 2 else m["fita"]
        b = i / N * TAU
        elipsoide((math.sin(b) * r * 1.03, math.cos(b) * r * 1.03, 0.025), 0.013, 0.012, 0.013, c, 10)
    # the velvet inside
    torno("veludo", [(0.09, 0.004), (0.094, 0.04), (0.07, 0.075), (0.03, 0.09), (0, 0.092)], m["verm"], n=28)

def pedestal():
    m = mm()
    h = PEDESTAL
    torno("pe", [(0, 0), (0.25, 0), (0.25, 0.03), (0.215, 0.05), (0.2, 0.08), (0.2, h - 0.08), (0.215, h - 0.055), (0.26, h - 0.04), (0.26, h - 0.006), (0.254, h), (0, h)], m["painel"], n=56, ondas=lambda a, k, r, y: (r * (1 - (0.03 * (0.5 + 0.5 * math.cos(a * 20)) if k in (4, 5) else 0)), y))
    for y, r in ((0.03, 0.252), (h - 0.022, 0.262)):
        tubo("friso", [(math.sin(i / 56 * TAU) * r, math.cos(i / 56 * TAU) * r, y) for i in range(57)], 0.009, m["ouro"], verts=6)
    torno("tampo", [(0.19, h + 0.0015), (0.2, h + 0.003), (0.21, h + 0.0015)], m["ouro"], n=56)

def copo():
    m = mm()
    torno("taca", [(0, 0), (0.032, 0), (0.03, 0.004), (0.005, 0.01), (0.005, 0.06), (0.018, 0.075), (0.027, 0.11), (0.0245, 0.16), (0.0225, 0.16), (0.0, 0.158)], m["glace"], n=20)
    torno("bebida", [(0.0187, 0.0755), (0.0278, 0.11), (0.0262, 0.145), (0.0255, 0.146)], m["guarana"], n=20)

# ---------------------------------------------------------------- the string of photographs, by itself
LARGO = 2.9
def varal():
    """Two posts and the cord between them, LARGO apart on x; the pegs are the page's marks (`lista`: [x, y, turn])."""
    m = mm()
    def cai(x, fundo, alto):
        t = x / (LARGO / 2)
        return alto - fundo * (1 - t * t)
    for s in (-1, 1):
        x = s * LARGO / 2
        torno("pe", [(0, 0), (0.17, 0), (0.17, 0.025), (0.05, 0.05), (0.04, 0.06)], m["ouro"], n=32, pos=(x, 0, 0))
        cilindro("poste", 0.028, 1.92, (x, 0, 0.03), m["madeira_v"], verts=16)
        esfera("bola", 0.045, (x, 0, 1.98), m["ouro"], segs=16)
        for y in (1.86, 1.18):
            torno("anel", [(0.029, 0), (0.036, 0.006), (0.036, 0.024), (0.029, 0.03)], m["ouro"], n=18, pos=(x, 0, y))
    lista = []
    for alto, fundo in ((1.875, 0.1), (1.195, 0.08)):
        tubo("corda", [(x, 0, cai(x, fundo, alto)) for x in (-LARGO / 2 + i * LARGO / 30 for i in range(31))], 0.006, m["glace"], verts=6)
        for i in range(5):
            x = (i - 2) * 0.545
            y = cai(x, fundo, alto)
            for s in (-1, 1):
                caixa("pregador", 0.016, 0.014, 0.055, (x + s * 0.13, 0.004, y - 0.038), m["madeira_v"], bevel=0.003, segs=1)
            lista.append([round(x, 3), round(y - 0.02, 3), [0.03, -0.025, 0.018, -0.035, 0.022][i]])
    # bunting and a lit bulb between the photographs
    for i in range(6):
        x = (i - 2.5) * 0.545
        y = cai(x, 0.1, 1.875)
        cilindro("soquete", 0.011, 0.02, (x, 0, y - 0.022), m["grafite"], verts=10)
        elipsoide((x, 0, y - 0.045), 0.02, 0.027, 0.02, m["laranja_luz"], 12)
    return lista

def construir(comodo="lembrancas"):
    random.seed(77)
    em("estrutura")
    caixa("descarte", 0.01, 0.01, 0.01, (0, 0, -5), mat("descarte", "#ffffff", "liso"))
    em("moveis")
    caixa("descarte2", 0.01, 0.01, 0.01, (0, 0, -5.1), mat("descarte", "#ffffff", "liso"))
    for i, c in enumerate(CAIXAS):
        peca(f"caixa_{i}", lambda c=c: caixa_aberta(*c), i * 0.9, 0.0)
        peca(f"tampa_{i}", lambda c=c: tampa(*c), i * 0.9, 1.0, altura=c[2])
    for i, f in enumerate(ITENS):
        peca(f"item_{f.__name__[2:]}", lambda f=f: f(mm()), (i % 8) * 0.8, 2.2 + (i // 8) * 0.9)
    peca("coroa", coroa, 0, 5.4)
    peca("pedestal", pedestal, 1.0, 5.4, altura=PEDESTAL)
    peca("copo", copo, 1.7, 5.4)
    # the cake served: the two small tiers gone first, then most of what's left (the upper cut the wider: nothing floats)
    for nome, x, corte, andares in (("bolo_2", 3.0, (-0.95, 0.8), 2), ("bolo_3", 4.4, (-1.95, 1.6), 2)):
        peca(nome, lambda c=corte, n=andares: an.bolo(True, corte=c, andares=n), x, 5.4)
    em("so_assar")
    caixa("chao_fora", 60, 60, 0.02, (0, 0, -0.03), mat("piso_festa", "#4a5170", "liso"))

luzes = an.luzes
