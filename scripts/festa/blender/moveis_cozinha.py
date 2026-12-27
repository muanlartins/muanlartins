# The kitchen's and the dining room's furniture (festa/_projeto, stage 4), built by code like moveis.py: each piece at
# its own origin, its back on z = 0 when it stands against a wall (facing +z), drawn at the guests' scale (they're
# 1.25 m tall: worktops at 0.8, the dining table at 0.62). Klein lacquer under white marble, honey wood, brass.
# The marks carry what the page animates: the cake's candles, the pizza buffet, the cook's pot.
import math, random, json
from base import caixa, cilindro, esfera, tubo, almofada, mat
import moveis_jogos as mj

H = 0.8  # worktop
ALT = 2.7

def _m():
    m = mj._m()
    m.update({
        "laca": mat("laca_klein", "#2f4fb8", "liso"),
        "inox": mat("inox", "#c9ccd1", "metal"),
        "inox_fundo": mat("inox_fundo", "#8e939b", "metal"),
        "vidro_preto": mat("vidro_preto", "#16171b", "liso"),
        "boca": mat("boca_fogao", "#34363d", "liso"),
        "zellige": mat("zellige", "#efe8da", "tabuas", cor2="#e2d8c4", junta="#d3c9b5", comprido=0.13, largura=0.065, parede="x"),
        "toalha": mat("toalha_mesa", "#f7f2e8", "tecido"),
        "fita": mat("fita_klein", "#2f4fb8", "tecido"),
        "ouro": mat("ouro_festa", "#e0b04a", "metal"),
        "glace": mat("glace_branca", "#fbf6ec", "liso"),
        "glace_klein": mat("glace_klein", "#3a5cc6", "liso"),
        "chocolate": mat("chocolate", "#4a2a18", "liso"),
        "coco": mat("coco", "#f3ead8", "liso"),
        "forminha": mat("forminha_ouro", "#d9a646", "liso"),
        "porcelana": mat("porcelana", "#f6f3ee", "liso"),
        "papel": mat("papel_kraft", "#c9a77a", "liso"),
        "laranja": mat("laranja_fruta", "#f08a2a", "liso"),
        "uva": mat("uva", "#5b2d5e", "liso"),
        "queijo": mat("queijo", "#f2cf6b", "liso"),
        "pao": mat("pao", "#c98a4a", "liso"),
        "vinho": mat("vinho", "#5a1424", "liso"),
        "erva": mat("erva", "#4f8f3a", "folha"),
    })
    return m

def _puxador(x, z, y, w, m):
    caixa("puxador", w, 0.015, 0.012, (x, z, y), m["latao"], bevel=0.004, segs=1)

def _frentes(x0, x1, zf, m, tipo, y0=0.1, y1=H - 0.03):
    """The fronts of one module from x0 to x1 at the face zf: doors (`portas` 1 or 2) or `gavetas` (three drawers)."""
    w = x1 - x0
    if tipo == "gavetas":
        hs = [0.2, 0.22, (y1 - y0) - 0.42]
        y = y1
        for hh in hs:
            caixa("gaveta", w - 0.006, 0.02, hh - 0.006, ((x0 + x1) / 2, zf + 0.01, y - hh + 0.003), m["laca"], bevel=0.004, segs=1)
            _puxador((x0 + x1) / 2, zf + 0.026, y - 0.05, w * 0.45, m)
            y -= hh
    else:
        n = 2 if tipo == "portas2" else 1
        for i in range(n):
            a, b = x0 + i * w / n, x0 + (i + 1) * w / n
            caixa("porta", b - a - 0.006, 0.02, y1 - y0 - 0.006, ((a + b) / 2, zf + 0.01, y0 + 0.003), m["laca"], bevel=0.004, segs=1)
            _puxador((a + b) / 2, zf + 0.026, y1 - 0.05, (b - a) * 0.45, m)

def bancada(comprimento, cuba=None, cooktop=None, janela=None, prateleiras=True):
    """A worktop run against a wall, its left end at x = 0: Klein lacquer fronts in 0.6 modules (drawers under the
    cooktop, two doors under the sink), white marble, zellige up to the shelves; the sink under the window `janela`
    (x0, x1), the cooktop with a plaster hood, open honey-wood shelves with the kitchen's things. Returns the cook's
    mark at the pot."""
    m = _m()
    L = comprimento
    caixa("bancada_rodape", L, 0.5, 0.1, (L / 2, 0.25, 0), m["preto"])
    caixa("bancada_corpo", L, 0.56, H - 0.13, (L / 2, 0.28, 0.1), m["escura"])
    n = max(1, round(L / 0.6))
    wm = L / n
    for i in range(n):
        x0, x1 = i * wm, (i + 1) * wm
        c = (x0 + x1) / 2
        if cooktop is not None and abs(c - cooktop) < wm / 2:
            tipo = "gavetas"
        elif cuba is not None and abs(c - cuba) < wm / 2:
            tipo = "portas2"
        else:
            tipo = "gavetas" if i % 3 == 1 else "portas"
        _frentes(x0, x1, 0.56, m, tipo)
    caixa("bancada_tampo", L + 0.02, 0.62, 0.03, (L / 2, 0.31, H - 0.03), m["marmore"], bevel=0.006, segs=2)
    # the zellige: up to the window's sill, and up to the shelves elsewhere
    topo = 1.95
    if janela:
        a, b = janela
        for x0, x1, h in ((0, a, topo), (a, b, 1.12), (b, L, topo)):
            if x1 - x0 > 0.01:
                caixa("revestimento", x1 - x0, 0.012, h - H, ((x0 + x1) / 2, 0.006, H), m["zellige"])
    else:
        caixa("revestimento", L, 0.012, topo - H, (L / 2, 0.006, H), m["zellige"])
    marcas = []
    if cuba is not None:
        caixa("cuba", 0.62, 0.42, 0.004, (cuba, 0.3, H), m["inox"], bevel=0.01, segs=2)
        caixa("cuba_fundo", 0.56, 0.36, 0.003, (cuba, 0.3, H + 0.004), m["inox_fundo"], bevel=0.02, segs=2)
        tubo("torneira", [(cuba, 0.06, H), (cuba, 0.06, H + 0.26), (cuba, 0.1, H + 0.33), (cuba, 0.17, H + 0.33), (cuba, 0.22, H + 0.28)], 0.012, m["latao"])
        cilindro("torneira_alavanca", 0.008, 0.07, (cuba + 0.05, 0.06, H + 0.12), m["latao"], verts=8, rz=0.6)
        # a pot of herbs on the sill side and a dish rack's worth of plates
        cilindro("vaso_ervas", 0.06, 0.1, (cuba - 0.48, 0.12, H), m["terracota"], verts=16, r2=0.05)
        for k in range(7):
            esfera("ervas", 0.045, (cuba - 0.48 + random.uniform(-0.04, 0.04), 0.12 + random.uniform(-0.04, 0.04), H + 0.13 + random.uniform(0, 0.06)), m["erva"], segs=8)
    if cooktop is not None:
        k = cooktop
        caixa("cooktop", 0.62, 0.5, 0.006, (k, 0.32, H), m["vidro_preto"], bevel=0.006, segs=1)
        bocas = [(-0.15, 0.2, 0.09), (0.15, 0.2, 0.07), (-0.15, 0.44, 0.07), (0.15, 0.44, 0.09)]
        for dx, dz, r in bocas:
            cilindro("boca", r, 0.002, (k + dx, dz, H + 0.006), m["boca"], verts=24)
        # the hood: a plaster box to the ceiling
        caixa("coifa", 0.9, 0.52, 0.32, (k, 0.26, 1.62), m["cal"], bevel=0.02, segs=2)
        caixa("coifa_chamine", 0.42, 0.34, ALT - 1.94, (k, 0.17, 1.94), m["cal"], bevel=0.01, segs=1)
        caixa("coifa_friso", 0.9, 0.52, 0.025, (k, 0.26, 1.6), m["latao"], bevel=0.004, segs=1)
        # the pot on the front-right ring: Klein enamel, its lid off on the worktop; the page puts the spoon in it
        px, pz = k + 0.15, 0.44
        cilindro("panela", 0.085, 0.11, (px, pz, H + 0.008), m["laca"], verts=28, bevel=0.01, segs=2)
        cilindro("panela_caldo", 0.078, 0.004, (px, pz, H + 0.1), mat("molho", "#b23a1c", "liso"), verts=24)
        for s in (-1, 1):
            caixa("panela_alca", 0.04, 0.02, 0.015, (px + s * 0.1, pz, H + 0.085), m["preto"], bevel=0.004, segs=1)
        cilindro("tampa", 0.088, 0.012, (k + 0.43, 0.42, H), m["laca"], verts=28, bevel=0.005)
        cilindro("tampa_pegador", 0.015, 0.02, (k + 0.43, 0.42, H + 0.012), m["latao"], verts=10)
        # a crock of spoons and a bottle of olive oil by it
        cilindro("pote_colheres", 0.05, 0.13, (k - 0.48, 0.12, H), m["porcelana"], verts=16)
        for i in range(4):
            a = i * 1.6
            tubo("colher_de_pau", [(k - 0.48 + math.cos(a) * 0.015, 0.12 + math.sin(a) * 0.015, H + 0.05), (k - 0.48 + math.cos(a) * 0.05, 0.12 + math.sin(a) * 0.05, H + 0.3)], 0.008, m["mel"])
        cilindro("azeite", 0.028, 0.2, (k - 0.38, 0.1, H), mat("azeite", "#8a9a2a", "liso"), verts=12)
        marcas.append(("fogao", px, pz, H + 0.12, math.pi, {"tipo": "fogao", "raio": 0.078}))
    # the open shelves: on each side of the hood and the window, things on them
    if prateleiras:
        livres = [(0.15, L - 0.15)]
        for c, meia in ((cooktop, 0.55), ((janela[0] + janela[1]) / 2 if janela else None, (janela[1] - janela[0]) / 2 + 0.1 if janela else 0)):
            if c is None:
                continue
            novos = []
            for a, b in livres:
                if c + meia <= a or c - meia >= b:
                    novos.append((a, b))
                else:
                    if c - meia - a > 0.3:
                        novos.append((a, c - meia))
                    if b - (c + meia) > 0.3:
                        novos.append((c + meia, b))
            livres = novos
        random.seed(44)
        for a, b in livres:
            for y in (1.42, 1.86):
                caixa("prateleira", b - a, 0.24, 0.035, ((a + b) / 2, 0.12, y), m["mel"], bevel=0.006, segs=1)
                x = a + 0.1
                while x < b - 0.12:
                    r = random.random()
                    if r < 0.3:  # a stack of plates
                        for i in range(random.randint(3, 6)):
                            cilindro("prato_pilha", 0.09, 0.012, (x + 0.02, 0.13, y + 0.035 + i * 0.013), m["porcelana"], verts=20, r2=0.1)
                        x += 0.24
                    elif r < 0.55:  # jars with pasta, beans, coffee
                        cont = random.choice([("#e8c66a",), ("#5a3020",), ("#3b1d10",), ("#f3ead8",)])
                        cilindro("pote", 0.04, 0.16, (x, 0.12, y + 0.035), mat("vidro_pote", "#dfecef", "liso"), verts=14)
                        cilindro("pote_conteudo", 0.037, 0.1, (x, 0.12, y + 0.04), mat(f"pote_{cont[0]}", cont[0], "liso"), verts=14)
                        cilindro("pote_tampa", 0.042, 0.02, (x, 0.12, y + 0.195), m["mel"], verts=14)
                        x += 0.11
                    elif r < 0.7:  # mugs
                        for i in range(3):
                            cilindro("caneca", 0.035, 0.08, (x + i * 0.085, 0.12, y + 0.035), mat(f"caneca_{i}", ["#2f4fb8", "#efe6d2", "#c46a45"][i], "liso"), verts=14)
                        x += 0.28
                    elif r < 0.85:  # a little plant
                        cilindro("vasinho", 0.05, 0.09, (x + 0.02, 0.12, y + 0.035), m["terracota"], verts=14, r2=0.04)
                        for i in range(6):
                            esfera("folhinha", 0.04, (x + 0.02 + random.uniform(-0.05, 0.05), 0.12 + random.uniform(-0.03, 0.03), y + 0.16 + random.uniform(-0.02, 0.06)), m["folha"], segs=8)
                        x += 0.18
                    else:  # cookbooks
                        for i in range(random.randint(3, 5)):
                            caixa("livro_receita", 0.035, 0.18, random.uniform(0.18, 0.24), (x + i * 0.038, 0.12, y + 0.035), mat(f"capa_{i}", ["#c46a45", "#2f4fb8", "#e0a93a", "#3f7d4e", "#efe6d2"][i], "liso"), bevel=0.003, segs=1)
                        x += 0.24
                    x += 0.06
    return marcas

def coluna(largura=1.4, altura=2.3):
    """The tall unit against a wall: the fridge behind two Klein doors with long brass handles on the left, the
    oven and the microwave built in on the right, a drawer under them and a door on top."""
    m = _m()
    caixa("coluna_corpo", largura, 0.6, altura, (0, 0.3, 0), m["escura"])
    meio = 0
    a = -largura / 2
    # the fridge: freezer at the bottom
    for y0, y1 in ((0.02, 0.8), (0.82, altura - 0.02)):
        caixa("geladeira_porta", -meio + largura / 2 - 0.01, 0.025, y1 - y0, ((a + meio) / 2, 0.61, y0), m["laca"], bevel=0.005, segs=1)
    caixa("geladeira_puxador", 0.02, 0.03, 0.6, (meio - 0.06, 0.64, 1.0), m["latao"], bevel=0.005, segs=1)
    caixa("geladeira_puxador", 0.02, 0.03, 0.35, (meio - 0.06, 0.64, 0.4), m["latao"], bevel=0.005, segs=1)
    b = largura / 2
    c = (meio + b) / 2
    w = b - meio - 0.01
    caixa("coluna_gaveta", w, 0.025, 0.5, (c, 0.61, 0.02), m["laca"], bevel=0.005, segs=1)
    _puxador(c, 0.635, 0.46, w * 0.5, m)
    caixa("forno", w, 0.03, 0.56, (c, 0.6, 0.55), m["inox"], bevel=0.006, segs=1)
    caixa("forno_vidro", w - 0.1, 0.01, 0.36, (c, 0.63, 0.6), m["vidro_preto"], bevel=0.004, segs=1)
    tubo("forno_puxador", [(c - w * 0.35, 0.67, 1.04), (c + w * 0.35, 0.67, 1.04)], 0.009, m["inox"])
    caixa("micro", w, 0.03, 0.36, (c, 0.6, 1.14), m["inox"], bevel=0.006, segs=1)
    caixa("micro_vidro", w * 0.66, 0.01, 0.26, (c - w * 0.12, 0.63, 1.19), m["vidro_preto"], bevel=0.004, segs=1)
    caixa("coluna_porta_alta", w, 0.025, altura - 1.52 - 0.02, (c, 0.61, 1.52), m["laca"], bevel=0.005, segs=1)
    _puxador(c, 0.635, 1.58, w * 0.5, m)
    return []

def cafe(comprimento=2.4):
    """The coffee corner: a short run (no sink) with an espresso machine, the grinder, cups, a cake under a dome."""
    m = _m()
    marcas = bancada(comprimento, prateleiras=False)
    L = comprimento
    caixa("prateleira", L - 0.3, 0.24, 0.035, (L / 2, 0.12, 1.5), m["mel"], bevel=0.006, segs=1)
    for i in range(8):
        cilindro("xicara", 0.032, 0.06, (0.35 + i * 0.12 * (L - 0.6) / 0.84 / 1.2, 0.12, 1.535), mat(f"xicara_{i % 3}", ["#2f4fb8", "#f6f3ee", "#e0a93a"][i % 3], "liso"), verts=14)
    x = 0.5
    caixa("cafeteira", 0.32, 0.3, 0.3, (x, 0.22, H), m["inox"], bevel=0.02, segs=2)
    caixa("cafeteira_frente", 0.26, 0.01, 0.12, (x, 0.375, H + 0.15), m["preto"], bevel=0.004, segs=1)
    cilindro("moedor", 0.06, 0.22, (x + 0.3, 0.2, H), m["preto"], verts=16, r2=0.05)
    cilindro("moedor_funil", 0.07, 0.1, (x + 0.3, 0.2, H + 0.22), mat("vidro_pote", "#dfecef", "liso"), verts=16, r2=0.04)
    # a cake under a glass dome on a stand (the other cake: the party's is on its own table)
    cx = L - 0.5
    cilindro("boleira_pe", 0.03, 0.1, (cx, 0.3, H), m["porcelana"], verts=16, r2=0.05)
    cilindro("boleira", 0.16, 0.012, (cx, 0.3, H + 0.1), m["porcelana"], verts=28)
    cilindro("bolo_simples", 0.11, 0.08, (cx, 0.3, H + 0.112), m["pao"], verts=28)
    cilindro("bolo_cobertura", 0.112, 0.012, (cx, 0.3, H + 0.19), m["chocolate"], verts=28)
    cilindro("redoma", 0.14, 0.2, (cx, 0.3, H + 0.112), mat("vidro_redoma", "#e8f3f6", "vidro"), verts=28)
    return marcas

def ilha(comprimento=3.6, fundo=1.2):
    """The island, facing the worktop from the room (its stools on +z): honey slats on a dark body, a marble top
    that falls to the floor at both ends, a 0.3 overhang over the stools; a grazing board, a bowl of oranges, wine."""
    m = _m()
    L, d = comprimento, fundo
    corpo_d = d - 0.32
    zc = -d / 2 + corpo_d / 2
    caixa("ilha_corpo", L - 0.1, corpo_d, H - 0.04, (0, zc, 0), m["escura"])
    n = int((L - 0.1) / 0.075)
    for i in range(n):
        x = -(L - 0.1) / 2 + (i + 0.5) * (L - 0.1) / n
        caixa("ilha_ripa", (L - 0.1) / n - 0.016, 0.03, H - 0.12, (x, zc + corpo_d / 2 + 0.012, 0.06), m["ripa"], bevel=0.006, segs=1)
    caixa("ilha_tampo", L, d, 0.04, (0, 0, H - 0.04), m["marmore"], bevel=0.008, segs=2)
    for s in (-1, 1):
        caixa("ilha_cascata", 0.04, d, H - 0.04, (s * (L / 2 - 0.02), 0, 0), m["marmore"], bevel=0.006, segs=1)
    # on it: a long board of cheeses, grapes and bread; a terracotta bowl of oranges; wine and two glasses
    random.seed(9)
    caixa("tabua", 1.0, 0.34, 0.025, (-0.5, -0.05, H), m["mel"], bevel=0.01, segs=2)
    for i in range(10):
        caixa("queijo_cubo", 0.045, 0.045, 0.04, (-0.9 + i * 0.05 + random.uniform(-0.01, 0.01), -0.12 + random.uniform(-0.03, 0.03), H + 0.025), m["queijo"], bevel=0.006, segs=1, rot=random.uniform(0, 1))
    for i in range(14):
        esfera("uva", 0.022, (-0.35 + random.uniform(-0.08, 0.08), 0.0 + random.uniform(-0.05, 0.05), H + 0.045 + random.uniform(0, 0.03)), m["uva"], segs=8)
    for i in range(5):
        esfera("pao_fatia", 0.05, (-0.12 + i * 0.06, -0.08, H + 0.03), m["pao"], escala=(0.35, 1, 0.8), segs=10)
    cilindro("fruteira", 0.17, 0.08, (0.55, -0.1, H), m["terracota"], verts=28, r2=0.1, bevel=0.01)
    for i in range(7):
        a = i * 0.9
        esfera("laranja", 0.045, (0.55 + math.cos(a) * (0.07 if i else 0), -0.1 + math.sin(a) * (0.07 if i else 0), H + 0.09 + (0.04 if i == 0 else 0)), m["laranja"], segs=10)
    cilindro("garrafa_vinho", 0.035, 0.22, (1.1, -0.2, H), m["vinho"], verts=14, bevel=0.01)
    cilindro("garrafa_gargalo", 0.012, 0.08, (1.1, -0.2, H + 0.22), m["vinho"], verts=10)
    for dx in (0.95, 1.25):
        cilindro("taca_pe", 0.03, 0.005, (dx, 0.05, H), mat("copo", "#d8ecef", "liso"), verts=14)
        cilindro("taca_haste", 0.005, 0.07, (dx, 0.05, H + 0.005), mat("copo", "#d8ecef", "liso"), verts=8)
        cilindro("taca_bojo", 0.032, 0.06, (dx, 0.05, H + 0.075), mat("copo", "#d8ecef", "liso"), verts=14, r2=0.025)
        cilindro("taca_vinho", 0.024, 0.02, (dx, 0.05, H + 0.08), m["vinho"], verts=12)
    # standing places along the worktop's side, facing it
    return [(f"ilha_{i}", x, -d / 2 - 0.36, 0, 0.0, {"tipo": "lugar", "acao": "conversar" if i % 2 else "beber"}) for i, x in enumerate((-1.1, 0.9))]

def mesa_jantar(comprimento=2.4, largura=0.95, h=0.62):
    """The dining table, long along x: a thick honey top with a soft edge on four tapered legs; a linen runner,
    eight places set, bread, a salad and a jug of juice. The chairs are separate (cadeira)."""
    m = _m()
    L, w = comprimento, largura
    caixa("jantar_tampo", L, w, 0.05, (0, 0, h - 0.05), m["mel"], bevel=0.02, segs=3)
    for sx in (-1, 1):
        for sz in (-1, 1):
            cilindro("jantar_pe", 0.035, h - 0.05, (sx * (L / 2 - 0.16), sz * (w / 2 - 0.13), 0), m["mel"], verts=14, r2=0.025)
        caixa("jantar_travessa", 0.05, w - 0.3, 0.05, (sx * (L / 2 - 0.16), 0, h - 0.13), m["mel"], bevel=0.008, segs=1)
    caixa("trilho_mesa", L - 0.3, 0.3, 0.004, (0, 0, h), m["fita"])
    lugares = [(x, s) for s in (-1, 1) for x in (-0.75, 0, 0.75)] + [(-L / 2 + 0.2, 0), (L / 2 - 0.2, 0)]
    for x, s in lugares:
        if s:
            px, pz, g = x, s * (w / 2 - 0.17), 0.0
        else:
            px, pz, g = x, 0.0, math.pi / 2
        cilindro("prato", 0.11, 0.012, (px, pz, h + 0.004), m["porcelana"], verts=24, r2=0.12)
        cilindro("prato_centro", 0.075, 0.004, (px, pz, h + 0.012), m["porcelana"], verts=20)
        dx, dz = (0.16, 0) if s else (0, 0.16)
        caixa("guardanapo", 0.07 if s else 0.12, 0.12 if s else 0.07, 0.008, (px - dx, pz - dz, h + 0.004), m["fita"] if (x + s) % 2 else m["linho"])
        cilindro("copo_mesa", 0.026, 0.08, (px + dx, pz + (-s * 0.1 if s else 0.1), h + 0.004), mat("copo", "#d8ecef", "liso"), verts=12, r2=0.03)
    random.seed(12)
    cilindro("saladeira", 0.15, 0.08, (-0.35, 0, h + 0.004), m["porcelana"], verts=28, r2=0.09, bevel=0.01)
    for i in range(12):
        esfera("salada", 0.035, (-0.35 + random.uniform(-0.09, 0.09), random.uniform(-0.09, 0.09), h + 0.08), m["folha"], segs=8)
    caixa("cesta_pao", 0.24, 0.16, 0.06, (0.3, 0, h + 0.004), m["palhinha"], bevel=0.02, segs=2)
    for i in range(4):
        esfera("pao_frances", 0.04, (0.22 + i * 0.055, 0, h + 0.07), m["pao"], escala=(1.6, 0.9, 0.8), segs=10)
    cilindro("jarra", 0.05, 0.2, (0.75, 0.05, h + 0.004), mat("vidro_pote", "#dfecef", "liso"), verts=16, r2=0.045)
    cilindro("suco", 0.046, 0.15, (0.75, 0.05, h + 0.008), m["laranja"], verts=16)
    return []

def mesa_bolo(comprimento=2.2, fundo=0.62, h=0.66):
    """The party's cake table against a wall, as Brazilian parties dress it: a white cloth to the floor in box
    pleats under a Klein band, the three-tier cake in the middle with a gold Σ on top and its candles (the page lights
    them), cupcakes on stands, trays of brigadeiros and beijinhos in gold paper cups, a jar of sweets; behind, a round
    Klein panel with a gold ring and the Σ, a garland of balloons arching over it."""
    m = _m()
    L, d = comprimento, fundo
    caixa("bolo_mesa_tampo", L, d, 0.025, (0, d / 2, h - 0.025), m["toalha"], bevel=0.008, segs=1)
    # the skirt: box pleats along the front and the two ends
    n = int(L / 0.09)
    for i in range(n):
        x = -L / 2 + (i + 0.5) * L / n
        fundo_prega = 0.012 if i % 2 else 0.0
        caixa("bolo_saia", L / n + 0.004, 0.012, h - 0.03, (x, d + 0.006 - fundo_prega, 0.0), m["toalha"], bevel=0.003, segs=1)
    for s in (-1, 1):
        for i in range(int(d / 0.09)):
            z = (i + 0.5) * 0.09
            caixa("bolo_saia", 0.012, 0.094, h - 0.03, (s * (L / 2 + 0.006 - (0.012 if i % 2 else 0)), z, 0.0), m["toalha"], bevel=0.003, segs=1)
    caixa("bolo_faixa", L + 0.03, 0.016, 0.07, (0, d + 0.01, h - 0.1), m["fita"], bevel=0.003, segs=1)
    for s in (-1, 1):
        caixa("bolo_faixa", 0.016, d + 0.02, 0.07, (s * (L / 2 + 0.01), d / 2, h - 0.1), m["fita"], bevel=0.003, segs=1)
    # the cake
    cx, cz = 0.0, d / 2 + 0.02
    cilindro("bolo_base", 0.22, 0.012, (cx, cz, h), m["ouro"], verts=40)
    y = h + 0.012
    andares = [(0.17, 0.14, m["glace"]), (0.125, 0.12, m["glace_klein"]), (0.085, 0.1, m["glace"])]
    for r, hh, mt in andares:
        cilindro("bolo_andar", r, hh, (cx, cz, y), mt, verts=40, bevel=0.01, segs=2)
        cilindro("bolo_fita", r + 0.002, 0.018, (cx, cz, y + 0.012), m["ouro"], verts=40)
        # a ring of little piped pearls round the top edge
        for i in range(int(r * 70)):
            a = i / int(r * 70) * math.tau
            esfera("perola", 0.008, (cx + math.cos(a) * (r - 0.008), cz + math.sin(a) * (r - 0.008), y + hh - 0.002), m["glace"] if mt is not m["glace"] else m["ouro"], segs=6)
        y += hh
    # the candles on the top tier (their flames are the page's)
    velas = []
    for i in range(3):
        a = i / 3 * math.tau + 0.4
        vx, vz = cx + math.cos(a) * 0.045, cz + math.sin(a) * 0.045
        cilindro("vela", 0.007, 0.07, (vx, vz, y), mat(f"vela_{i}", ["#c0392b", "#e0a93a", "#2f4fb8"][i], "liso"), verts=10)
        tubo("pavio", [(vx, vz, y + 0.07), (vx, vz, y + 0.082)], 0.0015, m["preto"])
        velas.append([round(vx - cx, 4), round(vz - cz, 4), round(y + 0.085 - h, 4)])
    # a gold Σ on a pick at the back of the top tier
    s = 0.035
    yy = y + 0.12
    pts = [(cx + s, cz - 0.03, yy + s), (cx - s, cz - 0.03, yy + s), (cx + s * 0.3, cz - 0.03, yy), (cx - s, cz - 0.03, yy - s), (cx + s, cz - 0.03, yy - s)]
    tubo("bolo_sigma", pts, 0.006, m["ouro"])
    tubo("bolo_palito", [(cx, cz - 0.03, y), (cx, cz - 0.03, yy - s)], 0.0025, m["ouro"])
    random.seed(5)
    # cupcakes on two stands
    for sx in (-1, 1):
        x0 = sx * 0.52
        cilindro("suporte_pe", 0.02, 0.12, (x0, cz, h), m["ouro"], verts=12)
        cilindro("suporte", 0.13, 0.008, (x0, cz, h + 0.12), m["ouro"], verts=28)
        for i in range(5):
            a = i / 5 * math.tau
            px, pz = x0 + math.cos(a) * 0.08 * (1 if i else 0), cz + math.sin(a) * 0.08 * (1 if i else 0)
            cilindro("cupcake", 0.028, 0.03, (px, pz, h + 0.128), m["forminha"], verts=12, r2=0.034)
            esfera("cupcake_creme", 0.032, (px, pz, h + 0.168), m["glace_klein"] if i % 2 else m["glace"], escala=(1, 1, 0.8), segs=10)
    # trays of brigadeiros and beijinhos at the ends
    for sx, doce in ((-1, "chocolate"), (1, "coco")):
        x0 = sx * (L / 2 - 0.22)
        caixa("bandeja", 0.32, 0.26, 0.012, (x0, cz, h), m["ouro"], bevel=0.004, segs=1)
        for i in range(5):
            for j in range(4):
                px, pz = x0 - 0.12 + i * 0.06, cz - 0.09 + j * 0.06
                cilindro("forminha", 0.022, 0.016, (px, pz, h + 0.012), m["forminha"], verts=10, r2=0.026)
                esfera("doce", 0.018, (px, pz, h + 0.036), m[doce], segs=8)
    # a jar of colored sweets
    cilindro("baleiro", 0.06, 0.18, (0.3, d * 0.25, h), mat("vidro_pote", "#dfecef", "liso"), verts=16)
    for i in range(18):
        esfera("bala", 0.014, (0.3 + random.uniform(-0.04, 0.04), d * 0.25 + random.uniform(-0.04, 0.04), h + 0.02 + random.uniform(0, 0.12)), mat(f"bala_{i % 4}", ["#c0392b", "#2f4fb8", "#e0a93a", "#3f7d4e"][i % 4], "liso"), segs=6)
    # the round panel behind: Klein disc with a gold ring and the Σ
    yc = 1.42
    R = 0.62
    cilindro("painel_redondo", R, 0.03, (0, 0.03, yc), m["laca"], verts=64, rx=math.pi / 2)
    tubo("painel_aro", [(math.cos(a) * (R - 0.05), 0.065, yc + math.sin(a) * (R - 0.05)) for a in (i / 48 * math.tau for i in range(49))], 0.012, m["ouro"])
    s = 0.24
    pts = [(s, 0.07, yc + s * 1.15), (s, 0.07, yc + s * 1.35), (-s, 0.07, yc + s * 1.35), (s * 0.25, 0.07, yc), (-s, 0.07, yc - s * 1.35), (s, 0.07, yc - s * 1.35), (s, 0.07, yc - s * 1.15)]
    tubo("painel_sigma", [(x, z, y) for x, z, y in pts], 0.03, m["ouro"])
    # the balloon garland: an arch from the floor on the left, over the panel, down to the table on the right
    cores = [mat("balao_klein", "#2f4fb8", "liso"), mat("balao_branco", "#f6f1e7", "liso"), mat("balao_ouro", "#e0b04a", "metal"), mat("balao_terracota", "#c46a45", "liso"), mat("balao_azul_claro", "#8fa7f0", "liso")]
    for i in range(70):
        t = i / 69
        a = math.pi * (1.05 - 1.1 * t)
        rx_, ry_ = 0.95, 1.15
        bx = math.cos(a) * rx_ + random.uniform(-0.08, 0.08)
        by = max(0.12 if t < 0.5 else h + 0.05, yc - 0.2 + math.sin(a) * ry_ + random.uniform(-0.08, 0.08))
        bz = 0.18 + random.uniform(-0.08, 0.1)
        r = random.choice([0.06, 0.08, 0.1, 0.12, 0.14])
        esfera("balao", r, (bx, bz, by), random.choice(cores), escala=(1, 1, 1.12), segs=14)
    return [("bolo", cx, cz, h, 0.0, {"tipo": "bolo", "comprimento": L, "fundo": d, "altura": h, "velas": json.dumps(velas)})]

def buffet(comprimento=3.0, h=H):
    """The sideboard where the pizzas go: cane doors in a honey frame on legs, a marble top; plates, napkins, the
    oregano and the hot sauce at one end. The boxes are the page's (the mark carries the free length)."""
    m = _m()
    L = comprimento
    d = 0.5
    caixa("buffet_corpo", L, d - 0.02, h - 0.2, (0, d / 2, 0.17), m["mel"], bevel=0.01, segs=2)
    for i in range(4):
        x = -L / 2 + (i + 0.5) * L / 4
        caixa("buffet_porta", L / 4 - 0.03, 0.015, h - 0.28, (x, d - 0.005, 0.21), m["mel"], bevel=0.006, segs=1)
        caixa("buffet_palha", L / 4 - 0.12, 0.005, h - 0.36, (x, d + 0.004, 0.25), m["palhinha"])
        cilindro("buffet_puxador", 0.012, 0.02, (x + (L / 8 - 0.06) * (1 if i % 2 else -1), d + 0.012, 0.5), m["latao"], verts=10, rx=math.pi / 2)
    for sx in (-1, 1):
        for sz in (0.06, d - 0.06):
            cilindro("buffet_pe", 0.025, 0.17, (sx * (L / 2 - 0.08), sz, 0), m["escura"], verts=10, r2=0.018)
    caixa("buffet_tampo", L + 0.04, d + 0.04, 0.03, (0, d / 2, h - 0.03), m["marmore"], bevel=0.006, segs=2)
    # at the right end: paper plates, napkins, oregano, hot sauce
    x = L / 2 - 0.22
    for i in range(12):
        cilindro("prato_papel", 0.1, 0.004, (x, d / 2, h + i * 0.005), mat("papel_prato", "#f6f1e7", "liso"), verts=20, r2=0.11)
    caixa("guardanapos", 0.12, 0.12, 0.05, (x - 0.22, d / 2 + 0.05, h), m["fita"], bevel=0.004, segs=1)
    cilindro("oregano", 0.025, 0.08, (x - 0.22, d / 2 - 0.1, h), m["erva"], verts=10)
    cilindro("pimenta", 0.02, 0.12, (x - 0.3, d / 2 - 0.1, h), mat("pimenta", "#b2271c", "liso"), verts=10)
    livre = L - 0.6
    return [("pizza", -0.3, d / 2, h, 0.0, {"tipo": "buffet", "comprimento": livre, "fundo": d})]

def cooler():
    """A cooler of cans by the glass doors: white with a Klein lid, open, cans in ice."""
    m = _m()
    caixa("cooler", 0.6, 0.4, 0.42, (0, 0, 0), m["branco"], bevel=0.04, segs=3)
    caixa("cooler_tampa", 0.62, 0.42, 0.05, (0, -0.2, 0.42), m["laca"], bevel=0.02, segs=2, rx=-1.2)
    random.seed(7)
    for i in range(10):
        cilindro("lata", 0.03, 0.1, (random.uniform(-0.22, 0.22), random.uniform(-0.13, 0.13), 0.33), mat(f"lata_{i % 4}", ["#c0392b", "#2f4fb8", "#3f7d4e", "#e0a93a"][i % 4], "metal"), verts=12, rx=random.uniform(-0.4, 0.4))
    caixa("gelo", 0.5, 0.3, 0.02, (0, 0, 0.38), mat("gelo", "#e6f2f6", "liso"))
    return []
