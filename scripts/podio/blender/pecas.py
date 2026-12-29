# The podium's own pieces (arena.py puts them in place): stone turned on a lathe, mouldings, arches, cloth with folds,
# the stands, the portal, the podium. In the page's metres (festa/blender/base.py: P(x, z, y)), for people 1.6 m tall.
# What's metal goes to the collection "metais", which isn't baked: the page draws it with the arena's own reflections.
import bpy, bmesh, math, os, random
from mathutils import Vector
import base
import rapido
from base import P, caixa, cilindro, esfera, tubo, malha, mat, em, marca, pintar, objeto, aplicar

FONTE = os.path.expanduser("~/.local/share/muanlartins/podio/SG-Bold.ttf")
ARTE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "arte")

def m():
    return {
        "cal": mat("cal", "#efe2cc", "cal", escala=2.0),
        "cal2": mat("cal2", "#e2d0b2", "cal", escala=3.0),
        "pedra": mat("pedra", "#d9c4a0", "terracota", escala=9.0),
        "nicho": mat("nicho", "#2d53c4", "cal", escala=2.5),
        "klein": mat("klein", "#1f46bd", "tecido"),
        "klein_fundo": mat("klein_fundo", "#15328f", "tecido"),
        "damasco": damasco("damasco", "#1f46bd", "#2f5ad6"),
        "creme": mat("creme", "#f7eedd", "tecido"),
        "laca": mat("laca", "#fbf4e6", "cal", escala=5.0),
        "assoalho": mat("assoalho", "#c98a55", "tabuas", cor2="#ad6d3e", comprido=2.2, largura=0.22, junta="#6b3f22"),
        "madeira": mat("madeira", "#a5673a", "madeira", cor2="#95592f", escala=1.6),
        "madeira_esc": mat("madeira_esc", "#6e3f24", "madeira", cor2="#623620", escala=1.6),
        "preto": mat("preto", "#23252e", "metal"),
        "fio_ouro": mat("fio_ouro", "#eab042", "metal"),
        "lampada": mat("lampada", "#ffd9a0", "emissao", forca=5.0),
        "ouro": mat("ouro", "#ffc93c", "metal"),
        "prata": mat("prata", "#dfe5ee", "metal"),
        "bronze": mat("bronze", "#d98a4e", "metal"),
        "aco": mat("aco", "#59627a", "metal"),
    }

def damasco(nome, cor, cor2, passo=0.3):
    """Woven cloth with a lattice of lozenges a tone lighter, soft-edged, over the weave's mottle."""
    if nome in base.MATS:
        return base.MATS[nome]
    mt = mat(nome, cor, "tecido")
    nt = mt.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    antes = bsdf.inputs["Base Color"].links[0].from_socket
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    def op(o, a, b=None):
        n = nt.nodes.new("ShaderNodeMath"); n.operation = o
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: nt.links.new(v, n.inputs[i])
        return n.outputs[0]
    fx = op("PINGPONG", op("MULTIPLY", sep.outputs[0], 1 / passo), 0.5)  # 0..0.5..0 across a cell
    fy = op("PINGPONG", op("MULTIPLY", sep.outputs[1], 1 / passo), 0.5)
    soma = op("ADD", fx, fy)  # straight lines on the diagonals: real lozenges
    los = op("MULTIPLY", op("SUBTRACT", soma, 0.8), 14.0)
    lin = op("SUBTRACT", 1.0, op("MULTIPLY", op("ABSOLUTE", op("SUBTRACT", soma, 0.5)), 34.0))
    f = op("MINIMUM", op("MAXIMUM", op("MAXIMUM", los, lin), 0.0), 1.0)
    nt.links.new(base._mistura(nt, op("MULTIPLY", f, 0.75), antes, base._rgb(cor2)), bsdf.inputs["Base Color"])
    return mt

METAIS = ("ouro", "prata", "bronze", "aco")

def torno(nome, perfil, pos, material, segs=28, rot=0.0, rx=0.0, estrias=0, fundura=0.0):
    """A turned piece: `perfil` [(raio, altura)…] from the bottom up; `estrias` flutes cut `fundura` into it."""
    vs, fs = [], []
    n = segs
    for r, h in perfil:
        for i in range(n):
            a = i / n * math.tau
            k = r - (fundura * (0.5 - 0.5 * math.cos(a * estrias)) if estrias and r > fundura * 3 else 0)
            vs.append((math.cos(a) * k, math.sin(a) * k, h))
    for j in range(len(perfil) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            fs.append((a, b, b + n, a + n))
    fs.append(tuple(reversed(range(n))))
    fs.append(tuple((len(perfil) - 1) * n + i for i in range(n)))
    me = bpy.data.meshes.new(nome)
    me.from_pydata(vs, [], fs)
    me.update()
    o = objeto(nome, me)
    for p in me.polygons:
        p.use_smooth = len(p.vertices) == 4
    # sharp where the profile turns hard
    me.set_sharp_from_angle(angle=math.radians(38))
    pintar(o, material)
    base._transformar(o, pos, rot, rx)
    return o

def curvinha(r0, h0, r1, h1, n=5, concava=False):
    """The points of a quarter-round moulding between two of a profile's."""
    out = []
    for i in range(1, n + 1):
        t = i / n * math.pi / 2
        a, b = (1 - math.cos(t), math.sin(t)) if concava else (math.sin(t), 1 - math.cos(t))
        out.append((r0 + (r1 - r0) * a, h0 + (h1 - h0) * b))
    return out

def texto(nome, txt, altura, prof, pos, material, rot=0.0, rx=0.0, chanfro=0.0, alinhar="CENTER"):
    """Raised letters standing up (facing +z), `altura` tall, centred on pos (x, z, y)."""
    cu = bpy.data.curves.new(nome, "FONT")
    cu.body = txt
    cu.font = bpy.data.fonts.load(FONTE, check_existing=True)
    cu.align_x, cu.align_y = alinhar, "CENTER"
    cu.size = altura / 0.7
    cu.extrude = prof / 2
    cu.bevel_depth = chanfro
    cu.bevel_resolution = 2
    cu.resolution_u = 8
    tmp = bpy.data.objects.new(nome + "_c", cu)
    base._ligar(tmp)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    bpy.data.objects.remove(tmp)
    # laid flat by Blender (facing +z, its up +y): stood up facing the page's +z (Blender's -y), centred by its box
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]
    cx = (min(xs) + max(xs)) / 2 if alinhar == "CENTER" else 0
    cy = (min(ys) + max(ys)) / 2
    for v in me.vertices:
        v.co = Vector((v.co.x - cx, -v.co.z, v.co.y - cy))
    o = objeto(nome, me)
    me.set_sharp_from_angle(angle=math.radians(35))
    pintar(o, material)
    base._transformar(o, pos, rot, rx)
    return o

def imagem(nome, arquivo):
    """A material painted by a picture (scripts/podio/arte), on the object's own UV map "uv"."""
    if nome in base.MATS:
        return base.MATS[nome]
    mt = bpy.data.materials.new(nome)
    mt.use_nodes = True
    nt = mt.node_tree
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(os.path.join(ARTE, arquivo), check_existing=True)
    uv = nt.nodes.new("ShaderNodeUVMap")
    uv.uv_map = "uv"
    nt.links.new(uv.outputs["UV"], t.inputs["Vector"])
    b = nt.nodes["Principled BSDF"]
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.9
    base.MATS[nome] = mt
    return mt

def pano(nome, fn, nu, nv, pos, material, rot=0.0, espessura=0.012):
    """Cloth: fn(u, v) → (x, z, y) in its own frame, u along it and v from the top down, both 0..1."""
    vs = [tuple(P(*fn(i / nu, j / nv))) for j in range(nv + 1) for i in range(nu + 1)]
    fs = [(j * (nu + 1) + i, (j + 1) * (nu + 1) + i, (j + 1) * (nu + 1) + i + 1, j * (nu + 1) + i + 1) for j in range(nv) for i in range(nu)]
    me = bpy.data.meshes.new(nome)
    me.from_pydata(vs, [], fs)
    uv = me.uv_layers.new(name="uv")
    for p in me.polygons:
        for li in p.loop_indices:
            k = me.loops[li].vertex_index
            uv.data[li].uv = ((k % (nu + 1)) / nu, 1 - (k // (nu + 1)) / nv)
    me.update()
    o = objeto(nome, me)
    if espessura:
        rapido.engrossar(o, espessura)
    for p in o.data.polygons:
        p.use_smooth = True
    pintar(o, material)
    base._transformar(o, pos, rot)
    return o

def dobra(u, n, fase=0.0):
    """A fold's depth along a cloth: round ridges, tight valleys, no two alike."""
    a = u * n * math.tau + fase
    return 0.62 * math.sin(a) + 0.24 * math.sin(a * 2.03 + 1.1 + fase) + 0.16 * math.sin(a * 0.47 + fase * 2)

def arco_pontos(larg, alto, n=18):
    """An arched outline (x, y) from the left foot over the top to the right foot: `alto` at the crown."""
    r = larg / 2
    pts = [(-r, 0)]
    pts += [(-math.cos(i / n * math.pi) * r, alto - r + math.sin(i / n * math.pi) * r) for i in range(n + 1)]
    return pts + [(r, 0)]

def moldura_arco(nome, larg, alto, esp, prof, pos, material, rot=0.0):
    """An archivolt: a stepped moulding following the arch, standing on pos, its back on the wall."""
    pts = arco_pontos(larg, alto)
    # the section, across (outwards) × depth
    sec = [(0, 0), (0, prof * 0.55), (esp * 0.18, prof * 0.72), (esp * 0.42, prof * 0.72), (esp * 0.5, prof), (esp * 0.86, prof), (esp, prof * 0.8), (esp, 0)]
    vs, fs = [], []
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        if i in (0, n - 1):
            nx, ny = (-1 if i == 0 else 1), 0
        else:
            ang = math.atan2(y - (alto - larg / 2), x)
            nx, ny = (math.cos(ang), math.sin(ang)) if y >= alto - larg / 2 - 1e-6 else ((-1 if x < 0 else 1), 0)
        for a, d in sec:
            vs.append((x + nx * a, d, y + ny * a))
    k = len(sec)
    for i in range(n - 1):
        for j in range(k - 1):
            a = i * k + j
            fs.append((a, a + k, a + k + 1, a + 1))  # facing out: the other way round it baked as the inside, grey
    o = malha(nome, vs, fs, material, liso=True)
    o.data.set_sharp_from_angle(angle=math.radians(30))
    base._transformar(o, pos, rot)
    return o

def prisma_arco(nome, larg, alto, prof, pos, rot=0.0):
    """The solid under an arch (a boolean's cutter): from z = -prof to 0.1 in front."""
    pts = arco_pontos(larg, alto)
    n = len(pts)
    vs = [(x, -prof, y) for x, y in pts] + [(x, 0.1, y) for x, y in pts]
    fs = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    o = malha(nome, vs, fs, None, liso=False)
    base._transformar(o, pos, rot)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    return o

def cortar(alvo, cortes, material=None):
    """Cuts the pieces out of `alvo`; the cut's faces take `material` (a niche painted inside)."""
    if material and material.name not in [x.name for x in alvo.data.materials]:
        alvo.data.materials.append(material)
    for c in cortes:
        c.data.materials.clear()
        if material:
            c.data.materials.append(material)
        b = alvo.modifiers.new("corte", "BOOLEAN")
        b.operation, b.object, b.solver = "DIFFERENCE", c, "EXACT"
        b.material_mode = "TRANSFER"
    aplicar(alvo)
    for c in cortes:
        bpy.data.objects.remove(c)
    return alvo

def pilastra(x, z, h, rot=0.0, w=0.46):
    """A fluted pilaster against a wall: plinth, base, shaft with its flutes, capital."""
    g = m()
    s, c = math.sin(rot), math.cos(rot)
    at = lambda lx, lz, y: (x + lx * c + lz * s, z - lx * s + lz * c, y)
    caixa("pilastra", w + 0.16, 0.3, 0.5, at(0, 0.13, 0), g["pedra"], bevel=0.02, rot=rot)
    caixa("pilastra", w + 0.1, 0.26, 0.09, at(0, 0.13, 0.5), g["cal2"], bevel=0.03, rot=rot)
    caixa("pilastra", w, 0.18, h - 1.05, at(0, 0.09, 0.59), g["cal"], bevel=0.012, segs=2, rot=rot)
    for i in range(4):
        lx = (i - 1.5) * w * 0.225
        cilindro("canelura", 0.035, h - 1.3, at(lx, 0.178, 0.7), g["cal2"], verts=12, rot=rot)
    for dy, dw, dd, hh in ((h - 0.46, 0.05, 0.22, 0.07), (h - 0.39, 0.12, 0.27, 0.14), (h - 0.25, 0.2, 0.31, 0.08)):
        caixa("capitel", w + dw, dd, hh, at(0, dd / 2, dy), g["cal2"], bevel=0.02, rot=rot)

def cornija(x0, x1, z, y, rot=0.0, comp=None):
    """A cornice along x (or, turned, along a side wall): three steps out and its dentils."""
    g = m()
    L = comp or abs(x1 - x0)
    cx = (x0 + x1) / 2
    s, c = math.sin(rot), math.cos(rot)
    at = lambda lx, lz, yy: (cx + lx * c + lz * s, z - lx * s + lz * c, yy)
    for dy, d, h, k in ((0, 0.2, 0.12, "cal2"), (0.24, 0.42, 0.1, "cal"), (0.34, 0.5, 0.09, "cal2")):
        caixa("cornija", L, d, h, at(0, d / 2 - 0.05, y + dy), g[k], bevel=0.025, rot=rot)
    caixa("cornija", L, 0.22, 0.14, at(0, 0.07, y + 0.11), g["cal"], rot=rot)
    n = int(L / 0.3)
    for i in range(n):
        caixa("dentilo", 0.14, 0.13, 0.11, at((i - (n - 1) / 2) * 0.3, 0.24, y + 0.12), g["cal2"], bevel=0.008, segs=1, rot=rot)

def coluna(x, z, h, r=0.17):
    """A round column: square plinth, torus base, a swelling fluted shaft, a moulded capital."""
    g = m()
    caixa("coluna_plinto", r * 3, r * 3, 0.16, (x, z, 0), g["pedra"], bevel=0.015)
    pe = [(r * 1.42, 0.16), (r * 1.5, 0.19), (r * 1.5, 0.23), (r * 1.38, 0.26), (r * 1.2, 0.28), (r * 1.2, 0.3), (r * 1.28, 0.33), (r * 1.1, 0.37)]
    torno("coluna_base", pe, (x, z, 0), g["cal2"], 36)
    fuste = [(r * (1.0 + 0.05 * math.sin(t * math.pi) - 0.14 * t), 0.36 + (h - 0.72) * t) for t in [i / 10 for i in range(11)]]
    torno("coluna_fuste", fuste, (x, z, 0), g["cal"], 80, estrias=16, fundura=0.018)
    y = h - 0.36
    cap = [(r * 0.88, y), (r * 1.02, y + 0.02), (r * 1.02, y + 0.05), (r * 0.92, y + 0.07), (r * 0.92, y + 0.13)] + curvinha(r * 0.95, y + 0.13, r * 1.45, y + 0.24)
    torno("coluna_capitel", cap, (x, z, 0), g["cal2"], 36)
    caixa("coluna_abaco", r * 3.1, r * 3.1, 0.1, (x, z, h - 0.12), g["cal"], bevel=0.02)

def balaustrada(x0, x1, z, y, rot=0.0):
    g = m()
    L, cx = x1 - x0, (x0 + x1) / 2
    s, c = math.sin(rot), math.cos(rot)
    at = lambda lx, yy: (cx + lx * c, z - lx * s, yy)
    caixa("parapeito", L, 0.26, 0.08, at(0, y), g["cal2"], bevel=0.02, rot=rot)
    caixa("parapeito", L, 0.28, 0.09, at(0, y + 0.5), g["cal2"], bevel=0.025, rot=rot)
    perfil = [(0.05, 0.08), (0.05, 0.11), (0.032, 0.13), (0.06, 0.2), (0.066, 0.25), (0.05, 0.31), (0.028, 0.4), (0.045, 0.44), (0.045, 0.5)]
    n = int(L / 0.3)
    for i in range(n):
        torno("balaustre", perfil, at((i - (n - 1) / 2) * 0.3, y), g["cal"], 12)

def urna(x, z, y=0.0, k=1.0, flores=True, semente=1):
    """A stone urn on its foot, overflowing with flowers."""
    import moveis_frente as mf
    g = m()
    p = [(0.17, 0), (0.17, 0.05), (0.1, 0.08), (0.07, 0.14), (0.1, 0.2), (0.2, 0.28), (0.25, 0.4), (0.24, 0.5), (0.2, 0.55), (0.27, 0.6), (0.27, 0.64), (0.22, 0.65)]
    torno("urna", [(r * k, h * k) for r, h in p], (x, z, y), g["pedra"], 32, estrias=0)
    if flores:
        buque(x, z, y + 0.62 * k, 0.36 * k, semente)

def buque(x, z, y, r, semente=1):
    """A full bouquet: broad leaves out of the rim, a dome of cupped flowers in cream, gold and blue, each with its
    petals and heart."""
    g = m()
    rnd = random.Random(semente)
    folha = mat("folha_buque", "#3f7f4c", "folha", cor2="#5b9c55")
    cores = [mat("petala_creme", "#fff1d8", "liso"), mat("petala_ouro", "#ffc861", "liso"), mat("petala_azul", "#5f86f2", "liso")]
    miolo = mat("miolo", "#c9791f", "liso")
    esfera("buque_corpo", r * 0.86, (x, z, y + r * 0.3), folha, escala=(1, 0.8, 1), segs=16)
    vs, fs = [], []
    for i in range(26):
        a = i / 26 * math.tau + rnd.uniform(-0.1, 0.1)
        c, el = r * rnd.uniform(1.15, 1.5), rnd.uniform(-0.25, 0.75)
        d = Vector((math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el)))
        l = Vector((-math.sin(a), math.cos(a), 0)) * r * 0.17
        o0 = Vector((x, z, y + r * 0.2))
        b = len(vs)
        for t, w in ((0.45, 0.4), (0.7, 1.0), (0.9, 0.7), (1.05, 0.02)):
            q = o0 + d * c * t - Vector((0, 0, (t - 0.5) ** 2 * r * 0.8))
            vs += [tuple(q - l * w), tuple(q + Vector((0, 0, r * 0.03 * w))), tuple(q + l * w)]
        for k in range(3):
            for q in (0, 1):
                fs.append((b + k * 3 + q, b + k * 3 + 3 + q, b + k * 3 + 4 + q, b + k * 3 + 1 + q))
    malha("buque_folhas", vs, fs, folha, espessura=0.0)
    lotes = [([], []) for _ in cores]
    n = 34
    for i in range(n):
        # spread evenly over the dome (a golden spiral)
        h = 1 - (i + 0.5) / n * 0.92
        a = i * 2.39996 + rnd.uniform(-0.15, 0.15)
        s_ = math.sqrt(1 - h * h)
        nrm = Vector((math.cos(a) * s_, math.sin(a) * s_, h))
        c = Vector((x, z, y + r * 0.3)) + Vector((nrm.x, nrm.y, nrm.z * 0.86)) * r * rnd.uniform(0.92, 1.04)
        u = nrm.cross(Vector((0, 0, 1)) if abs(nrm.z) < 0.9 else Vector((1, 0, 0))).normalized()
        w = nrm.cross(u)
        rf = r * rnd.uniform(0.19, 0.27)
        V, F = lotes[rnd.choice((0, 0, 0, 1, 1, 2))]
        for camada, (np_, k, sobe) in enumerate(((6, 1.0, 0.28), (5, 0.62, 0.55))):
            for q in range(np_):
                b_ = q / np_ * math.tau + camada * 0.5
                dr = u * math.cos(b_) + w * math.sin(b_)
                ls = u * -math.sin(b_) + w * math.cos(b_)
                b = len(V)
                for t, wd, up in ((0.1, 0.12, 0.0), (0.6, 0.55, 0.35), (1.0, 0.36, 1.0)):
                    p0 = c + dr * rf * k * t + nrm * rf * sobe * up
                    V += [tuple(p0 - ls * rf * k * wd), tuple(p0 + ls * rf * k * wd)]
                for e in (0, 1):
                    F.append((b + e * 2, b + e * 2 + 1, b + e * 2 + 3, b + e * 2 + 2))
        esfera("miolo", rf * 0.2, tuple(c + nrm * rf * 0.18), miolo, segs=8)
    for (V, F), mt in zip(lotes, cores):
        if F: malha("buque_flores", V, F, mt, espessura=0.0)

def cordao(pontos):
    """Brass posts with a velvet rope hanging between them."""
    g = m()
    for x, z in pontos:
        torno("poste", [(0.15, 0), (0.15, 0.015), (0.13, 0.035), (0.04, 0.06), (0.022, 0.09), (0.022, 0.78), (0.036, 0.8), (0.036, 0.84), (0.022, 0.86), (0.045, 0.9), (0.05, 0.94), (0.03, 0.98), (0.0, 0.99)], (x, z, 0), g["ouro"], 20)
    for (x0, z0), (x1, z1) in zip(pontos, pontos[1:]):
        pts = [(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 0.8 - 0.26 * (1 - (2 * t - 1) ** 2)) for t in [i / 14 for i in range(15)]]
        tubo("corda", pts, 0.026, g["klein"], 12)

def trelica(a, b, lado=0.3, passo=0.42):
    """A lighting truss from a to b (x, z, y): four chords and the zigzag between them."""
    g = m()
    A, B = Vector(a), Vector(b)
    d = (B - A).normalized()
    u = d.cross(Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))).normalized() * lado / 2
    v = d.cross(u).normalized() * lado / 2
    cantos = [u + v, u - v, -u - v, -u + v]
    for c in cantos:
        tubo("trelica", [tuple(A + c), tuple(B + c)], 0.022, g["aco"], 8)
    n = max(2, round((B - A).length / passo))
    for k in range(4):
        c0, c1 = cantos[k], cantos[(k + 1) % 4]
        pts = [tuple(A + (B - A) * (i / n) + (c0 if i % 2 else c1)) for i in range(n + 1)]
        tubo("trelica", pts, 0.011, g["aco"], 6)

def refletor(x, z, y, gira=0.0, baixa=0.9):
    """A moving head hanging from the truss: yoke, body, lens."""
    g = m()
    caixa("ref_base", 0.24, 0.2, 0.1, (x, z, y - 0.1), g["aco"], bevel=0.02)
    for s in (-1, 1):
        caixa("ref_garfo", 0.03, 0.08, 0.3, (x + s * 0.14, z, y - 0.38), g["aco"], bevel=0.01)
    torno("ref_corpo", [(0.0, -0.2), (0.07, -0.2), (0.11, -0.14), (0.12, 0.08), (0.13, 0.1), (0.13, 0.17), (0.11, 0.17), (0.1, 0.13)], (x, z, y - 0.36), g["aco"], 20, rot=gira, rx=math.pi - baixa)

def estandarte(x, z, topo, w, h, arquivo, rot=0.0, semente=0, folga=0.16):
    """A long banner on a brass rod with its finials, falling in soft folds, a swallowtail at its foot."""
    g = m()
    s, c = math.sin(rot), math.cos(rot)
    at = lambda lx, lz, y: (x + lx * c + lz * s, z - lx * s + lz * c, y)
    tubo("vara", [at(-w / 2 - 0.12, folga, topo), at(w / 2 + 0.12, folga, topo)], 0.022, g["ouro"], 10)
    for k in (-1, 1):
        esfera("ponteira", 0.05, at(k * (w / 2 + 0.14), folga, topo), g["ouro"])
    f = random.Random(semente).random() * 6
    def fn(u, v):
        d = 0.07 * (0.25 + 0.75 * v) * dobra(u, 2.4, f + v * 0.5)
        corte = 0.26 * (1 - abs(2 * u - 1)) * v  # the swallowtail
        return ((u - 0.5) * w * (1 - 0.03 * v), folga + d, topo - v * h + corte * (v > 0.0) * v ** 6)
    pano("estandarte", fn, 36, 44, (x, z, 0), imagem("arte_" + arquivo.split(".")[0], arquivo), rot)

def cortinado(x, z, topo, larg, lado):
    """A velvet drape drawn aside: full at the rail, gathered at its tie, falling open to the floor. `lado` −1/1."""
    g = m()
    amarra = 1.25
    def larguras(y):
        t = (topo - y) / (topo - amarra)
        if t <= 1:
            return 1 - 0.68 * (t * t * (3 - 2 * t))
        k = (amarra - y) / amarra
        return 0.32 + 0.24 * k ** 0.7
    def fn(u, v):
        y = topo - v * topo
        w = larg * larguras(y)
        xx = lado * (larg - w * (1 - u))  # held at the outer side
        return (xx, 0.12 + 0.1 * dobra(u, 6, 0.7) * (0.6 + 0.4 * (w / larg)), max(0.01, y))
    pano("cortina", fn, 90, 40, (x, z, 0), g["klein"], 0, 0.016)
    cx = x + lado * (larg - larg * 0.16)
    tubo("amarra", [(cx + math.cos(a) * larg * 0.19, z + 0.12 + math.sin(a) * 0.17, amarra + 0.03 * math.cos(a)) for a in [i / 20 * math.tau for i in range(21)]], 0.03, g["fio_ouro"], 10)

def festao(x0, x1, z, topo, queda, n, material, rot=0.0, cx=None):
    """Swags of cloth along a parapet: each hangs between two pins, its folds following the curve, a gold hem."""
    g = m()
    L = (x1 - x0) / n
    s, c = math.sin(rot), math.cos(rot)
    for i in range(n):
        lx = x0 + L * (i + 0.5)
        def fn(u, v, lx=lx):
            t = 2 * u - 1
            fl = queda * (1 - t * t)
            y = topo - 0.02 - (0.05 + v * fl * 0.95 + v * 0.1)
            return (lx + t * L / 2 * (1 - 0.06 * v), 0.03 + 0.035 * math.sin(v * 15) * (1 - t * t) + 0.05 * v * (1 - t * t), y)
        o = pano("festao", fn, 18, 16, (cx[0], cx[1], 0) if cx else (0, z, 0), material, rot, 0.01)
        pts = [fn(u / 18, 1.0) for u in range(19)]
        ox, oz = cx if cx else (0, z)
        tubo("franja", [(ox + p[0] * c + p[1] * s, oz - p[0] * s + p[1] * c, p[2]) for p in pts], 0.016, g["fio_ouro"], 8)

def arquibancada(cx, cz, rot, filas, por_fila, nome, passo=0.92, sobe=0.4, vao=0.86, piso0=0.25, cor="klein"):
    """A stand facing `rot`: steps clad in boards, a long bench each with its back, a parapet with swags and a brass
    rail; and its places (a mark each, where one stands). The front row's feet at (cx, cz)."""
    g = m()
    s, c = math.sin(rot), math.cos(rot)
    at = lambda lx, lz, y: (cx + lx * c + lz * s, cz - lx * s + lz * c, y)
    W = por_fila * vao + 0.5
    for k in range(filas):
        y = piso0 + k * sobe
        zc = -k * passo
        caixa("degrau_corpo", W, passo, y - 0.06, at(0, zc - 0.1, 0), g["madeira_esc"], bevel=0.012, segs=1, rot=rot)
        caixa("degrau_tampo", W + 0.04, passo + 0.05, 0.06, at(0, zc - 0.1 + 0.02, y - 0.06), g["madeira"], bevel=0.015, segs=2, rot=rot)
        # the bench behind their legs, on brackets, slats on the back
        for dz in (-0.36, -0.46):
            caixa("banco", W - 0.3, 0.085, 0.035, at(0, zc + dz, y + 0.38), g["madeira"], bevel=0.012, segs=2, rot=rot)
        for i in range(int(W / 1.4) + 1):
            lx = -W / 2 + 0.3 + i * (W - 0.6) / int(W / 1.4)
            caixa("banco_pe", 0.05, 0.2, 0.38, at(lx, zc - 0.41, y), g["preto"], bevel=0.01, segs=1, rot=rot)
        for i in range(por_fila):
            lx = (i - (por_fila - 1) / 2) * vao + (0.18 if k % 2 else -0.1)
            x, z, _ = at(lx, zc + 0.02, 0)
            marca(f"{nome}_{k}_{i}", (x, z, y), rot, tipo="plateia", bloco=nome, fila=k, giro=rot, piso=y)
    # sides
    for lado in (-1, 1):
        for k in range(filas):
            y = piso0 + k * sobe
            caixa("lateral", 0.07, passo, y + 0.62, at(lado * (W / 2 + 0.03), -k * passo - 0.1, 0), g["cal"], bevel=0.02, segs=2, rot=rot)
            caixa("lateral_topo", 0.13, passo + 0.02, 0.06, at(lado * (W / 2 + 0.03), -k * passo - 0.1, y + 0.62), g["madeira"], bevel=0.02, segs=2, rot=rot)
    # the parapet: panel, cap, swags, rail
    zf = passo / 2 - 0.02
    alto = piso0 + 0.52
    caixa("parapeito_painel", W + 0.14, 0.07, alto, at(0, zf, 0), g["cal"], bevel=0.015, segs=2, rot=rot)
    caixa("parapeito_rodape", W + 0.18, 0.12, 0.14, at(0, zf, 0), g["cal2"], bevel=0.02, segs=2, rot=rot)
    caixa("parapeito_tampo", W + 0.2, 0.17, 0.06, at(0, zf, alto), g["madeira"], bevel=0.02, segs=2, rot=rot)
    n = max(2, round(W / 1.25))
    festao(-W / 2, W / 2, 0, alto - 0.02, 0.34, n, g[cor], rot, (at(0, zf + 0.04, 0)[0], at(0, zf + 0.04, 0)[1]))
    for i in range(n + 1):
        lx = -W / 2 + W * i / n
        x, z, _ = at(lx, zf + 0.08, 0)
        esfera("roseta", 0.055, (x, z, alto - 0.05), g["ouro"], escala=(1, 1, 1), segs=14)
        if i % 2 == 0:
            tubo("corrimao_pe", [at(lx, zf, alto + 0.05), at(lx, zf, alto + 0.24)], 0.014, g["ouro"], 8)
    tubo("corrimao", [at(-W / 2, zf, alto + 0.24), at(W / 2, zf, alto + 0.24)], 0.024, g["ouro"], 12)

def taca(x, z, y, k=1.0, material="ouro"):
    """A big cup with its two handles, on a dark base."""
    g = m()
    torno("taca_base", [(0.13 * k, 0), (0.13 * k, 0.07 * k), (0.11 * k, 0.09 * k)], (x, z, y), g["madeira_esc"], 28)
    p = [(0.1, 0.09), (0.1, 0.11), (0.05, 0.14), (0.025, 0.2), (0.045, 0.25), (0.03, 0.29), (0.09, 0.34), (0.15, 0.45), (0.17, 0.6), (0.19, 0.64), (0.185, 0.65), (0.16, 0.6), (0.13, 0.45), (0.0, 0.38)]
    torno("taca", [(r * k, h * k) for r, h in p], (x, z, y), g[material], 36)
    for s in (-1, 1):
        pts = [(x + s * k * (0.15 + 0.13 * math.sin(t * math.pi)), z, y + k * (0.6 - 0.22 * t)) for t in [i / 12 for i in range(13)]]
        tubo("taca_alca", pts, 0.014 * k, g[material], 8)

def louros(cx, z, y, r, material, folhas=9, abre=2.55, prof=0.02):
    """A laurel wreath in relief: two branches of real leaves (each a pinched, ridged blade) meeting at the foot."""
    vs, fs = [], []
    for lado in (-1, 1):
        for i in range(folhas):
            for par in (-1, 1):
                a = -math.pi / 2 + lado * (0.2 + i / (folhas - 1) * abre)
                px, py = math.cos(a) * r, math.sin(a) * r
                d = a + lado * (math.pi / 2) + par * lado * 0.5  # along the branch, opening to its side
                L = r * 0.3 * (1 - 0.35 * i / folhas)
                w = L * 0.24
                ux, uy = math.cos(d), math.sin(d)
                nx, ny = -uy, ux
                b = len(vs)
                for t, ww, hh in ((0, 0.0, 0.3), (0.3, 0.9, 0.9), (0.6, 1.0, 1.0), (0.85, 0.5, 0.7), (1, 0, 0.3)):
                    qx, qy = px + ux * L * t, py + uy * L * t
                    vs += [(cx + qx + nx * w * ww, z, y + qy + ny * w * ww), (cx + qx, z + prof * hh, y + qy), (cx + qx - nx * w * ww, z, y + qy - ny * w * ww)]
                for j in range(4):
                    fs += [(b + j * 3, b + j * 3 + 3, b + j * 3 + 4, b + j * 3 + 1), (b + j * 3 + 1, b + j * 3 + 4, b + j * 3 + 5, b + j * 3 + 2)]
    o = malha("louros", vs, fs, material, liso=False)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        if f.normal.y > 0: f.normal_flip()
    bm.to_mesh(o.data); bm.free()
    for lado in (-1, 1):
        tubo("louros_ramo", [(cx + math.cos(-math.pi / 2 + lado * t) * r, z + 0.004, y + math.sin(-math.pi / 2 + lado * t) * r) for t in [0.1 + i / 16 * (abre + 0.15) for i in range(17)]], r * 0.022, material, 6)
    return o

ALTURAS = {1: 0.66, 2: 0.5, 3: 0.4}
PROF = 1.35

def bloco(d, x, w):
    """One step of the podium: a stone plinth, a cream lacquer body with its fluted corners, a gold (silver, bronze)
    moulding under the top, velvet on it; its number in relief inside the laurel, alone in the middle."""
    g = m()
    h = ALTURAS[d]
    metal = g[{1: "ouro", 2: "prata", 3: "bronze"}[d]]
    caixa(f"podio_soco", w, PROF + 0.06, 0.07, (x, 0, 0), g["pedra"], bevel=0.018)
    caixa(f"podio_corpo", w - 0.06, PROF, h - 0.12, (x, 0, 0.07), g["laca"], bevel=0.02)
    caixa(f"podio_friso", w - 0.02, PROF + 0.05, 0.035, (x, 0, h - 0.075), metal, bevel=0.014)
    caixa(f"podio_tampo", w, PROF + 0.09, 0.045, (x, 0, h - 0.045), g["laca"], bevel=0.018)
    caixa(f"podio_veludo", w - 0.16, PROF - 0.07, 0.014, (x, 0, h - 0.008), g["damasco"], bevel=0.006, segs=1)
    # the panel: a recess's frame, the field in blue
    zf = PROF / 2
    ph, pw = h - 0.17, w - 0.42
    y0 = 0.092
    caixa("podio_campo", pw, 0.012, ph, (x, zf + 0.002, y0), g["klein_fundo"])
    e = 0.02
    for (lx, yy, ww, hh) in ((0, y0 - e, pw + 2 * e, e), (0, y0 + ph, pw + 2 * e, e), (-pw / 2 - e / 2, y0, e, ph), (pw / 2 + e / 2, y0, e, ph)):
        caixa("podio_moldura", ww, 0.035, hh, (x + lx, zf + 0.006, yy), metal, bevel=0.006, segs=2)
    # fluted corners
    for s in (-1, 1):
        for i in range(4):
            cilindro("podio_canelura", 0.014, h - 0.2, (x + s * (w / 2 - 0.06 - i * 0.032), zf - 0.001, 0.1), g["cal2"], verts=10)
    # the number, two thirds of the panel, the laurel round it
    yc = y0 + ph / 2
    texto(f"podio_numero", str(d), ph * 0.66, 0.05, (x, zf + 0.03, yc), metal, chanfro=0.006)
    louros(x, zf + 0.012, yc + ph * 0.02, ph * 0.47, metal, folhas=9, abre=2.45)
    # diamonds either side, so a long step isn't bare
    if pw > 1.5:
        for s in (-1, 1):
            # a long lozenge on a line: the panel's room, dressed without crowding the number
            xm = (ph * 0.62 + pw / 2) / 2
            compr = pw / 2 - ph * 0.62 - 0.2
            caixa("podio_losango", 0.09, 0.024, 0.09, (x + s * xm, zf + 0.012, yc - 0.045), metal, bevel=0.012, segs=2, rz=math.pi / 4)
            for q in (-1, 1):
                caixa("podio_filete", compr / 2 - 0.12, 0.014, 0.012, (x + s * xm + q * (compr / 4 + 0.05), zf + 0.01, yc - 0.006), metal, bevel=0.004, segs=1)
    # the way up at the back: a tread half its height
    caixa("podio_subida", min(w - 0.3, 2.4), 0.4, h / 2, (x, -PROF / 2 - 0.22, 0), g["madeira"], bevel=0.02)
    caixa("podio_subida", min(w - 0.3, 2.4) - 0.16, 0.3, 0.012, (x, -PROF / 2 - 0.22, h / 2 - 0.002), g["klein"], bevel=0.004, segs=1)

def largura(pessoas, vao=0.95):
    return max(1.9, pessoas * vao + 0.6)

def podio(tam, n3):
    """The podium for teams of `tam`, `n3` people on the third step, on its rug (which holds its shadow). With `n3` 0 it
    has no third step: a match of two teams, the two steps centred on the rug."""
    g = m()
    w = {1: largura(tam), 2: largura(tam), 3: largura(n3) if n3 else 0}
    x2, x3 = -(w[1] + w[2]) / 2, (w[1] + w[3]) / 2
    meio = ((x2 - w[2] / 2) + (x3 + w[3] / 2)) / 2
    metade = (w[1] + w[2] + w[3]) / 2
    em("tapete")
    zc, D = 0.3, PROF + 2.5
    W = metade * 2 + 1.9
    for k, (menos, cor) in enumerate(((0, "fio_ouro"), (0.08, "klein_fundo"), (0.62, "fio_ouro"), (0.68, "creme"), (0.78, "damasco"))):
        caixa("tapete", W - menos, D - menos, 0.012 + k * 0.003, (0, zc, 0), g[cor], bevel=0.004, segs=1)
    # the border's woven lozenges, and its corners
    def fileira(comp, fixo, ao_longo):
        n = max(3, round(comp / 0.42))
        for i in range(n + 1):
            t = -comp / 2 + comp * i / n
            for lado_ in (-1, 1):
                x_, z_ = (t, zc + lado_ * fixo) if ao_longo == "x" else (lado_ * fixo, zc + t)
                caixa("tapete_losango", 0.13, 0.13, 0.017, (x_, z_, 0), g["fio_ouro" if i % 2 == 0 else "creme"], rot=math.pi / 4)
    fileira(W - 0.36, D / 2 - 0.175, "x")
    fileira(D - 0.36 - 0.8, W / 2 - 0.175, "z")
    # fringe at both ends
    for s_ in (-1, 1):
        for i in range(int(D / 0.07)):
            caixa("tapete_franja", 0.11, 0.03, 0.008, (s_ * (W / 2 + 0.045), zc - D / 2 + 0.05 + i * 0.07, 0), g["creme"])
    em("moveis")
    for d, x in ((2, x2), (1, 0), (3, x3)):
        if not w[d]: continue
        bloco(d, x - meio, w[d])
        marca(f"degrau_{d}", (x - meio, 0, ALTURAS[d]), 0, tipo="degrau", n=d, largura=w[d], altura=ALTURAS[d])
