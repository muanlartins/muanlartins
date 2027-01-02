# The Bomba's bomb: modelled here, its paint and wear baked into one texture set.
#   blender -b --factory-startup --python scripts/bomba/bomba.py -- <out.glb> <chalk.png> [preview.png]
# Lying along x, the nose at -x, 2 units long, its side facing -y (the chalk's side), the middle of its belly under the origin.
import bpy, bmesh, sys, math, os
from mathutils import Vector
a = sys.argv[sys.argv.index("--") + 1:]; saida, giz = map(os.path.abspath, a[:2])
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
S.render.engine = "CYCLES"; S.cycles.samples = 24
p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "CUDA"; p.get_devices()
for x in p.devices: x.use = x.type == "CUDA"
S.cycles.device = "GPU"
def liga(nome, verts, faces):
    m = bpy.data.meshes.new(nome); m.from_pydata(verts, [], faces); o = bpy.data.objects.new(nome, m); S.collection.objects.link(o); return o
# the body: a lathe with its seams cut in
perfil = [(-.52 - .48 * math.sin(k * math.pi / 2 / 18), .42 * max(0, math.cos(k * math.pi / 2 / 18)) ** .92) for k in range(18, -1, -1)] + [(-.505, .42), (-.5, .408), (-.49, .408), (-.485, .42),
          (-.3, .432), (-.1, .432), (.10, .428), (.26, .408), (.405, .365), (.41, .353), (.42, .350), (.425, .358), (.5, .33), (.58, .285), (.70, .225), (.71, .22), (.715, .208), (.725, .208), (.73, .212), (.86, .16), (.95, .135), (.955, .10), (.955, 0)]
N = 96; v = []; f = []
for x, r in perfil:
    for i in range(N): an = 2 * math.pi * i / N; v.append((x, r * math.cos(an), r * math.sin(an)))
for j in range(len(perfil) - 1):
    for i in range(N): k = (i + 1) % N; f.append((j * N + i, j * N + k, (j + 1) * N + k, (j + 1) * N + i))
corpo = liga("corpo", v, f)
bm = bmesh.new(); bm.from_mesh(corpo.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(corpo.data); bm.free()
pecas = [corpo]
def caixa(loc, dim, rot=(0, 0, 0), bev=.01):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = dim; bpy.ops.object.transform_apply(location=False, rotation=False)
    b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = 3; bpy.ops.object.modifier_apply(modifier="b"); pecas.append(o); return o
# box tail: four fins on the diagonals, held by a square shroud
for i in range(4):
    an = math.pi / 4 + i * math.pi / 2
    o = caixa((.80, .25 * math.cos(an), .25 * math.sin(an)), (.40, .032, .36), (an - math.pi / 2, 0, 0))
for i in range(4):
    an = i * math.pi / 2
    caixa((.90, .315 * math.cos(an), .315 * math.sin(an)), (.27, .035, .66), (an, 0, 0), .012)
# rivets along the seams, a lifting lug, the counter's box
def rebites(x, r, n, t=.014):
    for i in range(n):
        an = 2 * math.pi * (i + .5) / n
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=t, location=(x, r * math.cos(an), r * math.sin(an))); pecas.append(bpy.context.object)
rebites(-.46, .424, 30); rebites(-.535, .417, 30); rebites(.375, .374, 28); rebites(.455, .347, 28)
bpy.ops.mesh.primitive_torus_add(location=(-.1, 0, .46), rotation=(math.pi / 2, 0, 0), major_radius=.06, minor_radius=.018, major_segments=28, minor_segments=10); pecas.append(bpy.context.object)
caixa((-.1, 0, .43), (.18, .07, .035), bev=.01)
cx = caixa((-.245, -.40, .1), (.36, .16, .215), (math.radians(13), 0, 0), .022)
bpy.ops.object.select_all(action="DESELECT")
for o in pecas: o.select_set(True)
bpy.context.view_layer.objects.active = corpo; bpy.ops.object.join(); B = corpo
bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
# the counter's glass, its own mesh: the page writes the time on it
d = .078
M = cx_m = __import__("mathutils").Matrix.Translation((-.245, -.40, .1)) @ __import__("mathutils").Matrix.Rotation(math.radians(13), 4, "X")
vis = liga("visor", [M @ Vector(k) for k in ((-.14, -.083, -.07), (.14, -.083, -.07), (.14, -.083, .07), (-.14, -.083, .07))], [(0, 1, 2, 3)])
uv = vis.data.uv_layers.new(name="UVMap")
for i, k in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = k
mv = bpy.data.materials.new("visor"); mv.use_nodes = True; mv.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.01, .01, .012, 1); vis.data.materials.append(mv)

bpy.ops.object.select_all(action="DESELECT"); B.select_set(True); bpy.context.view_layer.objects.active = B
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.004); bpy.ops.object.mode_set(mode="OBJECT")
mat = bpy.data.materials.new("bomba"); mat.use_nodes = True; B.data.materials.clear(); B.data.materials.append(mat); T = mat.node_tree; L = T.links.new; no = T.nodes.new
bs = T.nodes["Principled BSDF"]
def M_(op, x, y=0., z=0., clamp=False):
    n = no("ShaderNodeMath"); n.operation = op; n.use_clamp = clamp
    for i, k in enumerate((x, y, z)):
        if isinstance(k, (int, float)): n.inputs[i].default_value = k
        else: L(k, n.inputs[i])
    return n.outputs[0]
def faixa(x, a_, b_): n = no("ShaderNodeMapRange"); n.interpolation_type = "SMOOTHSTEP"; L(x, n.inputs[0]); n.inputs[1].default_value = a_; n.inputs[2].default_value = b_; return n.outputs[0]
def mistura(f_, c1, c2):
    n = no("ShaderNodeMix"); n.data_type = "RGBA"
    for s_, k in ((n.inputs[0], f_), (n.inputs[6], c1), (n.inputs[7], c2)):
        if isinstance(k, (int, float, tuple)): s_.default_value = k
        else: L(k, s_)
    return n.outputs[2]
geo = no("ShaderNodeNewGeometry"); tc = no("ShaderNodeTexCoord"); sep = no("ShaderNodeSeparateXYZ"); L(tc.outputs["Object"], sep.inputs[0]); X, Y, Z = sep.outputs
def ruido(esc, det=6, dis=0., rug=.6):
    n = no("ShaderNodeTexNoise"); L(tc.outputs["Object"], n.inputs["Vector"]); n.inputs["Scale"].default_value = esc; n.inputs["Detail"].default_value = det; n.inputs["Distortion"].default_value = dis; n.inputs["Roughness"].default_value = rug; return n.outputs[0]
n1, n2, n3 = ruido(3.2), ruido(14, 8, .4, .7), ruido(60, 4)
cor = mistura(faixa(n1, .3, .7), (.075, .105, .042, 1), (.125, .155, .062, 1))
am = M_("MULTIPLY", faixa(X, -.735, -.732), M_("SUBTRACT", 1., faixa(X, -.655, -.652)))
cor = mistura(faixa(X, -.815, -.812), (.62, .05, .025, 1), cor)          # the red nose
cor = mistura(am, cor, (.80, .47, .03, 1))                                # the yellow band
# chalk, flat onto the side that faces us
im = no("ShaderNodeTexImage"); im.image = bpy.data.images.load(giz); im.extension = "CLIP"; cb = no("ShaderNodeCombineXYZ")
L(M_("DIVIDE", M_("ADD", X, .41), 1.0), cb.inputs[0]); L(M_("DIVIDE", M_("ADD", Z, .335), .36), cb.inputs[1]); L(cb.outputs[0], im.inputs[0])
k = M_("MULTIPLY", im.outputs["Alpha"], M_("LESS_THAN", Y, -.1)); k = M_("MULTIPLY", k, faixa(n3, .30, .52)); cor = mistura(k, cor, (.82, .80, .74, 1))
# edges worn to the metal, rust around, grime in the corners
q = no("ShaderNodeBevel"); q.samples = 8; q.inputs[0].default_value = .018; dt = no("ShaderNodeVectorMath"); dt.operation = "DOT_PRODUCT"; L(q.outputs[0], dt.inputs[0]); L(geo.outputs["Normal"], dt.inputs[1])
quina = M_("SUBTRACT", 1., dt.outputs["Value"]); gasto = faixa(M_("ADD", M_("MULTIPLY", quina, 6.), M_("MULTIPLY", n2, .75)), .74, .86); lascas = faixa(M_("ADD", n2, M_("MULTIPLY", n1, .35)), .80, .83)
gasto = M_("MAXIMUM", gasto, lascas)
ao = no("ShaderNodeAmbientOcclusion"); ao.samples = 12; ao.inputs["Distance"].default_value = .22
ferr = M_("MULTIPLY", faixa(M_("ADD", M_("MULTIPLY", quina, 4.), n2), .62, .84), .55)
cor = mistura(ferr, cor, (.19, .065, .022, 1)); cor = mistura(gasto, cor, (.42, .41, .39, 1))
suj = M_("MULTIPLY", M_("SUBTRACT", 1., faixa(ao.outputs["AO"], .25, .95)), .85); cor = mistura(suj, cor, (.018, .015, .013, 1))
rug = M_("ADD", M_("SUBTRACT", .58, M_("MULTIPLY", gasto, .24)), M_("MULTIPLY", n2, .2)); met = M_("MULTIPLY", gasto, .9)
L(cor, bs.inputs["Base Color"]); L(rug, bs.inputs["Roughness"]); L(met, bs.inputs["Metallic"])
em = no("ShaderNodeEmission"); out = T.nodes["Material Output"]; L(em.outputs[0], out.inputs[0])
def assar(nome, entrada, dados):
    i = bpy.data.images.new(nome, 2048, 2048); i.colorspace_settings.name = "Non-Color" if dados else "sRGB"; n = no("ShaderNodeTexImage"); n.image = i; T.nodes.active = n
    L(entrada, em.inputs[0]); bpy.ops.object.bake(type="EMIT", margin=6); i.pack(); return i
ic = assar("cor", cor, False); cc = no("ShaderNodeCombineColor"); cc.inputs[0].default_value = 1; L(rug, cc.inputs[1]); L(met, cc.inputs[2]); ir = assar("rm", cc.outputs[0], True)
fm = bpy.data.materials.new("bomba_final"); fm.use_nodes = True; F = fm.node_tree; b2 = F.nodes["Principled BSDF"]
t1 = F.nodes.new("ShaderNodeTexImage"); t1.image = ic; F.links.new(t1.outputs[0], b2.inputs["Base Color"])
t2 = F.nodes.new("ShaderNodeTexImage"); t2.image = ir; s2 = F.nodes.new("ShaderNodeSeparateColor"); F.links.new(t2.outputs[0], s2.inputs[0]); F.links.new(s2.outputs[1], b2.inputs["Roughness"]); F.links.new(s2.outputs[2], b2.inputs["Metallic"])
B.data.materials.clear(); B.data.materials.append(fm)
bpy.ops.export_scene.gltf(filepath=saida, export_format="GLB", export_image_format="WEBP", export_image_quality=82, export_lights=False, export_cameras=False)
if len(a) > 2:
    w = bpy.data.worlds.new("w"); S.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.28, .32, .5, 1)
    def luz(loc, e, tam, c):
        l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.size = tam; l.color = c; o = bpy.data.objects.new("l", l); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler(); S.collection.objects.link(o)
    luz((-2, -3, 3), 260, 1.5, (1, .9, .8)); luz((3, 1, 1.5), 160, 1, (.5, .65, 1))
    c = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", c); S.collection.objects.link(co); S.camera = co; co.location = (-.5, -5, .7); c.lens = 75; co.rotation_euler = (Vector((0, 0, 0)) - co.location).to_track_quat("-Z", "Y").to_euler()
    S.render.resolution_x, S.render.resolution_y = 1280, 720; S.cycles.samples = 64; S.cycles.use_denoising = True; S.render.filepath = os.path.abspath(a[2]); bpy.ops.render.render(write_still=True)
