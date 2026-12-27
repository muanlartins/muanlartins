# The veranda (festa/_projeto, stage 5): the main house's back, 29 × 5 m in its own coordinates, x 0..29 east (the
# plot's x 3..32), z 0 the house's back wall (the Sala's and the kitchen's glass doors) to 5, its edge on the garden.
# Cotto tiles under an ipê pergola on six posts; over the gourmet half the pergola has glass on it. West: the hammock
# between the first two posts, Acapulco chairs round a side table, bougainvillea climbing the posts and spilling over
# the slats. Middle: the hall's pivot door. Then the churrasco's long table under straw pendants, and at the east end
# the gourmet corner: a brick wall closing it with the barbecue and its granite worktops, a bar counter facing it.
import math, bpy
from base import P, caixa, cilindro, mat, em, marca, tubo
import moveis as mv
import moveis_jogos as mj
import moveis_varanda as mva
import moveis_quintal as mq
from moveis import peca
from sala import parede, ALTURA, E

W, D = 29.0, 5.0
POSTES = (0.2, 4.4, 10.0, 16.0, 22.4, 28.75)
ZP = 4.75  # the posts' line
HP = 2.62  # under the beam

def construir():
    m = mva._m()
    em("estrutura")
    caixa("piso", W, D, 0.08, (W / 2, D / 2, -0.08), mat("cotto", "#c47a55", "tabuas", cor2="#b86e4b", junta="#e2cdb3", comprido=0.3, largura=0.3, desloca=0.0))
    caixa("piso_borda", W + 0.1, 0.12, 0.14, (W / 2, D + 0.02, -0.14), m["concreto"], bevel=0.01, segs=1)
    # the hall's back wall between the Sala and the kitchen, its pivot door; the gourmet's brick end wall
    parede("parede_hall", "x", 0, 10.0, 14.0, -1, aberturas=[(11.35, 12.65, 0, 2.4)])
    em("estrutura")
    caixa("parede_tijolo", 0.16, D, ALTURA, (W + 0.08, D / 2, 0), m["tijolo_z"])
    caixa("parede_tijolo_topo", 0.2, D + 0.04, 0.06, (W + 0.08, D / 2, ALTURA), m["concreto"])
    em("moveis")
    peca(12.0, 0.0, 0, mva.porta_pivotante, 1.3, 2.4, 1.35)

    # ---------- the pergola: posts, the beam on them, the ledger on the house, slats across; glass over the gourmet
    for x in POSTES:
        peca(x, ZP, 0, mva.coluna, HP)
    caixa("viga", W + 0.3, 0.16, 0.22, (W / 2, ZP, HP), m["ipe"], bevel=0.01, segs=1)
    caixa("viga_casa", W, 0.12, 0.18, (W / 2, 0.06, HP + 0.02), m["ipe"], bevel=0.01, segs=1)
    n = int(W / 0.42)
    for i in range(n + 1):
        x = 0.1 + i * (W - 0.2) / n
        caixa("caibro", 0.06, D + 0.35, 0.15, (x, D / 2 + 0.1, HP + 0.2), m["ipe"], bevel=0.008, segs=1)
    em("vidros")
    caixa("vidro_pergolado", W - 13.2, D + 0.3, 0.012, (13.2 + (W - 13.2) / 2, D / 2 + 0.1, HP + 0.36), mat("vidro", "#d6eef7", "vidro"))
    em("moveis")

    # ---------- west: the hammock, Acapulco chairs, bougainvillea
    peca((POSTES[0] + POSTES[1]) / 2, ZP, 0, mva.rede, POSTES[1] - POSTES[0], 1.72)
    tx, tz = 6.6, 2.2
    peca(tx, tz, 0, mv.tapete, 2.6, 2.3, "#e3d3b0", "#c46a45")
    peca(tx, tz, 0, mv.mesinha_lateral, 0.26, 0.42)
    for k, (cor, acao) in enumerate((("fibra_amarela", "sentado_falando"), ("fibra_klein", "sentado_quieto"), ("fibra_coral", "sentado_falando"))):
        a = -math.pi / 2 + k * (2 * math.pi / 3) + 0.3
        x, z = tx + math.cos(a) * 0.82, tz + math.sin(a) * 0.82
        peca(x, z, math.atan2(tx - x, tz - z), mva.acapulco, cor, acao, escala=mv.ESCALA)
    peca(8.9, 0.6, 0, mva.vaso_grande, 0.34, 0.55, "barro")
    peca(8.9, 0.6, 0, mq.palmeira, 1.9, 8, 4)
    peca(0.55, 0.5, 0.3, mv.costela_de_adao, 1.0, 9)
    for x in POSTES[:2]:
        peca(0, 0, 0, mva.buganvilia, [(x, ZP + 0.14, 0.05), (x + 0.05, ZP + 0.14, 1.2), (x - 0.04, ZP + 0.12, 2.3), (x + 0.3, ZP, HP + 0.32)], 1.0, int(x * 10))
    peca(0, 0, 0, mva.buganvilia, [(-0.1, ZP - 0.1, HP + 0.32), (2.0, ZP - 0.4, HP + 0.34), (3.6, ZP - 0.1, HP + 0.33), (5.4, ZP - 0.6, HP + 0.34), (7.4, ZP - 0.3, HP + 0.33), (9.2, ZP - 0.1, HP + 0.33)], 1.1, 7)
    peca(0, 0, 0, mva.buganvilia, [(1.0, 1.5, HP + 0.34), (2.5, 2.6, HP + 0.34), (4.0, 3.6, HP + 0.33)], 0.9, 8)

    # ---------- by the hall: a bench under the plants, the door
    peca(13.5, 0.5, 0, mv.espada_sao_jorge)
    # the banana's leaves reach 1.2 m: this far out they clear the hall's wall
    peca(10.5, 1.2, 0, mva.vaso_grande, 0.3, 0.5, "terracota")
    peca(10.5, 1.2, 0, mq.bananeira, 2.1, 6, 3)

    # ---------- the churrasco's long table under straw pendants
    cx, cz = 17.4, 2.4
    peca(cx, cz, 0, mva.mesa_comprida, 5.4, 1.0)
    acoes = ["sentado_comendo", "sentado_falando", "sentado_comendo", "sentado_quieto", "sentado_falando", "sentado_pegando",
             "sentado_falando", "sentado_comendo", "sentado_quieto", "sentado_falando", "sentado_comendo", "sentado_falando"]
    k = 0
    for s in (-1, 1):
        for i in range(6):
            x = cx - 5.4 / 2 + 0.55 + i * (5.4 - 1.1) / 5
            if (s, i) in ((1, 4), (-1, 1)):
                continue  # two empty places, a chair pulled out
            peca(x, cz + s * 0.74, math.pi if s > 0 else 0.0, mj.cadeira, "escura", acoes[k % len(acoes)], escala=mv.ESCALA)
            k += 1
    peca(cx + 1.0 * 1.3, cz + 1.05, math.pi - 0.35, mj.cadeira, "escura", escala=mv.ESCALA)
    peca(cx - 1.29, cz - 1.02, 0.4, mj.cadeira, "escura", escala=mv.ESCALA)
    for sx in (-1, 1):
        peca(cx + sx * 3.05, cz, -sx * math.pi / 2, mj.cadeira, "escura", "sentado_falando", escala=mv.ESCALA)
    for dx in (-1.8, 0.0, 1.8):
        peca(cx + dx, cz, 0, mva.luminaria_palha, 1.65, 0.26, HP)

    # ---------- the gourmet corner: the barbecue on the brick end wall, worktops either side, the bar counter
    gx = W
    peca(gx, 2.3, -math.pi / 2, mva.churrasqueira)
    peca(gx, 0.85, -math.pi / 2, mva.bancada_gourmet, 1.3, True, "filtro")
    peca(gx, 3.75, -math.pi / 2, mva.bancada_gourmet, 1.4, False, "picanha")
    peca(gx - 0.45, 4.7, 0.3, mva.engradado)
    peca(gx - 0.95, 4.6, -0.2, mc_cooler)
    peca(25.6, 2.3, -math.pi / 2, balcao, 2.6, 0.78)
    for k, z in enumerate((1.45, 2.3, 3.15)):
        peca(25.6 - 0.68, z, math.pi / 2, mj.banqueta, 0.56, "sentado_falando" if k != 1 else "sentado_quieto")

    # ---------- where people stand: by the grill, between the table and the counter, at the edge
    for i, (x, z, g, acao) in enumerate(((27.2, 1.2, 2.2, "beber"), (27.0, 3.6, 0.8, "conversar"), (23.6, 3.9, 1.8, "beber"),
                                          (23.3, 1.0, 2.5, "conversar"), (21.6, 4.2, -1.0, "beber"), (12.6, 3.3, 2.0, "conversar"),
                                          (13.3, 2.4, -1.4, "beber"), (3.4, 2.4, 1.3, "conversar"))):
        marca(f"em_pe_{i}", (x, z, 0), g, tipo="lugar", acao=acao)

    # ---------- for the bake only: the house behind, the lawn, the pool deck's edge
    em("so_assar")
    caixa("casa_fundo", W + 0.3, 0.3, ALTURA, (W / 2, -0.15, 0), mat("parede", "#f1e9dc", "cal"))
    caixa("casa_teto", W + 0.3, 9, 0.2, (W / 2, -4.5, ALTURA), mat("teto", "#f3ece0", "liso"))
    caixa("chao_fora", 80, 60, 0.02, (W / 2, D + 10, -0.1), mat("grama", "#7fae5e", "liso"))

def balcao(*a):
    mj.balcao_bar(*a)
    return []  # its leaning places would stand on the stools

def mc_cooler():
    import moveis_cozinha as mc
    return mc.cooler()

def luzes():
    sc = bpy.context.scene
    w = bpy.data.worlds.new("ceu")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.55, 0.68, 0.95, 1)
    bg.inputs["Strength"].default_value = 1.5
    # late afternoon over the garden: the sun from the back of the plot and the west, low, the pergola's slats striping
    # the floor (the Sala's own bake took it from there too)
    sol = bpy.data.lights.new("sol", "SUN")
    sol.energy = 6.0
    sol.color = (1.0, 0.86, 0.68)
    sol.angle = math.radians(0.5)
    o = bpy.data.objects.new("sol", sol)
    sc.collection.objects.link(o)
    d = P(0.62, -0.85, -0.62)  # direction of travel, the page's (x, z, y)
    d.normalize()
    o.rotation_euler = (-d).to_track_quat("Z", "Y").to_euler()
