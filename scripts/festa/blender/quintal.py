# The back garden (festa/_projeto, stage 5): the plot behind the veranda, 36 × 23 m in its own coordinates, x 0..36
# (the plot's), z 0 the veranda's edge (the plot's 19) to 23, the back wall. The pool, 14 × 7 with rounded corners
# and its prainha (a shallow beach at the west end, loungers standing in it), aqua tiles with the channel's Σ in Klein
# on the deep end's floor, a stone coping, the ipê deck round it up to the games room's glass (the edícula, its own
# room, x 23..35, z 2..12), loungers and parasols, the inflatables, the shower. To the south the dance floor under a
# pergola of strings of bulbs with the DJ against the back wall; the old mango tree in the east corner with its round
# bench and its swing; walls of plaster behind clipped hedges, banana plants and palms.
import math, bpy, bmesh
from mathutils import Vector
from base import P, caixa, cilindro, mat, em, marca, tubo, malha, almofada, contorno_plano
import moveis as mv
import moveis_varanda as mva
import moveis_quintal as mq
from moveis import peca

W, D = 36.0, 23.0
PISCINA = (6.0, 3.0, 20.0, 10.0, 0.8)  # x0, z0, x1, z1, corner radius
AGUA = -0.12  # the water's level
BORDA = 0.35  # the coping's width
DECK = (4.5, 1.5, 23.0, 12.6)
PISTA = (5.0, 14.0, 22.0, 22.0)  # the pergola's posts
DANCA = (8.5, 15.4, 18.5, 20.4)  # the dance floor
MANGA = (30.0, 17.5)
# what's big and plain (the lawn, the deck, walls, hedges, the crown): baked at a lower density (construir.py)
RALOS = ("gramado", "deck", "patio", "muro", "sebe", "manga_copa")
RALO = 0.4

def fundo(x):
    """The pool's floor under x: the prainha's 0.32, a ramp, the deep end's 1.35."""
    if x < 9.0:
        return -0.32
    if x < 10.4:
        k = (x - 9.0) / 1.4
        return -0.32 - (1.35 - 0.32) * (k * k * (3 - 2 * k))
    return -1.35

def contorno(x0, z0, x1, z1, r, n=8, passo=0.25):
    """A rounded rectangle's outline, counter-clockwise seen from above (the page's x, z), n points per corner and
    the straight sides cut every `passo` (the pool's wall follows its floor's slope)."""
    cantos = []
    for cx, cz, a0 in ((x1 - r, z0 + r, -math.pi / 2), (x1 - r, z1 - r, 0.0), (x0 + r, z1 - r, math.pi / 2), (x0 + r, z0 + r, math.pi)):
        cantos.append([(cx + math.cos(a0 + (math.pi / 2) * i / n) * r, cz + math.sin(a0 + (math.pi / 2) * i / n) * r) for i in range(n + 1)])
    pts = []
    for k, c in enumerate(cantos):
        pts += c
        a, b = c[-1], cantos[(k + 1) % 4][0]
        m = int(math.dist(a, b) / passo)
        pts += [(a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m) for i in range(1, m)]
    return pts

def prender(x, z, x0, z0, x1, z1, r):
    """The point brought inside the rounded rectangle (onto its edge if outside)."""
    x, z = min(max(x, x0), x1), min(max(z, z0), z1)
    for cx, cz in ((x0 + r, z0 + r), (x1 - r, z0 + r), (x0 + r, z1 - r), (x1 - r, z1 - r)):
        if (x - cx) * (1 if cx > (x0 + x1) / 2 else -1) > 0 and (z - cz) * (1 if cz > (z0 + z1) / 2 else -1) > 0:
            d = math.hypot(x - cx, z - cz)
            if d > r:
                x, z = cx + (x - cx) * r / d, cz + (z - cz) * r / d
    return x, z

def grade(nome, x0, z0, x1, z1, r, altura, material, passo=0.25):
    """A grid over the rounded rectangle, its height by altura(x): the pool's floor and its water."""
    nx, nz = int(round((x1 - x0) / passo)), int(round((z1 - z0) / passo))
    verts, faces = [], []
    for i in range(nx + 1):
        for j in range(nz + 1):
            x, z = prender(x0 + (x1 - x0) * i / nx, z0 + (z1 - z0) * j / nz, x0, z0, x1, z1, r)
            verts.append((x, z, altura(x)))
    for i in range(nx):
        for j in range(nz):
            a = i * (nz + 1) + j
            faces.append([a, a + 1, a + nz + 2, a + nz + 1])
    return malha(nome, verts, faces, material, liso=False)

def anel(nome, fora, dentro, y_cima, y_baixo, material):
    """A ring between two outlines of the same count (the coping): its top, its inner lip, its outer side."""
    n = len(fora)
    verts = [(x, z, y_cima) for x, z in fora] + [(x, z, y_cima) for x, z in dentro] + [(x, z, y_baixo) for x, z in dentro] + [(x, z, y_baixo) for x, z in fora]
    faces = []
    for i in range(n):
        j = (i + 1) % n
        faces.append([i, j, n + j, n + i])
        faces.append([n + i, n + j, 2 * n + j, 2 * n + i])
        faces.append([3 * n + i, 3 * n + j, j, i])
    o = malha(nome, verts, faces, material, liso=False)
    o.data.validate()
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(o.data)
    bm.free()
    return o

def recortar(alvo, x0, z0, x1, z1, r, y0=-2.0, y1=1.0):
    """Cuts the rounded rectangle out of `alvo` (the deck round the pool)."""
    pts = contorno(x0, z0, x1, z1, r, 10)
    n = len(pts)
    verts = [(x, z, y0) for x, z in pts] + [(x, z, y1) for x, z in pts]
    faces = [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    c = malha("cortador", verts, faces, mat("cortador", "#ff00ff", "liso"), liso=False)
    bm = bmesh.new()
    bm.from_mesh(c.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(c.data)
    bm.free()
    b = alvo.modifiers.new("corte", "BOOLEAN")
    b.operation = "DIFFERENCE"
    b.solver = "EXACT"
    b.object = c
    from base import aplicar
    aplicar(alvo)
    bpy.data.objects.remove(c)

def abaixar(dy, construir, *a, **k):
    """peca() then everything it made moved by dy (the prainha's loungers on its floor, the floats on the water)."""
    antes = set(bpy.data.objects)
    peca(*a, **k) if construir is None else construir(*a, **k)
    for o in set(bpy.data.objects) - antes:
        if o.parent is None:
            o.location.z += dy

def construir():
    m = mq._m()
    x0, z0, x1, z1, r = PISCINA
    em("estrutura")
    # ---------- the lawn, mown in stripes
    grama = caixa("gramado", W, D + 1.0, 0.04, (W / 2, (D - 1.0) / 2, -0.1), mat("gramado", "#7fae5e", "tabuas", cor2="#86b564", junta="#7fae5e", comprido=60, largura=1.4, desloca=0.0))
    # ---------- the pool: its floor and walls in aqua tiles, a Klein band under the coping, the Σ on the deep end
    pastilha = mat("pastilha", "#6cc6da", "tabuas", cor2="#5fbcd3", junta="#e6f5f7", comprido=0.06, largura=0.06, desloca=0.0)
    parede_p = mat("pastilha_parede", "#62bfd5", "cal", cor2="#70c9dc", escala=30)
    faixa = mat("pastilha_klein", "#2f4fb8", "cal", cor2="#3a5cc6", escala=40)
    grade("piscina_fundo", x0, z0, x1, z1, r, fundo, pastilha)
    pts = contorno(x0, z0, x1, z1, r, 10)
    n = len(pts)
    for nome, ya, yb, mt in (("piscina_faixa", 0.0, -0.18, faixa), ("piscina_parede", -0.18, None, parede_p)):
        verts, faces = [], []
        for x, z in pts:
            verts += [(x, z, ya), (x, z, fundo(x) - 0.02 if yb is None else yb)]
        for i in range(n):
            j = (i + 1) % n
            faces.append([2 * i, 2 * i + 1, 2 * j + 1, 2 * j])
        malha(nome, verts, faces, mt, liso=False, espessura=0.04)
    s = [(-1.0, 1.25), (1.0, 1.25), (1.0, 0.95), (-0.42, 0.95), (0.28, 0.0), (-0.42, -0.95), (1.0, -0.95), (1.0, -1.25), (-1.0, -1.25), (-1.0, -1.0), (-0.12, 0.0), (-1.0, 1.0)]
    # read from the house: the letter's top toward the back of the plot (+z, the drawing's −y in Blender)
    contorno_plano("piscina_sigma", [(-x * 1.1, -y * 1.1) for x, y in s], 0.01, (15.4, 6.5, -1.35 + 0.004), mat("sigma_pastilha", "#2b47ad", "cal", cor2="#3352bf", escala=40))
    # the coping: pale stone, its lip just over the water
    fora = contorno(x0 - BORDA, z0 - BORDA, x1 + BORDA, z1 + BORDA, r + BORDA, 10)
    anel("piscina_borda", fora, pts, 0.03, -0.06, mat("pedra_borda", "#eadbbd", "tabuas", cor2="#e2d0ad", junta="#cdb994", comprido=0.6, largura=0.35))
    em("agua")
    grade("agua_piscina", x0, z0, x1, z1, r, lambda x: AGUA, mat("agua", "#5fc4dc", "vidro"), passo=0.5)
    em("estrutura")

    # ---------- the deck round it up to the edícula's glass, cut round the coping
    deck = caixa("deck", DECK[2] - DECK[0], DECK[3] - DECK[1], 0.14, ((DECK[0] + DECK[2]) / 2, (DECK[1] + DECK[3]) / 2, -0.14), mat("deck_ipe", "#a8724a", "tabuas", cor2="#97653f", junta="#5a3a24", comprido=2.4, largura=0.14))
    recortar(grama, x0 - BORDA + 0.02, z0 - BORDA + 0.02, x1 + BORDA - 0.02, z1 + BORDA - 0.02, r + BORDA - 0.02)
    recortar(deck, x0 - BORDA + 0.02, z0 - BORDA + 0.02, x1 + BORDA - 0.02, z1 + BORDA - 0.02, r + BORDA - 0.02)
    # ---------- the dance floor's patio of stone, the floor itself in dark tiles the page lights
    caixa("patio", PISTA[2] - PISTA[0] + 1.0, PISTA[3] - PISTA[1] + 0.6, 0.1, ((PISTA[0] + PISTA[2]) / 2, (PISTA[1] + PISTA[3]) / 2 + 0.2, -0.1), mat("patio_pedra", "#ddd2bf", "tabuas", cor2="#d4c7b0", junta="#bfb29a", comprido=0.8, largura=0.5))
    caixa("pista_piso", DANCA[2] - DANCA[0], DANCA[3] - DANCA[1], 0.04, ((DANCA[0] + DANCA[2]) / 2, (DANCA[1] + DANCA[3]) / 2, 0.0), mat("pista_piso", "#2a2f44", "tabuas", cor2="#353d58", junta="#151a2b", comprido=0.5, largura=0.5, desloca=0.0), bevel=0.01, segs=1)
    marca("pista", ((DANCA[0] + DANCA[2]) / 2, (DANCA[1] + DANCA[3]) / 2, 0.042), 0.0, tipo="pista", largura=DANCA[2] - DANCA[0], fundo=DANCA[3] - DANCA[1], ladrilho=0.5)

    # ---------- the walls round the plot, their cap; clipped hedges in front
    reboco = mat("muro", "#ead9bf", "cal", cor2="#efe0c8")
    tampa = mat("muro_tampa", "#cfc6b8", "cal")
    for nome, cx, cz, w, d in (("muro_fundo", W / 2, D + 0.1, W + 0.4, 0.2), ("muro_oeste", -0.1, D / 2 - 0.5, 0.2, D + 1.0), ("muro_leste", W + 0.1, D / 2 - 0.5, 0.2, D + 1.0)):
        caixa(nome, w, d, 2.2, (cx, cz, -0.1), reboco)
        caixa(nome + "_tampa", w + 0.08, d + 0.08, 0.06, (cx, cz, 2.1), tampa, bevel=0.01, segs=1)
    sebe = mat("sebe", "#3d7a45", "folha", cor2="#4a8a4f", escala=5)
    em("moveis")
    import random
    random.seed(17)
    for x, z, w, d in ((0.45, 6.0, 0.7, 11.0), (0.45, 17.5, 0.7, 9.5), (4.5, D - 0.45, 8.0, 0.7), (26.5, D - 0.45, 18.0, 0.7), (W - 0.45, 18.2, 0.7, 9.0)):
        # a clipped hedge: a core, lumps of leaves along it and over its top
        almofada("sebe", w * 0.8, d * 0.8 if d < w else d, 0.75, (x, z, -0.08), sebe, fofura=0.4)
        comp = max(w, d)
        n = int(comp / 0.42)
        for i in range(n + 1):
            t = -comp / 2 + i * comp / n
            for camada, (y, r) in enumerate(((0.38, 0.42), (0.78, 0.33))):
                px, pz = (x + t, z + random.uniform(-0.06, 0.06)) if w > d else (x + random.uniform(-0.06, 0.06), z + t)
                if camada:
                    px += random.uniform(-0.12, 0.12) if d > w else 0
                    pz += random.uniform(-0.12, 0.12) if w > d else 0
                from base import esfera
                esfera("sebe_tufo", r * random.uniform(0.9, 1.1), (px, pz, y + random.uniform(-0.04, 0.05)), sebe, escala=(1.0, 0.8, 1.0), segs=9)
    for x, z, k, f in ((0.9, 1.2, "palmeira", 1), (0.8, 12.2, "bananeira", 2), (1.0, 21.8, "palmeira", 3), (9.6, 22.3, "bananeira", 4), (22.7, 22.3, "palmeira", 5), (35.0, 13.4, "bananeira", 6), (35.1, 22.0, "palmeira", 7), (4.1, 0.9, "bananeira", 8)):
        if k == "palmeira":
            peca(x, z, 0, mq.palmeira, 2.6, 9, f)
        else:
            peca(x, z, 0, mq.bananeira, 2.8, 8, f)

    # ---------- the pool's furniture: loungers on the deck facing the water, two standing in the prainha, parasols,
    # the inflatables on the water, the ladder, the shower
    for k, x in enumerate((10.6, 11.7, 15.6, 16.7)):
        peca(x, 11.65, math.pi, mq.espreguicadeira, ("toalha_a", "toalha_b", "toalha_c", "toalha_a")[k], escala=mv.ESCALA)
    peca(13.65, 11.6, 0, mq.guarda_sol, 1.15, 2.05, ("toalha_a", "lona"))
    for k, z in enumerate((4.35, 5.75)):
        abaixar(fundo(7.0), peca, 6.75 + 0.03, z, math.pi / 2, mq.espreguicadeira, ("toalha_b", "toalha_c")[k], escala=mv.ESCALA)
    abaixar(fundo(7.0), peca, 7.2, 7.75, 0, mq.guarda_sol, 1.05, 2.0, ("toalha_b", "lona"))
    abaixar(AGUA - 0.1, peca, 13.8, 5.4, 0.7, mq.boia_flamingo, "flamingo")
    abaixar(AGUA - 0.1, peca, 17.6, 8.2, 0.0, mq.boia_rosquinha, "rosquinha")
    peca(18.6, z0, 0, mq.escada_piscina, 3, 1.25)
    peca(21.9, 2.4, -math.pi / 2, mq.ducha)
    peca(22.3, 11.5, 0, mva.vaso_grande, 0.34, 0.55, "barro")
    peca(22.3, 11.5, 0, mq.palmeira, 1.8, 8, 9)
    # stepping stones: veranda → deck, deck → the dance floor, the deck → the mango tree
    for x, z, g in ((11.3, 0.5, 0.1), (11.8, 1.05, -0.2), (13.4, 13.05, 0.15), (13.9, 13.6, -0.1), (23.8, 12.9, 0.3), (24.8, 13.5, -0.2), (25.9, 14.2, 0.1), (27.0, 14.9, -0.3), (28.0, 15.6, 0.2)):
        peca(x, z, g, mq.pedra)

    # ---------- the dance floor's pergola: eight posts, beams, strings of bulbs crossing over the floor
    px0, pz0, px1, pz1 = PISTA
    xs = [px0 + (px1 - px0) * i / 3 for i in range(4)]
    for x in xs:
        for z in (pz0, pz1):
            peca(x, z, 0, mva.coluna, 2.9)
    for z in (pz0, pz1):
        caixa("pista_viga", px1 - px0 + 0.4, 0.16, 0.22, ((px0 + px1) / 2, z, 2.9), m["ipe"], bevel=0.01, segs=1)
    for x in xs:
        caixa("pista_travessa", 0.14, pz1 - pz0 + 0.4, 0.18, (x, (pz0 + pz1) / 2, 3.08), m["ipe"], bevel=0.01, segs=1)
    y = 2.95
    for i in range(3):
        a, b = xs[i], xs[i + 1]
        peca(0, 0, 0, mq.varal_luzes, (a, pz0, y), (b, pz1, y), 0.55, 0.45)
        peca(0, 0, 0, mq.varal_luzes, (b, pz0, y), (a, pz1, y), 0.55, 0.45)
    for z in (pz0, pz1):
        peca(0, 0, 0, mq.varal_luzes, (px0, z, y), (px1, z, y), 0.3, 0.45)
    # the DJ on the back, speakers either side
    peca(13.5, 21.3, math.pi, mq.dj)
    for x in (11.0, 16.0):
        peca(x, 21.4, math.pi + (0.25 if x < 13.5 else -0.25), mq.caixa_de_som)

    # ---------- the mango tree, its bench, its swing
    peca(MANGA[0], MANGA[1], 0, mq.mangueira)
    peca(MANGA[0] - 2.65, MANGA[1] + 0.5, math.pi, mq.balanco, 2.95)

    # ---------- where people stand: round the pool, at the dance floor's edge, under the tree
    for i, (x, z, g, acao) in enumerate(((5.6, 2.2, 1.0, "conversar"), (6.3, 1.9, -0.6, "beber"), (21.0, 5.8, -1.6, "beber"), (21.2, 8.6, -1.4, "conversar"),
                                          (19.2, 11.6, 2.6, "conversar"), (9.0, 11.4, 2.9, "beber"), (6.0, 15.0, 1.9, "conversar"), (20.6, 15.4, -2.0, "beber"),
                                          (31.8, 15.0, -2.4, "conversar"), (27.6, 20.2, 2.4, "beber"))):
        marca(f"em_pe_{i}", (x, z, 0), g, tipo="lugar", acao=acao)
    # the pool's water, for the page's swimmers: its rectangle, the prainha's end, the level
    marca("piscina", ((x0 + x1) / 2, (z0 + z1) / 2, AGUA), 0.0, tipo="piscina", x0=x0, z0=z0, x1=x1, z1=z1, raio=r, nivel=AGUA, prainha=9.0)

    # ---------- for the bake only: the edícula, the veranda's pergola and the house
    em("so_assar")
    branco = mat("parede", "#f1e9dc", "cal")
    caixa("edicula", 12.0, 10.0, 2.75, (29.0, 7.0, -0.1), branco)
    caixa("casa", 29.0, 14.0, 2.8, (17.5, -7.0, -0.1), branco)

def luzes():
    sc = bpy.context.scene
    w = bpy.data.worlds.new("ceu")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.55, 0.68, 0.95, 1)
    bg.inputs["Strength"].default_value = 1.5
    # the veranda's late afternoon: the sun low from the back of the plot and the west
    sol = bpy.data.lights.new("sol", "SUN")
    sol.energy = 6.0
    sol.color = (1.0, 0.86, 0.68)
    sol.angle = math.radians(0.5)
    o = bpy.data.objects.new("sol", sol)
    sc.collection.objects.link(o)
    d = P(0.62, -0.85, -0.62)
    d.normalize()
    o.rotation_euler = (-d).to_track_quat("Z", "Y").to_euler()
