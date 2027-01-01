# blender -b --factory-startup --python scripts/xadrez/blender/construir.py -- --montar | --render DIR [--estado tarde|noite] [--vista V]
#   | --preparar | --assar praca|mesa|chao --passe cores|tarde|noite [--tamanho PX] | --exportar   [--amostras N]
# Builds the chess square (praca.py) on the Sala de Análise's pipeline, a step a run (each opens what the one before
# kept in ~/.cache/muanlartins/xadrez-praca): the modelling, pictures of its light, everything joined and unwrapped, each
# texture's passes, then the trees' crowns per vertex and the GLB in public/stream/xadrez/assado/. tratar.py grades the
# textures. assar.sh runs them all, in order.
import sys, os, math
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [AQUI, os.path.join(AQUI, "..", "..", "podio", "blender"), os.path.join(AQUI, "..", "..", "festa", "blender")]
import bpy, bmesh
import numpy as np
import base, rapido, pecas
import praca
from graduar import tonalizar, mediana_luz
from tons import TONS

args = sys.argv[sys.argv.index("--") + 1:]
opt = lambda n, d=None: args[args.index(n) + 1] if n in args else d
RAIZ = os.path.abspath(os.path.join(AQUI, "..", "..", ".."))
SAIDA = opt("--saida", os.path.join(RAIZ, "public", "stream", "xadrez", "assado"))
CRU = os.path.expanduser("~/.cache/muanlartins/xadrez-praca")
os.makedirs(SAIDA, exist_ok=True); os.makedirs(CRU, exist_ok=True)

# the modelling kept in a .blend between runs: --montar builds and saves it, every other flag opens it
BLEND = os.path.join(CRU, "praca.blend")
if "--montar" not in args:
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    base.MATS.update({x.name: x for x in bpy.data.materials})
else:
  base.limpar()
  for c in ("chao", "moveis", "copas", "metais", "marcas", "so_sombra"): base.colecao(c)
  praca.construir()
  # the crowns alone go to the vertices; trunks and limbs to the texture with everything else
  copas, moveis = bpy.data.collections["copas"], bpy.data.collections["moveis"]
  for o in list(copas.objects):
      if o.type == "MESH" and not o.name.startswith(praca.COPAS):
          copas.objects.unlink(o); moveis.objects.link(o)
  tris = 0
  for o in bpy.data.objects:
      if o.type == "MESH": o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
  print("objetos", len(bpy.data.objects), "tris", tris, "copas", len(copas.objects), flush=True)
  bpy.ops.wm.save_as_mainfile(filepath=BLEND)
  sys.exit(0)
bpy.context.preferences.filepaths.save_version = 0
copas, moveis = bpy.data.collections["copas"], bpy.data.collections["moveis"]

VISTAS = {"geral": ((0.5, 5.6, 2.0), (0.1, -1.6, 1.15), 30), "alto": ((-5.5, 6.5, 4.6), (0.3, -2.5, 0.8), 26), "mesa": ((0.5, 1.7, 1.75), (0, 0, 0.68), 32),
          "esq": ((-1.9, 0.9, 1.6), (1.6, -0.9, 0.95), 28), "dir": ((1.9, 0.9, 1.6), (-1.6, -0.9, 0.95), 28)}
sc = bpy.context.scene
def fotografar(pasta, motor):
    os.makedirs(pasta, exist_ok=True)
    sc.render.resolution_x, sc.render.resolution_y = 1000, 562
    for k, (olho, alvo, lente) in VISTAS.items():
        if opt("--vista") and k not in opt("--vista").split(","): continue
        c = bpy.data.cameras.new(k); c.lens = lente
        o = bpy.data.objects.new(k, c); sc.collection.objects.link(o)
        o.location = base.P(*olho)
        o.rotation_euler = (base.P(*alvo) - o.location).to_track_quat("-Z", "Y").to_euler()
        sc.camera = o
        sc.render.image_settings.file_format = "JPEG"
        sc.render.filepath = os.path.join(os.path.abspath(pasta), f"{motor}-{k}.jpg")
        bpy.ops.render.render(write_still=True)

if "--previa" in args:
    sc.render.engine = "BLENDER_WORKBENCH"
    s = sc.display.shading
    s.light, s.color_type, s.show_cavity, s.show_shadows = "STUDIO", "MATERIAL", True, True
    fotografar(opt("--previa"), "previa")
    sys.exit(0)

estados = praca.luzes()
def acender(estado):
    ligadas, cor, forca, lampadas = estados[estado]
    for n, k in (("globo", 7), ("lampadinha", 9), ("janela_acesa", 2.4)):
        base.MATS[n].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = k if lampadas else (0.12 if n != "janela_acesa" else 0.0)
    for l in {l for v in estados.values() for l in v[0]}: l.hide_render = l not in ligadas
    bg = sc.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (*cor, 1); bg.inputs[1].default_value = forca

if "--render" in args:
    base.preparar_cycles(int(opt("--amostras", 40)))
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "Standard"
    e = opt("--estado", "tarde"); acender(e)
    fotografar(opt("--render"), e)
    sys.exit(0)

if "--ambiente" in args:
    base.preparar_cycles(48); sc.cycles.use_denoising = True; acender("tarde")
    px = int(opt("--ambiente"))
    c = bpy.data.cameras.new("amb"); c.type = "PANO"; c.panorama_type = "EQUIRECTANGULAR"
    o = bpy.data.objects.new("amb", c); sc.collection.objects.link(o)
    o.location = base.P(0, 0, 1.0); o.rotation_euler = (math.pi / 2, 0, -math.pi / 2); sc.camera = o
    sc.render.resolution_x, sc.render.resolution_y = px, px // 2
    sc.view_settings.view_transform = "Standard"; sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = os.path.join(SAIDA, "ambiente.png")
    bpy.ops.render.render(write_still=True)
    sys.exit(0)

# ------------------------------------------------------------ the bake, a step a run
PRONTO = os.path.join(CRU, "preparada.blend")
GRUPOS = ("moveis", "fora", "mesa", "chao", "copas")
if "--preparar" in args:
    for nome in ("fora", "mesa"):
        c = base.colecao(nome)
        for o in list(moveis.objects):
            if o.name.startswith(nome + "_"): moveis.objects.unlink(o); c.objects.link(o)
    for c in GRUPOS: base.juntar_colecao(c, c).name = "g_" + c  # the table's mark is called "mesa" too
    D = bpy.data.objects
    for n in ("moveis", "fora", "mesa"):
        o = D["g_" + n]
        bm = bmesh.new(); bm.from_mesh(o.data); mw = o.matrix_world; r = mw.to_3x3().normalized()
        def ruim(f):
            p, d = mw @ f.calc_center_median(), r @ f.normal
            # the undersides on the ground, and the houses' backs, which no shot sees
            return (d.z < -0.99 and p.z < 0.03) or (d.y > 0.9 and p.y > 14.0) or (abs(p.x) > 19 and d.x * p.x > 0.9 * abs(p.x))
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if ruim(f)], context="FACES_ONLY"); bm.to_mesh(o.data); bm.free()
    base.desdobrar([D["g_moveis"], D["g_fora"]], margem=0.0006, ralos={D["g_fora"]: 0.12})
    base.desdobrar([D["g_mesa"]], margem=0.003)
    chao = D["g_chao"].data
    uv = chao.uv_layers.new(name="assado"); chao.uv_layers.active = uv
    for l in chao.loops:
        v = chao.vertices[l.vertex_index].co
        uv.data[l.index].uv = ((v.x + 9) / 18, (v.y + 7) / 15.2)
    bpy.ops.wm.save_as_mainfile(filepath=PRONTO)
    print("pronto", flush=True)
    sys.exit(0)

bpy.ops.wm.open_mainfile(filepath=PRONTO)
base.MATS.update({x.name: x for x in bpy.data.materials})
sc, D = bpy.context.scene, bpy.data.objects
for w in list(bpy.data.worlds): bpy.data.worlds.remove(w)
estados = praca.luzes()
amostras = int(opt("--amostras", 64))
base.preparar_cycles(amostras)
PARTES = {"praca": ["moveis", "fora"], "mesa": ["mesa"], "chao": ["chao"]}

def passe(alvos, px, tipo, filtro=None, n=None):
    img = bpy.data.images.new(tipo, px, px, alpha=False, float_buffer=True)
    for x in {x for o in alvos for x in o.data.materials if x}:
        nt = x.node_tree; no = nt.nodes.get("alvo") or nt.nodes.new("ShaderNodeTexImage"); no.name = "alvo"; no.image = img; nt.nodes.active = no
    bpy.ops.object.select_all(action="DESELECT")
    for o in alvos: o.select_set(True)
    bpy.context.view_layer.objects.active = alvos[0]
    sc.cycles.samples = n or amostras
    k = dict(margin=6, use_clear=True, uv_layer="assado")
    bpy.ops.object.bake(type="DIFFUSE", pass_filter=filtro, **k) if filtro else bpy.ops.object.bake(type="EMIT", **k)
    a = np.empty(px * px * 4, np.float32); img.pixels.foreach_get(a); bpy.data.images.remove(img)
    print("assado", tipo, flush=True)
    return a.reshape(px, px, 4)[..., :3].astype(np.float16)

if "--assar" in args:  # --assar praca|mesa|chao --passe cores|tarde|noite --tamanho PX
    nome, p_, px = opt("--assar"), opt("--passe"), int(opt("--tamanho", 4096))
    alvos = [D["g_" + n] for n in PARTES[nome]]
    if p_ == "cores":
        acender("noite")
        np.save(os.path.join(CRU, nome + "-cor.npy"), passe(alvos, px, "cor", {"COLOR"}, 4))
        np.save(os.path.join(CRU, nome + "-brilho.npy"), passe(alvos, px, "brilho", None, 2))
    else:
        acender(p_)
        np.save(os.path.join(CRU, f"{nome}-{p_}.npy"), passe(alvos, px, p_, {"DIRECT", "INDIRECT"}))
    sys.exit(0)

# --exportar: the crowns per vertex (graded against the square's own light), then the GLB, which has no textures
copa = D["g_copas"]
def por_vertice(tipo, filtro, n):
    me = copa.data
    at = me.color_attributes.new(tipo, "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = at
    bpy.ops.object.select_all(action="DESELECT"); copa.select_set(True); bpy.context.view_layer.objects.active = copa
    sc.cycles.samples = n
    bpy.ops.object.bake(type="DIFFUSE", pass_filter=filtro, target="VERTEX_COLORS")
    a = np.zeros(len(me.vertices) * 4, np.float32); me.color_attributes[tipo].data.foreach_get("color", a)
    me.color_attributes.remove(me.color_attributes[tipo])
    return a.reshape(-1, 4)[:, :3]
cor = por_vertice("c_cor", {"COLOR"}, 8)
for e in estados:
    acender(e)
    med = mediana_luz(np.load(os.path.join(CRU, f"praca-{e}.npy"))[::4, ::4].astype(np.float32))
    srgb = tonalizar(cor, por_vertice("c_luz", {"DIRECT", "INDIRECT"}, amostras), med=med, **TONS[e])
    at = copa.data.attributes.new("_" + e, "FLOAT_VECTOR", "POINT")
    at.data.foreach_set("vector", srgb.astype(np.float32).ravel())
    print("copas", e, flush=True)
for nome, alvos in (*PARTES.items(), ("folhas", ["copas"])):
    mt = bpy.data.materials.new("assado_" + nome)
    for n in alvos:
        o = D["g_" + n]; o.data.materials.clear(); o.data.materials.append(mt)
        for l in list(o.data.uv_layers):
            if l.name != "assado": o.data.uv_layers.remove(l)
bpy.ops.object.select_all(action="DESELECT")
for n in GRUPOS: D["g_" + n].select_set(True)
for o in bpy.data.collections["marcas"].all_objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(SAIDA, "praca.glb"), export_format="GLB", use_selection=True, export_extras=True, export_apply=True,
                          export_yup=True, export_texcoords=True, export_normals=True, export_attributes=True, export_materials="EXPORT", export_cameras=False, export_lights=False)
print("pronto", flush=True)
