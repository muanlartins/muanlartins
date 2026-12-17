# The living room (festa/_projeto: the vertical slice): 10 × 9 m in its own coordinates, x 0..10 east, z 0 the front
# wall (the street side) to 9, the glass doors onto the veranda. The TV wall of wooden slats on the front with the
# floating rack, the L of the sofa facing it on a rug, Sergio Rodrigues' Mole, the arc lamp over the round coffee
# table; the window over the sideboard with the record player; the Museu's paintings over a bench on the west wall;
# the bookcase and the passage to the hall on the east; linen curtains at the glass doors; plants in the corners.
import math, bpy
from mathutils import Vector, Euler
from base import P, caixa, cilindro, mat, em, marca, objeto, aplicar, colecao
import moveis as mv
from moveis import peca

ALTURA = 2.7
E = 0.14  # wall thickness, outward

def _juntar(nome, obs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = nome
    return o

def parede(nome, eixo, fixo, a0, a1, fora, aberturas=(), rodape=True):
    """A wall along x (eixo "x", z = fixo) or along z (eixo "z", x = fixo), from a0 to a1, its thickness to the
    `fora` side (+1/-1); `aberturas` [(b0, b1, y0, y1)] cut through it. One object, its skirting in it."""
    cal = mat("parede", "#f1e9dc", "cal", cor2="#f6efe3")
    branco = mat("rodape", "#f7f3ec", "liso")
    pecas = []
    cortes = sorted(aberturas)
    def bloco(b0, b1, y0, y1):
        c = (b0 + b1) / 2
        w = b1 - b0
        if w <= 0.001 or y1 - y0 <= 0.001:
            return
        if eixo == "x":
            pecas.append(caixa(nome, w, E, y1 - y0, (c, fixo + fora * E / 2, y0), cal))
        else:
            pecas.append(caixa(nome, E, w, y1 - y0, (fixo + fora * E / 2, c, y0), cal))
    x = a0
    for b0, b1, y0, y1 in cortes:
        bloco(x, b0, 0, ALTURA)
        bloco(b0, b1, 0, y0)
        bloco(b0, b1, y1, ALTURA)
        x = b1
    bloco(x, a1, 0, ALTURA)
    if rodape:
        def rod(b0, b1):
            if b1 - b0 < 0.01:
                return
            c, w = (b0 + b1) / 2, b1 - b0
            if eixo == "x":
                pecas.append(caixa("rodape", w, 0.018, 0.09, (c, fixo - fora * 0.009, 0), branco))
            else:
                pecas.append(caixa("rodape", 0.018, w, 0.09, (fixo - fora * 0.009, c, 0), branco))
        x = a0
        for b0, b1, y0, y1 in cortes:
            if y0 < 0.05:
                rod(x, b0)
                x = b1
        rod(x, a1)
    return _juntar(nome, pecas)

def janela(eixo, fixo, b0, b1, y0, y1, fora):
    """A window's frame in the wall's thickness, a mullion, the sill inside; the glass a part the page draws."""
    preto = mat("caixilho", "#2b2c31", "metal")
    marmore = mat("peitoril", "#ebe6dc", "cal")
    p = 0.05
    c = (b0 + b1) / 2
    w = b1 - b0
    meio = fixo + fora * E / 2
    def em_eixo(a, prof, wa, h, y, material, extra=0.0):
        if eixo == "x":
            caixa("caixilho", wa, prof, h, (a, meio + extra, y), material, bevel=0.004, segs=1)
        else:
            caixa("caixilho", prof, wa, h, (meio + extra, a, y), material, bevel=0.004, segs=1)
    em_eixo(c, 0.06, w, p, y0, preto)
    em_eixo(c, 0.06, w, p, y1 - p, preto)
    em_eixo(b0 + p / 2, 0.06, p, y1 - y0, y0, preto)
    em_eixo(b1 - p / 2, 0.06, p, y1 - y0, y0, preto)
    em_eixo(c, 0.05, p * 0.7, y1 - y0, y0, preto)
    em_eixo(c, E + 0.1, w + 0.1, 0.035, y0 - 0.035, marmore, extra=-fora * 0.05)
    _vidro(eixo, meio, c, w - 2 * p, y0 + p, y1 - p)

def _vidro(eixo, meio, c, w, y0, y1):
    em("vidros")
    if eixo == "x":
        caixa("vidro", w, 0.008, y1 - y0, (c, meio, y0), mat("vidro", "#cfe8f2", "vidro"))
    else:
        caixa("vidro", 0.008, w, y1 - y0, (meio, c, y0), mat("vidro", "#cfe8f2", "vidro"))
    em("moveis")

def portas_de_correr(x0, x1, z, altura, folhas=4):
    """Glass sliding doors in black aluminium: the outer leaves slid over the inner ones, the middle open."""
    preto = mat("caixilho", "#2b2c31", "metal")
    w = (x1 - x0) / folhas
    p = 0.045
    caixa("trilho", x1 - x0, 0.12, 0.02, ((x0 + x1) / 2, z + 0.06, 0), preto)
    caixa("trilho", x1 - x0, 0.12, 0.05, ((x0 + x1) / 2, z + 0.06, altura), preto)
    # leaves: 0 and 3 fixed at the ends, 1 slid behind 0 and 2 behind 3
    folhas_pos = [(x0, z + 0.03), (x0 + 0.06, z + 0.09), (x1 - w - 0.06, z + 0.09), (x1 - w, z + 0.03)]
    for fx, fz in folhas_pos:
        for (a, b, y0, y1) in ((fx, fx + w, 0.02, 0.02 + p), (fx, fx + w, altura - p, altura), (fx, fx + p, 0.02, altura), (fx + w - p, fx + w, 0.02, altura)):
            caixa("folha_porta", b - a, 0.04, y1 - y0, ((a + b) / 2, fz, y0), preto, bevel=0.004, segs=1)
        caixa("puxador_porta", 0.02, 0.03, 0.5, (fx + w - p - 0.03, fz - 0.03, 0.9), preto, bevel=0.005, segs=1)
        _vidro("x", fz, fx + w / 2, w - 2 * p, 0.02 + p, altura - p)

def portal(eixo, fixo, b0, b1, altura, fora):
    """A doorway's wooden lining through the wall's thickness."""
    madeira = mv.M()["mel"]
    meio = fixo + fora * E / 2
    for b in (b0, b1):
        if eixo == "z":
            caixa("portal", E + 0.04, 0.05, altura, (meio, b + (0.025 if b == b0 else -0.025), 0), madeira, bevel=0.006, segs=1)
        else:
            caixa("portal", 0.05, E + 0.04, altura, (b + (0.025 if b == b0 else -0.025), meio, 0), madeira, bevel=0.006, segs=1)
    if eixo == "z":
        caixa("portal", E + 0.04, b1 - b0, 0.05, (meio, (b0 + b1) / 2, altura - 0.05), madeira, bevel=0.006, segs=1)
    else:
        caixa("portal", b1 - b0, E + 0.04, 0.05, ((b0 + b1) / 2, meio, altura - 0.05), madeira, bevel=0.006, segs=1)

def banco(largura=2.2):
    m = mv.M()
    caixa("banco_tampo", largura, 0.4, 0.06, (0, 0, 0.38), m["mel"], bevel=0.012, segs=2)
    for sx in (-1, 1):
        caixa("banco_pe", 0.07, 0.36, 0.38, (sx * (largura / 2 - 0.2), 0, 0), m["escura"], bevel=0.01, segs=1)
    caixa("banco_trave", largura - 0.4, 0.05, 0.05, (0, 0, 0.12), m["escura"], bevel=0.008)
    # on it: a stack of magazines, a small plant
    caixa("banco_revistas", 0.3, 0.24, 0.05, (-largura / 2 + 0.3, 0, 0.44), mat("revista", "#e0a93a", "liso"), bevel=0.004, rot=0.15)
    mv.vaso_pequeno((largura / 2 - 0.25, 0, 0.44))
    return [("banco_0", -0.25, 0.05, 0.44, 0.0, {"_assento": True, "acao": "sentado_quieto"}),
            ("banco_1", 0.35, 0.05, 0.44, 0.0, {"_assento": True, "acao": "sentado_falando"})]

W, D = 9.0, 7.5

def construir():
    em("estrutura")
    caixa("piso", W, D, 0.05, (W / 2, D / 2, -0.05), mat("tabuas", "#c78c58", "tabuas", cor2="#b77a48", junta="#6e4529"))
    # walls: front (z 0, out to -z) with the window; back (z D) open for the doors; west solid; east with the passage
    parede("parede_frente", "x", 0, -E, W + E, -1, aberturas=[(6.15, 8.45, 0.95, 2.2)])
    parede("parede_fundo", "x", D, -E, W + E, 1, aberturas=[(0.7, 8.3, 0, 2.4)])
    parede("parede_oeste", "z", 0, 0, D, -1)
    parede("parede_leste", "z", W, 0, D, 1, aberturas=[(3.4, 5.2, 0, 2.2)])
    em("moveis")
    janela("x", 0, 6.15, 8.45, 0.95, 2.2, -1)
    portas_de_correr(0.7, 8.3, D, 2.4)
    portal("z", W, 3.4, 5.2, 2.2, 1)

    # ---------- the TV and its sitting
    peca(2.8, 2.8, 0, mv.tapete, 4.3, 3.2)
    peca(2.8, 0.0, 0, mv.painel_ripado, 4.4, 2.5)
    peca(2.8, 4.0, math.pi, mv.sofa, 3.2, 3, "klein", (True, True), 0.95, ("ouro_tec", "linho"), ["sentado_jogando", "sentado_jogando", "sentado_quieto"], "sofa", escala=mv.ESCALA)
    peca(2.8, 2.3, 0, mv.mesa_centro)
    peca(0.95, 2.35, math.pi / 2 + 0.3, mv.poltrona_mole, escala=0.76)
    peca(0.55, 3.5, 0, mv.mesinha_lateral)
    peca(1.05, 4.75, 2.5, mv.luminaria_arco, 2.2, 1.95)
    peca(2.8, 4.85, math.pi, mv.console, 2.3)
    # the monstera frames the TV wall's end by the window
    peca(5.5, 0.55, 0, mv.costela_de_adao, 1.05, 9)

    # ---------- the window's side: the sideboard and its records; the cane corner by the doors
    peca(7.3, 0.27, 0, mv.aparador, 2.2)
    peca(6.75, 5.55, 0, mv.tapete, 2.3, 1.9, "#d8c9a6", "#b9925c")
    peca(6.75, 5.45, 0, mv.mesinha_lateral, 0.26, 0.48)
    peca(5.95, 5.05, math.pi / 2 + 0.5, mv.poltrona_palhinha, "terracota_tec", escala=mv.ESCALA)
    peca(7.55, 5.05, -math.pi / 2 - 0.5, mv.poltrona_palhinha, "ouro_tec", escala=mv.ESCALA)
    peca(6.75, 6.2, math.pi, mv.pufe, "couro", 0.25, 0.34, "pufe")

    # ---------- east: the bookcase, the guitar by the passage; corners: plants; flip-flops at the doors
    peca(W - 0.19, 1.75, -math.pi / 2, mv.estante, 1.6, 2.1, 0.36, 5)
    peca(W - 0.28, 2.95, -math.pi / 2, mv.violao)
    peca(0.42, D - 0.42, 0.4, mv.espada_sao_jorge)
    peca(W - 0.5, D - 0.5, 0, mv.figueira_lira, 1.75)
    peca(4.2, D - 0.45, 0.2, mv.chinelos, "#2f4fb8")

    # ---------- the west wall: the Museu's paintings over the bench
    peca(0.22, 5.75, math.pi / 2, banco, 2.2, escala=mv.ESCALA)
    for nome, w, h, z, y, img in (
        ("quadro_1", 0.95, 0.56, 5.75, 1.55, "../../../museu/this-is-rocket.webp"),
        ("quadro_2", 0.5, 0.68, 4.65, 1.6, "../../../museu/esponja-se-consagra-campeao.webp"),
        ("quadro_3", 0.56, 0.38, 6.75, 1.76, "../../../museu/girada-puramente-estetica.webp"),
        ("quadro_4", 0.34, 0.34, 6.53, 1.28, "../../gatas/zosia-sentada.webp"),
        ("quadro_5", 0.34, 0.34, 6.97, 1.28, "../../gatas/lumi-sentada.webp"),
    ):
        mv.quadro(nome, w, h, (0.03, z, y), img, math.pi / 2, paspatur=0.06 if "gatas" in img else 0.0)

    # ---------- linen at the glass doors
    peca(1.05, D - 0.14, 0, mv.cortina, 0.7, 2.45, 6)
    peca(7.95, D - 0.14, 0, mv.cortina, 0.7, 2.45, 6)
    from base import tubo
    tubo("varao", [(0.3, D - 0.18, 2.5), (W - 0.3, D - 0.18, 2.5)], 0.015, mat("caixilho", "#2b2c31", "metal"))

    # ---------- where people stand (the party's open floor)
    for i, (x, z, g, acao) in enumerate(((5.6, 2.9, 1.2, "conversar"), (6.4, 3.3, -1.9, "conversar"), (4.9, 5.6, 0.5, "beber"),
                                          (5.2, 6.5, 2.6, "conversar"), (7.6, 2.6, 2.4, "beber"), (3.9, 6.2, -1.0, "conversar"),
                                          (2.6, 6.0, 2.0, "conversar"), (8.2, 4.0, -1.4, "em_pe"))):
        marca(f"em_pe_{i}", (x, z, 0), g, tipo="lugar", acao=acao)

    # ---------- for the bake only: the ceiling, the ground outside, the veranda's floor and roof, the hall
    em("so_assar")
    caixa("teto", W + 2 * E, D + 2 * E, 0.1, (W / 2, D / 2, ALTURA), mat("teto", "#f3ece0", "liso"))
    caixa("chao_fora", 60, 60, 0.02, (W / 2, D / 2, -0.08), mat("grama", "#7fae5e", "liso"))
    caixa("varanda_piso", W + 2, 5, 0.03, (W / 2, D + 2.6, -0.03), mat("varanda", "#c98466", "liso"))
    # the veranda's pergola (stage 5 builds it for real): slats across, the sun coming through them in stripes
    ripa = mat("pergolado", "#8a5a36", "liso")
    for i in range(26):
        caixa("pergolado_ripa", 0.07, 3.4, 0.16, (-0.6 + i * 0.4, D + 1.8, 2.7), ripa)
    for z in (D + 0.15, D + 3.4):
        caixa("pergolado_viga", W + 2, 0.14, 0.2, (W / 2, z, 2.62), ripa)
    caixa("hall", 4, 6, 0.1, (W + 2.2, 4.3, ALTURA), mat("teto", "#f3ece0", "liso"))
    caixa("hall_piso", 4, 6, 0.05, (W + 2.2, 4.3, -0.05), mat("hall_piso", "#d8cbb4", "liso"))
    caixa("hall_parede", 0.14, 6, ALTURA, (W + 4.2, 4.3, 0), mat("parede", "#f1e9dc", "cal"))

def luzes():
    sc = bpy.context.scene
    w = bpy.data.worlds.new("ceu")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.55, 0.68, 0.95, 1)
    bg.inputs["Strength"].default_value = 1.4
    # late afternoon: the sun low over the veranda, in through the glass doors toward the TV wall
    sol = bpy.data.lights.new("sol", "SUN")
    sol.energy = 6.5
    sol.color = (1.0, 0.86, 0.68)
    sol.angle = math.radians(0.5)
    o = bpy.data.objects.new("sol", sol)
    bpy.context.scene.collection.objects.link(o)
    d = P(0.55, -1.0, -0.64)  # direction of travel, the page's (x, z, y): from the veranda's west, ~28° up
    d.normalize()
    o.rotation_euler = (-d).to_track_quat("Z", "Y").to_euler()
    # a soft fill from the ceiling (the house's own light)
    a = bpy.data.lights.new("teto", "AREA")
    a.energy = 110
    a.size = 6
    a.size_y = 5
    a.shape = "RECTANGLE"
    a.color = (1.0, 0.95, 0.88)
    ao = bpy.data.objects.new("teto_luz", a)
    ao.location = P(W / 2, D / 2, ALTURA - 0.08)
    bpy.context.scene.collection.objects.link(ao)
