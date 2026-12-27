# blender -b --factory-startup --python scripts/ringue/luva.py -- <luva.glb> [previa.png]
# The boxing glove of ringue.html: a stuffed mitt, the thumb laid along it, the stitched seam, a cuff with its band and
# laces. One LEFT glove, 1 unit = the mitt's radius, the origin in the mitt's middle, the fingers towards +Z here (the
# page's +Y), the knuckles towards -Y (the page's +Z), the thumb at +X. Materials by name: couro (takes the corner's
# colour), faixa, cadarco, costura.
import bpy, sys, math
from mathutils import Vector
args = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def mat(nome, cor, rug):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*cor, 1); b.inputs["Roughness"].default_value = rug
    return m
COURO, FAIXA, CAD, COST = mat("couro", (.7, .03, .05), .32), mat("faixa", (.85, .86, .9), .6), mat("cadarco", (.95, .95, .95), .8), mat("costura", (.25, .01, .02), .7)
def ligar(o, m):
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o
# the leather: metaballs melted together (the mitt, the knuckles rolled forward, the heel, the thumb)
mb = bpy.data.metaballs.new("mb"); mb.resolution = .075; mb.threshold = .55
ob = bpy.data.objects.new("mb", mb); sc.collection.objects.link(ob)
def bola(p, r, s=(1, 1, 1)):
    e = mb.elements.new(type="ELLIPSOID"); e.co = p; e.radius = r * 1.55; e.size_x, e.size_y, e.size_z = s; e.stiffness = 2
bola((0, -.06, .18), .92, (.98, .86, .92)); bola((0, -.3, .42), .62, (1.15, .8, .75)); bola((0, .05, -.45), .66, (.95, .85, .8))
dg = bpy.context.evaluated_depsgraph_get()
me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bpy.data.objects.remove(ob)
luva = bpy.data.objects.new("mitene", me); sc.collection.objects.link(luva)
mb = bpy.data.metaballs.new("mb2"); mb.resolution = .06; mb.threshold = .55
ob = bpy.data.objects.new("mb2", mb); sc.collection.objects.link(ob)
for k in range(7):
    t = k / 6
    bola((.74 + .16 * math.sin(t * math.pi) - .12 * t, -.18 - .28 * t, -.42 + .95 * t), .3 - .04 * abs(t - .5))
me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob)
dedo = bpy.data.objects.new("polegar", me); sc.collection.objects.link(dedo)
def fechar(o, n, lev=1):
    bpy.context.view_layer.objects.active = o
    for tipo, cfg in (("SMOOTH", dict(factor=.5, iterations=6)), ("DECIMATE", dict(ratio=n))):
        m = o.modifiers.new(tipo, tipo)
        for k, v in cfg.items(): setattr(m, k, v)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me
fechar(luva, .55); fechar(dedo, .5)
ligar(luva, COURO); ligar(dedo, COURO)
def volta(nome, perfil, m, n=40, ach=.86):
    """A turned shape: (radius, z) round the wrist, flattened in depth."""
    v, f = [], []
    for r, z in perfil:
        for i in range(n):
            a = i / n * math.tau; v.append((r * math.cos(a), r * math.sin(a) * ach + .03, z))
    for j in range(len(perfil) - 1):
        for i in range(n): f.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    me = bpy.data.meshes.new(nome); me.from_pydata(v, [], f); me.update()
    o = bpy.data.objects.new(nome, me); sc.collection.objects.link(o); return ligar(o, m)
volta("punho", [(.45, -1.62), (.62, -1.64), (.68, -1.6), (.67, -1.45), (.63, -1.2), (.62, -.95), (.68, -.75), (.6, -.6)][::-1], COURO)
volta("faixa", [(.655, -1.02), (.70, -1.0), (.705, -.86), (.665, -.82)][::-1], FAIXA)
volta("barra", [(.6, -1.66), (.7, -1.655), (.72, -1.6), (.7, -1.55), (.64, -1.54)][::-1], FAIXA)
def tubo(nome, pts, r, m):
    cu = bpy.data.curves.new(nome, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 2; cu.use_fill_caps = True
    s = cu.splines.new("NURBS"); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 3
    for i, p in enumerate(pts): s.points[i].co = (*p, 1)
    cu.resolution_u = 4
    o = bpy.data.objects.new(nome, cu); sc.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    o = bpy.data.objects.new(nome, me); sc.collection.objects.link(o); return ligar(o, m)
# the laces, crossed on the palm side of the cuff
for i in range(3):
    z = -1.42 + i * .13
    for s in (-1, 1): tubo("cad", [(s * .2, .585, z), (0, .66, z + .06), (-s * .2, .6, z + .13)], .026, CAD)
for s in (-1, 1): tubo("ponta", [(s * .02, .63, -1.44), (s * .14, .7, -1.56), (s * .2, .7, -1.8)], .024, CAD)
# the seam round the mitt, on its skin
from mathutils.bvhtree import BVHTree
bvh = BVHTree.FromPolygons([v.co for v in luva.data.vertices], [p.vertices for p in luva.data.polygons])
pts = []
for i in range(41):
    a = math.radians(-35 + 250 * i / 40); d = Vector((math.cos(a), .12, math.sin(a))); h = bvh.ray_cast(Vector((0, -.05, .1)) + d * 3, -d)
    if h[0]: pts.append(h[0] + d * .004)
tubo("costura", pts, .018, COST)
bpy.ops.object.select_all(action="SELECT")
grupos = {}
for o in list(sc.objects): grupos.setdefault(o.data.materials[0].name, []).append(o)
for g, os_ in grupos.items():
    with bpy.context.temp_override(active_object=os_[0], selected_editable_objects=os_, selected_objects=os_):
        if len(os_) > 1: bpy.ops.object.join()
    os_[0].name = g
print("tris", sum(len(p.vertices) - 2 for o in sc.objects for p in o.data.polygons))
bpy.ops.export_scene.gltf(filepath=args[0], export_format="GLB", export_yup=True, export_texcoords=False)
if len(args) > 1:
    sc.render.engine = "BLENDER_EEVEE"; w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.5, .55, .65, 1)
    l = bpy.data.lights.new("l", "AREA"); l.energy = 500; l.size = 2; lo = bpy.data.objects.new("l", l); lo.location = (3, -4, 5); sc.collection.objects.link(lo); lo.rotation_euler = (-lo.location).to_track_quat("-Z", "Y").to_euler()
    c = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", c); sc.collection.objects.link(co); sc.camera = co; sc.render.resolution_x = sc.render.resolution_y = 520
    for i, p in enumerate([(2.2, -6.5, 1.5), (6.8, 1, .5), (-2.5, 6.3, 1)]):
        co.location = p; co.rotation_euler = (Vector((0, 0, -.4)) - co.location).to_track_quat("-Z", "Y").to_euler(); sc.render.filepath = args[1].replace(".png", f"-{i}.png"); bpy.ops.render.render(write_still=True)
