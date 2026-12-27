# The kitchen with the dining room (festa/_projeto, stage 4): in the main house, east of the hall, 15 × 9 m in its own
# coordinates, x 0..15 east, z 0 the front wall (the street side) to 9, the glass doors onto the veranda. The lavabo
# takes the north-west corner (3 × 3, its door on the hall); the hall comes in through the west wall's opening.
# Along the front wall the pizza buffet, then the kitchen run (the sink under the window, the cooktop under a plaster
# hood, open shelves); the fridge and the oven in a tall Klein column on the east wall, the coffee corner after it; the
# island with four stools in the middle of the kitchen; the party's cake table against the west wall under its balloon
# arch; the dining table for eight on a rug, three pendants over it.
import math, bpy
from base import P, caixa, mat, em, marca
import moveis as mv
import moveis_jogos as mj
import moveis_cozinha as mc
from moveis import peca
from sala import parede, janela, portal, portas_de_correr, ALTURA, E

W, D = 15.0, 9.0
LAV = 3.0  # the lavabo's corner

def construir():
    em("estrutura")
    caixa("piso", W, D, 0.05, (W / 2, D / 2, -0.05), mat("tabuas_piso", "#c99a68", "tabuas", cor2="#b8875a", comprido=1.6, largura=0.19))
    parede("parede_norte", "x", 0, LAV - E, W + E, -1, aberturas=[(9.1, 10.9, 1.12, 2.2)])
    parede("parede_sul", "x", D, -E, W + E, 1, aberturas=[(3.0, 14.0, 0, 2.4)])
    parede("parede_oeste", "z", 0, LAV, D, -1, aberturas=[(3.4, 5.2, 0, 2.3)])
    parede("parede_leste", "z", W, 0, D, 1)
    # the lavabo's two walls toward the kitchen (its door is on the hall)
    parede("lavabo_leste", "z", LAV, 0, LAV, -1)
    parede("lavabo_sul", "x", LAV, -E, LAV, -1)
    em("moveis")
    janela("x", 0, 9.1, 10.9, 1.12, 2.2, -1)
    portas_de_correr(3.0, 14.0, D, 2.4)
    portal("z", 0, 3.4, 5.2, 2.3, -1)

    # ---------- the kitchen: the run on the front wall, the column and the coffee corner on the east, the island
    x0 = 7.6
    peca(x0, 0.0, 0, mc.bancada, W - 0.62 - x0, 10.0 - x0, 12.7 - x0, (9.1 - x0, 10.9 - x0))
    peca(W, 0.7, -math.pi / 2, mc.coluna, 1.4)
    peca(W, 1.4, -math.pi / 2, mc.cafe, 2.4)
    ix, iz = 11.0, 2.55
    peca(ix, iz, 0, mc.ilha, 3.6, 1.2)
    for k, dx in enumerate((-1.2, -0.4, 0.4, 1.2)):
        peca(ix + dx, iz + 0.6 + 0.12, math.pi, mj.banqueta, 0.56, "sentado_falando" if k % 2 else "sentado_quieto")
    for dx in (-1.1, 0, 1.1):
        peca(ix + dx, iz, 0, mj.pendente, 1.72, 0.12, "latao")

    # ---------- the pizza buffet on the front wall, by the lavabo
    peca(5.2, 0.0, 0, mc.buffet, 3.0)
    mv.quadro("quadro_cozinha_1", 1.0, 0.56, (5.2, 0.03, 1.55), "../../../museu/girada-puramente-estetica.webp", 0.0)

    # ---------- the party's cake table against the west wall, under its balloons
    peca(0.0, 7.0, math.pi / 2, mc.mesa_bolo, 2.2)

    # ---------- the dining table for eight on a rug, pendants over it
    tx, tz = 4.7, 6.1
    peca(tx, tz, 0, mv.tapete, 2.7, 3.6, "#e3d3b0", "#2f4fb8")
    peca(tx, tz, math.pi / 2, mc.mesa_jantar, 2.4, 0.95)
    acoes = ["sentado_comendo", "sentado_falando", "sentado_pegando", "sentado_comendo", "sentado_falando", "sentado_comendo", "sentado_falando", "sentado_quieto"]
    k = 0
    for sx in (-1, 1):
        for dz in (-0.75, 0.0, 0.75):
            peca(tx + sx * 0.72, tz + dz, -sx * math.pi / 2, mj.cadeira, "mel", acoes[k], escala=mv.ESCALA)
            k += 1
    for sz in (-1, 1):
        peca(tx, tz + sz * 1.47, math.pi if sz > 0 else 0.0, mj.cadeira, "mel", acoes[k], escala=mv.ESCALA)
        k += 1
    for dz in (-0.8, 0, 0.8):
        peca(tx, tz + dz, 0, mj.pendente, 1.55, 0.17, "terracota")

    # ---------- the cooler by the glass doors, plants, a second painting on the east wall
    peca(13.9, 8.35, 0.3, mc.cooler)
    peca(0.65, 8.35, 0, mv.costela_de_adao, 1.0, 9)
    peca(14.4, 4.6, 0, mv.figueira_lira, 1.7)
    peca(2.6, 3.4, 0.4, mv.espada_sao_jorge)
    mv.quadro("quadro_cozinha_2", 0.62, 0.84, (W - 0.03, 6.3, 1.6), "../../../museu/esponja-se-consagra-campeao.webp", -math.pi / 2)

    # ---------- where people stand: between the island and the table, by the doors, by the buffet
    for i, (x, z, g, acao) in enumerate(((7.4, 5.2, 2.0, "conversar"), (8.1, 6.3, -2.6, "beber"), (9.8, 5.0, -0.6, "conversar"),
                                          (10.6, 6.0, 2.8, "beber"), (12.8, 6.9, -1.9, "conversar"), (6.8, 7.8, 0.8, "em_pe"),
                                          (2.2, 2.0, 1.2, "beber"))):
        marca(f"em_pe_{i}", (x, z, 0), g, tipo="lugar", acao=acao)

    # ---------- for the bake only: the ceiling, the veranda's floor and the lawn outside
    em("so_assar")
    caixa("teto", W + 2 * E, D + 2 * E, 0.1, (W / 2, D / 2, ALTURA), mat("teto", "#f3ece0", "liso"))
    caixa("chao_fora", 60, 60, 0.02, (W / 2, D / 2, -0.08), mat("grama", "#7fae5e", "liso"))
    caixa("varanda", W + 4, 5, 0.03, (W / 2, D + 2.5, -0.03), mat("tijolinho", "#d9a68a", "liso"))
    caixa("varanda_teto", W + 4, 5, 0.1, (W / 2, D + 2.5, ALTURA + 0.1), mat("forro_varanda", "#c99a68", "liso"))

def luzes():
    sc = bpy.context.scene
    w = bpy.data.worlds.new("ceu")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.55, 0.68, 0.95, 1)
    bg.inputs["Strength"].default_value = 1.4
    # afternoon: the sun from the north-west over the roof, in through the kitchen window; the veranda's shade
    # brings the sky's light in through the glass doors
    sol = bpy.data.lights.new("sol", "SUN")
    sol.energy = 5.5
    sol.color = (1.0, 0.88, 0.7)
    sol.angle = math.radians(0.5)
    o = bpy.data.objects.new("sol", sol)
    sc.collection.objects.link(o)
    d = P(0.45, 1.0, -0.6)  # travelling south-east and down: in through the front window
    d.normalize()
    o.rotation_euler = (-d).to_track_quat("Z", "Y").to_euler()
    a = bpy.data.lights.new("teto", "AREA")
    a.energy = 200
    a.size = 11
    a.size_y = 6
    a.shape = "RECTANGLE"
    a.color = (1.0, 0.95, 0.88)
    ao = bpy.data.objects.new("teto_luz", a)
    ao.location = P(W / 2 + 1, D / 2, ALTURA - 0.08)
    sc.collection.objects.link(ao)
    # the veranda's bright opening, as a soft panel behind the glass
    v = bpy.data.lights.new("varanda", "AREA")
    v.energy = 260
    v.size = 11
    v.size_y = 2.4
    v.shape = "RECTANGLE"
    v.color = (0.95, 0.97, 1.0)
    vo = bpy.data.objects.new("varanda_luz", v)
    vo.location = P(8.5, D + 1.2, 1.3)
    vo.rotation_euler = (math.pi / 2, 0, 0)
    sc.collection.objects.link(vo)
