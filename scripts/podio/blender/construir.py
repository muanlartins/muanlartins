# blender -b --factory-startup --python scripts/podio/blender/construir.py -- <arena | podio-TAM-N3> [--previa DIR]
#   [--assar AMOSTRAS --tamanho PX] [--ambiente PX] [--render DIR]
# Builds the podium's square (arena.py) or a podium (pecas.podio: TAM a team's size, N3 how many stand on the third
# step) on the Festa's pipeline (scripts/festa/blender/base.py). --previa: Workbench pictures of the modelling;
# --render: Cycles pictures (the light, before baking); --assar: bakes the light's three states (arena.luzes) and
# exports public/stream/podio/assado/<nome>.glb; tratar.py then grades each state into its pictures;
# --ambiente: the arena's reflections for the page's metals, ambiente.png (tratar.py: .webp), seen from over the podium.
import sys, os, math
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [AQUI, os.path.join(AQUI, "..", "..", "festa", "blender")]
import bpy, bmesh
import numpy as np
import base, rapido, arena, pecas
from graduar import tonalizar, mediana_luz

args = sys.argv[sys.argv.index("--") + 1:]
nome = args[0]
opt = lambda n, d=None: args[args.index(n) + 1] if n in args else d
RAIZ = os.path.abspath(os.path.join(AQUI, "..", "..", ".."))
SAIDA = opt("--saida", os.path.join(RAIZ, "public", "stream", "podio", "assado"))
CRU = os.path.expanduser("~/.cache/muanlartins/podio")
os.makedirs(SAIDA, exist_ok=True); os.makedirs(CRU, exist_ok=True)

base.limpar()
for c in ("estrutura", "moveis", "tapete", "animados", "metais", "telas", "fios", "marcas", "so_assar"):
    base.colecao(c)
if nome == "arena":
    arena.construir()
    if "--podio" in args:
        pecas.podio(2, 2)
else:
    _, tam, n3 = nome.split("-")
    pecas.podio(int(tam), int(n3))
    # the floor and the wall it stands before, for their bounce only
    base.em("so_assar")
    arena.piso()
    for s in (-1, 1):
        base.caixa("fundo", 11, 0.5, 4.5, (s * (arena.PORTAL_L / 2 + 5.5), arena.FUNDO - 0.25, 0), pecas.m()["cal"])
    base.caixa("fundo", 3, 0.5, 1.5, (0, arena.FUNDO - 0.25, arena.PORTAL_A), pecas.m()["cal"])

# what's metal apart: drawn by the page with the arena's reflections
metais = base.colecao("metais")
for o in list(bpy.data.objects):
    if o.type == "MESH" and o.data.materials and o.data.materials[0] and o.data.materials[0].name in pecas.METAIS and o.users_collection[0].name != "so_assar":
        for c in list(o.users_collection): c.objects.unlink(o)
        metais.objects.link(o)
tris = 0
for o in bpy.data.objects:
    if o.type == "MESH":
        o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
print("objetos", len(bpy.data.objects), "tris", tris, flush=True)

VISTAS = {"geral": ((0, 11.5, 3.6), (0, -0.6, 1.3), 34), "portao": ((0.4, 2.6, 2.3), (0, -7.8, 1.9), 40), "lado": ((5.0, 5.5, 2.0), (-1.5, -2.5, 1.2), 34),
          "ala": ((0.5, 3.5, 1.9), (-9, 0, 1.2), 34), "podio": ((1.6, 4.6, 1.5), (0, 0, 0.45), 45)}
if nome != "arena":
    VISTAS = {k: VISTAS[k] for k in ("podio", "geral")}
def fotografar(pasta, motor):
    sc = bpy.context.scene
    os.makedirs(pasta, exist_ok=True)
    sc.render.resolution_x, sc.render.resolution_y = (1280, 720) if motor == "previa" else (1000, 562)
    for k, (olho, alvo, lente) in VISTAS.items():
        if opt("--vista") and k not in opt("--vista").split(","): continue
        c = bpy.data.cameras.new(k); c.lens = lente
        o = bpy.data.objects.new(k, c); sc.collection.objects.link(o)
        o.location = base.P(*olho)
        o.rotation_euler = (base.P(*alvo) - o.location).to_track_quat("-Z", "Y").to_euler()
        sc.camera = o
        sc.render.image_settings.file_format = "JPEG"
        sc.render.filepath = os.path.join(os.path.abspath(pasta), f"{nome}-{motor}-{k}.jpg")
        bpy.ops.render.render(write_still=True)

if "--previa" in args:
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_WORKBENCH"
    s = sc.display.shading
    s.light, s.color_type, s.show_cavity, s.show_shadows = "STUDIO", "MATERIAL", True, True
    fotografar(opt("--previa"), "previa")
    sys.exit(0)

estados = arena.luzes()
def acender(estado):
    ligadas, cor, forca = estados[estado]
    for l in {l for v in estados.values() for l in v[0]}:
        l.hide_render = l not in ligadas
    # the gate's light comes with its doors open: they aren't there
    for o in bpy.data.collections["animados"].objects: o.hide_render = estado == "portao"
    bg = bpy.context.scene.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (*cor, 1); bg.inputs[1].default_value = forca

# the metals as metals, for the pictures and the bounce
for n, c in (("ouro", (1, 0.62, 0.12)), ("prata", (0.8, 0.84, 0.9)), ("bronze", (0.75, 0.33, 0.12)), ("aco", (0.12, 0.14, 0.2))):
    mt = base.MATS.get(n)
    if mt:
        b = mt.node_tree.nodes["Principled BSDF"]
        for l in list(b.inputs["Base Color"].links): mt.node_tree.links.remove(l)
        b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Metallic"].default_value = 1; b.inputs["Roughness"].default_value = 0.28

sc = bpy.context.scene
if "--render" in args:
    base.preparar_cycles(int(opt("--amostras", 48)))
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "Standard"
    acender(opt("--estado", "acesa"))
    fotografar(opt("--render"), opt("--estado", "acesa"))
    sys.exit(0)

if "--ambiente" in args:
    base.preparar_cycles(64)
    sc.cycles.use_denoising = True
    acender("acesa")
    px = int(opt("--ambiente"))
    c = bpy.data.cameras.new("amb"); c.type = "PANO"
    c.panorama_type = "EQUIRECTANGULAR"
    o = bpy.data.objects.new("amb", c); sc.collection.objects.link(o)
    o.location = base.P(0, 1.2, 1.3)
    o.rotation_euler = (math.pi / 2, 0, -math.pi / 2)
    sc.camera = o
    sc.render.resolution_x, sc.render.resolution_y = px, px // 2
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = os.path.join(SAIDA, "ambiente.png")
    bpy.ops.render.render(write_still=True)
    sys.exit(0)

# ------------------------------------------------------------ the bake
amostras, tam_px = int(opt("--assar", 128)), int(opt("--tamanho", 4096))
base.preparar_cycles(amostras)
for n in ("fios", "telas"):
    for o in bpy.data.collections[n].objects: o.hide_render = True
ralos = [o for o in bpy.data.collections["estrutura"].objects if o.name.startswith(arena.RALOS)]
chao = base.colecao("chao")
for o in ralos:
    bpy.data.collections["estrutura"].objects.unlink(o); chao.objects.link(o)
for c in ("estrutura", "moveis", "tapete", "chao"):
    base.juntar_colecao(c, c)
animados = {}
for o in list(bpy.data.collections["animados"].objects): animados.setdefault(o["grupo"], []).append(o)
for g, os_ in animados.items():
    with bpy.context.temp_override(active_object=os_[0], selected_editable_objects=os_, selected_objects=os_):
        bpy.ops.object.join()
    os_[0].name = g
    pivo = next(k for k in bpy.data.collections["marcas"].objects if k.get("grupo") == g)
    sc.cursor.location = pivo.location.copy()
    with bpy.context.temp_override(active_object=os_[0], selected_editable_objects=[os_[0]], selected_objects=[os_[0]]):
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
# the metals: one object a metal
porm = {}
for o in list(metais.objects): porm.setdefault(o.data.materials[0].name, []).append(o)
for k, os_ in porm.items():
    if len(os_) > 1:
        with bpy.context.temp_override(active_object=os_[0], selected_editable_objects=os_, selected_objects=os_):
            bpy.ops.object.join()
    os_[0].name = "metal_" + k
fios = [o for o in bpy.data.collections["fios"].objects if o.name.startswith("fio")]
if len(fios) > 1:
    with bpy.context.temp_override(active_object=fios[0], selected_editable_objects=fios, selected_objects=fios): bpy.ops.object.join()
    fios[0].name = "fio"

obs = base.objetos_assaveis(["estrutura", "moveis", "tapete", "chao", "animados"])
for o in obs:
    # a joined object keeps the paintings' UV map ("uv"); faces on the floor's underside go
    bm = bmesh.new(); bm.from_mesh(o.data); mw = o.matrix_world; r = mw.to_3x3().normalized()
    fora = [f for f in bm.faces if (r @ f.normal).z < -0.99 and (mw @ f.calc_center_median()).z < 0.03]
    bmesh.ops.delete(bm, geom=fora, context="FACES_ONLY"); bm.to_mesh(o.data); bm.free()
chaos = [o for o in obs if o.name.startswith("chao")]
base.desdobrar(obs, margem=arena.MARGEM if nome == "arena" else 0.002, ralos={o: 0.75 for o in chaos})
A = U = 0.0
for o in obs:
    bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world); uv = bm.loops.layers.uv["assado"]
    for f in bm.faces:
        A += f.calc_area(); ls = f.loops
        for i in range(1, len(ls) - 1): U += abs((ls[i][uv].uv - ls[0][uv].uv).cross(ls[i + 1][uv].uv - ls[0][uv].uv)) / 2
    bm.free()
print(f"densidade {(U * tam_px ** 2 / A) ** 0.5:.1f} texels/m em {A:.0f} m2", flush=True)
if "--so-uv" in args: sys.exit(0)

mats = {x for o in obs for x in o.data.materials if x}
def passe(tipo, filtro=None, amostras=None):
    img = bpy.data.images.new(tipo, tam_px, tam_px, alpha=False, float_buffer=True)
    for x in mats:
        nt = x.node_tree; n = nt.nodes.get("alvo") or nt.nodes.new("ShaderNodeTexImage"); n.name = "alvo"; n.image = img; nt.nodes.active = n
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        if not o.hide_render: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if amostras: sc.cycles.samples = amostras
    k = dict(margin=8, use_clear=True, uv_layer="assado")
    bpy.ops.object.bake(type="DIFFUSE", pass_filter=filtro, **k) if filtro else bpy.ops.object.bake(type="EMIT", **k)
    a = np.empty(tam_px * tam_px * 4, np.float32); img.pixels.foreach_get(a)
    bpy.data.images.remove(img)
    print("assado", tipo, flush=True)
    return a.reshape(tam_px, tam_px, 4)[..., :3]
crus = {"cor": passe("cor", {"COLOR"}, 8), "brilho": passe("brilho", None, 4)}
for e in estados:
    acender(e)
    crus[e] = passe(e, {"DIRECT", "INDIRECT"}, amostras)
np.savez(os.path.join(CRU, nome + ".npz"), **{k: v.astype(np.float16) for k, v in crus.items()})

png = os.path.join(CRU, nome + ".png")
# the graded pictures come from tratar.py (numpy and Pillow, outside Blender), which also tunes them without a bake;
# the GLB goes out with a tiny stand-in, its real textures loaded by the page
m = bpy.data.materials.new("assado")
for o in obs:
    o.data.materials.clear(); o.data.materials.append(m)
    for uv in list(o.data.uv_layers):
        if uv.name != "assado": o.data.uv_layers.remove(uv)
for c in ("so_assar",):
    for o in list(bpy.data.collections[c].objects): bpy.data.objects.remove(o)
for n in pecas.METAIS + ("lampada", "preto", "tela"):
    if n in base.MATS:
        base.MATS[n].node_tree.nodes.clear()
base.exportar(os.path.join(SAIDA, nome + ".glb"), ["estrutura", "moveis", "tapete", "chao", "animados", "metais", "telas", "fios", "marcas"])
