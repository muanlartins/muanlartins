# blender -b --factory-startup --python scripts/jogos/aderecos/tampinhas.py -- [--previa FILE]
# The draughts' pieces (public/stream/jogos/damas/tampinhas.glb): bottle caps, as the game's played on a square's table
# in Brazil. `a` has a star pressed on it and `b` a bolt, so they're told apart without the colour; `coroa` is the
# second cap a king gets on top. Each at its own origin, 1 wide (the page scales them to the square).
import bpy, bmesh, math, os, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
AQUI = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
bpy.ops.wm.read_factory_settings(use_empty=True)
CORES = [("tinta", (0.9, 0.55, 0.08, 1)), ("lata", (0.75, 0.75, 0.78, 1)), ("marca", (0.03, 0.06, 0.25, 1))]
mats = []
for n, c in CORES:
    m = bpy.data.materials.new(n); m.diffuse_color = c; mats.append(m)
DENTES, POR_DENTE = 21, 6  # a crown cap has 21 flutes
S = DENTES * POR_DENTE
# (radius, height, how fluted, material): from the top's middle, over the edge, down the skirt and back up inside
PERFIL = [(0, 0.318, 0, 0), (0.16, 0.317, 0, 0), (0.3, 0.312, 0, 0), (0.318, 0.311, 0, 1), (0.326, 0.302, 0, 1), (0.342, 0.302, 0, 1), (0.35, 0.308, 0, 0), (0.385, 0.298, 0, 0),
          (0.412, 0.276, 0.04, 0), (0.428, 0.235, 0.25, 0), (0.44, 0.17, 0.65, 0), (0.455, 0.1, 0.95, 0), (0.474, 0.035, 1, 0), (0.482, 0.006, 1, 1), (0.474, 0, 1, 1), (0.45, 0.01, 1, 1), (0.415, 0.16, 0.5, 1), (0.37, 0.25, 0, 1), (0, 0.26, 0, 1)]

def tampa():
    bm = bmesh.new(); voltas = []
    for r, h, k, _ in PERFIL:
        if r == 0: voltas.append([bm.verts.new((0, 0, h))]); continue
        volta = []
        for i in range(S):
            a = i / S * math.tau
            # round outside, pinched between: what the press leaves
            onda = abs(math.cos(a * DENTES / 2)) ** 0.7
            volta.append(bm.verts.new((math.cos(a) * (r + k * 0.05 * (onda - 0.62)), math.sin(a) * (r + k * 0.05 * (onda - 0.62)), h)))
        voltas.append(volta)
    for n, (a, b) in enumerate(zip(voltas, voltas[1:])):
        for k in range(S):
            u = list(dict.fromkeys([a[k % len(a)], a[(k + 1) % len(a)], b[(k + 1) % len(b)], b[k % len(b)]]))
            if len(u) > 2: bm.faces.new(u).material_index = PERFIL[n + 1][3]
    return bm
def relevo(bm, pts, h=0.311, alto=0.022):
    """A mark pressed up out of the top, its edge softened."""
    b = bmesh.new()
    f = b.faces.new([b.verts.new((x, y, h)) for x, y in pts])
    e = bmesh.ops.extrude_face_region(b, geom=[f])
    topo = [v for v in e["geom"] if isinstance(v, bmesh.types.BMVert)]
    bmesh.ops.translate(b, verts=topo, vec=(0, 0, alto))
    bmesh.ops.bevel(b, geom=[x for x in b.edges if all(v in topo for v in x.verts)], offset=0.008, segments=2, affect="EDGES")
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    for f in b.faces: f.material_index = 2
    me = bpy.data.meshes.new("x"); b.to_mesh(me); bm.from_mesh(me); b.free()
def estrela(): return [(math.cos(math.pi / 2 + k * math.pi / 5) * (0.27 if k % 2 == 0 else 0.122), math.sin(math.pi / 2 + k * math.pi / 5) * (0.27 if k % 2 == 0 else 0.122)) for k in range(10)]
RAIO = [(0.06, 0.27), (-0.17, -0.03), (-0.025, -0.03), (-0.075, -0.27), (0.17, 0.065), (0.025, 0.065), (0.13, 0.27)]
COROA = [(-0.21, -0.15), (-0.25, 0.14), (-0.12, 0.02), (0, 0.21), (0.12, 0.02), (0.25, 0.14), (0.21, -0.15)]

def sombrear(me):
    """In the UVs, where the page's shader reads them: u the material (0 paint, 1 bare tin, 2 the mark), v how open to the sky."""
    bm = bmesh.new(); bm.from_mesh(me); arvore = BVHTree.FromBMesh(bm); bm.free()
    raios = []
    for k in range(72):
        z = 1 - (k + 0.5) / 36; a = k * 2.399963
        raios.append(Vector((math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z)))
    aberto = []
    for v in me.vertices:
        de = v.co + v.normal * 0.004; soma = total = 0.0
        for r in raios:
            c = r.dot(v.normal)
            if c <= 0.05: continue
            total += c
            chao = -de.z / r.z if r.z < 0 else 9
            if chao < 0.5: soma += c * 0.5 * chao / 0.5; continue
            if arvore.ray_cast(de, r, 0.5)[0] is None: soma += c
        aberto.append(soma / max(total, 1e-6))
    uv = me.uv_layers.new(name="UVMap").data
    for p in me.polygons:
        for i in p.loop_indices: uv[i].uv = (float(p.material_index), aberto[me.loops[i].vertex_index])
todas = []
for nome, marca in (("a", estrela()), ("b", RAIO), ("coroa", COROA)):
    bm = tampa(); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); relevo(bm, marca)
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o)
    for m in mats: me.materials.append(m)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(50)); o.select_set(False)
    sombrear(me); todas.append(o)
if "--previa" in args:
    sc = bpy.context.scene
    for i, o in enumerate(todas): o.location.x = (i - 1) * 1.2
    c = bpy.data.cameras.new("c"); c.lens = 60; oc = bpy.data.objects.new("c", c); sc.collection.objects.link(oc)
    oc.location = (0, -5, 3.6); oc.rotation_euler = (Vector((0, 0, 0.1)) - oc.location).to_track_quat("-Z", "Y").to_euler(); sc.camera = oc
    sc.render.engine = "BLENDER_WORKBENCH"; sc.display.shading.light = "STUDIO"; sc.display.shading.color_type = "MATERIAL"; sc.display.shading.show_cavity = True
    sc.render.resolution_x, sc.render.resolution_y = 1100, 420; sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = os.path.abspath(args[args.index("--previa") + 1]); bpy.ops.render.render(write_still=True)
else:
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(os.path.join(AQUI, "..", "..", "..", "public", "stream", "jogos", "damas", "tampinhas.glb")), export_format="GLB", export_yup=True, export_normals=True, export_texcoords=True, export_materials="NONE")
print("tris", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in todas})
