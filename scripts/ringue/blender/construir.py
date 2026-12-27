# blender -b --factory-startup --python scripts/ringue/blender/construir.py -- [--previa DIR] [--assar AMOSTRAS] [--k 1] [--reusar]
# Builds the arena (arena.py), bakes its light in Cycles and exports public/stream/ringue/arena/arena.glb. `--previa`
# only looks at it in solid colours. `--k 0.5` halves every texture (a quick bake). The raw passes stay in
# ~/.cache/muanlartins/ringue/, so `--reusar` grades again without baking.
import math, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import bpy, bmesh
import numpy as np
from mathutils import Vector
import arena, base
import uv as uv_
from graduacao import filme
from ruido import limpar

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def opt(n, p=None):
    return args[args.index(n) + 1] if n in args else p

RAIZ = os.path.abspath(os.path.join(AQUI, "..", "..", ".."))
SAIDA = os.path.join(RAIZ, "public", "stream", "ringue", "arena")
CACHE = os.path.expanduser("~/.cache/muanlartins/ringue/assado")
os.makedirs(SAIDA, exist_ok=True)
os.makedirs(CACHE, exist_ok=True)
K = float(opt("--k", "1"))
TAM = {"lona": 4096, "ringue": 4096, "salao": 4096, "soltos": 2048}

base.limpar()
arena.construir()
tri = lambda o: (o.data.calc_loop_triangles(), len(o.data.loop_triangles))[1]
for c in ("lona", "ringue", "salao", "vertice", "soltos", "copias"):
    obs = [o for o in bpy.data.collections[c].objects if o.type == "MESH"]
    print(c, len(obs), "objetos", sum(tri(o) for o in obs), "tris", flush=True)

def camera(nome, olho, alvo, lente):
    c = bpy.data.cameras.new(nome)
    c.lens = lente
    c.clip_start = 0.02
    o = bpy.data.objects.new(nome, c)
    bpy.context.scene.collection.objects.link(o)
    o.location = base.P(*olho)
    o.rotation_euler = (base.P(*alvo) - o.location).to_track_quat("-Z", "Y").to_euler()
    return o

if "--previa" in args:
    pasta = opt("--previa")
    os.makedirs(pasta, exist_ok=True)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_WORKBENCH"
    sh = sc.display.shading
    sh.light, sh.color_type, sh.show_cavity, sh.show_shadows = "STUDIO", "MATERIAL", True, True
    sc.render.resolution_x, sc.render.resolution_y = 1600, 900
    for nome, olho, alvo, lente in (("larga", (0.9, 4.6, 2.3), (0, 0, 0.9), 40), ("cima", (6.3, 6.3, 6.6), (0, -1, 0.5), 22), ("canto", (-0.6, 0.6, 1.3), (-2.1, -2.1, 0.9), 35),
                                    ("beira", (0, 2.4, 1.2), (0, -4, 0.7), 28), ("alto", (0, 5, 1.4), (0, 0, 4), 22), ("oeste", (1.5, 0, 1.4), (-5, 0, 0.8), 28), ("tunel", (-1, -1, 1.6), (-8, -8, 1.2), 30)):
        sc.camera = camera("cam_" + nome, olho, alvo, lente)
        sc.render.filepath = os.path.join(pasta, f"{nome}.png")
        bpy.ops.render.render(write_still=True)
    sys.exit(0)

# ---------------------------------------------------------------- the bake
AMOSTRAS = int(opt("--assar", "64"))
REUSAR = "--reusar" in args
REFAZER = set((opt("--refazer") or "").split(",")) - {""}  # with it, only these groups are baked again
arena.luzes()
base.preparar_cycles(AMOSTRAS)
bpy.context.scene.cycles.use_denoising = False
bpy.context.scene.cycles.sample_clamp_indirect = 4.0
mundo = bpy.data.worlds.new("mundo")
bpy.context.scene.world = mundo
mundo.use_nodes = True
mundo.node_tree.nodes["Background"].inputs[0].default_value = (0.05, 0.08, 0.25, 1)
mundo.node_tree.nodes["Background"].inputs[1].default_value = 0.05

uv_.pesar()

def separar(colecao, nome, prefixos):
    """The pieces whose names start so, joined apart."""
    c = bpy.data.collections[colecao]
    obs = [o for o in c.objects if o.type == "MESH" and o.name.startswith(prefixos)]
    novo = base.colecao(nome)
    for o in obs:
        c.objects.unlink(o)
        novo.objects.link(o)
    return base.juntar_colecao(nome, nome)

cordas = bpy.data.objects["cordas"]
cc = base.colecao("so_cordas")
bpy.data.collections["ringue"].objects.unlink(cordas)
cc.objects.link(cordas)
printado = separar("ringue", "impresso", ("saia", "almofada", "toalha", "tela", "poste", "degrau"))
ring = base.juntar_colecao("ringue", "ringue")
ralo = separar("salao", "longe", ("parede", "teto", "espelho", "degrau_piso", "pilastra", "friso", "garganta", "face", "nariz", "meio", "fita", "vara", "portal"))
sala = base.juntar_colecao("salao", "salao")
met = base.juntar_colecao("vertice", "metais")
lona = bpy.data.objects["lona"]
solt = [o for o in bpy.data.collections["soltos"].objects if o.type == "MESH"]
bancos = [o for o in solt if o.name.startswith("banquinho")]

# faces nobody sees: bottoms on the ground, and the platform's top under the canvas
for o in (ring, printado, ralo, sala):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    mw = o.matrix_world
    r = mw.to_3x3().normalized()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if (r @ f.normal).z < -0.99 and (mw @ f.calc_center_median()).z < 0.02 or f.calc_area() > 20 and 0.3 < (mw @ f.calc_center_median()).z < 0.5], context="FACES_ONLY")
    bm.to_mesh(o.data)
    bm.free()

GRUPOS = {"lona": [lona], "ringue": [printado, ring, cordas], "salao": [sala, ralo], "soltos": solt}
for nome, obs in GRUPOS.items():
    if nome == "lona":
        uv = lona.data.uv_layers.new(name="assado")
        for i, l in enumerate(lona.data.uv_layers["arte"].data):
            uv.data[i].uv = l.uv
    else:
        uv_.desdobrar(obs, 0.0007 if nome != "soltos" else 0.0016)
        print("uv", nome, uv_.cobertura(obs, TAM[nome]), flush=True)
if "--so-uv" in args:
    sys.exit(0)

def passes(nome, obs, tam):
    """The albedo, the light and the glow of a group, raw (linear, bottom-up), from the cache with --reusar."""
    out = {}
    for passe, tipo, filtro in (("cor", "DIFFUSE", {"COLOR"}), ("luz", "DIFFUSE", {"DIRECT", "INDIRECT"}), ("brilho", "EMIT", None)):
        arq = os.path.join(CACHE, f"{nome}-{passe}.npy")
        if (REUSAR or REFAZER and nome not in REFAZER) and os.path.exists(arq):
            out[passe] = np.load(arq)
            continue
        img = bpy.data.images.new(f"{nome}_{passe}", tam, tam, alpha=False, float_buffer=True)
        for m in {m for o in obs for m in o.data.materials if m}:
            nt = m.node_tree
            n = nt.nodes.get("alvo_assar") or nt.nodes.new("ShaderNodeTexImage")
            n.name = "alvo_assar"
            n.image = img
            nt.nodes.active = n
        bpy.context.scene.cycles.samples = AMOSTRAS if passe == "luz" else 8
        bpy.ops.object.select_all(action="DESELECT")
        for o in obs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        kw = {"pass_filter": filtro} if filtro else {}
        bpy.ops.object.bake(type=tipo, margin=6, use_clear=True, uv_layer="assado", **kw)
        a = np.empty(tam * tam * 4, np.float32)
        img.pixels.foreach_get(a)
        out[passe] = a.reshape(tam, tam, 4)[..., :3].astype(np.float16)
        np.save(arq, out[passe])
        bpy.data.images.remove(img)
        print("assado", nome, passe, flush=True)
    return out

def imagem_final(nome, srgb):
    h, w, _ = srgb.shape
    img = bpy.data.images.new(nome, w, h, alpha=False)
    img.colorspace_settings.name = "Non-Color"
    img.pixels.foreach_set(np.concatenate([srgb, np.ones((h, w, 1), np.float32)], axis=2).astype(np.float32).ravel())
    img.filepath_raw = os.path.join(CACHE, f"{nome}.png")
    img.file_format = "PNG"
    img.save()
    return img.filepath_raw

# the stools stay out of the others' light (they're there only between rounds)
for nome, obs in GRUPOS.items():
    for o in bancos:
        o.hide_render = nome != "soltos"
    tam = int(TAM[nome] * K)
    p = passes(nome, obs, tam)
    png = imagem_final(nome, filme(p["cor"].astype(np.float32), limpar(p["luz"]), p["brilho"].astype(np.float32), nome))
    m = base.material_assado(nome, png)
    GRUPOS[nome] = (obs, m)

# the thin metal: its light per vertex
bpy.ops.object.select_all(action="DESELECT")
met.select_set(True)
bpy.context.view_layer.objects.active = met
dados = {}
for passe, tipo, filtro in (("cor", "DIFFUSE", {"COLOR"}), ("luz", "DIFFUSE", {"DIRECT", "INDIRECT"}), ("brilho", "EMIT", None)):
    arq = os.path.join(CACHE, f"metais-{passe}.npy")
    if REUSAR and os.path.exists(arq):
        dados[passe] = np.load(arq)
        continue
    at = met.data.color_attributes.new(passe, "FLOAT_COLOR", "POINT")
    met.data.color_attributes.active_color = at
    bpy.context.scene.cycles.samples = AMOSTRAS if passe == "luz" else 8
    kw = {"pass_filter": filtro} if filtro else {}
    bpy.ops.object.bake(type=tipo, target="VERTEX_COLORS", **kw)
    at = met.data.color_attributes[passe]
    a = np.zeros(len(at.data) * 4, np.float32)
    at.data.foreach_get("color", a)
    dados[passe] = a.reshape(-1, 4)[:, :3].copy()
    np.save(arq, dados[passe])
    met.data.color_attributes.remove(at)
srgb = filme(dados["cor"], dados["luz"], dados["brilho"], "metais")
lin = np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)
at = met.data.color_attributes.new("assado", "BYTE_COLOR", "POINT")
at.data.foreach_set("color", np.concatenate([lin, np.ones((len(lin), 1))], axis=1).astype(np.float32).ravel())
met.data.color_attributes.active_color = at
met.data.color_attributes.render_color_index = 0
mm = bpy.data.materials.new("metais")
mm.use_nodes = True
ca = mm.node_tree.nodes.new("ShaderNodeVertexColor")
ca.layer_name = "assado"
mm.node_tree.links.new(ca.outputs[0], mm.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
met.data.materials.clear()
met.data.materials.append(mm)

for nome, (obs, m) in GRUPOS.items():
    for o in obs:
        o.data.materials.clear()
        o.data.materials.append(m)
        for uv in [u.name for u in o.data.uv_layers if u.name != "assado"]:
            o.data.uv_layers.remove(o.data.uv_layers[uv])

# the prototypes at the origin: the page places them by the marks (their own pose kept in extras)
for o in solt:
    p = o.location
    o["px"], o["py"], o["pz"], o["giro"] = round(p.x, 4), round(p.z, 4), round(-p.y, 4), round(o.rotation_euler.z, 4)
    o.location = (0, 0, 0)
    o.rotation_euler = (0, 0, 0)

bpy.ops.object.select_all(action="DESELECT")
for o in [lona, printado, ring, cordas, sala, ralo, met, *solt]:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(SAIDA, "arena.glb"), export_format="GLB", use_selection=True, export_extras=True,
                          export_yup=True, export_image_format="WEBP", export_image_quality=88, export_texcoords=True, export_normals=False,
                          export_materials="EXPORT", export_cameras=False, export_lights=False, export_vertex_color="MATERIAL")
# the marks apart, as JSON: hundreds of seats as nodes would be hundreds of objects to parse
import json
marcas = []
for e in bpy.data.collections["marcas"].objects:
    d = {k: (round(v, 4) if isinstance(v, float) else v) for k, v in e.items() if isinstance(v, (int, float, str))}
    marcas.append({**d, "x": round(e.location.x, 3), "y": round(e.location.z, 3), "z": round(-e.location.y, 3), "giro": round(e.rotation_euler.z, 4)})
json.dump(marcas, open(os.path.join(SAIDA, "marcas.json"), "w"), separators=(",", ":"))
print("exportado", os.path.getsize(os.path.join(SAIDA, "arena.glb")) // 1024, "KB", len(marcas), "marcas", flush=True)
