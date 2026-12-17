# The veranda's furniture (festa/_projeto, stage 5), built by code like moveis.py: each piece at its own origin facing
# +z, its back on z = 0 when it stands against a wall, at the guests' scale (worktops 0.8, the table 0.62; the seats
# drawn at an adult's and placed at moveis.ESCALA). A Brazilian varanda gourmet: the brick barbecue with its
# skewers, the granite worktop with the clay water filter, the long table of the churrasco under straw pendants, a
# striped hammock from Ceará with its crochet fringe, Acapulco chairs, bougainvillea over the pergola.
import math, random
import bpy
from base import caixa, cilindro, esfera, tubo, almofada, mat, malha, para_animados, contorno_plano
import moveis_jogos as mj
import moveis_cozinha as mc

H = 0.8

def _m():
    m = mc._m()
    m.update({
        "tijolo_x": mat("tijolo_x", "#b5563a", "tabuas", cor2="#a34b31", junta="#e4d2bc", comprido=0.22, largura=0.075, parede="x"),
        "tijolo_z": mat("tijolo_z", "#b5563a", "tabuas", cor2="#a34b31", junta="#e4d2bc", comprido=0.22, largura=0.075, parede="z"),
        "tijolo_liso": mat("tijolo_liso", "#ad5236", "terracota"),
        "granito": mat("granito", "#34313a", "cal", cor2="#4d4953", escala=55),
        "concreto": mat("concreto", "#cfc6b8", "cal", escala=4),
        "fuligem": mat("fuligem", "#2a2422", "couro"),
        "brasa": mat("brasa", "#ff6a1c", "emissao", forca=6.0),
        "carvao": mat("carvao", "#1c1a1a", "couro"),
        "picanha": mat("picanha", "#8c3b2a", "couro", cor2="#9e4630"),
        "gordura": mat("gordura", "#f1dfb8", "liso"),
        "rosado": mat("carne_rosada", "#d9727a", "liso"),
        "linguica": mat("linguica", "#7a2a22", "couro"),
        "coalho": mat("queijo_coalho", "#f0d58a", "liso"),
        "tostado": mat("tostado", "#b8742e", "liso"),
        "farofa": mat("farofa", "#e2c48a", "tecido", escala=90),
        "vinagrete": mat("vinagrete", "#c8462e", "tecido", cor2="#5d9a3a", escala=70),
        "espeto": mat("espeto", "#cfd2d6", "metal"),
        "ipe": mat("ipe", "#7a4e2f", "madeira", cor2="#64402a", escala=2.2),
        "demolicao": mat("demolicao", "#9a6a44", "madeira", cor2="#845838", escala=1.8),
        "barro": mat("barro", "#c2714a", "terracota"),
        "fibra_amarela": mat("fibra_amarela", "#f2b632", "liso"),
        "fibra_klein": mat("fibra_klein", "#2f4fb8", "liso"),
        "fibra_coral": mat("fibra_coral", "#e96a4f", "liso"),
        "renda": mat("renda", "#f6efe0", "tecido"),
        "verde_bug": mat("folha_buganvilia", "#356b3c", "folha", cor2="#3f7a45"),
        "buganvilia": mat("buganvilia", "#d6327c", "tecido", cor2="#e2589a", escala=30),
        "buganvilia2": mat("buganvilia_clara", "#e6609f", "liso"),
        "engradado": mat("engradado", "#f2c230", "liso"),
        "rotulo": mat("rotulo", "#f3e9cf", "liso"),
        "copo_americano": mat("copo_americano", "#dcefee", "liso"),
        "cerveja": mat("cerveja", "#f0b43a", "liso"),
        "espuma": mat("espuma", "#fbf5e6", "liso"),
    })
    return m

# ---------------------------------------------------------------- structure
def coluna(h=2.62, lado=0.2):
    """A square post of ipê on a concrete foot."""
    m = _m()
    caixa("coluna_pe", lado + 0.08, lado + 0.08, 0.12, (0, 0, 0), m["concreto"], bevel=0.01, segs=1)
    caixa("coluna", lado, lado, h - 0.12, (0, 0, 0.12), m["ipe"], bevel=0.012, segs=2)
    return []

def porta_pivotante(largura=1.3, altura=2.4, abre=1.35):
    """A wooden pivot door in its frame, open by `abre` radians (its leaf turning about a pivot a quarter in)."""
    m = _m()
    caixa("porta_batente", 0.06, 0.16, altura, (-largura / 2 - 0.03, 0.0, 0), m["ipe"], bevel=0.006, segs=1)
    caixa("porta_batente", 0.06, 0.16, altura, (largura / 2 + 0.03, 0.0, 0), m["ipe"], bevel=0.006, segs=1)
    caixa("porta_batente", largura + 0.12, 0.16, 0.06, (0, 0.0, altura), m["ipe"], bevel=0.006, segs=1)
    piv = -largura / 2 + largura * 0.25
    # the leaf: its wide side out of the opening, its narrow side in
    c, s = math.cos(abre), math.sin(abre)
    w0, w1 = -largura * 0.25, largura * 0.75
    meio = (w0 + w1) / 2
    cx, cz = piv + meio * c, -meio * s * 0.0 + meio * s
    # (caixa's rot turns its x to (cos, −sin) on the page: the leaf runs along (cos abre, sin abre), so rot = −abre)
    caixa("porta_folha", w1 - w0, 0.05, altura - 0.02, (piv + meio * c, meio * s, 0.01), m["ipe"], bevel=0.008, segs=1, rot=-abre)
    for k in range(9):
        d = w0 + 0.06 + k * (w1 - w0 - 0.12) / 8
        caixa("porta_friso", 0.012, 0.008, altura - 0.2, (piv + d * c - 0.028 * s, d * s + 0.028 * c, 0.1), m["escura"], rot=-abre)
    tubo("porta_puxador", [(piv + (w1 - 0.12) * c + 0.05 * s, (w1 - 0.12) * s - 0.05 * c, 0.6), (piv + (w1 - 0.12) * c + 0.05 * s, (w1 - 0.12) * s - 0.05 * c, 1.6)], 0.014, m["latao"])
    return []

def _laminas(nome, pecas, material):
    """Many small flat pieces (bracts, leaves) in one mesh: each (centre, normal, along, length, width) a thin
    cushion, a ring of points round its centre with a peak on either face."""
    verts, faces = [], []
    for c, n, al, comp, larg in pecas:
        n = _norm(n)
        u = _norm(_cruz(n, al))
        v = _cruz(u, n)
        b = len(verts)
        K = 5
        for k in range(K):
            a = k / K * math.tau
            ca, sa = math.cos(a), math.sin(a)
            verts.append(tuple(c[i] + v[i] * ca * comp + u[i] * sa * larg for i in range(3)))
        verts.append(tuple(c[i] + n[i] * 0.012 for i in range(3)))
        verts.append(tuple(c[i] - n[i] * 0.008 for i in range(3)))
        for k in range(K):
            faces.append([b + K, b + k, b + (k + 1) % K])
            faces.append([b + K + 1, b + (k + 1) % K, b + k])
    return malha(nome, verts, faces, material, liso=False)

def _norm(a):
    d = math.sqrt(sum(x * x for x in a)) or 1.0
    return tuple(x / d for x in a)

def _cruz(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])

def buganvilia(pontos, densidade=1.0, semente=3):
    """Bougainvillea along a path of page points [(x, z, y)…]: a woody stem, then tufts round it of small papery
    magenta bracts in threes among little dark leaves (hanging in tufts where the path runs under the pergola)."""
    m = _m()
    random.seed(semente)
    tubo("buganvilia_galho", pontos, 0.02, mat("tronco", "#6e5440", "couro"))
    centros = []
    for a, b in zip(pontos, pontos[1:]):
        d = math.dist(a, b)
        n = max(1, int(d * 10 * densidade))
        for i in range(n):
            t = (i + random.random()) / n
            centros.append(tuple(a[k] + (b[k] - a[k]) * t for k in range(3)))
    folhas, flores, claras = [], [], []
    for x, z, y in centros:
        alto = y > 2.2
        # a tuft: hangs under the slats when high, hugs the post when low
        cx, cz, cy = x + random.uniform(-0.12, 0.12), z + random.uniform(-0.12, 0.12), y - (0.12 if alto else 0.0)
        for _ in range(10):
            p = (cx + random.gauss(0, 0.11), cz + random.gauss(0, 0.11), cy + random.gauss(0, 0.08))
            folhas.append((p, (random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(0.2, 1)), (random.uniform(-1, 1), random.uniform(-1, 1), 0.1), 0.065, 0.032))
        for k in range(9 if alto else 5):
            # a flower: three bracts round one point
            p0 = (cx + random.gauss(0, 0.1), cz + random.gauss(0, 0.1), cy + random.gauss(0, 0.08) - (random.uniform(0, 0.2) if alto else 0))
            alvo = flores if random.random() < 0.75 else claras
            for j in range(3):
                a = j / 3 * math.tau + random.random()
                d = (math.cos(a), math.sin(a), 0.6)
                alvo.append(((p0[0] + d[0] * 0.024, p0[1] + d[1] * 0.024, p0[2]), (d[0], d[1], 1.2), d, 0.042, 0.034))
    _laminas("buganvilia_folha", folhas, m["verde_bug"])
    _laminas("buganvilia_flor", flores, m["buganvilia"])
    _laminas("buganvilia_flor", claras, m["buganvilia2"])
    return []

# ---------------------------------------------------------------- the hammock
REDE_CORES = ["#2f4fb8", "#f2b632", "#e96a4f", "#f6efe0", "#3f7d4e", "#f6efe0", "#e96a4f", "#f2b632", "#2f4fb8"]

def rede(vao=4.0, gancho=1.75, fundo=0.44, comprimento=2.5, largura=1.35):
    """A hammock from Ceará between two hooks `vao` apart along x: the bed in lengthwise stripes, sagging to `fundo`
    in the middle and curling up at the sides, gathered at the ends into the fanned cords (punhos), a crochet fringe
    (the hammock's varanda) along both edges. One object of its own (the page swings it, its guest in it)."""
    m = _m()
    antes = set(bpy.data.objects)
    U, V = 36, 18
    meio = comprimento / 2
    ponta = fundo + 0.42  # the bed's ends
    def ponto(u, v):
        # u along (−1..1), v across (−1..1)
        x = u * meio
        aberto = 1 - 0.82 * u * u  # gathered toward the ends
        y = fundo + (ponta - fundo) * u * u + 0.3 * v * v * aberto + 0.06 * (1 - aberto) * v * v
        z = v * largura / 2 * aberto * (1 - 0.18 * v * v)
        return (x, z, y)
    faixas = len(REDE_CORES)
    for f in range(faixas):
        v0, v1 = -1 + 2 * f / faixas, -1 + 2 * (f + 1) / faixas
        nv = max(2, V // faixas + 1)
        verts, faces = [], []
        for i in range(U + 1):
            u = -1 + 2 * i / U
            for j in range(nv):
                v = v0 + (v1 - v0) * j / (nv - 1)
                verts.append(ponto(u, v))
        for i in range(U):
            for j in range(nv - 1):
                a = i * nv + j
                faces.append([a, a + nv, a + nv + 1, a + 1])
        malha("rede_faixa", verts, faces, mat(f"rede_cor_{f}", REDE_CORES[f], "tecido"), espessura=0.012)
    # the fringe: a scalloped crochet band hanging from both edges
    for lado in (-1, 1):
        verts, faces = [], []
        N = 110
        for i in range(N + 1):
            u = -0.88 + 1.76 * i / N
            x, z, y = ponto(u, lado * 1.0)
            fundo_f = 0.075 + 0.02 * math.cos(i * math.pi)  # the scallops
            verts += [(x, z + lado * 0.004, y + 0.005), (x, z + lado * 0.02, y - fundo_f)]
        for i in range(N):
            a = 2 * i
            faces.append([a, a + 2, a + 3, a + 1])
        malha("rede_varanda", verts, faces, m["renda"], espessura=0.006)
    # the cords: fanned from across each end to its hook
    for sx in (-1, 1):
        hook = (sx * vao / 2, 0.0, gancho)
        for j in range(11):
            v = -1 + 2 * j / 10
            p = ponto(sx * 1.0, v)
            tubo("rede_punho", [p, hook], 0.005, m["renda"], verts=6)
        cilindro("rede_argola", 0.03, 0.025, (sx * vao / 2, 0, gancho - 0.01), m["latao"], verts=12)
    para_animados("rede", antes)
    # the hooks stay on the posts
    for sx in (-1, 1):
        tubo("rede_gancho", [(sx * (vao / 2 + 0.11), 0, gancho + 0.04), (sx * vao / 2, 0, gancho + 0.04), (sx * vao / 2, 0, gancho - 0.02)], 0.01, m["preto"], verts=6)
    return [("rede", 0, 0, fundo + 0.03, 0.0, {"tipo": "rede", "acao": "deitado", "gancho": gancho, "vao": vao, "grupo": "rede"})]

# ---------------------------------------------------------------- the Acapulco chair
def acapulco(cor="fibra_amarela", acao="sentado_quieto"):
    """The Acapulco: a black steel frame of two hoops (the seat's and the back's) strung with PVC cord in a crossed
    weave, a round cushion in its bowl. Drawn at an adult's measures (placed at ESCALA)."""
    m = _m()
    corda = m[cor]
    preto = m["preto"]
    N = 26
    def aro(cx, cz, cy, rx, rz, incl, k):
        # a hoop's point k of N: an ellipse tilted back about x by `incl`
        a = k / N * math.tau
        x, zz = math.cos(a) * rx, math.sin(a) * rz
        return (cx + x, cz + zz * math.cos(incl), cy - zz * math.sin(incl))
    assento = lambda k: aro(0, 0.04, 0.42, 0.38, 0.34, -0.12, k)
    costas = lambda k: aro(0, -0.3, 0.82, 0.37, 0.3, -1.25, k)
    tubo("acapulco_aro", [assento(k) for k in range(N + 1)], 0.011, preto, verts=8)
    tubo("acapulco_aro", [costas(k) for k in range(N + 1)], 0.011, preto, verts=8)
    # the weave: each point of the seat's hoop to two of the back's, a basket of crossing cords
    for k in range(N):
        for d in (N // 2 - 4, N // 2 + 4):
            tubo("acapulco_corda", [assento(k), costas((k + d) % N)], 0.0045, corda, verts=5)
    # the legs: front pair from the seat hoop, back pair carrying the back
    for sx in (-1, 1):
        tubo("acapulco_perna", [(sx * 0.3, 0.26, 0.4), (sx * 0.36, 0.34, 0.0)], 0.011, preto, verts=8)
        tubo("acapulco_perna", [(sx * 0.33, -0.22, 0.43), (sx * 0.38, -0.4, 0.0)], 0.011, preto, verts=8)
        tubo("acapulco_braco", [(sx * 0.36, -0.22, 0.43), (sx * 0.36, -0.3, 0.6)], 0.01, preto, verts=8)
    almofada("acapulco_almofada", 0.4, 0.38, 0.08, (0, 0.0, 0.33), mat(f"almofada_{cor}", "#f4efe4", "tecido"), fofura=0.7)
    return [("acapulco", 0, 0.03, 0.41, 0.0, {"_assento": True, "acao": acao, "chegar": 0.5})]

# ---------------------------------------------------------------- the barbecue
def churrasqueira(largura=1.5, fundo=0.75):
    """A brick barbecue against a wall, facing +z: the firewood niche under a granite hearth, the fire box with the
    charcoal glowing, the grill and five skewers on its walls (picanha, sausage, coalho cheese, chicken hearts), the
    hood narrowing into the chimney that goes up through the pergola."""
    m = _m()
    L, F = largura, fundo
    # the base, its niche of firewood
    caixa("churras_base", L, F, 0.85, (0, F / 2, 0), m["tijolo_x"], bevel=0.01, segs=1)
    caixa("churras_nicho", L - 0.4, 0.05, 0.5, (0, F + 0.001, 0.12), m["fuligem"])
    for i in range(7):
        cilindro("churras_lenha", 0.045, L - 0.48, (-(L - 0.48) / 2, F - 0.08 - (i % 2) * 0.05, 0.17 + (i // 2) * 0.085 + (i % 2) * 0.04), m["demolicao"], verts=9, rz=math.pi / 2, base=True)
    caixa("churras_soleira", L + 0.1, F + 0.08, 0.05, (0, (F + 0.08) / 2, 0.85), m["granito"], bevel=0.012, segs=2)
    # the fire box: brick sides and back, the hot bed of charcoal, glowing embers
    for sx in (-1, 1):
        caixa("churras_lado", 0.14, F - 0.05, 0.7, (sx * (L / 2 - 0.07), (F - 0.05) / 2, 0.9), m["tijolo_z"], bevel=0.008, segs=1)
    caixa("churras_fundo", L - 0.28, 0.12, 0.7, (0, 0.06, 0.9), m["fuligem"])
    caixa("churras_carvao", L - 0.3, F - 0.2, 0.05, (0, F / 2 - 0.05, 0.9), m["carvao"])
    random.seed(21)
    for i in range(46):
        esfera("churras_brasa", random.uniform(0.02, 0.035), (random.uniform(-L / 2 + 0.2, L / 2 - 0.2), random.uniform(0.15, F - 0.15), 0.955), m["brasa"] if random.random() < 0.55 else m["carvao"], escala=(1.3, 0.6, 1.1), segs=6)
    # the grill
    for i in range(15):
        z = 0.12 + i * (F - 0.24) / 14
        tubo("churras_grelha", [(-L / 2 + 0.14, z, 1.1), (L / 2 - 0.14, z, 1.1)], 0.005, m["espeto"], verts=5)
    # the skewers across the box, resting on the side walls
    espetos = []
    for i, tipo in enumerate(("picanha", "linguica", "coalho", "picanha", "coracao")):
        z = 0.16 + i * (F - 0.3) / 4
        y = 1.24
        tubo("espeto", [(-L / 2 + 0.02, z, y), (L / 2 + 0.16, z, y)], 0.006, m["espeto"], verts=6)
        cilindro("espeto_cabo", 0.016, 0.14, (L / 2 + 0.16, z, y), m["ipe"], verts=8, rz=-math.pi / 2)
        for k in range(5 if tipo != "coracao" else 9):
            x = -L / 2 + 0.3 + k * ((L - 0.6) / (4 if tipo != "coracao" else 8))
            if tipo == "picanha":
                # a folded C of picanha: the fat cap on its back
                caixa("picanha_peca", 0.09, 0.07, 0.1, (x, z, y - 0.05), m["picanha"], bevel=0.025, segs=2)
                caixa("picanha_gordura", 0.095, 0.03, 0.1, (x, z - 0.035, y - 0.05), m["gordura"], bevel=0.012, segs=2)
            elif tipo == "linguica":
                cilindro("linguica", 0.03, 0.12, (x - 0.06, z, y), m["linguica"], verts=12, rz=-math.pi / 2, bevel=0.01)
            elif tipo == "coalho":
                caixa("coalho", 0.07, 0.035, 0.11, (x, z, y - 0.055), m["coalho"], bevel=0.008, segs=1)
                caixa("coalho_tostado", 0.072, 0.01, 0.06, (x, z + 0.018, y - 0.03), m["tostado"])
            else:
                esfera("coracao", 0.022, (x, z, y), m["linguica"], escala=(1, 1.3, 1), segs=8)
        espetos.append(z)
    # the lintel, the hood narrowing into the chimney
    caixa("churras_verga", L, 0.16, 0.12, (0, F - 0.08, 1.6), m["concreto"], bevel=0.01, segs=1)
    passos = 6
    for i in range(passos):
        k = i / (passos - 1)
        w = L - (L - 0.5) * k
        d = F - (F - 0.42) * k
        caixa("churras_coifa", w, d, 0.14, (0, d / 2, 1.72 + i * 0.12), m["tijolo_x"], bevel=0.006, segs=1)
    caixa("churras_chamine", 0.5, 0.42, 1.55, (0, 0.21, 2.44), m["tijolo_x"], bevel=0.008, segs=1)
    caixa("churras_chapeu", 0.62, 0.54, 0.06, (0, 0.21, 3.99), m["concreto"], bevel=0.01, segs=1)
    caixa("churras_chapeu", 0.32, 0.26, 0.14, (0, 0.21, 4.05), m["concreto"], bevel=0.01, segs=1)
    return [("churrasqueira", 0, F / 2, 1.24, 0.0, {"tipo": "churrasqueira", "largura": L, "fundo": F, "espetos": [round(z, 3) for z in espetos]}),
            ("churrasqueiro", 0, F + 0.5, 0, math.pi, {"tipo": "churrasqueiro"})]

def bancada_gourmet(comprimento=1.3, pia=False, coisas="filtro"):
    """A granite worktop on slatted ipê doors against the wall: a steel sink and tap when `pia`; on it the clay water
    filter (São Geraldo's) or the board with the picanha being sliced, coarse salt, a pot of farofa."""
    m = _m()
    L, F = comprimento, 0.6
    caixa("gourmet_corpo", L, F - 0.04, H - 0.04, (0, (F - 0.04) / 2, 0), m["ipe"])
    n = int(L / 0.06)
    for i in range(n):
        x = -L / 2 + (i + 0.5) * L / n
        caixa("gourmet_ripa", L / n - 0.012, 0.02, H - 0.16, (x, F - 0.04, 0.1), m["ipe"], bevel=0.004, segs=1)
    caixa("gourmet_rodape", L, F - 0.06, 0.08, (0, (F - 0.06) / 2, 0), m["fuligem"])
    caixa("gourmet_tampo", L + 0.04, F + 0.03, 0.04, (0, (F + 0.03) / 2, H - 0.04), m["granito"], bevel=0.008, segs=2)
    caixa("gourmet_espelho", L + 0.04, 0.02, 0.12, (0, 0.01, H), m["granito"])
    if pia:
        caixa("pia_cuba", 0.5, 0.36, 0.005, (0, 0.3, H), m["inox_fundo"] if "inox_fundo" in m else m["cromo"])
        caixa("pia_borda", 0.54, 0.4, 0.006, (0, 0.3, H + 0.001), m["cromo"])
        caixa("pia_fundo", 0.46, 0.32, 0.004, (0, 0.3, H + 0.003), mat("inox_escuro", "#8e939b", "metal"))
        tubo("torneira", [(0, 0.05, H), (0, 0.05, H + 0.3), (0, 0.2, H + 0.32), (0, 0.24, H + 0.25)], 0.014, m["cromo"], verts=10)
    if coisas == "filtro":
        # the clay filter: two stacked pots and a lid, a little tap on the lower one, a copo americano by it
        x = -L / 2 + 0.28
        cilindro("filtro_baixo", 0.13, 0.24, (x, 0.27, H), m["barro"], verts=24, r2=0.15, bevel=0.02)
        cilindro("filtro_cima", 0.15, 0.2, (x, 0.27, H + 0.24), m["barro"], verts=24, r2=0.13, bevel=0.02)
        cilindro("filtro_tampa", 0.12, 0.04, (x, 0.27, H + 0.44), m["barro"], verts=24, r2=0.05, bevel=0.012)
        esfera("filtro_pegador", 0.03, (x, 0.27, H + 0.49), m["barro"], segs=10)
        tubo("filtro_torneira", [(x, 0.27 + 0.14, H + 0.08), (x, 0.27 + 0.2, H + 0.08), (x, 0.27 + 0.2, H + 0.05)], 0.011, m["cromo"], verts=8)
        _copo_americano(x + 0.22, 0.38, H, m, cheio=False)
    elif coisas == "picanha":
        # the board: the picanha half sliced, the knife, a bowl of coarse salt, the farofa
        caixa("tabua_corte", 0.46, 0.3, 0.03, (-0.05, 0.3, H), m["demolicao"], bevel=0.01, segs=2)
        caixa("picanha_inteira", 0.18, 0.12, 0.07, (-0.16, 0.3, H + 0.03), m["picanha"], bevel=0.03, segs=2)
        caixa("picanha_capa", 0.18, 0.12, 0.02, (-0.16, 0.3, H + 0.09), m["gordura"], bevel=0.008, segs=2)
        for i in range(5):
            caixa("picanha_fatia", 0.025, 0.11, 0.075, (-0.04 + i * 0.035, 0.3, H + 0.03), m["rosado"], bevel=0.006, segs=1, rx=0.0, rot=0.0, rz=0.25)
        caixa("faca", 0.24, 0.025, 0.004, (0.1, 0.42, H + 0.03), m["cromo"], rot=0.3)
        caixa("faca_cabo", 0.1, 0.022, 0.016, (0.23, 0.46, H + 0.03), m["escura"], rot=0.3, bevel=0.005)
        cilindro("sal_grosso", 0.06, 0.05, (0.3, 0.2, H), m["porcelana"], verts=18, r2=0.07)
        cilindro("sal_grosso_dentro", 0.062, 0.01, (0.3, 0.2, H + 0.04), m["branco"], verts=18)
        cilindro("farofa_pote", 0.09, 0.07, (-0.4, 0.15, H), m["barro"], verts=22, r2=0.11, bevel=0.01)
        cilindro("farofa", 0.1, 0.012, (-0.4, 0.15, H + 0.06), m["farofa"], verts=22)
    return []

def _copo_americano(x, z, y, m, cheio=True):
    """The copo americano: faceted glass, a ring at its lip; with beer and a head of foam."""
    cilindro("copo_americano", 0.032, 0.11, (x, z, y), m["copo_americano"], verts=12, r2=0.038)
    if cheio:
        cilindro("copo_cerveja", 0.03, 0.08, (x, z, y + 0.004), m["cerveja"], verts=12, r2=0.034)
        cilindro("copo_espuma", 0.035, 0.022, (x, z, y + 0.084), m["espuma"], verts=12, r2=0.036)

def _garrafa(x, z, y, m):
    """A 600 ml amber bottle with its cream label."""
    cilindro("garrafa", 0.04, 0.17, (x, z, y), m["vidro_garrafa"], verts=14, bevel=0.01)
    cilindro("garrafa_ombro", 0.04, 0.06, (x, z, y + 0.17), m["vidro_garrafa"], verts=14, r2=0.014)
    cilindro("garrafa_gargalo", 0.014, 0.07, (x, z, y + 0.23), m["vidro_garrafa"], verts=10)
    cilindro("garrafa_tampa", 0.016, 0.01, (x, z, y + 0.3), m["latao"], verts=10)
    cilindro("garrafa_rotulo", 0.0415, 0.07, (x, z, y + 0.05), m["rotulo"], verts=14)

def engradado():
    """A yellow crate of 600 ml bottles, the pagode's beer, on the floor by the worktop."""
    m = _m()
    caixa("engradado", 0.36, 0.26, 0.2, (0, 0, 0), m["engradado"], bevel=0.012, segs=1)
    for i in range(4):
        for j in range(3):
            _garrafa(-0.13 + i * 0.087, -0.085 + j * 0.085, 0.04, m)
    return []

# ---------------------------------------------------------------- the long table
def mesa_comprida(comprimento=5.4, largura=1.0, h=0.62):
    """The churrasco's long table of reclaimed wood (three planks, trestle legs): wooden boards of sliced picanha
    and sausage, farofa, vinaigrette, garlic bread, 600 ml bottles sweating, copos americanos, plates and cutlery."""
    m = _m()
    L, w = comprimento, largura
    for k, dz in enumerate((-w / 3, 0, w / 3)):
        caixa("comprida_tabua", L, w / 3 - 0.008, 0.06, (0, dz, h - 0.06), mat(f"demolicao_{k}", ["#9a6a44", "#8f6140", "#a3734b"][k], "madeira", cor2="#845838", escala=1.8), bevel=0.012, segs=2)
    for sx in (-1, 1):
        x = sx * (L / 2 - 0.45)
        for sz in (-1, 1):
            caixa("comprida_pe", 0.09, 0.09, h - 0.06, (x, sz * (w / 2 - 0.18), 0), m["demolicao"], bevel=0.01, segs=1, rx=sz * 0.12)
        caixa("comprida_sapata", 0.1, w - 0.2, 0.08, (x, 0, 0), m["demolicao"], bevel=0.01, segs=1)
    caixa("comprida_travessa", L - 0.9, 0.08, 0.08, (0, 0, 0.16), m["demolicao"], bevel=0.01, segs=1)
    random.seed(31)
    # places: plates down both sides and at the ends
    n = 6
    for s in (-1, 1):
        for i in range(n):
            x = -L / 2 + 0.55 + i * (L - 1.1) / (n - 1)
            z = s * (w / 2 - 0.16)
            cilindro("prato", 0.1, 0.012, (x, z, h), m["porcelana"], verts=24, r2=0.11)
            if random.random() < 0.7:
                caixa("prato_picanha", 0.06, 0.04, 0.012, (x + 0.02, z, h + 0.012), m["rosado"], bevel=0.006, segs=1)
                esfera("prato_farofa", 0.04, (x - 0.03, z + 0.01, h + 0.012), m["farofa"], escala=(1, 0.3, 1), segs=8)
            caixa("garfo", 0.012, 0.15, 0.004, (x - 0.14, z, h), m["cromo"])
            caixa("faca_mesa", 0.012, 0.16, 0.004, (x + 0.14, z, h), m["cromo"])
            _copo_americano(x + 0.15, z - s * 0.13, h, m, cheio=random.random() < 0.8)
    # down the middle: boards, bowls, bottles
    for x in (-1.6, 0.6):
        caixa("tabua_mesa", 0.5, 0.28, 0.03, (x, 0, h), m["demolicao"], bevel=0.01, segs=2)
        for i in range(7):
            caixa("fatia_mesa", 0.03, 0.12, 0.06, (x - 0.15 + i * 0.045, -0.03, h + 0.03), m["rosado"], bevel=0.006, segs=1, rz=0.35)
            caixa("fatia_capa", 0.032, 0.03, 0.06, (x - 0.15 + i * 0.045, 0.04, h + 0.03), m["gordura"], bevel=0.006, segs=1, rz=0.35)
        for i in range(3):
            cilindro("linguica_mesa", 0.025, 0.1, (x + 0.12, -0.08 + i * 0.06, h + 0.055), m["linguica"], verts=10, rz=-math.pi / 2, bevel=0.008)
    for x, coisa in ((-0.6, "farofa"), (1.5, "vinagrete"), (-2.3, "farofa"), (2.2, "pao")):
        if coisa == "pao":
            caixa("cesta_pao_alho", 0.3, 0.18, 0.05, (x, 0, h), m["palhinha"], bevel=0.02, segs=2)
            for i in range(5):
                caixa("pao_de_alho", 0.05, 0.09, 0.05, (x - 0.1 + i * 0.05, 0, h + 0.05), m["pao"], bevel=0.018, segs=2)
                caixa("pao_recheio", 0.052, 0.07, 0.008, (x - 0.1 + i * 0.05, 0, h + 0.098), m["coalho"])
        else:
            cilindro("tigela", 0.11, 0.07, (x, 0, h), m["barro"], verts=22, r2=0.13, bevel=0.01)
            cilindro(coisa, 0.12, 0.012, (x, 0, h + 0.058), m[coisa], verts=22)
    for x, z in ((-1.1, 0.1), (-0.95, -0.12), (0.15, 0.13), (1.1, -0.1), (1.85, 0.12), (-2.0, -0.12)):
        _garrafa(x, z, h, m)
    return []

def luminaria_palha(altura=1.75, r=0.26, fio=2.62):
    """A woven straw dome on its cord, warm light inside."""
    m = _m()
    tubo("palha_fio", [(0, 0, altura + r * 0.55), (0, 0, fio)], 0.005, m["preto"])
    verts, faces = [], []
    N, A = 28, 8
    for i in range(A + 1):
        t = i / A
        ang = t * math.pi / 2 * 0.92
        rr, yy = r * math.sin(ang) + 0.02, altura + r * 0.55 * math.cos(ang)
        for k in range(N):
            a = k / N * math.tau
            verts.append((math.cos(a) * rr, math.sin(a) * rr, yy))
    for i in range(A):
        for k in range(N):
            a, b = i * N + k, i * N + (k + 1) % N
            faces.append([a, a + N, b + N, b])
    malha("palha_cupula", verts, faces, mat("palha_tramada", "#d8b878", "palhinha", escala=60, fundo="#7a5a32"), espessura=0.008)
    cilindro("palha_luz", r * 0.85, 0.006, (0, 0, altura + 0.02), m["luz"], verts=24)
    return []

# ---------------------------------------------------------------- odds and ends
def vaso_grande(r=0.32, h=0.55, cor="barro"):
    """A big glazed pot (the plant goes on it separately)."""
    m = _m()
    cilindro("vaso_grande", r * 0.75, h, (0, 0, 0), m[cor], verts=28, r2=r, bevel=0.02)
    cilindro("vaso_borda", r + 0.015, 0.05, (0, 0, h - 0.05), m[cor], verts=28, bevel=0.015)
    cilindro("vaso_terra", r - 0.02, 0.02, (0, 0, h - 0.04), m["terra"], verts=28)
    return []
