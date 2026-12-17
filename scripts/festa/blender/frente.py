# The front (festa/_projeto, stage 6), in the plot's own coordinates (its lot is (0, 0)): x 0..36, z 0 the front wall
# on the pavement's edge, the house behind. The Sala (x 3..12, z 6.5..14) sits 1.5 m back from the kitchen's front
# (x 17..32, z 5..14), so the entrance is a porch under the eaves between them: the hall's front wall with its pivot door
# and a cobogó screen, the lavabo closing the porch's east side. The hall itself (x 12..17, z 6.5..14) crosses the
# house from the porch to the veranda, the lavabo (x 17..20, z 5..8) opens on it. One clay-tiled hip roof over the
# house, the kitchen's projecting front under a flat slab. West of the porch, the carport (a slab on two posts) with
# the car; the garden with a yellow ipê in bloom, stepping stones from the gate, beds along the house; the side yards
# (the washing line and the tub on the west, a path to the back on the east). The front wall: low plaster under
# wooden slats, the sliding garage gate, the pedestrian gate open under a balloon arch, the letterbox and the meter
# post. Then the pavement in Portuguese stone waves with a pink ipê and an oiti, the concrete poles and their wires,
# the street, the neighbours' walls across it.
import math, random
import bpy
from base import P, caixa, cilindro, esfera, tubo, mat, em, marca, malha
from sala import parede, janela, ALTURA, E, banco
import moveis as mv
import moveis_varanda as mva
import moveis_quintal as mq
import moveis_frente as mf
from moveis import peca

W = 36.0
SALA_Z = 6.5      # the Sala's front wall (its lot's z)
COZ_Z = 5.0       # the kitchen's and the lavabo's
FUNDO = 14.0      # the veranda's edge
HALL = (12.14, 16.86)
PORTA = (14.35, 15.95)  # 1.6 wide: the pivot door open square leaves ~1.1 m to walk through (stage 7)
MURO_Z = 0.09     # the front wall's middle line
RUA = (-9.75, -3.75)
# what's big and plain: the lawn, the street, the plain pavements and walls, the trees' crowns
RALOS = ("gramado", "asfalto", "sarjeta", "calcada_lisa", "calcada_oposta", "muro", "vizinho", "ipe_chao", "arvore_copa", "meio_fio")

def tiras(nome, x0, x1, d, h, z, y, material, passo=10.0):
    """A long box along x (a street, a kerb) in pieces of at most `passo`: one island of 120 m would make the bake's
    packer shrink every other island to fit it."""
    n = max(1, math.ceil((x1 - x0) / passo))
    w = (x1 - x0) / n
    for i in range(n):
        caixa(nome, w, d, h, (x0 + (i + 0.5) * w, z, y), material)
RALO = 0.4
MARGEM = 0.0008

def construir():
    m = mf._m()
    em("estrutura")
    random.seed(7)

    # ---------- the ground: the lawn over the whole plot to the back garden's, the beds' earth
    caixa("gramado", W, 18.6, 0.04, (W / 2, 0.18 + 9.3, -0.1), mat("gramado", "#7fae5e", "tabuas", cor2="#86b564", junta="#7fae5e", comprido=60, largura=1.4, desloca=0.0))
    terra = mat("terra_canteiro", "#5a3f2c", "couro")
    for x0, x1, z0, z1 in ((7.9, 12.14, 5.6, SALA_Z - E), (20.2, 32.1, 4.1, COZ_Z - E)):
        caixa("canteiro", x1 - x0, z1 - z0, 0.05, ((x0 + x1) / 2, (z0 + z1) / 2, -0.09), terra)
        caixa("canteiro_guia", x1 - x0, 0.06, 0.1, ((x0 + x1) / 2, z0, -0.1), m["concreto"], bevel=0.01, segs=1)

    # ---------- the street, its gutters and kerbs, the pavements (ours in Portuguese stone, the neighbours' plain)
    tiras("asfalto", -24, 60, RUA[1] - RUA[0], 0.05, (RUA[0] + RUA[1]) / 2, -0.24, mat("asfalto", "#5d616b", "cal", cor2="#666a74", escala=9))
    for z, s in ((RUA[1], 1), (RUA[0], -1)):
        tiras("sarjeta", -24, 60, 0.3, 0.05, z - s * 0.15, -0.23, mat("sarjeta", "#b9b3a8", "cal", escala=4))
        tiras("meio_fio", -24, 60, 0.14, 0.3, z + s * 0.07, -0.32, mat("meio_fio", "#cfc9bd", "cal", escala=4))
    pedra = mat("pedra_portuguesa", "#efe9de", "pedra_portuguesa", cor2="#33353b", junta="#b3ab9e", onda=2.6, amplitude=0.32, periodo=1.2, pedras=15)
    tiras("calcada", -6, 42, -RUA[1] - 0.14, 0.1, (RUA[1] + 0.14) / 2, -0.12, pedra, 8.0)
    lisa = mat("calcada_lisa", "#d6d0c4", "tabuas", cor2="#d0c9bc", junta="#b8b1a4", comprido=1.0, largura=1.0, desloca=0.0)
    for x0, x1 in ((-24, -6), (42, 60)):
        tiras("calcada_lisa", x0, x1, -RUA[1] - 0.14, 0.1, (RUA[1] + 0.14) / 2, -0.12, lisa)
    tiras("calcada_oposta", -24, 60, 2.2, 0.1, RUA[0] - 0.14 - 1.1, -0.12, lisa)
    # across the street: the neighbours' walls and gates, in their colours
    x = -24.0
    k = 0
    for cor in ("#e9c9a8", "#cfe0e6", "#f0d9a0", "#e7c4c4", "#d9e6cf", "#efe2cf", "#cfd8e8"):
        w = random.uniform(11, 15)
        caixa("vizinho", w, 0.2, 2.0, (x + w / 2, RUA[0] - 2.44, -0.1), mat(f"vizinho_{k}", cor, "cal"))
        caixa("vizinho_portao", 2.6, 0.06, 1.8, (x + w * 0.7, RUA[0] - 2.36, -0.05), m["ferro"])
        x += w
        k += 1
    # the neighbours on either side of us: their front walls
    for x0, x1, cor in ((-14, 0, "#cfe0e6"), (W, W + 14, "#f0d9a0")):
        caixa("vizinho", x1 - x0, 0.2, 1.9, ((x0 + x1) / 2, MURO_Z, -0.1), mat(f"vizinho_{cor}", cor, "cal"))

    # ---------- the front wall: pillars, low plaster under slats, the garage's sliding gate, the open pedestrian gate
    reboco = mat("muro", "#ead9bf", "cal", cor2="#efe0c8")
    tampa = mat("muro_tampa", "#cfc6b8", "cal")
    em("moveis")
    pilares = (0.16, 7.66, 14.2, 15.8, 22.0, 28.0, 35.84)
    for x in pilares:
        peca(x, MURO_Z, 0, mf.pilar, 0.32, 2.05)
    for x0, x1 in ((7.82, 14.04), (15.96, 21.84), (22.16, 27.84), (28.16, 35.68)):
        em("estrutura")
        caixa("muro", x1 - x0, 0.18, 0.6, ((x0 + x1) / 2, MURO_Z, -0.05), reboco)
        caixa("muro_tampa", x1 - x0, 0.22, 0.04, ((x0 + x1) / 2, MURO_Z, 0.55), tampa)
        em("moveis")
        peca((x0 + x1) / 2, MURO_Z, 0, mf.ripado, x1 - x0, 0.59, 1.85)
    peca(3.91, MURO_Z - 0.02, 0, mf.portao, 7.18, 1.85, 0.0, -1)
    caixa("portao_trilho", 7.4, 0.06, 0.03, (3.91, MURO_Z, -0.05), m["ferro"])
    peca(15.0, MURO_Z, 0, mf.portao, 1.28, 1.8, math.pi / 2, -1)  # open square, out of the way of whoever walks in
    peca(14.2, MURO_Z - 0.16, 0, mf.caixa_correio, 1.25)
    peca(15.0, MURO_Z - 0.3, 0, mf.arco_baloes, 2.3, 2.6)
    peca(31.2, 0.36, 0, mf.padrao_energia)

    # ---------- the pavement's trees and the poles, their wires
    for x, arvore in ((22.5, "rosa"), (28.8, "oiti"), (-3.5, "oiti"), (40.5, "oiti")):
        peca(x, -2.55, 0, mf.canteiro_arvore, 1.1)
        if arvore == "rosa":
            peca(x, -2.55, 0, mf.ipe, 4.8, 2.0, "ipe_rosa", 9, False)
        else:
            peca(x, -2.55, 0, mf.arvore_rua, 4.2, 1.7, int(x) + 20)
    for x in (2.0, 18.0, 33.0):
        peca(x, RUA[0] - 1.2, 0, mf.canteiro_arvore, 1.0)
        peca(x, RUA[0] - 1.2, 0, mf.arvore_rua, 4.0, 1.6, int(x) + 3)
    H = 8.6
    POSTES = (-7.0, 33.5)
    for x in POSTES:
        peca(x, RUA[1] + 0.45, 0, mf.poste, H)
    zp = RUA[1] + 0.45
    # the wires: their own collection, drawn by the page in one colour (thin and 40 m long, they'd wreck the bake)
    em("fios")
    for dz in (-0.8, 0.0, 0.8):
        for a, b in ((-48, POSTES[0]), (POSTES[0], POSTES[1]), (POSTES[1], 80)):
            mf.fio((a, zp + dz, H - 0.33), (b, zp + dz, H - 0.33), 0.55)
    # the lower cables (phone, fibre), sagging more, and their coil
    for y, f, dz in ((6.0, 0.9, 0.18), (5.7, 1.2, 0.26)):
        for a, b in ((-48, POSTES[0]), (POSTES[0], POSTES[1]), (POSTES[1], 80)):
            mf.fio((a, zp + dz, y), (b, zp + dz, y), f, 0.012)
    em("moveis")
    for x in POSTES:
        caixa("poste_cabo_caixa", 0.3, 0.2, 0.4, (x, zp + 0.22, 5.2), m["aluminio"], bevel=0.02)
    # the house's drop cable, from the pole to the meter's mast
    em("fios")
    mf.fio((POSTES[1], zp + 0.8, H - 0.4), (31.2, 0.3, 3.42), 0.35, 0.007)
    em("moveis")

    # ---------- the garage: the grass-paved floor, the carport (posts here, its slab with the roofs), the car
    em("estrutura")
    caixa("garagem_piso", 7.18, SALA_Z - E - 0.2, 0.05, (3.91, (SALA_Z - E + 0.2) / 2, -0.085), mat("concregrama", "#c9c2b4", "tabuas", cor2="#bfb8aa", junta="#6f9e52", comprido=0.42, largura=0.42, desloca=0.0))
    em("moveis")
    peca(3.95, 0.8, 0, mf.pergolado_garagem, 7.3, SALA_Z - E - 0.8, 2.42)
    peca(3.95, 3.5, 0, mf.carro)
    peca(1.0, 5.6, 0.3, mva.vaso_grande, 0.3, 0.5)
    peca(1.0, 5.6, 0, mq.palmeira, 1.5, 7, 4)

    # ---------- the garden: the yellow ipê with two chairs under it, the stepping stones, the beds, lights
    peca(9.9, 2.6, 0, mf.ipe, 5.4, 2.4, "ipe_amarelo", 5)
    peca(8.55, 4.05, math.pi / 2 + 0.25, mva.acapulco, "fibra_klein", "sentado_falando", escala=mv.ESCALA)
    peca(11.25, 4.05, -math.pi / 2 - 0.25, mva.acapulco, "fibra_amarela", "sentado_quieto", escala=mv.ESCALA)
    peca(9.9, 4.25, 0, mv.mesinha_lateral, 0.24, 0.42)
    z = 0.55
    i = 0
    while z < COZ_Z - 0.3:
        peca(15.0 + (0.05 if i % 2 else -0.05), z, 0, mq.pedra, 0.95, 0.46, 0.03 * (1 if i % 2 else -1))
        z += 0.62
        i += 1
    for x, z in ((13.9, 1.8), (16.1, 1.8), (13.9, 3.6), (16.1, 3.6)):
        peca(x, z, 0, mf.balizador, 0.45)
    for k, x in enumerate((8.35, 9.25, 10.15, 11.05, 11.8)):
        peca(x, 5.95, 0, mf.arbusto, 0.34, 0, k)
    peca(20.7, 4.45, 0, mq.palmeira, 2.4, 9, 11)
    for k, x in enumerate((22.1, 23.4, 24.7, 26.0, 27.3, 28.6, 29.9)):
        peca(x, 4.5, 0, mf.arbusto, 0.38, 6 if k % 2 == 0 else 3, 10 + k)
    peca(31.4, 4.45, 0, mq.bananeira, 2.6, 8, 12)
    # the east side yard: palms, a banana, stepping stones to the back
    peca(34.6, 1.4, 0, mq.palmeira, 2.6, 9, 13)
    peca(34.9, 9.5, 0, mq.palmeira, 2.3, 8, 14)
    peca(35.0, 15.6, 0, mq.bananeira, 2.7, 8, 15)
    z = 5.4
    while z < 18.2:
        peca(33.9, z, 0, mq.pedra, 0.6, 0.42, 0.1 * math.sin(z))
        z += 0.7
    # the west side yard: the tub on the Sala's wall, the washing line
    peca(3.0 - E, 7.4, -math.pi / 2, mf.tanque)
    peca(1.45, 8.9, 0, mf.varal, 4.6)
    # the side walls up to the back garden's
    em("estrutura")
    for x in (-0.1, W + 0.1):
        caixa("muro_lado", 0.2, 18.2, 2.2, (x, 9.1, -0.1), reboco)
        caixa("muro_lado_tampa", 0.28, 18.2, 0.06, (x, 9.1, 2.1), tampa, bevel=0.01, segs=1)

    # ---------- the porch and the hall: the front wall with the cobogó and the pivot door, the lavabo's walls
    em("estrutura")
    granilite = mat("granilite", "#e6dfd2", "cal", cor2="#ece6db", escala=40)
    caixa("alpendre_piso", HALL[1] - HALL[0], SALA_Z - E - (COZ_Z - E), 0.06, ((HALL[0] + HALL[1]) / 2, (SALA_Z + COZ_Z) / 2 - E, -0.06), granilite)
    caixa("alpendre_degrau", 1.6, 0.3, 0.06, (15.0, COZ_Z - E - 0.15, -0.09), granilite, bevel=0.01, segs=1)
    caixa("hall_piso", HALL[1] - HALL[0], FUNDO - E - (SALA_Z - E), 0.05, ((HALL[0] + HALL[1]) / 2, (SALA_Z + FUNDO) / 2 - E, -0.05), granilite)
    parede("hall_frente", "x", SALA_Z, HALL[0], HALL[1], -1, aberturas=[(12.34, 14.24, 0.08, 2.62), (PORTA[0], PORTA[1], 0, 2.4)])
    parede("hall_fundo", "x", FUNDO, HALL[0], 13.0, -1)
    parede("lavabo_oeste", "z", 17.0, COZ_Z - E, 7.86, -1, aberturas=[(6.55, 7.55, 0, 2.1)])
    parede("lavabo_frente", "x", COZ_Z, 17.0, 19.86, -1, aberturas=[(18.0, 18.9, 1.6, 2.15)])
    caixa("lavabo_piso", 2.86, 2.86, 0.006, (18.43, 6.43, 0.0), mat("ladrilho", "#e8d9bd", "tabuas", cor2="#c9774f", junta="#f2ead9", comprido=0.2, largura=0.2, desloca=0.0))
    em("moveis")
    janela("x", COZ_Z, 18.0, 18.9, 1.6, 2.15, -1)
    # the cobogó: structure (no outline), joined into one object (hundreds apart make the bake crawl)
    em("estrutura")
    antes = set(bpy.data.objects)
    peca(13.29, SALA_Z - E / 2, 0, mf.cobogo, 1.9, 2.54, 10, 13, 0.1, 0.08)
    novos = [o for o in set(bpy.data.objects) - antes if o.type == "MESH"]
    with bpy.context.temp_override(active_object=novos[0], selected_editable_objects=novos, selected_objects=novos):
        bpy.ops.object.join()
    novos[0].name = "cobogo"
    em("moveis")
    peca((PORTA[0] + PORTA[1]) / 2, SALA_Z - E / 2, 0, mva.porta_pivotante, PORTA[1] - PORTA[0], 2.4, math.pi / 2)
    from sala import portal
    portal("z", 17.0, 6.55, 7.55, 2.1, -1)
    # the porch: the doormat, São Jorge's swords by the door, a monstera before the cobogó, the wall light
    caixa("capacho", 1.0, 0.55, 0.015, (15.0, 5.95, 0.0), mat("capacho", "#b98a4e", "tecido", escala=90), bevel=0.01)
    peca(16.45, 5.75, 0.3, mv.espada_sao_jorge)
    peca(12.62, 5.55, 0.4, mv.costela_de_adao, 0.85)
    peca(16.2, SALA_Z - E, math.pi, mf.arandela, 1.95)
    # the hall: the bench and its hooks on the Sala's wall, the runner, the console with the guest book and a mirror,
    # the fiddle-leaf fig, flip-flops by the door
    peca(HALL[0] + 0.2, 7.9, math.pi / 2, banco, 1.6, escala=mv.ESCALA)
    for k in range(4):
        z = 7.35 + k * 0.38
        tubo("cabide", [(HALL[0], z, 1.55), (HALL[0] + 0.1, z, 1.58)], 0.012, m["latao"], verts=6)
    cilindro("chapeu_aba", 0.2, 0.012, (HALL[0] + 0.14, 7.35, 1.42), m["palhinha"], verts=20, rz=math.pi / 2 - 0.25, base=False)
    cilindro("chapeu_copa", 0.1, 0.1, (HALL[0] + 0.12, 7.35, 1.43), m["palhinha"], verts=20, rz=math.pi / 2 - 0.25, base=False)
    from base import almofada
    almofada("bolsa", 0.05, 0.36, 0.38, (HALL[0] + 0.12, 8.11, 1.08), m["toalha_c"], fofura=0.5)
    peca(15.0, 10.2, 0, mv.tapete, 1.2, 6.2, "#e9dfcc", "#c46a45")
    peca(HALL[1] - 0.2, 12.3, -math.pi / 2, mv.console, 1.6, 0.72)
    caixa("livro_visitas", 0.38, 0.27, 0.025, (HALL[1] - 0.25, 11.75, 0.72), mat("livro_visitas", "#f4ecdc", "liso"), bevel=0.004, rot=0.15)
    caixa("livro_capa", 0.4, 0.29, 0.01, (HALL[1] - 0.25, 11.75, 0.715), m["balao_klein"], rot=0.15)
    tubo("caneta", [(HALL[1] - 0.4, 11.6, 0.75), (HALL[1] - 0.25, 11.65, 0.75)], 0.006, m["latao"], verts=5)
    caixa("hall_espelho", 0.02, 0.8, 1.0, (HALL[1] - 0.012, 12.3, 1.05), m["espelho"], bevel=0.005)
    caixa("hall_espelho_moldura", 0.025, 0.86, 1.06, (HALL[1] - 0.005, 12.3, 1.02), m["latao"])
    peca(HALL[0] + 0.45, FUNDO - E - 0.45, 0, mv.figueira_lira, 1.8)
    peca(14.0, 7.0, 0.3, mv.chinelos, "#e96a4f")
    # the lavabo: the toilet on its east wall, the basin on the back one
    peca(19.86, 6.0, -math.pi / 2, mf.vaso_sanitario)
    peca(18.45, 7.86, math.pi, mf.pia_lavabo, 0.9)

    # ---------- the roofs (their own collection: the page hides them when it looks inside)
    telhados(m)

    # ---------- where people stand
    lugares = (
        ("chegada_0", 15.0, -1.6, 0.0, "em_pe", "chegada"), ("chegada_1", 13.6, -1.9, 0.6, "em_pe", "chegada"),
        ("recepcao", 15.6, 1.0, math.pi + 0.3, "conversar", "lugar"),
        ("jardim_0", 18.6, 2.0, 1.2, "conversar", "lugar"), ("jardim_1", 19.6, 2.6, -2.3, "conversar", "lugar"), ("jardim_2", 19.5, 1.5, -0.9, "beber", "lugar"),
        ("jardim_3", 25.0, 2.3, 0.4, "conversar", "lugar"), ("jardim_4", 25.6, 3.1, -2.6, "beber", "lugar"), ("jardim_5", 24.3, 3.0, 2.4, "conversar", "lugar"),
        ("jardim_6", 30.0, 1.8, -1.2, "conversar", "lugar"), ("jardim_7", 29.0, 2.2, 1.9, "conversar", "lugar"),
        ("jardim_8", 12.2, 2.0, 2.6, "conversar", "lugar"), ("jardim_9", 12.8, 1.2, -0.6, "beber", "lugar"),
        ("garagem_0", 1.55, 2.6, 1.6, "conversar", "lugar"), ("garagem_1", 6.4, 1.8, -1.0, "beber", "lugar"), ("garagem_2", 6.6, 5.0, -2.0, "conversar", "lugar"),
        ("alpendre_0", 13.5, 5.3, 1.0, "conversar", "lugar"),
        ("hall_0", 14.0, 9.2, 1.3, "conversar", "lugar"), ("hall_1", 15.2, 9.6, -1.8, "conversar", "lugar"), ("hall_2", 15.9, 12.6, -1.6, "em_pe", "lugar"),
        ("fila_lavabo", 16.3, 7.15, math.pi / 2, "em_pe", "fila"),
        ("lado_0", 34.2, 6.5, -1.0, "conversar", "lugar"), ("lado_1", 1.6, 7.6, 1.2, "em_pe", "lugar"),
    )
    for nome, x, z, g, acao, tipo in lugares:
        marca(nome, (x, z, 0), g, tipo=tipo, acao=acao)
    # the hall bench's seats, named apart from the Sala's
    for o in bpy.data.collections["marcas"].objects:
        if o.name.startswith("banco_"):
            o.name = "hall_" + o.name

    # ---------- for the bake only: the house's volumes (their shade on the garden), the veranda's pergola
    em("so_assar")
    branco = mat("parede", "#f1e9dc", "cal")
    caixa("sala_volume", 9.28, 7.78, 2.7, (7.5, (SALA_Z - E + FUNDO + E) / 2, -0.05), branco)
    caixa("cozinha_volume", 15.28, 9.28, 2.7, (24.5, (COZ_Z - E + FUNDO + E) / 2, -0.05), branco)
    caixa("varanda_teto", 29.3, 4.9, 0.1, (17.5, FUNDO + 2.5, 2.86), mat("pergolado", "#8a5a36", "liso"))
    caixa("quintal_chao", 40, 30, 0.02, (18, 33, -0.1), mat("grama", "#7fae5e", "liso"))

def telhados(m):
    """The house's clay-tiled hip roof, its ridge and hips capped, white fascias and a wooden soffit; the kitchen's
    projecting front under a flat slab; the carport's slab."""
    em("telhado")
    telha = mat("telha", "#b5603d", "telha", cor2="#cf7d52", passo=0.21, fileira=0.11)
    cumeeira = mat("cumeeira", "#a2502f", "terracota")
    testeira = mat("testeira", "#f4efe6", "liso")
    forro = mat("forro_beiral", "#c9925e", "tabuas", cor2="#bf8753", junta="#8a5a36", comprido=4.0, largura=0.1, desloca=0.0)
    laje = mat("laje", "#efe8dc", "cal")
    x0, x1, z0, z1 = 2.2, 32.8, SALA_Z - E - 0.6, FUNDO
    ye, s = 2.8, 0.34
    hd = (z1 - z0) / 2
    zm = (z0 + z1) / 2
    yr = ye + s * hd
    xa, xb = x0 + hd, x1 - hd
    v = [(x0, z0, ye), (x1, z0, ye), (x1, z1, ye), (x0, z1, ye), (xa, zm, yr), (xb, zm, yr)]
    malha("telhado", v, [[0, 1, 5, 4], [2, 3, 4, 5], [3, 0, 4], [1, 2, 5]], telha, liso=False)
    tubo("telhado_cumeeira", [(xa - 0.05, zm, yr + 0.05), (xb + 0.05, zm, yr + 0.05)], 0.09, cumeeira, verts=10)
    for (cx, cz), (rx, rz) in (((x0, z0), (xa, zm)), ((x0, z1), (xa, zm)), ((x1, z0), (xb, zm)), ((x1, z1), (xb, zm))):
        tubo("telhado_espigao", [(cx, cz, ye + 0.06), (rx, rz, yr + 0.05)], 0.08, cumeeira, verts=10)
    caixa("telhado_testeira", x1 - x0 + 0.04, 0.04, 0.2, ((x0 + x1) / 2, z0 - 0.02, ye - 0.17), testeira)
    for x in (x0, x1):
        caixa("telhado_testeira", 0.04, z1 - z0, 0.2, (x, (z0 + z1) / 2, ye - 0.17), testeira)
    # the soffit where it shows: the eaves round the walls, and the hall's ceiling (over the rooms the page hides the
    # roofs)
    for (a0, a1, b0, b1) in ((x0, x1, z0, SALA_Z - E), (x0, 3.0 - E, SALA_Z - E, z1), (32.0 + E, x1, z0, z1), (HALL[0], HALL[1], SALA_Z - E, z1)):
        caixa("telhado_forro", a1 - a0, b1 - b0, 0.035, ((a0 + a1) / 2, (b0 + b1) / 2, ALTURA), forro)
    # the porch and the kitchen's front, out past the roof's eave: a flat white slab with a deep edge
    caixa("laje_frente", 32.34 - 12.0, 1.75, 0.16, ((12.0 + 32.34) / 2, COZ_Z - E - 0.2 + 0.875, ALTURA), laje, bevel=0.01, segs=1)
    caixa("laje_frente_forro", 32.24 - 12.1, 1.65, 0.02, ((12.0 + 32.34) / 2, COZ_Z - E - 0.2 + 0.875, ALTURA - 0.015), forro)
    # a garden on it: a skin of grass over the slab, low clumps along its edge
    caixa("laje_frente_grama", 32.2 - 12.15, 1.62, 0.05, ((12.0 + 32.34) / 2, COZ_Z - E - 0.2 + 0.875, ALTURA + 0.16), mat("grama_laje", "#6f9e52", "folha", cor2="#7caf5c", escala=6))
    random.seed(21)
    x = 12.4
    while x < 32.0:
        from base import esfera as _esf
        _esf("laje_frente_tufo", random.uniform(0.14, 0.24), (x, COZ_Z - E - 0.05 + random.uniform(-0.05, 0.1), ALTURA + 0.22), mat("tufo_laje", "#4f8a49", "folha", escala=6), escala=(1.2, 0.7, 1.0), segs=8)
        x += random.uniform(0.35, 0.7)
    em("moveis")

def luzes():
    sc = bpy.context.scene
    w = bpy.data.worlds.new("ceu")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.55, 0.68, 0.95, 1)
    bg.inputs["Strength"].default_value = 1.5
    # late afternoon from the west, low, raking along the front (the façade warm, the wall's shadows long to the east)
    sol = bpy.data.lights.new("sol", "SUN")
    sol.energy = 6.0
    sol.color = (1.0, 0.86, 0.68)
    sol.angle = math.radians(0.5)
    o = bpy.data.objects.new("sol", sol)
    sc.collection.objects.link(o)
    d = P(0.78, 0.32, -0.55)
    d.normalize()
    o.rotation_euler = (-d).to_track_quat("Z", "Y").to_euler()
    # the hall's and the lavabo's own light
    for nome, (x, z), e, (sw, sd) in (("hall_luz", (14.5, 10.2), 90, (4.0, 6.5)), ("lavabo_luz", (18.4, 6.4), 25, (2.2, 2.2)), ("alpendre_luz", (14.5, 5.6), 20, (4.0, 1.2)), ("garagem_luz", (3.9, 3.5), 40, (6.0, 4.5))):
        a = bpy.data.lights.new(nome, "AREA")
        a.energy = e
        a.size, a.size_y = sw, sd
        a.shape = "RECTANGLE"
        a.color = (1.0, 0.93, 0.84)
        ao = bpy.data.objects.new(nome, a)
        sc.collection.objects.link(ao)
        ao.location = P(x, z, 2.6 if nome != "garagem_luz" else 2.36)
        ao.rotation_euler = (0, 0, 0)
