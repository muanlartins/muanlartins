# The furniture: each piece a function building it at the origin facing +z (the page's), then placed by `peca`.
# The seats are drawn at an adult's measures (seat 0.44) and placed at the guests' size with peca(..., escala=ESCALA):
# measured on their skin (scale 1.8), seated the butt is ~0.11 under the hips bone and the feet ~0.46 under it, so a
# seat at ~0.36 sits them on it with their feet on the floor. Low tables at 0.34–0.40, dining 0.60, counters 0.80.
import math, random
from mathutils import Matrix, Vector
from base import P, caixa, almofada, travesseiro, cilindro, esfera, tubo, contorno_plano, mat, assento, marca, em, objeto
import bmesh, bpy

def peca(x, z, giro, construir, *a, escala=1.0, **k):
    """Builds `construir` at the origin and moves it to (x, z) turned by giro (the page's: 0 faces +z), `escala` times
    its size (the seats at the guests' size: they're 1.25 m tall, so a sofa drawn at an adult's 0.44 m goes at 0.82)."""
    antes = set(bpy.data.objects)
    marcas = construir(*a, **k) or []
    M = Matrix.Translation(P(x, z, 0)) @ Matrix.Rotation(giro, 4, "Z") @ Matrix.Scale(escala, 4)
    for o in set(bpy.data.objects) - antes:
        if o.parent is None:
            o.matrix_basis = M @ o.matrix_basis
    # the piece's use points, in its own frame: (nome, lx, lz, y, giro local, extras)
    for nome, lx, lz, y, g, extras in marcas:
        lx, lz, y = lx * escala, lz * escala, y * escala
        c, s = math.cos(giro), math.sin(giro)
        wx, wz = x + lx * c + lz * s, z - lx * s + lz * c
        if extras.pop("_assento", False):
            assento(nome, (wx, wz, y), giro + g, **extras)
        else:
            marca(nome, (wx, wz, y), giro + g, **extras)

ESCALA = 0.82  # an adult's seat (0.44) at the guests' (0.36)

# ---------------------------------------------------------------- palette of the house
def M():
    return {
        "mel": mat("madeira_mel", "#c98b55", "madeira", cor2="#b0703f", escala=2.5),
        "escura": mat("madeira_escura", "#7a4e2f", "madeira", cor2="#5e3a22", escala=2.5),
        "ripa": mat("ripa", "#b97c48", "madeira", cor2="#a0663a", veio="z", escala=1.4),
        "klein": mat("linho_klein", "#2f4fb8", "tecido", cor2="#3a5cc6"),
        "linho": mat("linho_cru", "#e9dfcc", "tecido"),
        "ouro_tec": mat("veludo_ouro", "#e0a93a", "tecido"),
        "terracota_tec": mat("linho_terracota", "#c46a45", "tecido"),
        "couro": mat("couro_caramelo", "#a5652f", "couro", cor2="#b8773d"),
        "preto": mat("preto", "#26262b", "metal"),
        "latao": mat("latao", "#c9a24c", "metal"),
        "marmore": mat("marmore", "#ebe7e0", "cal"),
        "palhinha": mat("palhinha", "#e2cc98", "palhinha"),
        "cal": mat("cal", "#f3ece0", "cal"),
        "terracota": mat("terracota", "#c0643f", "terracota"),
        "terra": mat("terra", "#4a3426", "couro"),
        "folha": mat("folha", "#3f7d4e", "folha", cor2="#4f8f59"),
        "folha_funda": mat("folha_funda", "#2b5a3e", "folha"),
        "tela_preta": mat("tela_preta", "#101216", "liso"),
        "branco": mat("branco", "#f4f1ea", "liso"),
        "luz": mat("lampada", "#ffd9a0", "emissao", forca=12.0),
        "led": mat("led", "#ffcf8a", "emissao", forca=5.0),
    }

def _livro_cor():
    return random.choice(["#b04a3a", "#2f4fb8", "#e2c58a", "#3f7d4e", "#d89a3a", "#efe6d2", "#6e2f3e", "#26324f", "#c46a45", "#8fa7c9"])

# ---------------------------------------------------------------- seats
def sofa(largura=2.7, lugares=3, tecido="klein", bracos=(True, True), fundo=0.95, almofadas_soltas=("ouro_tec", "linho"), acoes=None, prefixo="sofa", manta=True):
    m = M()
    t = m[tecido]
    marcas = []
    h_assento = 0.44
    braco = 0.17
    x0 = -largura / 2 + (braco if bracos[0] else 0.05)
    x1 = largura / 2 - (braco if bracos[1] else 0.05)
    # tapered legs, a little splayed
    for sx in (-1, 1):
        for sz in (-1, 1):
            cilindro(f"{prefixo}_pe", 0.028, 0.12, (sx * (largura / 2 - 0.1), sz * (fundo / 2 - 0.1), 0), m["escura"], verts=10, r2=0.02,
                     rx=sz * 0.08, rz=-sx * 0.08)
    # the frame under the cushions
    caixa(f"{prefixo}_base", largura, fundo, 0.17, (0, 0, 0.11), t, bevel=0.035, segs=3)
    # seat cushions
    n = lugares
    w = (x1 - x0) / n
    for i in range(n):
        cx = x0 + w * (i + 0.5)
        almofada(f"{prefixo}_assento", w - 0.015, fundo - 0.27, 0.17, (cx, 0.11, 0.275), t, fofura=0.3)
        acao = (acoes or ["sentado_quieto"] * n)[i]
        marcas.append((f"{prefixo}_{i}", cx, 0.1, h_assento, 0.0, {"_assento": True, "acao": acao, **({"tv": True} if acao == "sentado_jogando" else {})}))
    # the back
    caixa(f"{prefixo}_encosto", largura - 0.02, 0.2, 0.72, (0, -fundo / 2 + 0.1, 0.11), t, bevel=0.06, segs=4)
    for i in range(n):
        cx = x0 + w * (i + 0.5)
        almofada(f"{prefixo}_costas", w - 0.03, 0.16, 0.38, (cx, -fundo / 2 + 0.27, 0.43), t, rx=-0.16, fofura=0.45)
    # arms, rounded on top
    for lado, tem in zip((-1, 1), bracos):
        if tem:
            caixa(f"{prefixo}_braco", braco, fundo - 0.02, 0.5, (lado * (largura / 2 - braco / 2), 0, 0.11), t, bevel=0.075, segs=5)
    # loose pillows in the corners, leaning back on the back cushions
    for k, (nome, lado) in enumerate(zip(almofadas_soltas, (-1, 1))):
        if nome:
            bx = (x0 + 0.26) if lado < 0 else (x1 - 0.26)
            travesseiro(f"{prefixo}_almofada", 0.4, 0.4, 0.15, (bx, -fundo / 2 + 0.47, 0.43), m[nome], rx=-0.24, rot=-lado * 0.25, rz=lado * 0.06)
    # a striped throw over the right arm
    if bracos[1] and manta:
        mt = mat("manta", "#e0a93a", "madeira", cor2="#efe2c3", escala=9, veio="y")
        ax = largura / 2 - braco / 2
        caixa(f"{prefixo}_manta", braco + 0.06, 0.5, 0.02, (ax, 0.12, 0.61), mt, bevel=0.008, segs=2)
        caixa(f"{prefixo}_manta", 0.02, 0.5, 0.4, (ax + braco / 2 + 0.03, 0.12, 0.23), mt, bevel=0.008, segs=2, rz=-0.05)
        caixa(f"{prefixo}_manta", 0.02, 0.48, 0.22, (ax - braco / 2 - 0.02, 0.12, 0.42), mt, bevel=0.008, segs=2, rz=0.15)
    return marcas

def poltrona_mole():
    """After Sergio Rodrigues' Mole: a low, wide wooden frame with leather slung and piled on it."""
    m = M()
    marcas = []
    L, F = 0.98, 0.95
    madeira = m["escura"]
    r = 0.04
    for sx in (-1, 1):
        x = sx * (L / 2 - 0.05)
        # front and back posts, the back one raked
        tubo("mole_poste", [(x, F / 2 - 0.08, 0), (x, F / 2 - 0.1, 0.52)], r, madeira)
        tubo("mole_poste", [(x, -F / 2 + 0.06, 0), (x, -F / 2 + 0.02, 0.36), (x, -F / 2 - 0.08, 0.78)], r, madeira)
        # the arm rail and the low rail
        tubo("mole_braco", [(x, F / 2 - 0.02, 0.52), (x, 0.0, 0.54), (x, -F / 2 + 0.02, 0.5)], r * 1.1, madeira)
        tubo("mole_trilho", [(x, F / 2 - 0.09, 0.12), (x, -F / 2 + 0.05, 0.12)], r * 0.8, madeira)
    for z, y in ((F / 2 - 0.09, 0.12), (-F / 2 + 0.05, 0.12), (-F / 2 - 0.07, 0.76)):
        tubo("mole_trave", [(-L / 2 + 0.05, z, y), (L / 2 - 0.05, z, y)], r * 0.8, madeira)
    # the leather: the seat's big cushion, the back falling forward, the arms' rolls
    almofada("mole_assento", L - 0.16, F - 0.2, 0.22, (0, 0.06, 0.22), m["couro"], fofura=0.6)
    almofada("mole_costas", L - 0.18, 0.2, 0.5, (0, -F / 2 + 0.16, 0.38), m["couro"], rx=-0.42, fofura=0.7)
    # and the loose pillow piled against it, as the Mole has: it brings the back within reach of short thighs
    almofada("mole_almofada", L - 0.3, 0.18, 0.42, (0, -0.2, 0.48), m["couro"], rx=-0.25, fofura=0.8)
    for sx in (-1, 1):
        almofada("mole_rolo", 0.15, F - 0.1, 0.12, (sx * (L / 2 - 0.05), 0.0, 0.5), m["couro"], fofura=0.9)
    marcas.append(("poltrona", 0, 0.12, 0.44, 0.0, {"_assento": True, "acao": "sentado_quieto"}))
    return marcas

def pufe(tecido="couro", r=0.27, h=0.4, nome="pufe"):
    """A round leather pouf, its top a little domed, a button in the middle."""
    m = M()
    cilindro(f"{nome}_corpo", r, h, (0, 0, 0), m[tecido], verts=36, bevel=0.085, segs=6)
    esfera(f"{nome}_botao", 0.022, (0, 0, h - 0.005), m[tecido], escala=(1, 0.5, 1), segs=10)
    return [(nome, 0, 0, h, 0.0, {"_assento": True, "acao": "sentado_quieto", "chegar": 0.45})]

def poltrona_palhinha(tecido="terracota_tec"):
    """A low wooden lounge chair, its seat and back in cane, a linen cushion on the seat."""
    m = M()
    L, F = 0.74, 0.78
    madeira = m["mel"]
    for sx in (-1, 1):
        x = sx * (L / 2 - 0.03)
        tubo("palhinha_pe", [(x, F / 2 - 0.05, 0), (x, F / 2 - 0.06, 0.56)], 0.026, madeira)
        tubo("palhinha_pe", [(x, -F / 2 + 0.08, 0), (x, -F / 2 + 0.02, 0.4), (x, -F / 2 - 0.08, 0.84)], 0.026, madeira)
        caixa("palhinha_braco", 0.07, F + 0.02, 0.03, (x, 0.0, 0.56), madeira, bevel=0.012, segs=2)
    # the cane seat in its frame, the raked back
    caixa("palhinha_quadro", L - 0.06, F - 0.12, 0.04, (0, 0.03, 0.3), madeira, bevel=0.01, segs=1)
    caixa("palhinha_assento", L - 0.14, F - 0.2, 0.012, (0, 0.03, 0.335), m["palhinha"])
    caixa("palhinha_encosto", L - 0.08, 0.04, 0.46, (0, -F / 2 + 0.0, 0.38), madeira, bevel=0.01, segs=1, rx=-0.33)
    caixa("palhinha_tela", L - 0.16, 0.012, 0.38, (0, -F / 2 + 0.035, 0.42), m["palhinha"], rx=-0.33)
    almofada("palhinha_almofada", L - 0.16, F - 0.24, 0.08, (0, 0.05, 0.345), m[tecido], fofura=0.5)
    travesseiro("palhinha_lombar", 0.4, 0.26, 0.11, (0, -F / 2 + 0.16, 0.43), m["linho"], rx=-0.3)
    return [("palhinha", 0, 0.08, 0.43, 0.0, {"_assento": True, "acao": "sentado_falando"})]

def chinelos(cor="#2f4fb8", tira="#f4f1ea"):
    """A pair of flip-flops by the door, one a little turned."""
    sola = mat(f"chinelo_{cor}", cor, "couro")
    t = mat(f"tira_{tira}", tira, "liso")
    def um(dx, giro):
        pts = []
        N = 16
        for i in range(N + 1):
            a = math.pi * 2 * i / N
            # a foot's outline: wider at the toes (+y), narrow at the arch
            r = 1 + 0.18 * math.sin(a) - 0.12 * math.cos(2 * a)
            pts.append((math.cos(a) * 0.045 * r, math.sin(a) * 0.12 * (1 + 0.05 * math.sin(a))))
        o = contorno_plano("chinelo", pts[:-1], 0.014, (dx, 0, 0.0), sola, rot=giro)
        c, s = math.cos(giro), math.sin(giro)
        def w(lx, lz, y):
            return (dx + lx * c + lz * s, -lx * s + lz * c, y)
        tubo("chinelo_tira", [w(-0.042, -0.02, 0.016), w(0, 0.075, 0.03), w(0.042, -0.02, 0.016)], 0.006, t)
    um(-0.07, 0.15)
    um(0.08, -0.3)
    return []

# ---------------------------------------------------------------- tables
def mesa_centro():
    m = M()
    cilindro("centro_tampo", 0.56, 0.045, (0, 0, 0.34), m["mel"], verts=48, bevel=0.015, segs=3)
    cilindro("centro_prateleira", 0.42, 0.025, (0, 0, 0.1), m["palhinha"], verts=40, bevel=0.008)
    cilindro("centro_aro", 0.43, 0.03, (0, 0, 0.095), m["escura"], verts=40, bevel=0.01)
    for k in range(3):
        a = k * 2 * math.pi / 3 + 0.3
        tubo("centro_pe", [(math.cos(a) * 0.38, math.sin(a) * 0.38, 0.345), (math.cos(a) * 0.46, math.sin(a) * 0.46, 0.0)], 0.024, m["escura"])
    # on it: a tray with glasses, a stack of books, a bowl of popcorn, the remote
    cilindro("centro_bandeja", 0.17, 0.02, (0.18, 0.1, 0.385), m["latao"], verts=32, bevel=0.006)
    for dx, dz, cor in ((0.12, 0.05, "#e8f0f4"), (0.24, 0.16, "#e8f0f4"), (0.22, 0.02, "#e8f0f4")):
        cilindro("copo", 0.03, 0.09, (dx, dz, 0.405), mat("copo", cor, "liso"), verts=12, r2=0.034)
        cilindro("copo_suco", 0.028, 0.055, (dx, dz, 0.41), mat("suco", "#e8a23a", "liso"), verts=12, r2=0.031)
    for i, (w, h) in enumerate(((0.26, 0.035), (0.22, 0.03), (0.24, 0.028))):
        caixa("centro_livro", w, 0.19, h, (-0.22, -0.08, 0.385 + sum(x[1] for x in ((0.26, 0.035), (0.22, 0.03), (0.24, 0.028))[:i])), mat(f"capa_{i}", ["#2f4fb8", "#c46a45", "#efe6d2"][i], "liso"), bevel=0.004, rot=0.1 * i - 0.1)
    cilindro("pipoca_tigela", 0.13, 0.08, (-0.05, 0.24, 0.385), mat("tigela", "#e7e1d4", "liso"), verts=24, r2=0.15, bevel=0.01)
    for k in range(18):
        a, rr = random.uniform(0, 6.28), random.uniform(0, 0.11)
        esfera("pipoca", 0.022, (-0.05 + math.cos(a) * rr, 0.24 + math.sin(a) * rr, 0.46 + random.uniform(0, 0.03)), mat("pipoca", "#fff2c9", "liso"), segs=6)
    caixa("controle", 0.05, 0.16, 0.018, (-0.3, 0.2, 0.385), m["preto"], bevel=0.008, rot=0.6)
    return []

def console(largura=2.2, altura=0.72):
    """A narrow console behind the sofa: two table lamps, books, a bowl."""
    m = M()
    caixa("console_tampo", largura, 0.34, 0.035, (0, 0, altura - 0.035), m["mel"], bevel=0.01, segs=2)
    for sx in (-1, 1):
        caixa("console_pe", 0.04, 0.3, altura - 0.035, (sx * (largura / 2 - 0.05), 0, 0), m["escura"], bevel=0.008, segs=1)
    caixa("console_prateleira", largura - 0.1, 0.3, 0.025, (0, 0, 0.16), m["escura"], bevel=0.006, segs=1)
    for sx in (-1, 1):
        x = sx * (largura / 2 - 0.3)
        esfera("abajur_base", 0.1, (x, 0, altura + 0.1), mat("ceramica_verde", "#4f7d5f", "liso"), escala=(1, 1.1, 1), segs=20)
        cilindro("abajur_cupula", 0.15, 0.2, (x, 0, altura + 0.26), mat("cupula_acesa", "#ffe6bd", "emissao", forca=0.9), verts=28, r2=0.11)
        esfera("abajur_lampada", 0.045, (x, 0, altura + 0.33), m["luz"], segs=10)
    for i, (w, h) in enumerate(((0.22, 0.04), (0.2, 0.035))):
        caixa("console_livro", w, 0.16, h, (0.15, 0, altura + 0.04 * i), mat(f"capa_c{i}", ["#26324f", "#c46a45"][i], "liso"), bevel=0.004, rot=0.15 * i)
    cilindro("console_tigela", 0.11, 0.07, (-0.2, 0, altura), mat("tigela_madeira", "#8a5a36", "madeira"), verts=24, r2=0.13, bevel=0.01)
    for k in range(3):
        caixa("console_cesto", 0.32, 0.26, 0.14, (-0.6 + k * 0.6, 0, 0.185), m["palhinha"], bevel=0.02, segs=2)
    return []

def mesinha_lateral(r=0.24, h=0.5):
    m = M()
    cilindro("lateral_tampo", r, 0.035, (0, 0, h - 0.035), m["marmore"], verts=32, bevel=0.01)
    cilindro("lateral_pe", 0.03, h - 0.04, (0, 0, 0.02), m["latao"], verts=12)
    cilindro("lateral_base", r * 0.7, 0.02, (0, 0, 0), m["latao"], verts=24, bevel=0.006)
    return []

# ---------------------------------------------------------------- the TV wall
def painel_ripado(largura=4.8, altura=2.5, tv=True):
    m = M()
    caixa("ripado_fundo", largura, 0.02, altura, (0, 0.01, 0), mat("ripado_fundo", "#3b2a1e", "liso"))
    passo = 0.068
    n = int(largura / passo)
    for i in range(n):
        x = -largura / 2 + passo * (i + 0.5)
        caixa("ripa", 0.045, 0.03, altura, (x, 0.035, 0), m["ripa"], bevel=0.006, segs=1)
    # a warm light strip hidden over the slats
    caixa("ripado_led", largura - 0.1, 0.02, 0.015, (0, 0.06, altura - 0.03), m["led"])
    # the floating rack
    caixa("rack", 2.7, 0.42, 0.3, (0, 0.26, 0.3), m["escura"], bevel=0.012, segs=2)
    for i in range(3):
        caixa("rack_gaveta", 0.86, 0.01, 0.24, (-0.88 + i * 0.88, 0.475, 0.33), m["mel"], bevel=0.006, segs=1)
        caixa("rack_puxador", 0.2, 0.012, 0.012, (-0.88 + i * 0.88, 0.485, 0.53), m["latao"], bevel=0.004, segs=1)
    marcas = []
    if tv:
        caixa("tv_corpo", 1.62, 0.045, 0.94, (0, 0.06, 0.82), m["tela_preta"], bevel=0.012, segs=2)
        # the screen itself is the page's (its canvas): a mark where it goes
        marcas.append(("tela_tv", 0, 0.086, 0.82 + 0.47, 0.0, {"tipo": "tela", "largura": 1.56, "altura": 0.88}))
        caixa("soundbar", 0.95, 0.1, 0.075, (0, 0.32, 0.6), m["preto"], bevel=0.025, segs=3)
        caixa("console", 0.3, 0.26, 0.075, (-0.95, 0.3, 0.6), mat("console", "#f1f1f1", "liso"), bevel=0.02, segs=3)
        caixa("console_faixa", 0.3, 0.262, 0.012, (-0.95, 0.3, 0.632), m["preto"])
        caixa("controle_jogo", 0.14, 0.09, 0.035, (-0.6, 0.35, 0.6), m["preto"], bevel=0.015, segs=2, rot=0.3)
        caixa("controle_jogo", 0.14, 0.09, 0.035, (-0.6, 0.22, 0.6), mat("controle_azul", "#2f4fb8", "liso"), bevel=0.015, segs=2, rot=-0.2)
    vaso_pequeno((1.0, 0.3, 0.6))
    for i, (w, h) in enumerate(((0.2, 0.03), (0.18, 0.025))):
        caixa("rack_livro", w, 0.15, h, (0.6, 0.3, 0.6 + 0.03 * i), mat(f"capa_r{i}", ["#e0a93a", "#26324f"][i], "liso"), bevel=0.004, rot=0.2 * i)
    return marcas

def vaso_pequeno(pos, altura=0.16):
    m = M()
    x, z, y = pos
    cilindro("vasinho", 0.07, altura, (x, z, y), m["terracota"], verts=20, r2=0.085, bevel=0.01)
    cilindro("vasinho_terra", 0.075, 0.01, (x, z, y + altura - 0.02), m["terra"], verts=20)
    for k in range(7):
        a = k * 2.4
        _folha_simples((x + math.cos(a) * 0.02, z + math.sin(a) * 0.02, y + altura - 0.01), a, 0.14 + 0.04 * (k % 3), m["folha"], abre=0.9)

def _folha_simples(pos, giro, comp, material, abre=0.7, largura=0.35):
    pts = []
    N = 10
    for i in range(N + 1):
        t = i / N
        pts.append((t * comp, math.sin(t * math.pi) * comp * largura * 0.5 * (1 - 0.3 * t)))
    for i in range(N - 1, 0, -1):
        t = i / N
        pts.append((t * comp, -math.sin(t * math.pi) * comp * largura * 0.5 * (1 - 0.3 * t)))
    return contorno_plano("folha", pts, 0.004, pos, material, rot=giro, rz=0, rx=0, curvar=0.0) if False else _folha_obj(pts, pos, giro, abre, material)

def _folha_obj(pts, pos, giro, abre, material, nome="folha"):
    # the leaf drawn in its own x (along it) / y (across), lifted by `abre` from the vertical
    o = contorno_plano(nome, pts, 0.003, (0, 0, 0), material)
    # leaf plane: x along the leaf → turned up from horizontal by (pi/2 - abre*pi/2)
    sobe = (1 - abre) * math.pi / 2 + 0.25
    R = Matrix.Rotation(giro, 4, "Z") @ Matrix.Rotation(-sobe, 4, "Y")
    o.matrix_basis = Matrix.Translation(P(*pos)) @ R
    return o

# ---------------------------------------------------------------- storage
def aparador(largura=2.4):
    m = M()
    for sx in (-1, 1):
        for sz in (-1, 1):
            cilindro("aparador_pe", 0.025, 0.2, (sx * (largura / 2 - 0.1), sz * 0.15, 0), m["escura"], verts=10, r2=0.018)
    caixa("aparador_corpo", largura, 0.46, 0.56, (0, 0, 0.19), m["mel"], bevel=0.015, segs=2)
    n = 4
    w = (largura - 0.06) / n
    for i in range(n):
        x = -largura / 2 + 0.03 + w * (i + 0.5)
        caixa("aparador_porta", w - 0.02, 0.012, 0.5, (x, 0.232, 0.22), m["escura"], bevel=0.005, segs=1)
        caixa("aparador_palhinha", w - 0.09, 0.014, 0.42, (x, 0.234, 0.26), m["palhinha"])
        caixa("aparador_puxador", 0.012, 0.016, 0.1, (x + (w / 2 - 0.06) * (1 if i % 2 else -1), 0.245, 0.4), m["latao"], bevel=0.004, segs=1)
    topo = 0.75
    # the record player
    caixa("vitrola", 0.46, 0.36, 0.11, (-0.65, 0.0, topo), m["escura"], bevel=0.015, segs=2)
    cilindro("vitrola_prato", 0.15, 0.015, (-0.7, 0.0, topo + 0.11), m["preto"], verts=40)
    cilindro("vitrola_disco", 0.145, 0.006, (-0.7, 0.0, topo + 0.125), mat("vinil", "#141414", "liso"), verts=40)
    cilindro("vitrola_selo", 0.045, 0.007, (-0.7, 0.0, topo + 0.126), mat("selo", "#e0a93a", "liso"), verts=20)
    tubo("vitrola_braco", [(-0.47, -0.12, topo + 0.14), (-0.5, 0.02, topo + 0.14), (-0.58, 0.07, topo + 0.135)], 0.006, m["latao"])
    # records in a crate
    caixa("caixote", 0.36, 0.34, 0.2, (-0.15, 0.0, topo), m["mel"], bevel=0.008, segs=1)
    for k in range(9):
        caixa("disco_capa", 0.31, 0.006, 0.31, (-0.15, -0.13 + k * 0.03, topo + 0.03), mat(f"capa_disco_{k % 5}", ["#c46a45", "#2f4fb8", "#e0a93a", "#efe6d2", "#3f7d4e"][k % 5], "liso"), rx=0.12)
    # drinks
    cilindro("bandeja_bar", 0.2, 0.02, (0.5, 0.0, topo), m["latao"], verts=32, bevel=0.006)
    for dx, dz, h, cor in ((0.42, -0.06, 0.28, "#2e6b3f"), (0.55, 0.05, 0.24, "#c08a3e"), (0.6, -0.08, 0.3, "#d8e4ea")):
        cilindro("garrafa", 0.04, h * 0.65, (dx, dz, topo + 0.02), mat(f"vidro_{cor}", cor, "liso"), verts=16, bevel=0.01)
        cilindro("garrafa_gargalo", 0.015, h * 0.35, (dx, dz, topo + 0.02 + h * 0.65), mat(f"vidro_{cor}", cor, "liso"), verts=10, r2=0.012)
    # a vase of pampas
    cilindro("vaso_pampas", 0.09, 0.3, (0.95, 0.0, topo), m["cal"], verts=24, r2=0.06, bevel=0.02)
    for k in range(7):
        a = k * 0.9
        topo_x, topo_z = 0.95 + math.cos(a) * 0.18, math.sin(a) * 0.14
        tubo("pampas_haste", [(0.95, 0.0, topo + 0.28), (topo_x, topo_z, topo + 0.8 + 0.1 * (k % 3))], 0.004, mat("haste", "#c9b48a", "liso"))
        esfera("pampas_pluma", 0.05, (topo_x, topo_z, topo + 0.88 + 0.1 * (k % 3)), mat("pluma", "#efe2c3", "tecido"), escala=(0.7, 2.2, 0.7), segs=10)
    return []

def estante(largura=1.8, altura=2.1, fundo=0.36, prateleiras=5):
    m = M()
    caixa("estante_lado", 0.03, fundo, altura, (-largura / 2 + 0.015, 0, 0), m["mel"], bevel=0.006, segs=1)
    caixa("estante_lado", 0.03, fundo, altura, (largura / 2 - 0.015, 0, 0), m["mel"], bevel=0.006, segs=1)
    caixa("estante_fundo", largura, 0.015, altura, (0, -fundo / 2 + 0.008, 0), m["escura"])
    passo = (altura - 0.08) / prateleiras
    random.seed(7)
    for i in range(prateleiras + 1):
        y = 0.06 + i * passo
        caixa("estante_prat", largura - 0.06, fundo - 0.02, 0.028, (0, 0.01, y - 0.028), m["mel"], bevel=0.005, segs=1)
        if i == prateleiras:
            break
        x = -largura / 2 + 0.06
        fim = largura / 2 - 0.06
        while x < fim - 0.05:
            r = random.random()
            if r < 0.62:
                # a run of books, a few leaning at its end
                for k in range(random.randint(4, 9)):
                    w = random.uniform(0.025, 0.05)
                    h = random.uniform(0.17, min(0.29, passo - 0.06))
                    if x + w > fim:
                        break
                    caixa("livro", w, random.uniform(0.17, 0.23), h, (x + w / 2, 0.02, y), mat(f"livro_{k % 10}", _livro_cor(), "liso"), bevel=0.003, segs=1)
                    x += w + 0.002
                x += random.uniform(0.04, 0.1)
            elif r < 0.75:
                # a stack lying down
                for k in range(random.randint(2, 4)):
                    caixa("livro_deitado", random.uniform(0.16, 0.22), random.uniform(0.15, 0.2), 0.035, (x + 0.11, 0.02, y + 0.035 * k), mat(f"livro_{(k + 3) % 10}", _livro_cor(), "liso"), bevel=0.003, segs=1, rot=random.uniform(-0.15, 0.15))
                x += 0.26
            elif r < 0.87:
                cilindro("vaso_estante", 0.06, 0.16, (x + 0.07, 0.02, y), mat(random.choice(["ceramica_azul", "ceramica_creme"]), random.choice(["#2f4fb8", "#efe6d2"]), "liso"), verts=20, r2=0.04, bevel=0.01)
                x += 0.16
            else:
                x += 0.14
    # the channel's things on the shelves: the RL ball and a gold cup
    esfera("bola_rl", 0.09, (largura / 2 - 0.2, 0.02, 0.06 + passo * 2 + 0.09), mat("bola_rl", "#c9ccd3", "liso"), segs=20)
    cilindro("taca_base", 0.05, 0.03, (-largura / 2 + 0.2, 0.02, 0.06 + passo * 3), m["latao"], verts=16)
    cilindro("taca_haste", 0.012, 0.08, (-largura / 2 + 0.2, 0.02, 0.06 + passo * 3 + 0.03), m["latao"], verts=10)
    cilindro("taca_copa", 0.035, 0.1, (-largura / 2 + 0.2, 0.02, 0.06 + passo * 3 + 0.11), m["latao"], verts=20, r2=0.06)
    return []

# ---------------------------------------------------------------- plants
def _lobo(comp, larg, n=8):
    pts = [(0, 0)]
    for i in range(1, n):
        t = i / n
        pts.append((t * comp, math.sin(t * math.pi) * larg * 0.5))
    pts.append((comp, 0))
    for i in range(n - 1, 0, -1):
        t = i / n
        pts.append((t * comp, -math.sin(t * math.pi) * larg * 0.5))
    return pts

def _catmull(pts, n):
    """A smooth curve through `pts` (Catmull-Rom), `n` samples per span."""
    out = []
    P_ = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P_) - 2):
        p0, p1, p2, p3 = P_[i - 1], P_[i], P_[i + 1], P_[i + 2]
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2
                                    + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    out.append(pts[-1])
    return out

# the monstera blade's right half, in units of its length: from the sinus by the stalk, back round the basal lobe,
# out to the widest and in to the tip
_COSTELA = [(0.0, 0.0), (-0.10, 0.10), (-0.10, 0.28), (0.06, 0.42), (0.30, 0.48), (0.58, 0.40), (0.82, 0.22), (1.0, 0.0)]

def _folha_costela(pos, giro, sobe, tam, material, semente=0, torce=0.0):
    """A monstera leaf: a broad heart whose sides are split by slits from the edge most of the way to the midrib,
    a row of holes nearer the midrib in line with them (the slits' inner ends), the basal lobes and the tip whole.
    Built as one grid per half in vein coordinates: s runs from the base (0) to the tip (1), each vein a straight line
    from the midrib to the edge; t runs from the midrib (0) to the edge (1). The slits and holes are columns of the
    grid left out, so there are no cracks; then it is thickened and droops at the tip and sides."""
    rnd = random.Random(semente)
    L = tam
    borda = _catmull(_COSTELA, 5)
    # the outline by arc length, for o(s)
    acum = [0.0]
    for a, b in zip(borda, borda[1:]):
        acum.append(acum[-1] + math.dist(a, b))
    def fora(s):
        alvo = s * acum[-1]
        for k in range(1, len(acum)):
            if acum[k] >= alvo:
                u = (alvo - acum[k - 1]) / max(1e-9, acum[k] - acum[k - 1])
                a, b = borda[k - 1], borda[k]
                return (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
        return borda[-1]
    def meio(s):
        return (0.03 + 0.97 * s ** 1.5, 0.0)
    # rows in t: zone boundaries exactly on rows
    T = [0.0, 0.05, 0.10, 0.135, 0.17, 0.205, 0.24, 0.29, 0.34]
    T += [0.34 + (1 - 0.34) * k / 10 for k in range(1, 11)]
    def furo(t):   # the hole's half-width profile (in s), 0 outside its rows
        return 0.02 * math.sin(math.pi * (t - 0.10) / 0.14) ** 0.6 if 0.10 < t < 0.24 else 0.0
    def fenda(t):  # the slit's half-width, a V opening to the edge
        return 0.002 + 0.016 * ((t - 0.34) / 0.66) ** 1.2 if t > 0.34 else 0.0
    bm = bmesh.new()
    for lado in (1, -1):
        cortes = [0.21, 0.35, 0.49, 0.63, 0.77]
        cortes = [c + rnd.uniform(-0.025, 0.025) for c in cortes]
        com_furo = [rnd.random() < 0.75 for _ in cortes]
        # columns: per segment 7 sub-columns, per slit 1 (the gap)
        def colunas(t):
            cs = []  # (s, kind) where kind of the column to its right: "folha" or slit index
            bordas = [0.0]
            for k, c in enumerate(cortes):
                g = fenda(t) if t > 0.34 else (furo(t) if com_furo[k] else 0.0)
                if 0.24 <= t <= 0.34:
                    g = 0.0
                bordas += [c - g, c + g]
            bordas.append(1.0)
            for k in range(0, len(bordas), 2):
                a, b = bordas[k], bordas[k + 1]
                n = 7 if k not in (0, len(bordas) - 2) else 12
                for i in range(n):
                    cs.append(a + (b - a) * i / n)
                cs.append(b)
            return cs
        grade = []
        for t in T:
            linha = []
            for s in colunas(t):
                m, o = meio(s), fora(s)
                x, y = m[0] + (o[0] - m[0]) * t, m[1] + (o[1] - m[1]) * t
                linha.append(bm.verts.new((x * L, lado * y * L, 0)))
            grade.append(linha)
        # the column kinds: in each row the columns go seg0 (13 verts) | gap | seg1 (8) | gap | … | segN (13)
        ncol = len(grade[0])
        tipos = []
        k = 0
        for seg in range(len(cortes) + 1):
            n = 12 if seg in (0, len(cortes)) else 7
            tipos += ["folha"] * n
            if seg < len(cortes):
                tipos.append(seg)
        for r in range(len(T) - 1):
            t0, t1 = T[r], T[r + 1]
            for c in range(ncol - 1):
                tp = tipos[c]
                if tp != "folha":
                    if t0 >= 0.34:
                        continue
                    if com_furo[tp] and 0.10 <= t0 and t1 <= 0.24:
                        continue
                vs = [grade[r][c], grade[r][c + 1], grade[r + 1][c + 1], grade[r + 1][c]]
                if lado < 0:
                    vs.reverse()
                try:
                    bm.faces.new(vs)
                except ValueError:
                    pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0003)
    bmesh.ops.dissolve_degenerate(bm, dist=0.0002, edges=bm.edges[:])
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    r = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    for v in [g for g in r["geom"] if isinstance(g, bmesh.types.BMVert)]:
        v.co.z -= 0.005
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for v in bm.verts:
        x, y = v.co.x, v.co.y
        # the tip droops, the halves fall away from the midrib a little
        v.co.z -= 0.5 * (x * x) / L + 0.3 * (y * y) / L + 0.06 * abs(y)
    me = bpy.data.meshes.new("costela")
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = objeto("costela_folha", me)
    o.data.materials.append(material)
    R = Matrix.Rotation(giro, 4, "Z") @ Matrix.Rotation(-sobe, 4, "Y") @ Matrix.Rotation(torce, 4, "X")
    o.matrix_basis = Matrix.Translation(P(*pos)) @ R
    return o

def costela_de_adao(escala=1.0, folhas=9):
    m = M()
    s = escala
    cilindro("vaso_grande", 0.24 * s, 0.42 * s, (0, 0, 0), m["terracota"], verts=32, r2=0.28 * s, bevel=0.02)
    cilindro("vaso_borda", 0.29 * s, 0.05 * s, (0, 0, 0.4 * s), m["terracota"], verts=32, bevel=0.015)
    cilindro("vaso_terra", 0.26 * s, 0.02 * s, (0, 0, 0.41 * s), m["terra"], verts=32)
    random.seed(11)
    for k in range(folhas):
        a = k * 2.39996 + random.uniform(-0.3, 0.3)
        h = (0.55 + 0.6 * random.random()) * s
        r = (0.22 + 0.3 * random.random()) * s
        y0 = 0.42 * s
        # the stalk rises from the pot's middle and arches out to the leaf
        p0 = (math.cos(a) * 0.03, math.sin(a) * 0.03, y0)
        p1 = (math.cos(a) * r * 0.15, math.sin(a) * r * 0.15, y0 + h * 1.05)
        p2 = (math.cos(a) * r, math.sin(a) * r, y0 + h)
        pts = []
        for i in range(9):
            u = i / 8
            pts.append(tuple((1 - u) ** 2 * p0[j] + 2 * (1 - u) * u * p1[j] + u * u * p2[j] for j in range(3)))
        tubo("costela_haste", pts, 0.011 * s, m["folha_funda"])
        # the leaf faces out from its stalk (page z is Blender -y, so the turn is -a), tipped down, a little twisted
        _folha_costela(p2, -a, -(0.55 + 0.3 * random.random()), (0.44 + 0.16 * random.random()) * s, m["folha"],
                       semente=k, torce=random.uniform(-0.35, 0.35))
    return []

def figueira_lira(altura=1.7):
    m = M()
    cilindro("cesto", 0.23, 0.36, (0, 0, 0), m["palhinha"], verts=28, r2=0.26, bevel=0.015)
    cilindro("cesto_terra", 0.22, 0.02, (0, 0, 0.33), m["terra"], verts=28)
    tubo("figueira_tronco", [(0, 0, 0.33), (0.03, 0.02, 0.9), (-0.02, 0.0, altura - 0.2)], 0.025, mat("tronco", "#6e5440", "couro"))
    random.seed(5)
    for k in range(22):
        t = 0.45 + 0.55 * (k / 22)
        y = 0.33 + (altura - 0.33) * t
        a = k * 2.39996
        base = (math.cos(a) * 0.04, math.sin(a) * 0.04, y)
        comp = 0.26 + 0.08 * random.random()
        pts = []
        N = 12
        for i in range(N + 1):
            u = i / N
            # violin: wide near the tip, narrow at the base
            larg = comp * 0.36 * (math.sin(u * math.pi) ** 0.8) * (0.55 + 0.6 * u) * (1 - 0.25 * max(0, u - 0.85) * 6)
            pts.append((u * comp, larg))
        for i in range(N - 1, 0, -1):
            u = i / N
            larg = comp * 0.36 * (math.sin(u * math.pi) ** 0.8) * (0.55 + 0.6 * u) * (1 - 0.25 * max(0, u - 0.85) * 6)
            pts.append((u * comp, -larg))
        _folha_obj(pts, base, a, 0.25 + 0.4 * random.random(), m["folha"] if k % 3 else m["folha_funda"], nome="figueira_folha")
    return []

def espada_sao_jorge(n=11):
    m = M()
    cilindro("vaso_espada", 0.16, 0.34, (0, 0, 0), m["cal"], verts=28, r2=0.15, bevel=0.015)
    cilindro("vaso_espada_terra", 0.15, 0.02, (0, 0, 0.32), m["terra"], verts=28)
    random.seed(3)
    for k in range(n):
        a = k * 2.39996
        h = 0.45 + 0.35 * random.random()
        pts = []
        N = 8
        for i in range(N + 1):
            u = i / N
            pts.append((u * h, 0.035 * (1 - u ** 3)))
        for i in range(N - 1, 0, -1):
            u = i / N
            pts.append((u * h, -0.035 * (1 - u ** 3)))
        _folha_obj(pts, (math.cos(a) * 0.06, math.sin(a) * 0.06, 0.33), a, 0.08 + 0.1 * random.random(), m["folha_funda"] if k % 2 else m["folha"], nome="espada_folha")
    return []

# ---------------------------------------------------------------- lights, textiles, things
def luminaria_arco(alcance=1.3, altura=1.85):
    m = M()
    cilindro("arco_base", 0.16, 0.06, (0, 0, 0), m["marmore"], verts=32, bevel=0.015)
    # a quadratic arc from the base, up and over to the shade
    p0, p1, p2 = (0, 0, 0.06), (0, -0.15, altura + 0.45), (0, alcance, altura)
    pts = []
    for i in range(17):
        t = i / 16
        pts.append(tuple((1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c for a, b, c in zip(p0, p1, p2)))
    tubo("arco_haste", pts, 0.013, m["latao"])
    fx, fz, fy = p2
    esfera("arco_cupula", 0.21, (fx, fz, fy - 0.1), m["latao"], escala=(1, 0.55, 1), segs=24)
    esfera("arco_lampada", 0.06, (fx, fz, fy - 0.17), m["luz"], segs=12)
    return []

def tapete(w=4.4, d=3.3, cor="#e9dfcc", borda="#2a3f8f"):
    caixa("tapete_borda", w, d, 0.012, (0, 0, 0), mat(f"tapete_borda_{borda}", borda, "tecido"))
    caixa("tapete_campo", w - 0.36, d - 0.36, 0.016, (0, 0, 0), mat(f"tapete_campo_{cor}", cor, "tecido"))
    ouro = mat("tapete_fio", "#d9a441", "tecido")
    for sx in (-1, 1):
        caixa("tapete_linha", 0.03, d - 0.5, 0.018, (sx * (w / 2 - 0.25), 0, 0), ouro)
    for sz in (-1, 1):
        caixa("tapete_linha", w - 0.47, 0.03, 0.018, (0, sz * (d / 2 - 0.25), 0), ouro)
    franja = mat("tapete_franja", "#f1e9d8", "tecido")
    for sx in (-1, 1):
        k = 0
        z = -d / 2 + 0.04
        while z < d / 2 - 0.03:
            caixa("franja", 0.07, 0.012, 0.006, (sx * (w / 2 + 0.03), z, 0), franja)
            z += 0.045
    return []

def cortina(largura=1.1, altura=2.5, dobras=7, cor="#efe9dc"):
    """Linen gathered on a rod: a wavy sheet hanging from it, fuller at the hem."""
    bm = bmesh.new()
    NX, NY = dobras * 6, 10
    grade = []
    for j in range(NY + 1):
        linha = []
        y = altura * j / NY
        amp = 0.05 + 0.03 * (1 - j / NY)
        for i in range(NX + 1):
            x = -largura / 2 + largura * i / NX
            z = math.sin(i / NX * dobras * 2 * math.pi) * amp
            linha.append(bm.verts.new((x, -z, y)))
        grade.append(linha)
    for j in range(NY):
        for i in range(NX):
            bm.faces.new((grade[j][i], grade[j][i + 1], grade[j + 1][i + 1], grade[j + 1][i]))
    me = bpy.data.meshes.new("cortina")
    bm.to_mesh(me)
    bm.free()
    o = objeto("cortina", me)
    s = o.modifiers.new("esp", "SOLIDIFY")
    s.thickness = 0.01
    from base import aplicar
    aplicar(o)
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.materials.append(mat("cortina", cor, "tecido"))
    return []

def violao(inclina=0.16):
    """A guitar leaning back against the wall, on a low stand."""
    m = M()
    antes = set(bpy.data.objects)
    tampo = mat("violao_tampo", "#e2b170", "madeira", cor2="#d4a060", escala=6)
    esfera("violao_baixo", 0.2, (0, 0, 0.3), tampo, escala=(1, 1, 0.22), segs=24)
    esfera("violao_cima", 0.15, (0, 0, 0.58), tampo, escala=(1, 1, 0.22), segs=24)
    cilindro("violao_boca", 0.055, 0.01, (0, 0.04, 0.44), m["preto"], verts=20, rx=math.pi / 2, base=False)
    caixa("violao_braco", 0.055, 0.03, 0.5, (0, 0.02, 0.68), m["escura"], bevel=0.008)
    caixa("violao_cabeca", 0.08, 0.025, 0.16, (0, 0.02, 1.17), m["escura"], bevel=0.01)
    novos = set(bpy.data.objects) - antes
    # tilted back about the feet (toward -z: the wall behind)
    R = Matrix.Translation(P(0, 0.1, 0.06)) @ Matrix.Rotation(-inclina, 4, "X")
    for o in novos:
        o.matrix_basis = R @ o.matrix_basis
    caixa("violao_suporte", 0.3, 0.26, 0.05, (0, 0.08, 0), m["preto"], bevel=0.012)
    return []

def quadro(nome, largura, altura, pos, imagem, giro, paspatur=0.0):
    """A painting: its gold frame (baked) and its picture (a mark: the page puts the image); `paspatur` a light mat
    board that wide round a small or dark picture (the cats' photos, on black), the picture inside it."""
    m = M()
    x, z, y = pos
    if paspatur:
        c, s = math.cos(giro), math.sin(giro)
        caixa("paspatur", largura, 0.012, altura, (x + s * 0.004, z + c * 0.004, y - altura / 2), mat("paspatur", "#f4efe4", "liso"), rot=giro)
        marca(nome, (x + s * 0.012, z + c * 0.012, y), giro, tipo="quadro", imagem=imagem, largura=largura - 2 * paspatur, altura=altura - 2 * paspatur)
        imagem = None
    moldura = 0.05
    from base import _transformar
    for dx, dy, w, h in ((0, altura / 2 + moldura / 2, largura + 2 * moldura, moldura), (0, -altura / 2 - moldura / 2, largura + 2 * moldura, moldura),
                         (-largura / 2 - moldura / 2, 0, moldura, altura), (largura / 2 + moldura / 2, 0, moldura, altura)):
        c, s = math.cos(giro), math.sin(giro)
        caixa("moldura", w, 0.04, h, (x + dx * c, z - dx * s, y + dy), m["latao"], bevel=0.008, segs=2, rot=giro, base=False)
    if imagem:
        marca(nome, (x + math.sin(giro) * 0.012, z + math.cos(giro) * 0.012, y), giro, tipo="quadro", imagem=imagem, largura=largura, altura=altura)
