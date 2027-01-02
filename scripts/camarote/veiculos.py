# blender -b --factory-startup --python scripts/camarote/veiculos.py -- [--so heli|limo|paraquedas] [--saida DIR]
# How the stand's VIPs arrive (public/stream/camarote.js): a helicopter, a limousine and a parachute, modelled here and
# rendered as pictures in the characters' look (two-tone toon light, navy outline), since the stand is a 2D canvas.
#   heli-0..3.png   its rotors a quarter of a step on in each        limo-0..2.png   its wheels turning
#   paraquedas.png  the canopy and its lines, which meet at the picture's bottom middle
# Then: ffmpeg -i x.png -c:v libwebp -quality 88 x.webp, each.
# Everything faces the screen's left. Run it under a memory cap (it needs under 2 GB).
import bpy, bmesh, math, os, sys
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = lambda n, d=None: args[args.index(n) + 1] if n in args else d
SAIDA = os.path.abspath(opt("--saida", os.path.expanduser("~/.cache/muanlartins/camarote")))
SO = opt("--so")
os.makedirs(SAIDA, exist_ok=True)
KLEIN, CLARO, NAVY, PAPEL, OURO, VINHO = "#0a3fd0", "#85a7ff", "#001447", "#f4f5f7", "#ffc845", "#b3264f"

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]
MATS = {}
def mat(cor, brilho=0.0, sombra=.52):
    """Toon: the light in two steps (shadows towards blue), a hard glint on what shines."""
    k = (cor, brilho, sombra)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new(cor); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    n = lambda t: nt.nodes.new(t)
    d = n("ShaderNodeBsdfPrincipled"); d.inputs["Base Color"].default_value = (.8, .8, .8, 1); d.inputs["Roughness"].default_value = 1
    d.inputs["Specular IOR Level"].default_value = 0
    s = n("ShaderNodeShaderToRGB"); r = n("ShaderNodeValToRGB"); r.color_ramp.interpolation = "LINEAR"
    c = lin(cor); esc = [c[0] * sombra * .8, c[1] * sombra * .88, min(1, c[2] * sombra + .02)]
    e = r.color_ramp.elements; e[0].position = .30; e[0].color = (*esc, 1); e[1].position = .36; e[1].color = (*c, 1)
    nt.links.new(d.outputs[0], s.inputs[0]); nt.links.new(s.outputs[0], r.inputs[0]); cor_out = r.outputs[0]
    if brilho:
        g = n("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .22
        s2 = n("ShaderNodeShaderToRGB"); r2 = n("ShaderNodeValToRGB"); r2.color_ramp.elements[0].position = .5; r2.color_ramp.elements[1].position = .58
        r2.color_ramp.elements[1].color = (brilho, brilho, brilho, 1)
        nt.links.new(g.outputs[0], s2.inputs[0]); nt.links.new(s2.outputs[0], r2.inputs[0])
        a = n("ShaderNodeMix"); a.data_type = "RGBA"; a.blend_type = "ADD"; a.inputs[0].default_value = 1
        nt.links.new(cor_out, a.inputs[6]); nt.links.new(r2.outputs[0], a.inputs[7]); cor_out = a.outputs[2]
    em = n("ShaderNodeEmission"); o = n("ShaderNodeOutputMaterial")
    nt.links.new(cor_out, em.inputs[0]); nt.links.new(em.outputs[0], o.inputs[0])
    MATS[k] = m; return m
def tinta():
    if "tinta" in MATS: return MATS["tinta"]
    m = bpy.data.materials.new("tinta"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs[0].default_value = (*lin(NAVY), 1); o = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs[0], o.inputs[0]); m.use_backface_culling = True; MATS["tinta"] = m; return m

def por(o, m, traco=.03):
    o.data.materials.clear(); o.data.materials.append(m)
    for p in getattr(o.data, "polygons", []): p.use_smooth = True
    if traco:
        o.data.materials.append(tinta())
        s = o.modifiers.new("traco", "SOLIDIFY"); s.thickness = traco; s.offset = 1; s.use_flip_normals = True; s.material_offset = 1; s.use_rim = False
    return o
def casco(nome, secoes, m, lados=28, traco=.03, expo=2.5):
    """A body lofted along x through superellipse sections: (x, z centre, half depth, half height)."""
    bm = bmesh.new(); aneis = []
    for x, z, ry, rz in secoes:
        an = []
        for i in range(lados):
            a = 2 * math.pi * i / lados; c, s = math.cos(a), math.sin(a)
            an.append(bm.verts.new((x, math.copysign(abs(c) ** (2 / expo), c) * ry, z + math.copysign(abs(s) ** (2 / expo), s) * rz)))
        aneis.append(an)
    for a, b in zip(aneis, aneis[1:]):
        for i in range(lados): bm.faces.new((a[i], a[(i + 1) % lados], b[(i + 1) % lados], b[i]))
    bm.faces.new(aneis[0]); bm.faces.new(aneis[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); o = bpy.data.objects.new(nome, me); bpy.context.collection.objects.link(o)
    su = o.modifiers.new("s", "SUBSURF"); su.levels = su.render_levels = 2
    return por(o, m, traco)
def caixa(x, y, z, sx, sy, sz, m, rot=(0, 0, 0), chanfro=.03, traco=.025):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=rot); o = bpy.context.object; o.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new("b", "BEVEL"); b.width = chanfro; b.segments = 3
    return por(o, m, traco)
def cil(a, b, r, m, traco=.02, r2=None):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=r, radius2=r if r2 is None else r2, depth=d.length, location=(a + b) / 2, rotation=d.to_track_quat("Z", "Y").to_euler())
    o = bpy.context.object; bv = o.modifiers.new("b", "BEVEL"); bv.width = min(.02, r * .3); bv.segments = 2; bv.limit_method = "ANGLE"
    return por(o, m, traco)
def perfil(pts, y, prof, m, traco=.02, chanfro=.015):
    """A flat shape (x, z points) standing at depth y."""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, z)) for x, z in pts])
    e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, prof, 0), verts=[v for v in e["geom"] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new("p"); bm.to_mesh(me); o = bpy.data.objects.new("p", me); bpy.context.collection.objects.link(o)
    b = o.modifiers.new("b", "BEVEL"); b.width = chanfro; b.segments = 2
    return por(o, m, traco)
FONTE = None
def letra(t, x, y, z, tam, m):
    c = bpy.data.curves.new("t", "FONT"); c.body = t; c.size = tam; c.align_x = "CENTER"; c.align_y = "CENTER"; c.extrude = .012; c.offset = tam * .018
    o = bpy.data.objects.new("t", c); o.location = (x, y, z); o.rotation_euler = (math.pi / 2, 0, 0); bpy.context.collection.objects.link(o); o.data.materials.append(m); return o

def cena(w, h, largura, centro, giro=22, alto=6):
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
    s = bpy.context.scene; s.render.engine = "BLENDER_EEVEE"; s.eevee.taa_render_samples = 32
    s.render.film_transparent = True; s.render.resolution_x = w; s.render.resolution_y = h; s.view_settings.view_transform = "Standard"
    s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"
    wd = bpy.data.worlds.new("w"); s.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (.12, .12, .12, 1)
    l = bpy.data.lights.new("sol", "SUN"); l.energy = 3.2; l.angle = .02; lo = bpy.data.objects.new("sol", l); l.use_shadow = False; lo.rotation_euler = Vector((.42, .62, -.72)).to_track_quat("-Z", "Y").to_euler(); s.collection.objects.link(lo)
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = largura; co = bpy.data.objects.new("c", c); s.collection.objects.link(co); s.camera = co
    a, b = math.radians(giro), math.radians(alto); d = Vector((-math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)))
    co.location = Vector(centro) + d * 20; co.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
def foto(nome):
    bpy.context.scene.render.filepath = os.path.join(SAIDA, nome); bpy.ops.render.render(write_still=True)

def helicoptero():
    cena(760, 400, 7.6, (1.0, 0, .35), giro=24, alto=5)
    az, vi, ou, pa, pr = mat(KLEIN, .35), mat("#16306e", .9), mat(OURO, .5), mat(PAPEL, .2), mat("#2a3350", .3)
    casco("cabine", [(-1.75, -.18, .1, .1), (-1.62, -.15, .42, .4), (-1.15, .0, .72, .74), (-.4, .1, .82, .92), (.5, .1, .8, .9), (1.15, .2, .55, .62), (1.5, .32, .3, .34), (1.62, .34, .2, .22)], az)
    casco("barriga", [(-1.45, -.5, .3, .12), (-1.0, -.56, .6, .22), (.4, -.6, .66, .24), (1.0, -.42, .4, .2)], pa, traco=.025)
    casco("cauda", [(1.3, .36, .27, .27), (2.4, .48, .17, .17), (3.9, .62, .1, .1), (4.1, .64, .06, .06)], az)
    # the glass: the nose's bubble, the side windows
    casco("bolha", [(-1.69, .06, .16, .14), (-1.5, .16, .5, .4), (-1.05, .3, .71, .52), (-.72, .36, .78, .54)], vi, traco=.025)
    perfil([(-.5, .1), (-.5, .72), (.0, .78), (.0, .1)], -.9, .1, vi)
    # the open door, with a dark inside and a gold frame, and VIP on the panel behind it
    perfil([(.0 + .1, -.62), (.1, .8), (.92, .74), (.92, -.56)], -.86, .1, ou, traco=.03)
    perfil([(.19, -.52), (.19, .7), (.83, .65), (.83, -.47)], -.885, .1, mat("#0a1538"), traco=0)
    letra("VIP", -.56, -.905, -.2, .46, ou)
    # the gold stripe along the tail
    for y in (-1,): cil((1.35, -.3, .34), (3.3, -.155, .56), .045, ou, traco=0)
    # engine housing, mast, rotor hub
    casco("motor", [(-.7, 1.05, .2, .1), (-.35, 1.12, .36, .2), (.6, 1.1, .38, .22), (1.3, .86, .18, .14)], az)
    cil((1.0, -.2, 1.06), (1.42, -.24, 1.02), .11, pr)
    cil((0, 0, 1.2), (0, 0, 1.62), .075, pr); cil((0, 0, 1.52), (0, 0, 1.64), .17, ou)
    # the fin, the stabiliser, the skids
    perfil([(3.55, .6), (4.15, 1.42), (4.45, 1.42), (4.22, .58)], -.05, .1, az); perfil([(3.78, .36), (4.2, .0), (4.38, .0), (4.15, .6)], -.05, .1, ou)
    caixa(3.1, 0, .56, .42, 1.3, .05, az)
    for y in (-.72, .72):
        cil((-1.35, y, -1.22), (1.2, y, -1.22), .055, pr); cil((-1.35, y, -1.22), (-1.66, y, -1.04), .055, pr)
        for x in (-.7, .7): cil((x, y * .75, -.62), (x, y, -1.22), .045, pr)
    caixa(-1.3, -.3, -.62, .16, .16, .12, ou)
    pas = []
    for i in range(4):
        o = caixa(0, 0, 1.6, 3.15, .17, .035, pr, chanfro=.01, traco=.015); o.location = (0, 0, 1.6); pas.append((o, i * math.pi / 2))
        o.data.transform(__import__("mathutils").Matrix.Translation((1.65, 0, 0)))
    cauda = [(caixa(4.05, -.16, .95, .78, .03, .09, pr, chanfro=.01, traco=.012), a) for a in (0, math.pi / 2)]
    cil((4.05, -.1, .95), (4.05, -.22, .95), .07, ou)
    for q in range(4):
        for o, a in pas: o.rotation_euler = (0, 0, a + q * math.pi / 8 + .2)
        for o, a in cauda: o.rotation_euler = (0, a + q * math.pi / 8, 0)
        foto(f"heli-{q}.png")

def limusine():
    cena(1040, 260, 10.4, (0, 0, .85), giro=14, alto=5)
    az, vi, ou, pa, pn = mat(PAPEL, .0, .74), mat("#16306e", .9), mat(OURO, .55), mat(PAPEL, .3), mat("#1c2338", .15)
    Y = -.82
    casco("corpo", [(-4.55, .7, .5, .2), (-4.45, .74, .74, .36), (-3.3, .8, .8, .42), (3.5, .82, .8, .42), (4.35, .78, .74, .36), (4.5, .74, .55, .22)], az, expo=5)
    casco("teto", [(-2.55, 1.16, .6, .05), (-1.95, 1.45, .66, .34), (-1.55, 1.52, .67, .4), (2.6, 1.52, .67, .4), (3.1, 1.42, .64, .32), (3.55, 1.14, .58, .05)], az, expo=5)
    # windows, black glass between gold posts
    perfil([(-2.28, 1.2), (-1.78, 1.74), (-1.3, 1.76), (-1.3, 1.2)], -.72, .1, vi)
    for i in range(4): perfil([(-1.16 + i * .98, 1.2), (-1.16 + i * .98, 1.77), (-.3 + i * .98, 1.77), (-.3 + i * .98, 1.2)], -.72, .1, vi)
    perfil([(2.76, 1.2), (2.76, 1.74), (2.95, 1.7), (3.2, 1.2)], -.72, .1, vi)
    # the sunroof, open: whoever arrives stands in it
    caixa(.55, 0, 1.93, 1.5, 1.0, .07, ou); caixa(.55, -.02, 1.965, 1.3, .84, .05, mat("#0a1538"), traco=0)
    # gold line, door seams, handles, lights, bumpers
    caixa(0, Y - .005, .86, 8.5, .04, .06, ou, chanfro=.01, traco=0)
    for x in (-1.23, .73, 2.68): caixa(x, Y, .84, .022, .03, .7, pn, chanfro=.005, traco=0)
    for x in (-.95, .45, 2.4): caixa(x, Y - .02, 1.02, .26, .05, .06, ou, chanfro=.02, traco=.012)
    letra("VIP", 1.7, Y - .03, .62, .36, mat(KLEIN))
    cil((-4.5, -.5, .86), (-4.62, -.5, .86), .15, mat("#fff3c4", .5)); caixa(4.45, -.55, .88, .1, .3, .16, mat("#e23a3a", .4))
    for x in (-4.5, 4.45): caixa(x, 0, .48, .22, 1.5, .16, ou)
    caixa(-4.58, 0, .74, .08, .6, .26, ou)
    # the little flag on the bonnet
    cil((-4.0, -.55, 1.15), (-4.0, -.55, 1.72), .02, ou, traco=.01); perfil([(-3.99, 1.48), (-3.99, 1.7), (-3.55, 1.64), (-3.66, 1.58), (-3.55, 1.47)], -.56, .03, mat(VINHO), traco=.015)
    rodas = []
    for x in (-3.3, 3.35):
        cil((x, -.62, .42), (x, -.87, .42), .47, pn, traco=.03)
        e = bpy.data.objects.new("r", None); e.location = (x, -.89, .42); bpy.context.collection.objects.link(e)
        cil((x, -.82, .42), (x, -.9, .42), .3, pa, traco=.012)
        for i in range(5):
            a = i * 2 * math.pi / 5; o = caixa(math.cos(a) * .15, 0, math.sin(a) * .15, .3, .05, .075, ou, rot=(0, -a, 0), chanfro=.01, traco=.01); o.parent = e
        rodas.append(e); cil((x, -.9, .42), (x, -.96, .42), .08, ou, traco=.01)
    for q in range(3):
        for e in rodas: e.rotation_euler = (0, -q * 2 * math.pi / 15, 0)
        foto(f"limo-{q}.png")

def paraquedas():
    cena(480, 480, 4.8, (0, 0, 0), giro=0, alto=12)
    G = 12; cores = [mat(KLEIN), mat(PAPEL)]
    bm = bmesh.new(); N = 96; M = 14; R, AL = 2.1, 1.25; vs = []
    for j in range(M + 1):
        t = (j / M) * math.pi / 2
        for i in range(N):
            a = 2 * math.pi * i / N; gomo = abs(math.sin(a * G / 2)); r = R * math.sin(t) * (1 + .05 * gomo)
            barra = -.16 * (1 - gomo) * (j / M) ** 6
            if j or not i: pass
            vs.append(bm.verts.new((r * math.cos(a), r * math.sin(a), .72 + AL * math.cos(t) + .05 * gomo * math.sin(t) + barra)))
    for j in range(M):
        for i in range(N):
            f = bm.faces.new((vs[j * N + i], vs[(j + 1) * N + i], vs[(j + 1) * N + (i + 1) % N], vs[j * N + (i + 1) % N])); f.smooth = True
            f.material_index = (i * G // N) % 2
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("velame"); bm.to_mesh(me); o = bpy.data.objects.new("velame", me); bpy.context.collection.objects.link(o)
    for m in cores: o.data.materials.append(m)
    o.data.materials.append(tinta()); s = o.modifiers.new("t", "SOLIDIFY"); s.thickness = .045; s.offset = 1; s.use_flip_normals = True; s.material_offset = 2; s.use_rim = False
    for i in range(G):
        a = 2 * math.pi * i / G
        cil((R * math.cos(a), R * math.sin(a), .58), (0, 0, -2.3), .013, mat(NAVY), traco=0)
    foto("paraquedas.png")

for n, f in {"heli": helicoptero, "limo": limusine, "paraquedas": paraquedas}.items():
    if SO in (None, n): f()
