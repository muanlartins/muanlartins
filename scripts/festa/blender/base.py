# The party house's rooms in Blender (festa.html, festa/casa/): what every room's script uses. A room is built from
# code (pieces with real measures, bevels, cushions), lit and baked in Cycles into one texture (the albedo and the light
# baked apart and graded here into the toon's look: shadows cool and lifted, the sun warm), and exported as a GLB with
# its marks: the seats and other use points (empties with `acao` and friends as extras), the parts the page moves or
# paints itself (the TV's screen, the glass, the paintings).
#
# Coordinates: the page's (three.js) metres, x east, y up, z to the back of the plot. Blender is z up, and its glTF
# export turns (x, y, z) into (x, z, -y), so a point (x, z, y) of the page is Blender's (x, -z, y): use P().
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix, Euler

def P(x, z, y=0.0):
    return Vector((x, -z, y))

# ---------------------------------------------------------------- scene
def limpar():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)

def colecao(nome):
    c = bpy.data.collections.get(nome)
    if not c:
        c = bpy.data.collections.new(nome)
        bpy.context.scene.collection.children.link(c)
    return c

ATUAL = {"col": None}
def em(nome):
    ATUAL["col"] = colecao(nome)

def _ligar(obj):
    col = ATUAL["col"] or bpy.context.scene.collection
    col.objects.link(obj)
    return obj

def objeto(nome, malha):
    return _ligar(bpy.data.objects.new(nome, malha))

def aplicar(obj):
    """Bakes the modifiers into the mesh."""
    if not obj.modifiers:
        return obj
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(obj.evaluated_get(dg))
    obj.modifiers.clear()
    velho = obj.data
    obj.data = me
    if velho.users == 0:
        bpy.data.meshes.remove(velho)
    return obj

# ---------------------------------------------------------------- materials
MATS = {}

def _no(nt, tipo, x=0, y=0):
    n = nt.nodes.new(tipo)
    n.location = (x, y)
    return n

def _sock(n, nome, tipo=None, saida=False):
    lista = n.outputs if saida else n.inputs
    for s in lista:
        if s.name == nome and (tipo is None or s.type == tipo) and s.enabled:
            return s
    for s in lista:
        if s.name == nome and (tipo is None or s.type == tipo):
            return s
    raise KeyError(nome)

def _rgb(h):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, 1.0)

def _mistura(nt, fator, a, b, x=0, y=0):
    m = _no(nt, "ShaderNodeMix", x, y)
    m.data_type = "RGBA"
    nt.links.new(fator, m.inputs[0]) if not isinstance(fator, float) else None
    if isinstance(fator, float):
        m.inputs[0].default_value = fator
    for sock, v in ((_sock(m, "A", "RGBA"), a), (_sock(m, "B", "RGBA"), b)):
        if isinstance(v, tuple):
            sock.default_value = v
        else:
            nt.links.new(v, sock)
    return _sock(m, "Result", "RGBA", saida=True)

def _coord(nt, escala=(1, 1, 1), x=-900, y=0):
    tc = _no(nt, "ShaderNodeTexCoord", x, y)
    mp = _no(nt, "ShaderNodeMapping", x + 180, y)
    mp.inputs["Scale"].default_value = escala
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    return mp.outputs["Vector"]

def mat(nome, cor, tipo="liso", **o):
    """A material by its look: liso, madeira, tabuas, ripas, tecido, couro, cal, palhinha, metal, folha, terracota,
    vidro (not baked), emissao. `cor` the main colour (hex), `cor2` the second where the look has one."""
    chave = nome
    if chave in MATS:
        return MATS[chave]
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.8
    base = _sock(bsdf, "Base Color")
    c1 = _rgb(cor)
    c2 = _rgb(o.get("cor2", cor))
    if tipo == "liso":
        base.default_value = c1
    elif tipo in ("madeira", "ripas"):
        # the grain along the piece's length (its local x unless `veio` says y/z), rings and fibres
        v = _coord(nt, (1, 1, 1))
        wave = _no(nt, "ShaderNodeTexWave", -500, 0)
        wave.wave_type = "BANDS"
        wave.bands_direction = {"x": "X", "y": "Y", "z": "Z"}[o.get("veio", "x")]
        wave.inputs["Scale"].default_value = o.get("escala", 3.0)
        wave.inputs["Distortion"].default_value = 6.0
        wave.inputs["Detail"].default_value = 3.0
        nt.links.new(v, wave.inputs["Vector"])
        ramp = _no(nt, "ShaderNodeValToRGB", -300, 0)
        ramp.color_ramp.elements[0].position = 0.35
        ramp.color_ramp.elements[0].color = c1
        ramp.color_ramp.elements[1].position = 0.9
        ramp.color_ramp.elements[1].color = c2
        nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], base)
    elif tipo == "tabuas":
        # floor boards: each a tone of its own (the brick's two colours mixed by board), the joints thin and dark
        v = _coord(nt, (1, 1, 1))
        br = _no(nt, "ShaderNodeTexBrick", -500, 0)
        # every other row slid by a third of a board (frequency 1 slides every row alike: no stagger at all)
        br.offset = o.get("desloca", 0.36)  # 0: square tiles in a grid
        br.offset_frequency = 2
        br.inputs["Scale"].default_value = 1.0
        br.inputs["Brick Width"].default_value = o.get("comprido", 1.6)
        br.inputs["Row Height"].default_value = o.get("largura", 0.19)
        br.inputs["Mortar Size"].default_value = 0.006
        br.inputs["Mortar Smooth"].default_value = 0.3
        br.inputs["Bias"].default_value = 0.0
        br.inputs["Color1"].default_value = c1
        br.inputs["Color2"].default_value = c2
        br.inputs["Mortar"].default_value = _rgb(o.get("junta", "#6b4428"))
        if o.get("parede") in ("x", "z"):
            # tiles on a wall: the brick runs in its object's XY, so the wall's own plane is swizzled into it (a wall
            # along z lies in Blender's YZ, along x in XZ): the rows horizontal, stacked up the wall
            sep = _no(nt, "ShaderNodeSeparateXYZ", -700, -150)
            com = _no(nt, "ShaderNodeCombineXYZ", -600, -150)
            nt.links.new(v, sep.inputs[0])
            nt.links.new(sep.outputs["Y" if o["parede"] == "z" else "X"], com.inputs["X"])
            nt.links.new(sep.outputs["Z"], com.inputs["Y"])
            v = com.outputs[0]
        nt.links.new(v, br.inputs["Vector"])
        # the grain over it
        wave = _no(nt, "ShaderNodeTexWave", -500, -300)
        wave.bands_direction = "X"
        wave.inputs["Scale"].default_value = 2.2
        wave.inputs["Distortion"].default_value = 7.0
        wave.inputs["Detail"].default_value = 2.0
        nt.links.new(v, wave.inputs["Vector"])
        grao = _no(nt, "ShaderNodeMath", -300, -300)
        grao.operation = "MULTIPLY_ADD"
        grao.inputs[1].default_value = 0.12
        grao.inputs[2].default_value = 0.88
        nt.links.new(wave.outputs["Fac"], grao.inputs[0])
        mult = _no(nt, "ShaderNodeMix", -100, 0)
        mult.data_type = "RGBA"
        mult.blend_type = "MULTIPLY"
        mult.inputs[0].default_value = 1.0
        nt.links.new(br.outputs["Color"], _sock(mult, "A", "RGBA"))
        comb = _no(nt, "ShaderNodeCombineColor", -200, -300)
        for i in range(3):
            nt.links.new(grao.outputs[0], comb.inputs[i])
        nt.links.new(comb.outputs[0], _sock(mult, "B", "RGBA"))
        nt.links.new(_sock(mult, "Result", "RGBA", saida=True), base)
    elif tipo in ("tecido", "couro", "cal", "terracota", "metal", "folha"):
        # a gentle mottle (fabric, plaster, leather): the colour wanders a few percent
        amp = {"tecido": 0.10, "couro": 0.16, "cal": 0.05, "terracota": 0.14, "metal": 0.04, "folha": 0.12}[tipo]
        esc = {"tecido": 60, "couro": 9, "cal": 3, "terracota": 14, "metal": 2, "folha": 6}[tipo]
        v = _coord(nt, (1, 1, 1))
        nz = _no(nt, "ShaderNodeTexNoise", -500, 0)
        nz.inputs["Scale"].default_value = o.get("escala", esc)
        nz.inputs["Detail"].default_value = 4.0
        nt.links.new(v, nz.inputs["Vector"])
        ramp = _no(nt, "ShaderNodeValToRGB", -300, 0)
        escuro = tuple(c * (1 - amp) for c in c1[:3]) + (1,)
        claro = tuple(min(1, c * (1 + amp)) for c in c1[:3]) + (1,)
        if "cor2" in o:
            claro = c2
        ramp.color_ramp.elements[0].color = escuro
        ramp.color_ramp.elements[1].color = claro
        ramp.color_ramp.elements[0].position = 0.3
        ramp.color_ramp.elements[1].position = 0.7
        nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], base)
    elif tipo == "palhinha":
        # cane weave: a fine octagon grid (two crossed waves) over the straw colour
        v = _coord(nt, (1, 1, 1))
        res = None
        for i, d in enumerate(("X", "Y")):
            w = _no(nt, "ShaderNodeTexWave", -500, -200 * i)
            w.bands_direction = d
            w.wave_profile = "SIN"
            w.inputs["Scale"].default_value = o.get("escala", 45)
            nt.links.new(v, w.inputs["Vector"])
            if res is None:
                res = w.outputs["Fac"]
            else:
                mx = _no(nt, "ShaderNodeMath", -300, -100)
                mx.operation = "MINIMUM"
                nt.links.new(res, mx.inputs[0])
                nt.links.new(w.outputs["Fac"], mx.inputs[1])
                res = mx.outputs[0]
        ramp = _no(nt, "ShaderNodeValToRGB", -150, 0)
        ramp.color_ramp.elements[0].position = 0.25
        ramp.color_ramp.elements[0].color = _rgb(o.get("fundo", "#5a3a22"))
        ramp.color_ramp.elements[1].position = 0.45
        ramp.color_ramp.elements[1].color = c1
        nt.links.new(res, ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], base)
    elif tipo == "telha":
        # clay roof tiles on any slope: across the slope (the horizontal at right angles to the face's normal) the
        # rounded caps, every `fileira` up the rows' lips; each tile a tone of its own, the troughs darker, the relief
        # a bump the light bake reads
        geo = _no(nt, "ShaderNodeNewGeometry", -1300, 0)
        def vm(op, a, b=None, x=-1100, y=0):
            n = _no(nt, "ShaderNodeVectorMath", x, y)
            n.operation = op
            nt.links.new(a, n.inputs[0]) if not isinstance(a, tuple) else setattr(n.inputs[0], "default_value", a)
            if b is not None:
                nt.links.new(b, n.inputs[1]) if not isinstance(b, tuple) else setattr(n.inputs[1], "default_value", b)
            return n
        def mm(op, a, b=None, x=-900, y=0):
            n = _no(nt, "ShaderNodeMath", x, y)
            n.operation = op
            for i, v in enumerate((a, b)):
                if v is None:
                    continue
                if isinstance(v, (int, float)):
                    n.inputs[i].default_value = v
                else:
                    nt.links.new(v, n.inputs[i])
            return n.outputs[0]
        lado = vm("NORMALIZE", vm("CROSS_PRODUCT", geo.outputs["Normal"], (0.0, 0.0, 1.0)).outputs["Vector"])
        u = vm("DOT_PRODUCT", lado.outputs["Vector"], geo.outputs["Position"]).outputs["Value"]
        sep = _no(nt, "ShaderNodeSeparateXYZ", -1100, -300)
        nt.links.new(geo.outputs["Position"], sep.inputs[0])
        passo, fileira = o.get("passo", 0.21), o.get("fileira", 0.11)
        capa = mm("ABSOLUTE", mm("SINE", mm("MULTIPLY", u, math.pi / passo)))
        r = mm("DIVIDE", sep.outputs["Z"], fileira)
        labio = mm("SUBTRACT", 1.0, mm("FRACT", r))
        h = mm("ADD", mm("MULTIPLY", capa, 0.7), mm("MULTIPLY", labio, 0.35))
        bump = _no(nt, "ShaderNodeBump", -300, -300)
        bump.inputs["Strength"].default_value = o.get("relevo", 0.9)
        bump.inputs["Distance"].default_value = 0.04
        nt.links.new(h, bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], _sock(bsdf, "Normal"))
        cel = _no(nt, "ShaderNodeCombineXYZ", -700, 200)
        nt.links.new(mm("FLOOR", mm("DIVIDE", u, passo)), cel.inputs["X"])
        nt.links.new(mm("FLOOR", r), cel.inputs["Y"])
        ruido = _no(nt, "ShaderNodeTexWhiteNoise", -500, 200)
        ruido.noise_dimensions = "3D"
        nt.links.new(cel.outputs[0], ruido.inputs["Vector"])
        ramp = _no(nt, "ShaderNodeValToRGB", -300, 200)
        ramp.color_ramp.elements[0].color = tuple(c * 0.86 for c in c1[:3]) + (1,)
        ramp.color_ramp.elements[1].color = c2
        nt.links.new(ruido.outputs["Value"], ramp.inputs["Fac"])
        sombra = _no(nt, "ShaderNodeCombineColor", -300, 0)
        f = mm("ADD", mm("MULTIPLY", capa, 0.3), 0.7)
        for i in range(3):
            nt.links.new(f, sombra.inputs[i])
        mult = _no(nt, "ShaderNodeMix", -100, 0)
        mult.data_type = "RGBA"
        mult.blend_type = "MULTIPLY"
        mult.inputs[0].default_value = 1.0
        nt.links.new(ramp.outputs["Color"], _sock(mult, "A", "RGBA"))
        nt.links.new(sombra.outputs[0], _sock(mult, "B", "RGBA"))
        nt.links.new(_sock(mult, "Result", "RGBA", saida=True), base)
    elif tipo == "pedra_portuguesa":
        # Portuguese pavement: black and white bands waving along x (Copacabana's sea), set in small stones with
        # pale joints
        v = _coord(nt, (1, 1, 1))
        sep = _no(nt, "ShaderNodeSeparateXYZ", -700, 0)
        nt.links.new(v, sep.inputs[0])
        def mm(op, a, b=None, x=-500, y=0):
            n = _no(nt, "ShaderNodeMath", x, y)
            n.operation = op
            for i, val in enumerate((a, b)):
                if val is None:
                    continue
                if isinstance(val, (int, float)):
                    n.inputs[i].default_value = val
                else:
                    nt.links.new(val, n.inputs[i])
            return n.outputs[0]
        onda = mm("MULTIPLY", mm("SINE", mm("MULTIPLY", sep.outputs["X"], math.tau / o.get("onda", 2.6))), o.get("amplitude", 0.32))
        faixa = mm("LESS_THAN", mm("FRACT", mm("DIVIDE", mm("ADD", sep.outputs["Y"], onda), o.get("periodo", 1.2))), 0.5)
        vor = _no(nt, "ShaderNodeTexVoronoi", -500, -300)
        vor.feature = "DISTANCE_TO_EDGE"
        vor.inputs["Scale"].default_value = o.get("pedras", 26.0)
        nt.links.new(v, vor.inputs["Vector"])
        junta = mm("LESS_THAN", vor.outputs["Distance"], 0.07)
        faixas = _mistura(nt, faixa, c1, c2, -300, 0)
        nt.links.new(_mistura(nt, junta, faixas, _rgb(o.get("junta", "#b9b1a4")), -150, 0), base)
    elif tipo == "emissao":
        base.default_value = c1
        _sock(bsdf, "Emission Color").default_value = c1
        _sock(bsdf, "Emission Strength").default_value = o.get("forca", 3.0)
    elif tipo == "vidro":
        base.default_value = c1
    m["tipo"] = tipo
    m["cor"] = cor
    m.diffuse_color = c1
    MATS[chave] = m
    return m

def pintar(obj, material):
    obj.data.materials.clear()
    obj.data.materials.append(material)
    return obj

# ---------------------------------------------------------------- primitives
def _transformar(obj, pos, rot=0.0, rx=0.0, rz=0.0):
    """pos = (x, z, y) of the page; rot about the vertical (radians, the page's: 0 faces +z), rx a tilt about the
    piece's own x, rz about its own forward axis."""
    obj.location = P(*pos)
    obj.rotation_euler = Euler((rx, rz, rot), "XYZ")
    return obj

def caixa(nome, w, d, h, pos, material, bevel=0.0, segs=3, rot=0.0, rx=0.0, rz=0.0, base=True, subdiv=0):
    """A box w (x) × d (z) × h (y); pos its footprint's centre at the bottom (base) or its centre."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * w, v.co.y * d, v.co.z * h + (h / 2 if base else 0)))
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    obj = objeto(nome, me)
    if bevel > 0:
        b = obj.modifiers.new("bevel", "BEVEL")
        b.width = min(bevel, min(w, d, h) * 0.49)
        b.segments = segs
        b.limit_method = "NONE"
        b.harden_normals = False
    if subdiv:
        s = obj.modifiers.new("sub", "SUBSURF")
        s.levels = subdiv
        s.render_levels = subdiv
    aplicar(obj)
    pintar(obj, material)
    _transformar(obj, pos, rot, rx, rz)
    return obj

def almofada(nome, w, d, h, pos, material, rot=0.0, rx=0.0, rz=0.0, fofura=0.35, base=True):
    """A cushion: a rounded box, puffed in the middle and pinched at the corners."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=6, use_grid_fill=True)
    for v in bm.verts:
        x, y, z = v.co.x * 2, v.co.y * 2, v.co.z * 2  # -1..1
        # puff: the faces bulge with the distance from the edges
        b = (1 - x * x) * (1 - y * y)
        v.co.z = z * (0.5 + fofura * 0.5 * b) * h + (h / 2 if base else 0)
        v.co.x = x * w / 2 * (1 - 0.04 * (1 - z * z))
        v.co.y = y * d / 2 * (1 - 0.04 * (1 - z * z))
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    obj = objeto(nome, me)
    s = obj.modifiers.new("sub", "SUBSURF")
    s.levels = 1
    aplicar(obj)
    for p in obj.data.polygons:
        p.use_smooth = True
    pintar(obj, material)
    _transformar(obj, pos, rot, rx, rz)
    return obj

def travesseiro(nome, w, h, esp, pos, material, rot=0.0, rx=0.0, rz=0.0):
    """A throw pillow standing up: square w × h, `esp` thick in the middle, thin and pinched at the corners."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=7, use_grid_fill=True)
    for v in bm.verts:
        x, y, z = v.co.x * 2, v.co.y * 2, v.co.z * 2
        cheio = (1 - x * x) * (1 - z * z)
        v.co.y = y * esp / 2 * (0.18 + 0.82 * cheio)
        # the edges pulled in a little between the corners (a stuffed square)
        v.co.x = x * w / 2 * (1 - 0.06 * (1 - z * z))
        v.co.z = z * h / 2 * (1 - 0.06 * (1 - x * x)) + h / 2
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    obj = objeto(nome, me)
    s = obj.modifiers.new("sub", "SUBSURF")
    s.levels = 1
    aplicar(obj)
    for p in obj.data.polygons:
        p.use_smooth = True
    pintar(obj, material)
    _transformar(obj, pos, rot, rx, rz)
    return obj

def cilindro(nome, r, h, pos, material, verts=24, bevel=0.0, segs=2, r2=None, rot=0.0, rx=0.0, rz=0.0, base=True):
    """A cylinder (a cone when r2, the top's radius, differs) standing on pos."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if base:
        for v in bm.verts:
            v.co.z += h / 2
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    obj = objeto(nome, me)
    if bevel > 0:
        b = obj.modifiers.new("bevel", "BEVEL")
        b.width = bevel
        b.segments = segs
        b.limit_method = "ANGLE"
        b.angle_limit = math.radians(40)
    aplicar(obj)
    for p in obj.data.polygons:
        p.use_smooth = True
    pintar(obj, material)
    _transformar(obj, pos, rot, rx, rz)
    return obj

def esfera(nome, r, pos, material, escala=(1, 1, 1), segs=16):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=max(6, segs // 2), radius=r)
    for v in bm.verts:
        v.co = Vector((v.co.x * escala[0], v.co.y * escala[2], v.co.z * escala[1]))
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    obj = objeto(nome, me)
    for p in obj.data.polygons:
        p.use_smooth = True
    pintar(obj, material)
    _transformar(obj, pos)
    return obj

def tubo(nome, pontos, raio, material, verts=10):
    """A tube along page points [(x, z, y)…] (a lamp's arc, a stem)."""
    cu = bpy.data.curves.new(nome, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = raio
    cu.bevel_resolution = max(1, verts // 4)
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    sp.points.add(len(pontos) - 1)
    for i, p in enumerate(pontos):
        sp.points[i].co = (*P(*p), 1)
    ob = bpy.data.objects.new(nome + "_c", cu)
    _ligar(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob)
    bpy.data.curves.remove(cu)
    obj = objeto(nome, me)
    for p in obj.data.polygons:
        p.use_smooth = True
    pintar(obj, material)
    return obj

def contorno_plano(nome, pontos2d, espessura, pos, material, rot=0.0, rx=0.0, rz=0.0, curvar=0.0):
    """A flat shape from its outline (a leaf), in its own x/y, extruded `espessura`; `curvar` bends it along x."""
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, 0)) for x, y in pontos2d]
    f = bm.faces.new(vs)
    bmesh.ops.triangulate(bm, faces=[f])
    if espessura > 0:
        r = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
        for v in [g for g in r["geom"] if isinstance(g, bmesh.types.BMVert)]:
            v.co.z += espessura
    if curvar:
        for v in bm.verts:
            v.co.z += -curvar * v.co.x * v.co.x
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    obj = objeto(nome, me)
    pintar(obj, material)
    _transformar(obj, pos, rot, rx, rz)
    return obj

# ---------------------------------------------------------------- marks (exported as empties with extras)
def marca(nome, pos, rot=0.0, **extras):
    e = bpy.data.objects.new(nome, None)
    e.empty_display_type = "ARROWS"
    e.empty_display_size = 0.2
    e.location = P(*pos)
    e.rotation_euler = Euler((0, 0, rot), "XYZ")
    for k, v in extras.items():
        e[k] = v
    col = colecao("marcas")
    col.objects.link(e)
    return e

def assento(nome, pos, giro, acao="sentado_quieto", chegar=0.55, **extras):
    """A seat: where the hips go (pos, the cushion's top), facing `giro` (the page's: 0 = +z), and where one stands
    before sitting down (`chegar` metres in front of it)."""
    x, z, y = pos
    marca(nome, pos, giro, tipo="assento", acao=acao, sentado=y, giro=giro,
          chegar_x=x + math.sin(giro) * chegar, chegar_z=z + math.cos(giro) * chegar, **extras)

def medir_assentos(ignorar=("so_assar", "vidros", "marcas")):
    """Each seat's real surface and backrest, by rays from its mark (never the number typed): `sentado` the surface
    under it, `encosto` how far behind it the backrest's front is at the back's height (0 with none). The page sits
    each guest's skin on the one and their back against the other (festa/sentar.js)."""
    fora = set()
    for c in ignorar:
        col = bpy.data.collections.get(c)
        if col:
            fora |= set(col.all_objects)
    escondidos = [o for o in fora if o.type == "MESH" and not o.hide_viewport]
    for o in escondidos:
        o.hide_viewport = True
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    sc = bpy.context.scene
    for m in bpy.data.collections["marcas"].objects:
        if m.get("tipo") != "assento":
            continue
        p = m.location.copy()
        ok, loc, *_ = sc.ray_cast(dg, p + Vector((0, 0, 0.6)), Vector((0, 0, -1)), distance=1.2)
        if ok:
            m["sentado"] = round(loc.z, 3)
        frente = m.matrix_world.to_quaternion() @ Vector((0, -1, 0))  # the page's +z is Blender's -y
        atras = -frente
        enc = 0.0
        for h in (0.18, 0.26, 0.34):
            o = Vector((p.x, p.y, m["sentado"] + h)) + frente * 0.05
            ok, loc, *_ = sc.ray_cast(dg, o, atras, distance=0.8)
            if ok:
                d = (Vector((loc.x, loc.y, 0)) - Vector((p.x, p.y, 0))).length
                enc = d if enc == 0 else min(enc, d)
        m["encosto"] = round(enc, 3)
        print("assento", m.name, "superficie", m["sentado"], "encosto", m["encosto"], flush=True)
    for o in escondidos:
        o.hide_viewport = False

# ---------------------------------------------------------------- bake and export
def preparar_cycles(amostras=256):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"
    pr.get_devices()
    for d in pr.devices:
        d.use = d.type == "CUDA"
    sc.cycles.device = "GPU" if any(d.use for d in pr.devices) else "CPU"
    sc.cycles.samples = amostras
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 6
    sc.cycles.diffuse_bounces = 4

def objetos_assaveis(colecoes):
    obs = []
    for nome in colecoes:
        c = bpy.data.collections.get(nome)
        if c:
            obs += [o for o in c.all_objects if o.type == "MESH"]
    return obs

def juntar_colecao(nome_col, nome):
    """Every mesh of a collection joined into one object (its materials kept): one draw for the page, one unwrap."""
    c = bpy.data.collections.get(nome_col)
    obs = [o for o in c.objects if o.type == "MESH"]
    if len(obs) < 2:
        return obs[0] if obs else None
    with bpy.context.temp_override(active_object=obs[0], selected_editable_objects=obs, selected_objects=obs):
        bpy.ops.object.join()
    obs[0].name = nome
    return obs[0]

def desdobrar(obs, margem=0.003, ralos=None):
    """One UV map ("assado") over every baked object together, islands at one texel density; `ralos` {object: k}
    gives some (a lawn, a deck: big and plain) k times the others' density, so they don't eat the texture."""
    import time
    t0 = time.time()
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        if "assado" not in o.data.uv_layers:
            o.data.uv_layers.new(name="assado")
        o.data.uv_layers.active = o.data.uv_layers["assado"]
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    # a face with no area (a zero-width blade, a collapsed peak) gets a UV island of no area, which
    # average_islands_scale blows up to infinity, and the pack then shrinks everything else to a point
    bpy.ops.mesh.dissolve_degenerate(threshold=1e-5)
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=margem, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    print("uv smart", round(time.time() - t0, 1), flush=True)
    # every island at the same texel density (smart_project scales each object to the square on its own)
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    if ralos:
        bpy.ops.object.mode_set(mode="OBJECT")
        for o, k in ralos.items():
            uv = o.data.uv_layers["assado"].data
            for l in uv:
                l.uv = (l.uv[0] * k, l.uv[1] * k)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(shape_method="CONCAVE", rotate=True, margin_method="FRACTION", margin=margem)
    print("uv pack", round(time.time() - t0, 1), flush=True)
    bpy.ops.object.mode_set(mode="OBJECT")

def assar(obs, tamanho, pasta, nome):
    """Bakes the albedo and the light into two images, then grades them into `nome`.png (the room's texture)."""
    imgs = {}
    for passe in ("cor", "luz", "brilho"):
        img = bpy.data.images.new(f"{nome}_{passe}", tamanho, tamanho, alpha=False, float_buffer=True)
        imgs[passe] = img
    mats = {m for o in obs for m in o.data.materials if m}
    # the diffuse passes, then what glows (a lamp's shade, the LED strip: the diffuse bake never records emission)
    for passe, filtro in (("cor", {"COLOR"}), ("luz", {"DIRECT", "INDIRECT"}), ("brilho", None)):
        for m in mats:
            nt = m.node_tree
            n = nt.nodes.get("alvo_assar") or nt.nodes.new("ShaderNodeTexImage")
            n.name = "alvo_assar"
            n.image = imgs[passe]
            nt.nodes.active = n
        bpy.ops.object.select_all(action="DESELECT")
        for o in obs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        if filtro:
            bpy.ops.object.bake(type="DIFFUSE", pass_filter=filtro, margin=6, use_clear=True, uv_layer="assado")
        else:
            bpy.ops.object.bake(type="EMIT", margin=6, use_clear=True, uv_layer="assado")
        print("assado", passe, flush=True)
    return imgs

def graduar(imgs, caminho, **o):
    """The toon's grade (graduar.py's tonalizar, which also runs on its own to tune it) into an sRGB PNG."""
    import numpy as np
    from graduar import tonalizar
    w, h = imgs["cor"].size
    cor = np.array(imgs["cor"].pixels[:], dtype=np.float32).reshape(h, w, 4)[..., :3]
    luz = np.array(imgs["luz"].pixels[:], dtype=np.float32).reshape(h, w, 4)[..., :3]
    brilho = np.array(imgs["brilho"].pixels[:], dtype=np.float32).reshape(h, w, 4)[..., :3] if "brilho" in imgs else None
    srgb = tonalizar(cor, luz, brilho=brilho, **o)
    out = np.concatenate([srgb, np.ones((h, w, 1), np.float32)], axis=2)
    img = bpy.data.images.new(os.path.basename(caminho), w, h, alpha=False)
    img.colorspace_settings.name = "Non-Color"  # pixels written as they are (already sRGB)
    img.pixels = out.ravel().tolist()
    img.filepath_raw = caminho
    img.file_format = "PNG"
    img.save()
    print("graduado", caminho, flush=True)
    return caminho

# what's baked per vertex instead of into the texture: thousands of tiny leaves and bracts would each be an island of
# the UV map, and the pack shrinks everything to fit them (the veranda's bougainvillea took the floor to a point)
FOLHAS = ("buganvilia", "folha_buganvilia", "buganvilia_clara", "folha_palmeira", "ipe_amarelo", "ipe_amarelo_sombra", "ipe_rosa", "ipe_rosa_sombra")

def assar_vertices(o, med):
    """The same three passes into the corners' colours of `o`, graded against the room's light `med`, then one
    material that draws them (glTF's COLOR_0: the page shows them as they are)."""
    import numpy as np
    from graduar import tonalizar
    me = o.data
    dados = {}
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    for passe, filtro in (("cor", {"COLOR"}), ("luz", {"DIRECT", "INDIRECT"}), ("brilho", None)):
        at = me.color_attributes.get(passe) or me.color_attributes.new(passe, "FLOAT_COLOR", "CORNER")
        me.color_attributes.active_color = at
        if filtro:
            bpy.ops.object.bake(type="DIFFUSE", pass_filter=filtro, target="VERTEX_COLORS")
        else:
            bpy.ops.object.bake(type="EMIT", target="VERTEX_COLORS")
        at = me.color_attributes[passe]
        a = np.zeros(len(at.data) * 4, dtype=np.float32)
        at.data.foreach_get("color", a)
        dados[passe] = a.reshape(-1, 4)[:, :3]
        print("assado por vertice", passe, flush=True)
    srgb = tonalizar(dados["cor"], dados["luz"], brilho=dados["brilho"], med=med)
    lin = np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)
    for passe in ("cor", "luz", "brilho"):
        me.color_attributes.remove(me.color_attributes[passe])
    at = me.color_attributes.new("assado", "FLOAT_COLOR", "CORNER")
    at.data.foreach_set("color", np.concatenate([lin, np.ones((len(lin), 1))], axis=1).astype(np.float32).ravel())
    me.color_attributes.active_color = at
    me.color_attributes.render_color_index = me.color_attributes.active_color_index
    m = bpy.data.materials.new("folhas")
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    ca = nt.nodes.new("ShaderNodeVertexColor")
    ca.layer_name = "assado"
    nt.links.new(ca.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 1.0
    m.use_backface_culling = False
    me.materials.clear()
    me.materials.append(m)

def material_assado(nome, caminho):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(caminho, check_existing=True)
    uv = nt.nodes.new("ShaderNodeUVMap")
    uv.uv_map = "assado"
    nt.links.new(uv.outputs["UV"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 1.0
    return m

def exportar(caminho, colecoes):
    bpy.ops.object.select_all(action="DESELECT")
    for nome in colecoes:
        c = bpy.data.collections.get(nome)
        if c:
            for o in c.all_objects:
                o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=caminho, export_format="GLB", use_selection=True, export_extras=True,
                              export_apply=True, export_yup=True, export_image_format="WEBP", export_texcoords=True,
                              export_normals=True, export_materials="EXPORT", export_cameras=False, export_lights=False)
    print("exportado", caminho, flush=True)

# ---------------------------------------------------------------- raw meshes and the parts the page moves
def malha(nome, verts, faces, material, liso=True, espessura=0.0):
    """A mesh from page points [(x, z, y)…] and faces (index lists); `espessura` thickens a sheet (cloth)."""
    me = bpy.data.meshes.new(nome)
    me.from_pydata([tuple(P(*v)) for v in verts], [], faces)
    me.update()
    obj = objeto(nome, me)
    if espessura:
        s = obj.modifiers.new("solid", "SOLIDIFY")
        s.thickness = espessura
        s.offset = 0
        aplicar(obj)
    for p in obj.data.polygons:
        p.use_smooth = liso
    pintar(obj, material)
    return obj

def para_animados(grupo, antes):
    """What was built since `antes` goes to the "animados" collection as one group (construir.py joins it into one
    object named `grupo`): baked with the room, but its own object, which the page swings, floats or turns."""
    col = colecao("animados")
    for o in set(bpy.data.objects) - antes:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        col.objects.link(o)
        o["grupo"] = grupo
