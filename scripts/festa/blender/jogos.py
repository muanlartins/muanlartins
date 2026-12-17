# The games room (festa/_projeto, stage 3): the edícula at the back, 12 × 10 m in its own coordinates, x 0..12 east,
# z 0 the north wall (toward the house) to 10, the south (the dance floor's side). Its west wall is glass, sliding doors
# onto the pool deck, so the pool table and the foosball show from outside. The pool table under its long Klein light
# with the cue rack and the score slate on the north wall; the foosball by the window; table tennis and the card table
# to the south; the bar along the east wall on green tiles with the Σ in neon; a washroom in the north-east corner.
import math, bpy
from base import P, caixa, cilindro, mat, em, marca, tubo
import moveis as mv
import moveis_jogos as mj
from moveis import peca
from sala import parede, janela, portal, _vidro, ALTURA, E

W, D = 12.0, 10.0

def portas_de_correr_z(z0, z1, x, altura, folhas=4):
    """Glass sliding doors along z in the wall at x (the west): the outer leaves slid over the inner, the middle open."""
    preto = mat("caixilho", "#2b2c31", "metal")
    w = (z1 - z0) / folhas
    p = 0.045
    caixa("trilho", 0.12, z1 - z0, 0.02, (x - 0.06, (z0 + z1) / 2, 0), preto)
    caixa("trilho", 0.12, z1 - z0, 0.05, (x - 0.06, (z0 + z1) / 2, altura), preto)
    for fz, fx in ((z0, x - 0.03), (z0 + 0.06, x - 0.09), (z1 - w - 0.06, x - 0.09), (z1 - w, x - 0.03)):
        for (a, b, y0, y1) in ((fz, fz + w, 0.02, 0.02 + p), (fz, fz + w, altura - p, altura), (fz, fz + p, 0.02, altura), (fz + w - p, fz + w, 0.02, altura)):
            caixa("folha_porta", 0.04, b - a, y1 - y0, (fx, (a + b) / 2, y0), preto, bevel=0.004, segs=1)
        caixa("puxador_porta", 0.03, 0.02, 0.5, (fx + 0.03, fz + w - p - 0.03, 0.9), preto, bevel=0.005, segs=1)
        _vidro("z", fx, fz + w / 2, w - 2 * p, 0.02 + p, altura - p)

def construir():
    em("estrutura")
    caixa("piso", W, D, 0.05, (W / 2, D / 2, -0.05), mat("cimento", "#d8ccb6", "cal", escala=2.2))
    parede("parede_norte", "x", 0, -E, W + E, -1, aberturas=[(6.4, 8.8, 0.95, 2.2)])
    parede("parede_sul", "x", D, -E, W + E, 1, aberturas=[(1.2, 4.4, 0.95, 2.2), (5.3, 6.3, 0, 2.15)])
    parede("parede_oeste", "z", 0, 0, D, -1, aberturas=[(1.5, 8.5, 0, 2.4)])
    parede("parede_leste", "z", W, 0, D, 1)
    # the washroom's two walls, in the north-east corner, its door facing west
    parede("banho_oeste", "z", 9.0, 0, 3.0, 1, aberturas=[(1.8, 2.6, 0, 2.1)])
    parede("banho_sul", "x", 3.0, 9.0, W, -1)
    em("moveis")
    janela("x", 0, 6.4, 8.8, 0.95, 2.2, -1)
    janela("x", D, 1.2, 4.4, 0.95, 2.2, 1)
    portas_de_correr_z(1.5, 8.5, 0, 2.4)
    portal("x", D, 5.3, 6.3, 2.15, 1)
    portal("z", 9.0, 1.8, 2.6, 2.1, 1)
    m = mj._m()

    # ---------- the pool table, its light, the cue rack and the slate on the north wall
    peca(4.0, 2.8, 0, mv.tapete, 3.9, 3.0, "#d9cdb8", "#2f4fb8")
    peca(4.0, 2.8, 0, mj.mesa_sinuca)
    peca(4.0, 2.8, 0, mj.luminaria_sinuca)
    peca(2.0, 0.0, 0, mj.taqueira)
    peca(5.7, 0.0, 0, mj.placar)

    # ---------- the foosball under the north window
    peca(7.6, 1.95, 0, mj.pebolim)

    # ---------- table tennis, the card table, a leather sofa to watch from under the south window
    peca(3.6, 6.9, 0, mj.mesa_pingpong)
    cx, cz = 7.4, 7.3
    peca(cx, cz, 0, mv.tapete, 2.6, 2.6, "#e3d3b0", "#8a5a36")
    peca(cx, cz, 0, mj.mesa_cartas)
    peca(cx, cz, 0, mj.pendente, 1.8, 0.2, "terracota")
    for k in range(4):
        a = k * math.pi / 2 + 0.25
        x, z = cx + math.cos(a) * 0.78, cz + math.sin(a) * 0.78
        g = math.atan2(-math.cos(a), -math.sin(a))
        peca(x, z, g, mj.cadeira, escala=mv.ESCALA)
    peca(1.65, D - 0.5, math.pi, mv.sofa, 1.9, 2, "couro", (True, True), 0.9, ("ouro_tec", "linho"), ["sentado_falando", "sentado_quieto"], "sofa_jogos", False, escala=mv.ESCALA)

    # ---------- the bar on the east wall: green tiles, the back bar and the Σ, the counter, stools, globes
    caixa("azulejo", 0.012, 5.6, ALTURA, (W - 0.006, 6.5, 0), m["azulejo"])
    peca(W, 6.5, -math.pi / 2, mj.estante_bar, 3.6)
    peca(W, 6.5, -math.pi / 2, mj.neon_sigma, 0.72, "neon_ouro", 2.3)
    peca(10.75, 6.6, -math.pi / 2, mj.balcao_bar, 4.6)
    for z in (5.55, 7.6):
        peca(10.15, z, 0, mj.banqueta)
    for z in (4.95, 8.25):
        peca(10.75, z, 0, mj.pendente, 1.85, 0.12, "latao")

    # ---------- the washroom's things, plants, a painting on the washroom's wall
    peca(9.75, 0.0, 0, mj.banheiro_pecas)
    peca(0.6, 0.65, 0, mv.costela_de_adao, 1.05, 9)
    peca(9.5, D - 0.5, 0, mv.figueira_lira, 1.7)
    peca(8.65, 3.45, 0.3, mv.espada_sao_jorge)
    mv.quadro("quadro_jogos_1", 0.8, 0.48, (9.0 - 0.03, 0.95, 1.55), "../../../museu/this-is-rocket.webp", -math.pi / 2)

    # ---------- where people stand: watching the pool table, at the glass, mid-room, at the bar's end
    for i, (x, z, g, acao) in enumerate(((1.9, 4.7, 2.4, "conversar"), (6.2, 4.4, -2.5, "beber"), (1.2, 5.6, 1.6, "conversar"),
                                          (6.3, 5.4, -1.2, "conversar"), (8.9, 4.3, -2.0, "beber"), (5.6, 8.9, 2.8, "em_pe"))):
        marca(f"em_pe_{i}", (x, z, 0), g, tipo="lugar", acao=acao)

    # ---------- for the bake only: the ceiling, the lawn, the pool deck to the west, the sky
    em("so_assar")
    caixa("teto", W + 2 * E, D + 2 * E, 0.1, (W / 2, D / 2, ALTURA), mat("teto", "#f3ece0", "liso"))
    caixa("chao_fora", 60, 60, 0.02, (W / 2, D / 2, -0.08), mat("grama", "#7fae5e", "liso"))
    caixa("deck", 4, D + 2, 0.03, (-2.0, D / 2, -0.03), mat("deck", "#ddb68d", "liso"))

def luzes():
    sc = bpy.context.scene
    w = bpy.data.worlds.new("ceu")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.55, 0.68, 0.95, 1)
    bg.inputs["Strength"].default_value = 1.4
    # late afternoon: the sun low over the pool, in through the glass doors toward the bar
    sol = bpy.data.lights.new("sol", "SUN")
    sol.energy = 6.5
    sol.color = (1.0, 0.86, 0.68)
    sol.angle = math.radians(0.5)
    o = bpy.data.objects.new("sol", sol)
    sc.collection.objects.link(o)
    d = P(1.0, 0.3, -0.55)  # direction of travel, the page's (x, z, y): from the west, ~27° up
    d.normalize()
    o.rotation_euler = (-d).to_track_quat("Z", "Y").to_euler()
    a = bpy.data.lights.new("teto", "AREA")
    a.energy = 160
    a.size = 8
    a.size_y = 6
    a.shape = "RECTANGLE"
    a.color = (1.0, 0.95, 0.88)
    ao = bpy.data.objects.new("teto_luz", a)
    ao.location = P(W / 2, D / 2, ALTURA - 0.08)
    sc.collection.objects.link(ao)
