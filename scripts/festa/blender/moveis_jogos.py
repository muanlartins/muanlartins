# The games room's furniture (festa/_projeto, stage 3): built at the origin facing +z (the page's), placed by
# moveis.peca, drawn straight at the guests' size (they're 1.25 m tall: a pool table's cloth at 0.60, a bar at 0.78).
# What moves in a game (the balls, the cues in play, the foosball rods and their men, the bats, the cards) is never
# baked: the page draws it on the marks these pieces leave (`tipo` sinuca, pebolim, pingpong, cartas), which carry the
# playing surface's measures.
import json, math, random
from base import P, caixa, almofada, cilindro, esfera, tubo, mat, marca, em
from moveis import M, ESCALA

def _m():
    m = M()
    m.update({
        "feltro": mat("feltro", "#2f7a52", "tecido", cor2="#358558"),
        "feltro_borda": mat("feltro_borda", "#296b48", "tecido"),
        "cacapa": mat("cacapa", "#1b1a1c", "couro"),
        "jacaranda": mat("jacaranda", "#5a3421", "madeira", cor2="#46281a", escala=2.0),
        "madreperola": mat("madreperola", "#efe6d2", "liso"),
        "giz": mat("giz", "#3d6fd0", "liso"),
        "linha": mat("linha_branca", "#f4f1ea", "liso"),
        "mesa_azul": mat("mesa_pingpong", "#2c6a9a", "liso"),
        "rede": mat("rede", "#24262b", "tecido"),
        "cromo": mat("cromo", "#c9ccd2", "metal"),
        "borracha": mat("borracha", "#1f2024", "couro"),
        "azulejo": mat("azulejo_verde", "#2f6b52", "tabuas", cor2="#377b5e", junta="#e9e2d3", comprido=0.15, largura=0.075, parede="z"),
        "lousa": mat("lousa", "#2a3330", "cal"),
        "klein_metal": mat("klein_metal", "#2f4fb8", "metal"),
        "laranja_metal": mat("laranja_metal", "#e8792f", "metal"),
        "neon_ouro": mat("neon_ouro", "#ffd27a", "emissao", forca=9.0),
        "neon_klein": mat("neon_klein", "#6d8cff", "emissao", forca=7.0),
        "vidro_garrafa": mat("garrafa_ambar", "#a8621f", "liso"),
    })
    return m

# ---------------------------------------------------------------- the pool table (sinuca)
CAMPO_SINUCA = (2.0, 1.0)  # the cloth inside the cushions, x × z
def mesa_sinuca():
    """A heavy jacarandá table in the 1960s Brazilian way: a deep apron with rounded corners, four turned legs tied by a
    stretcher, the rails' sights in mother of pearl, six leather pockets. The cloth at 0.60."""
    m = _m()
    cx, cz = CAMPO_SINUCA
    h = 0.60
    tab = 0.05   # cushion width
    trilho = 0.11  # wooden rail width
    ox, oz = cx + 2 * (tab + trilho), cz + 2 * (tab + trilho)
    # the cloth bed and the cushions (felt, a little higher than the cloth)
    caixa("sinuca_pano", cx + 2 * tab, cz + 2 * tab, 0.04, (0, 0, h - 0.04), m["feltro"])
    for sx in (-1, 1):
        caixa("sinuca_tabela", tab, cz, 0.035, (sx * (cx / 2 + tab / 2), 0, h), m["feltro_borda"], bevel=0.012, segs=2)
    for sz in (-1, 1):
        for sx in (-1, 1):  # the long cushions are cut at the middle pockets
            caixa("sinuca_tabela", cx / 2 - 0.08, tab, 0.035, (sx * (cx / 4 + 0.02), sz * (cz / 2 + tab / 2), h), m["feltro_borda"], bevel=0.012, segs=2)
    # the rails
    for sx in (-1, 1):
        caixa("sinuca_trilho", trilho, oz, 0.07, (sx * (ox / 2 - trilho / 2), 0, h - 0.035), m["jacaranda"], bevel=0.02, segs=3)
    for sz in (-1, 1):
        caixa("sinuca_trilho", ox - 2 * trilho, trilho, 0.07, (0, sz * (oz / 2 - trilho / 2), h - 0.035), m["jacaranda"], bevel=0.02, segs=3)
    # the sights: three per side between pockets on the long rails, three on the short
    for sz in (-1, 1):
        for i in (1, 2, 3, 5, 6, 7):
            cilindro("sinuca_mira", 0.011, 0.004, (-cx / 2 + cx * i / 8, sz * (oz / 2 - trilho / 2), h + 0.035), m["madreperola"], verts=10)
    for sx in (-1, 1):
        for i in (1, 2, 3):
            cilindro("sinuca_mira", 0.011, 0.004, (sx * (ox / 2 - trilho / 2), -cz / 2 + cz * i / 4, h + 0.035), m["madreperola"], verts=10)
    # pockets: the hole a black disc on the cloth, the leather cup under the rail's corner
    cacapas = []
    for sx in (-1, 0, 1):
        for sz in (-1, 1):
            px, pz = sx * (cx / 2 + 0.015), sz * (cz / 2 + 0.015)
            cilindro("sinuca_boca", 0.058 if sx else 0.052, 0.006, (px, pz, h - 0.004), m["cacapa"], verts=20)
            cilindro("sinuca_cacapa", 0.07, 0.1, (px * 1.02, pz * 1.04, h - 0.13), m["couro"], verts=16, r2=0.05, bevel=0.01)
            cacapas.append([round(px, 3), round(pz, 3)])
    # the apron, its corners rounded, and the bed's body under it
    caixa("sinuca_saia", ox - 0.04, oz - 0.04, 0.2, (0, 0, h - 0.27), m["jacaranda"], bevel=0.05, segs=4)
    caixa("sinuca_corpo", ox - 0.22, oz - 0.22, 0.12, (0, 0, h - 0.36), m["escura"], bevel=0.02, segs=2)
    # legs: turned, a bulb near the top, on brass shoes; a stretcher between each pair and a beam along
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * (ox / 2 - 0.2), sz * (oz / 2 - 0.2)
            cilindro("sinuca_pe", 0.07, 0.08, (x, z, h - 0.36), m["jacaranda"], verts=20, r2=0.085, bevel=0.01)
            cilindro("sinuca_pe", 0.085, 0.07, (x, z, h - 0.43), m["jacaranda"], verts=20, r2=0.06, bevel=0.01)
            cilindro("sinuca_pe", 0.055, h - 0.47, (x, z, 0.04), m["jacaranda"], verts=20, r2=0.06, bevel=0.01)
            cilindro("sinuca_sapata", 0.065, 0.04, (x, z, 0), m["latao"], verts=20, bevel=0.008)
        caixa("sinuca_travessa", 0.05, oz - 0.4, 0.05, (sx * (ox / 2 - 0.2), 0, 0.12), m["jacaranda"], bevel=0.01)
    caixa("sinuca_viga", ox - 0.4, 0.06, 0.05, (0, 0, 0.12), m["jacaranda"], bevel=0.01)
    # the chalk on a corner of the rail
    caixa("sinuca_giz", 0.022, 0.022, 0.022, (ox / 2 - trilho / 2, oz / 2 - trilho / 2, h + 0.035), m["giz"], bevel=0.003)
    return [("sinuca", 0, 0, h, 0.0, {"tipo": "sinuca", "campo_x": cx, "campo_z": cz, "altura": h,
                                       "fora_x": ox, "fora_z": oz, "cacapas": json.dumps(cacapas)})]

def taqueira(tacos=4):
    """A wall rack for the cues (the ones in play leave it: the page hides as many), the chalk and the triangle."""
    m = _m()
    caixa("taqueira_costas", 0.7, 0.03, 1.25, (0, -0.015, 0.25), m["jacaranda"], bevel=0.012, segs=2)
    caixa("taqueira_base", 0.7, 0.12, 0.05, (0, 0.04, 0.3), m["jacaranda"], bevel=0.01)
    caixa("taqueira_topo", 0.7, 0.1, 0.05, (0, 0.035, 1.3), m["jacaranda"], bevel=0.01)
    for i in range(tacos):
        x = -0.24 + i * 0.16
        # the cue: the butt dark and thick, the shaft pale, the tip blue
        cilindro("taco_cabo", 0.016, 0.45, (x, 0.05, 0.33), m["escura"], verts=12, r2=0.013)
        cilindro("taco_haste", 0.013, 0.8, (x, 0.05, 0.78), m["palhinha"], verts=12, r2=0.007)
        cilindro("taco_ponta", 0.0075, 0.015, (x, 0.05, 1.58), m["giz"], verts=10)
    # the triangle hung on a peg
    pts = [(-0.14, 0.04, 1.45), (0.14, 0.04, 1.45), (0, 0.04, 1.69), (-0.14, 0.04, 1.45)]
    tubo("triangulo", pts, 0.012, m["jacaranda"])
    return [("taqueira", 0, 0.05, 0.33, 0.0, {"tipo": "taqueira", "tacos": tacos, "passo": 0.16, "x0": -0.24})]

def luminaria_sinuca(comprimento=1.9, altura=1.45):
    """The billiards light: a long Klein-blue box on two brass rods from the ceiling, three cones of warm light."""
    m = _m()
    caixa("lustre_barra", comprimento, 0.14, 0.08, (0, 0, altura + 0.18), m["klein_metal"], bevel=0.02, segs=2)
    for sx in (-1, 1):
        tubo("lustre_haste", [(sx * comprimento * 0.4, 0, altura + 0.26), (sx * comprimento * 0.4, 0, 2.7)], 0.008, m["latao"])
    for i in (-1, 0, 1):
        x = i * comprimento / 3
        cilindro("lustre_cone", 0.2, 0.18, (x, 0, altura), m["klein_metal"], verts=28, r2=0.07, bevel=0.006)
        cilindro("lustre_luz", 0.17, 0.01, (x, 0, altura + 0.005), m["luz"], verts=24)
    return []

def placar(largura=0.9, altura=0.6):
    """The slate for the score, chalk tallies on it and a wooden frame with a ledge."""
    m = _m()
    caixa("placar_lousa", largura, 0.02, altura, (0, 0, 1.25), m["lousa"])
    for dx, dy, w, h in ((0, altura + 0.02, largura + 0.06, 0.04), (0, -0.04, largura + 0.06, 0.04)):
        caixa("placar_moldura", w, 0.04, h, (dx, 0.01, 1.25 + dy), m["mel"], bevel=0.008)
    for sx in (-1, 1):
        caixa("placar_moldura", 0.04, 0.04, altura + 0.08, (sx * (largura / 2 + 0.01), 0.01, 1.21), m["mel"], bevel=0.008)
    caixa("placar_divisa", 0.012, 0.022, altura - 0.12, (0, 0.012, 1.31), m["linha"])
    # tallies: four strokes and one across, two players' columns
    random.seed(7)
    for col, n in ((-1, 7), (1, 5)):
        for k in range(n):
            g, j = divmod(k, 5)
            x = col * largura / 4 - 0.12 + g * 0.13 + j * 0.022
            if j == 4:
                caixa("placar_risco", 0.12, 0.022, 0.012, (x - 0.045, 0.012, 1.42 - 0.08 * 0), m["linha"], rz=0.5, base=False)
            else:
                caixa("placar_risco", 0.01, 0.022, 0.12, (x, 0.012, 1.36), m["linha"], rz=random.uniform(-0.12, 0.12))
    caixa("placar_giz", 0.05, 0.03, 0.02, (0.3, 0.04, 1.21), m["linha"], bevel=0.003)
    return []

# ---------------------------------------------------------------- foosball (pebolim)
# its rods along z, the field's length along x between the goals: blue defends -x, orange +x. From the blue goal:
# blue keeper, blue defence, orange attack, blue midfield, orange midfield, blue attack, orange defence, orange keeper
HASTES = [(-0.465, "azul", 1), (-0.335, "azul", 2), (-0.2, "laranja", 3), (-0.067, "azul", 5), (0.067, "laranja", 5),
          (0.2, "azul", 3), (0.335, "laranja", 2), (0.465, "laranja", 1)]
def pebolim():
    """A wooden foosball table: a mel-wood box on four tapering legs, the field green with white lines inside, the goals
    dark slots in the ends, the bead counters over them. The rods and the men are the page's."""
    m = _m()
    L, Lz = 1.04, 0.62   # the field inside
    piso = 0.46
    parede = 0.045
    topo = 0.66
    caixa("pebolim_campo", L, Lz, 0.02, (0, 0, piso - 0.02), m["feltro"])
    # lines: the halfway line, the centre circle (a ring of short boxes), the goal areas
    caixa("pebolim_linha", 0.012, Lz - 0.02, 0.003, (0, 0, piso), m["linha"])
    for k in range(24):
        a = k / 24 * math.tau
        caixa("pebolim_linha", 0.03, 0.01, 0.003, (math.cos(a) * 0.09, math.sin(a) * 0.09, piso), m["linha"], rot=-a + math.pi / 2)
    for sx in (-1, 1):
        caixa("pebolim_linha", 0.01, 0.3, 0.003, (sx * (L / 2 - 0.1), 0, piso), m["linha"])
        for sz in (-1, 1):
            caixa("pebolim_linha", 0.1, 0.01, 0.003, (sx * (L / 2 - 0.05), sz * 0.15, piso), m["linha"])
    # the box: sides with rounded tops, ends with the goal slots
    for sz in (-1, 1):
        caixa("pebolim_lado", L + 2 * parede, parede, topo - piso + 0.12, (0, sz * (Lz / 2 + parede / 2), piso - 0.12), m["mel"], bevel=0.012, segs=2)
    for sx in (-1, 1):
        for sz in (-1, 1):
            caixa("pebolim_fundo", parede, (Lz - 0.2) / 2, topo - piso + 0.12, (sx * (L / 2 + parede / 2), sz * (Lz / 4 + 0.05), piso - 0.12), m["mel"], bevel=0.012, segs=2)
        caixa("pebolim_gol_viga", parede, 0.2, topo - piso - 0.08, (sx * (L / 2 + parede / 2), 0, piso + 0.08), m["mel"], bevel=0.01)
        caixa("pebolim_gol", 0.02, 0.2, 0.08, (sx * (L / 2 + parede - 0.01), 0, piso), m["cacapa"])
        # the ball's return cup under the goal, outside
        caixa("pebolim_copo", 0.09, 0.14, 0.06, (sx * (L / 2 + parede + 0.045), 0, piso - 0.1), m["escura"], bevel=0.01)
    # the bottom and a skirt, the corner posts
    caixa("pebolim_saia", L + 2 * parede, Lz + 2 * parede, 0.1, (0, 0, piso - 0.12), m["escura"], bevel=0.01)
    # legs, splayed a touch, with a stretcher; the cross brace low
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * (L / 2 - 0.02), sz * (Lz / 2 - 0.02)
            caixa("pebolim_pe", 0.07, 0.07, piso - 0.12, (x, z, 0), m["escura"], bevel=0.01, segs=1)
            caixa("pebolim_sapata", 0.09, 0.09, 0.03, (x, z, 0), m["borracha"], bevel=0.006)
    caixa("pebolim_travessa", L, 0.05, 0.05, (0, 0, 0.1), m["escura"], bevel=0.008)
    # the bead counters over the ends: a wire and ten beads, some slid over
    for sx, cor in ((-1, "klein_metal"), (1, "laranja_metal")):
        z0 = sx * 0.2
        tubo("pebolim_contador", [(sx * (L / 2 - 0.02), z0 - 0.12, topo + 0.04), (sx * (L / 2 - 0.02), z0 + 0.12, topo + 0.04)], 0.004, m["cromo"])
        for i in range(10):
            z = z0 - 0.1 + i * 0.016 + (0.04 if i >= (3 if sx < 0 else 2) else 0)
            esfera("pebolim_conta", 0.009, (sx * (L / 2 - 0.02), z, topo + 0.04), m[cor], segs=8)
    hastes = [{"x": x, "time": t, "bonecos": n} for x, t, n in HASTES]
    return [("pebolim", 0, 0, piso, 0.0, {"tipo": "pebolim", "campo_x": L, "campo_z": Lz, "piso": piso, "topo": topo,
                                           "altura_haste": round(piso + 0.1, 3), "parede": parede, "hastes": json.dumps(hastes)})]

# ---------------------------------------------------------------- table tennis (pingue-pongue)
def mesa_pingpong():
    """A blue table on two folding steel frames with wheels, white lines and the net on its posts. Top at 0.55."""
    m = _m()
    L, Lz = 2.1, 1.17
    h = 0.55
    caixa("pingpong_tampo", L, Lz, 0.025, (0, 0, h - 0.025), m["mesa_azul"], bevel=0.004, segs=1)
    # lines: the edges and the centre line
    for sz in (-1, 1):
        caixa("pingpong_linha", L, 0.018, 0.002, (0, sz * (Lz / 2 - 0.009), h), m["linha"])
    for sx in (-1, 1):
        caixa("pingpong_linha", 0.018, Lz, 0.002, (sx * (L / 2 - 0.009), 0, h), m["linha"])
    caixa("pingpong_linha", L, 0.006, 0.002, (0, 0, h), m["linha"])
    # the net: a dark band, its white top tape, the posts clamped past the sides
    caixa("pingpong_rede", 0.006, Lz + 0.1, 0.1, (0, 0, h), m["rede"])
    caixa("pingpong_fita", 0.012, Lz + 0.1, 0.012, (0, 0, h + 0.095), m["linha"])
    for sz in (-1, 1):
        caixa("pingpong_poste", 0.025, 0.025, 0.12, (0, sz * (Lz / 2 + 0.05), h - 0.03), m["preto"], bevel=0.004)
    # the frames: an apron under the top, two A legs each side, wheels
    caixa("pingpong_aba", L - 0.1, Lz - 0.1, 0.05, (0, 0, h - 0.075), m["preto"])
    for sx in (-1, 1):
        x = sx * (L / 2 - 0.35)
        for sz in (-1, 1):
            tubo("pingpong_perna", [(x, sz * (Lz / 2 - 0.12), h - 0.07), (x + sx * 0.08, sz * (Lz / 2 - 0.08), 0.06)], 0.018, m["preto"])
            cilindro("pingpong_roda", 0.035, 0.03, (x + sx * 0.08, sz * (Lz / 2 - 0.08), 0.0), m["borracha"], verts=14, rx=math.pi / 2, base=False)
        tubo("pingpong_trava", [(x, -(Lz / 2 - 0.12), 0.25), (x, Lz / 2 - 0.12, 0.25)], 0.014, m["preto"])
    return [("pingpong", 0, 0, h, 0.0, {"tipo": "pingpong", "campo_x": L, "campo_z": Lz, "altura": h, "rede": 0.1})]

# ---------------------------------------------------------------- cards (carteado)
def cadeira(madeira="mel", acao="sentado_quieto"):
    """A dining chair: solid wood, the seat and the back in cane. Drawn at an adult's 0.44 (placed at ESCALA)."""
    m = _m()
    w, d, hs = 0.46, 0.46, 0.44
    caixa("cadeira_assento_moldura", w, d, 0.05, (0, 0, hs - 0.05), m[madeira], bevel=0.012, segs=2)
    caixa("cadeira_assento", w - 0.08, d - 0.08, 0.012, (0, 0, hs - 0.01), m["palhinha"])
    for sx in (-1, 1):
        for sz in (-1, 1):
            caixa("cadeira_pe", 0.04, 0.04, hs - 0.05, (sx * (w / 2 - 0.03), sz * (d / 2 - 0.03), 0), m[madeira], bevel=0.008, segs=1)
        # the back's posts carry on from the back legs, raked
        caixa("cadeira_poste", 0.04, 0.04, 0.42, (sx * (w / 2 - 0.03), -d / 2 + 0.03, hs), m[madeira], bevel=0.008, segs=1, rx=-0.12)
    caixa("cadeira_encosto", w - 0.06, 0.03, 0.2, (0, -d / 2 + 0.0, hs + 0.18), m[madeira], bevel=0.01, segs=2, rx=-0.12)
    caixa("cadeira_encosto_palha", w - 0.14, 0.012, 0.12, (0, -d / 2 + 0.005, hs + 0.22), m["palhinha"], rx=-0.12)
    caixa("cadeira_travessa", w - 0.06, 0.03, 0.03, (0, 0, 0.14), m[madeira], bevel=0.006)
    return [("cadeira", 0, 0.03, hs, 0.0, {"_assento": True, "acao": acao, "chegar": 0.45})]

def mesa_cartas(r=0.55, h=0.6):
    """A round card table: a felt top in a wooden ring, a pedestal on a cross foot; chip stacks and a dish of
    peanuts on it. The cards are the page's (the mark carries the felt's radius and height)."""
    m = _m()
    cilindro("cartas_aro", r, 0.05, (0, 0, h - 0.05), m["jacaranda"], verts=48, bevel=0.015, segs=2)
    cilindro("cartas_feltro", r - 0.07, 0.006, (0, 0, h - 0.002), m["feltro"], verts=48)
    cilindro("cartas_coluna", 0.06, h - 0.1, (0, 0, 0.05), m["jacaranda"], verts=20, r2=0.05)
    for a in (0, math.pi / 2):
        caixa("cartas_pe", 0.85, 0.07, 0.06, (0, 0, 0), m["jacaranda"], bevel=0.015, segs=2, rot=a + math.pi / 4)
    # chips in stacks at each place, a dish of peanuts in the middle
    random.seed(3)
    cores = [mat("ficha_vermelha", "#c0392b", "liso"), mat("ficha_azul", "#2f4fb8", "liso"), mat("ficha_branca", "#f1ece2", "liso"), mat("ficha_ouro", "#e0a93a", "liso")]
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        for j in range(3):
            n = random.randint(3, 8)
            x = math.cos(a) * 0.34 + (j - 1) * 0.045 * math.sin(a)
            z = math.sin(a) * 0.34 - (j - 1) * 0.045 * math.cos(a)
            for i in range(n):
                cilindro("ficha", 0.018, 0.0055, (x, z, h + 0.004 + i * 0.0056), cores[(j + k) % 4], verts=14)
    cilindro("cartas_tigela", 0.07, 0.04, (0, 0, h + 0.004), m["terracota"], verts=24, r2=0.05, bevel=0.006)
    for i in range(14):
        esfera("amendoim", 0.009, (random.uniform(-0.04, 0.04), random.uniform(-0.04, 0.04), h + 0.04), mat("amendoim", "#c98a4a", "liso"), escala=(1.4, 1, 1), segs=6)
    return [("cartas", 0, 0, h, 0.0, {"tipo": "cartas", "raio": r - 0.07, "altura": h})]

# ---------------------------------------------------------------- the bar
def balcao_bar(comprimento=4.6, h=0.78):
    """The bar counter: its front in wooden slats, a white marble top with a rounded nose, a brass foot rail; a beer
    tap and glasses on it. The stools are separate."""
    m = _m()
    fundo = 0.55
    caixa("bar_corpo", comprimento, fundo - 0.06, h - 0.04, (0, -0.03, 0), m["escura"], bevel=0.01)
    n = int(comprimento / 0.07)
    for i in range(n):
        x = -comprimento / 2 + (i + 0.5) * comprimento / n
        caixa("bar_ripa", comprimento / n - 0.014, 0.03, h - 0.1, (x, fundo / 2 - 0.045, 0.06), m["ripa"], bevel=0.006, segs=1)
    caixa("bar_rodape", comprimento, fundo - 0.05, 0.06, (0, -0.02, 0), m["preto"])
    caixa("bar_tampo", comprimento + 0.1, fundo + 0.08, 0.045, (0, 0.02, h - 0.045), m["marmore"], bevel=0.018, segs=3)
    # the foot rail on brackets
    tubo("bar_apoio", [(-comprimento / 2 + 0.1, fundo / 2 + 0.12, 0.18), (comprimento / 2 - 0.1, fundo / 2 + 0.12, 0.18)], 0.018, m["latao"])
    for i in range(5):
        x = -comprimento / 2 + 0.1 + i * (comprimento - 0.2) / 4
        tubo("bar_suporte", [(x, fundo / 2, 0.18), (x, fundo / 2 + 0.12, 0.18)], 0.012, m["latao"])
    # the tap: a brass tower with two handles
    cilindro("bar_chopeira", 0.05, 0.3, (0.6, -0.05, h), m["latao"], verts=20, bevel=0.01)
    for sx in (-1, 1):
        tubo("bar_bica", [(0.6 + sx * 0.035, -0.0, h + 0.22), (0.6 + sx * 0.035, 0.08, h + 0.22), (0.6 + sx * 0.035, 0.08, h + 0.17)], 0.008, m["latao"])
        cilindro("bar_alavanca", 0.012, 0.12, (0.6 + sx * 0.035, -0.04, h + 0.3), m["escura"], verts=10)
    caixa("bar_bandeja", 0.22, 0.12, 0.01, (0.6, 0.06, h), m["preto"])
    # a row of glasses upside down on a mat, a dish of limes
    vidro = mat("copo", "#d8ecef", "liso")
    for i in range(5):
        cilindro("bar_copo", 0.03, 0.1, (-0.9 + i * 0.08, -0.12, h), vidro, verts=14, r2=0.035)
    cilindro("bar_tigela", 0.08, 0.04, (-1.5, 0.0, h), m["terracota"], verts=24, r2=0.055)
    for i in range(6):
        esfera("limao", 0.024, (-1.5 + random.uniform(-0.04, 0.04), random.uniform(-0.04, 0.04), h + 0.045), mat("limao", "#6aa83a", "liso"), segs=8)
    marcas = []
    # where guests lean on it, facing the counter (−z)
    for i, x in enumerate((-1.6, -0.55, 0.5, 1.55)):
        marcas.append((f"bar_{i}", x, fundo / 2 + 0.42, 0, math.pi, {"tipo": "lugar", "acao": "beber"}))
    return marcas

def banqueta(altura=0.62, acao=None):
    """A high stool: a round leather seat on four splayed legs with a brass foot ring; `acao` makes it a seat."""
    m = _m()
    almofada("banqueta_assento", 0.34, 0.34, 0.06, (0, 0, altura - 0.06), m["couro"], fofura=0.6)
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        tubo("banqueta_pe", [(math.cos(a) * 0.1, math.sin(a) * 0.1, altura - 0.06), (math.cos(a) * 0.19, math.sin(a) * 0.19, 0)], 0.016, m["escura"])
    pts = [(math.cos(a) * 0.15, math.sin(a) * 0.15, 0.22) for a in (i / 16 * math.tau for i in range(17))]
    tubo("banqueta_anel", pts, 0.009, m["latao"])
    return [("banqueta", 0, 0, altura, 0.0, {"_assento": True, "acao": acao, "chegar": 0.4})] if acao else []

def estante_bar(largura=3.4, altura=2.0):
    """The back bar against the green tiles: two floating shelves of bottles in many colours and glasses over a low
    cabinet, and a retro fridge in Klein in a bay of its own at the right end (the shelves stop short of it)."""
    m = _m()
    random.seed(21)
    garrafas = [("#7a3b1c", "#2c2c2c"), ("#2d6b3a", "#c9a24c"), ("#d8ecef", "#c0392b"), ("#a8621f", "#efe6d2"), ("#3b2a4a", "#c9a24c"),
                ("#c46a45", "#2c2c2c"), ("#e9d48a", "#2f4fb8"), ("#d8ecef", "#2c2c2c"), ("#5a2c1c", "#e0a93a")]
    vao = 0.74  # the fridge's bay at the right end
    w = largura - vao
    cx = -largura / 2 + w / 2
    for j, y in enumerate((1.05, 1.45)):
        caixa("bar_prateleira", w, 0.24, 0.04, (cx, 0.12, y), m["mel"], bevel=0.008, segs=1)
        caixa("bar_led", w - 0.1, 0.02, 0.008, (cx, 0.2, y - 0.008), m["led"])
        x = -largura / 2 + 0.12
        while x < -largura / 2 + w - 0.12:
            if j == 1 and random.random() < 0.3:
                # glasses on the top shelf
                cilindro("bar_taca", 0.03, 0.12, (x, 0.12, y + 0.04), mat("copo", "#d8ecef", "liso"), verts=14, r2=0.04)
                x += 0.09
                continue
            c, rot = random.choice(garrafas)
            r = random.uniform(0.032, 0.045)
            hh = random.uniform(0.2, 0.3)
            vid = mat(f"garrafa_{c}", c, "liso")
            cilindro("bar_garrafa", r, hh, (x, 0.12, y + 0.04), vid, verts=14, bevel=0.01)
            cilindro("bar_gargalo", r * 0.35, 0.09, (x, 0.12, y + 0.04 + hh), vid, verts=10, r2=r * 0.3)
            caixa("bar_rotulo", r * 1.4, 0.004, hh * 0.35, (x, 0.12 + r, y + 0.04 + hh * 0.3), mat(f"rotulo_{rot}", rot, "liso"))
            x += r * 2 + random.uniform(0.02, 0.05)
    # a lower cabinet with doors and a retro fridge in Klein beside it
    caixa("bar_armario", w - 0.02, 0.5, 0.78, (cx, 0.25, 0), m["escura"], bevel=0.01)
    for i in range(4):
        caixa("bar_porta", (w - 0.06) / 4 - 0.02, 0.02, 0.68, (cx - (w - 0.06) / 2 + (i + 0.5) * (w - 0.06) / 4, 0.5, 0.05), m["ripa"], bevel=0.006, segs=1)
    caixa("bar_armario_tampo", w + 0.01, 0.52, 0.03, (cx, 0.26, 0.78), m["marmore"], bevel=0.008)
    # on the fridge: a big bottle and a jar of olives
    gx = largura / 2 - 0.36
    cilindro("bar_garrafao", 0.06, 0.3, (gx - 0.12, 0.3, 1.3), mat("garrafa_#2d6b3a", "#2d6b3a", "liso"), verts=16, bevel=0.02)
    cilindro("bar_garrafao_gargalo", 0.022, 0.1, (gx - 0.12, 0.3, 1.6), mat("garrafa_#2d6b3a", "#2d6b3a", "liso"), verts=10)
    cilindro("bar_pote", 0.06, 0.14, (gx + 0.1, 0.3, 1.3), mat("copo", "#d8ecef", "liso"), verts=16, bevel=0.01)
    cilindro("bar_pote_tampa", 0.062, 0.025, (gx + 0.1, 0.3, 1.44), m["cromo"], verts=16)
    caixa("geladeira", 0.62, 0.6, 1.3, (largura / 2 - 0.36, 0.3, 0), m["klein_metal"], bevel=0.06, segs=4)
    caixa("geladeira_puxador", 0.04, 0.05, 0.28, (largura / 2 - 0.13, 0.62, 0.85), m["cromo"], bevel=0.01)
    caixa("geladeira_frizo", 0.6, 0.02, 0.01, (largura / 2 - 0.36, 0.61, 0.75), m["cromo"])
    # a little radio on the cabinet
    caixa("radio", 0.32, 0.16, 0.18, (-1.0, 0.25, 0.81), mat("radio", "#e8d6b0", "liso"), bevel=0.03, segs=3)
    cilindro("radio_dial", 0.045, 0.01, (-0.93, 0.335, 0.9), m["latao"], verts=16, rx=math.pi / 2, base=False)
    return []

def neon_sigma(tamanho=0.7, cor="neon_ouro", altura=2.1):
    """The channel's Σ in neon on a dark board centred `altura` up: one tube along the sign's strokes, glowing."""
    m = _m()
    caixa("neon_placa", tamanho * 0.95, 0.025, tamanho * 1.05, (0, 0.0125, altura - tamanho * 0.525), mat("placa_neon", "#1d2230", "liso"), bevel=0.02, segs=2)
    s = tamanho * 0.3
    y = altura
    pts = [(s, 0.045, y + s * 1.0), (s, 0.04, y + s * 1.25), (-s, 0.04, y + s * 1.25), (s * 0.2, 0.04, y), (-s, 0.04, y - s * 1.25),
           (s, 0.04, y - s * 1.25), (s, 0.045, y - s * 1.0)]
    # the tube nearly white where it's hottest, then its glow on the board in two rings, gold and a dim amber
    tubo("neon_tubo", pts, 0.018, mat("neon_branco", "#fff4d0", "emissao", forca=12.0))
    tubo("neon_halo", [(x, 0.03, z) for x, _, z in pts], 0.034, mat("neon_halo", "#f0b847", "emissao", forca=3.0))
    tubo("neon_halo2", [(x, 0.027, z) for x, _, z in pts], 0.07, mat("neon_halo2", "#6e5226", "emissao", forca=1.0))
    return []

def pendente(altura=1.6, r=0.2, cor="terracota", fio=2.7):
    """A dome pendant on its cord, warm light inside."""
    m = _m()
    tubo("pendente_fio", [(0, 0, altura + r * 0.8), (0, 0, fio)], 0.005, m["preto"])
    # a bell: wide and open at the bottom, a cap on top, the bulb's glow inside the rim
    cilindro("pendente_cupula", r, r * 0.75, (0, 0, altura), m[cor], verts=28, r2=r * 0.28, bevel=0.006)
    cilindro("pendente_topo", r * 0.3, r * 0.12, (0, 0, altura + r * 0.72), m["latao"], verts=16, bevel=0.004)
    cilindro("pendente_luz", r * 0.9, 0.006, (0, 0, altura + 0.004), m["luz"], verts=24)
    return []

# ---------------------------------------------------------------- the toilet
def banheiro_pecas():
    """The washroom's things at its own origin: a basin on a wooden top, a round mirror, the toilet, a towel."""
    m = _m()
    caixa("pia_bancada", 0.8, 0.45, 0.06, (0, 0.225, 0.72), m["mel"], bevel=0.01)
    cilindro("pia_cuba", 0.17, 0.12, (0, 0.24, 0.78), m["branco"], verts=28, r2=0.13, bevel=0.01)
    tubo("pia_torneira", [(0, 0.04, 0.78), (0, 0.04, 0.98), (0, 0.16, 0.98), (0, 0.16, 0.94)], 0.012, m["latao"])
    cilindro("espelho_moldura", 0.3, 0.03, (0, 0.015, 1.45), m["latao"], verts=40, rx=math.pi / 2, base=False)
    cilindro("espelho", 0.27, 0.035, (0, 0.017, 1.45), mat("espelho", "#c9dde6", "liso"), verts=40, rx=math.pi / 2, base=False)
    caixa("vaso_caixa", 0.36, 0.16, 0.36, (1.1, 0.08, 0.35), m["branco"], bevel=0.03, segs=3)
    caixa("vaso_base", 0.32, 0.42, 0.38, (1.1, 0.35, 0), m["branco"], bevel=0.08, segs=4)
    caixa("vaso_tampa", 0.36, 0.44, 0.03, (1.1, 0.36, 0.38), mat("tampa", "#f7f4ee", "liso"), bevel=0.012)
    caixa("toalha", 0.3, 0.03, 0.45, (-0.65, 0.02, 0.95), m["terracota_tec"], bevel=0.01)
    return []
