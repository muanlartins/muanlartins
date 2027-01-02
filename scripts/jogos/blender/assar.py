# flock ~/.cache/muanlartins/gpu.lock nice -n 10 blender -b --factory-startup --python scripts/jogos/blender/assar.py -- <cenario> [--previa DIR] [--render DIR] [--assar AMOSTRAS] [--k 1] [--reusar]
# The live games' sets (quiz, faroeste, dojo, pista), one baker for all: `<cenario>.py` models and lights one; this bakes
# each of its groups into a texture (albedo, light and glow apart, graded by the Ringue's film curve) and exports
# public/stream/jogos/cenas/<cenario>/{cena.glb, marcas.json}. The raw passes stay in ~/.cache/muanlartins/jogos/, so
# `--reusar` grades again without baking (never after changing the set, not even one group: every group's UVs move).
#
# A set's module: construir(), luzes(), CAMERAS [(nome, olho, alvo, lente)], GRUPOS {colecao: tamanho}, and optionally
# SOLTOS (collections whose objects stay apart, each at its own origin, for the page to repeat or move), COPIAS (only
# cast their shadows), EXPOR {colecao: exposure}, AR (the air's colour in the shadows), MUNDO (colour, strength), PESO
# [(prefix, texel weight)], MARGEM {colecao: the gap between islands} and SANGRA (small pieces seen from afar bleed
# into one another without room between them).
import importlib, json, math, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
S = os.path.join(AQUI, "..", "..")
for p in ("festa/blender", "ringue/blender"):
    sys.path.insert(0, os.path.join(S, p))
sys.path.insert(0, AQUI)
import bpy, bmesh
import numpy as np
import base, graduacao
import uv as uv_
from ruido import limpar

args = sys.argv[sys.argv.index("--") + 1:]
def opt(n, p=None):
    return args[args.index(n) + 1] if n in args else p
NOME = args[0]
base.limpar()
base.colecao("marcas")
C = importlib.import_module(NOME)
SAIDA = os.path.abspath(os.path.join(S, "..", "public", "stream", "jogos", "cenas", NOME))
CACHE = os.path.expanduser(f"~/.cache/muanlartins/jogos/{NOME}")
os.makedirs(SAIDA, exist_ok=True)
os.makedirs(CACHE, exist_ok=True)
K = float(opt("--k", "1"))
SOLTOS = getattr(C, "SOLTOS", ())
SANGRA = getattr(C, "SANGRA", 6)  # pixels of colour past each island's edge
C.construir()
sc = bpy.context.scene
malhas = lambda c: [o for o in bpy.data.collections[c].objects if o.type == "MESH"]
for c in C.GRUPOS:
    print(c, len(malhas(c)), "objetos", sum((o.data.calc_loop_triangles(), len(o.data.loop_triangles))[1] for o in malhas(c)), "tris", flush=True)

def fotografar(pasta, w=1600, h=900):
    os.makedirs(pasta, exist_ok=True)
    sc.render.resolution_x, sc.render.resolution_y = w, h
    so = opt("--so")
    for nome, olho, alvo, lente in C.CAMERAS:
        if so and nome not in so.split(","):
            continue
        c = bpy.data.cameras.new(nome)
        c.lens, c.clip_start = lente, 0.02
        o = bpy.data.objects.new(nome, c)
        sc.collection.objects.link(o)
        o.location = base.P(*olho)
        o.rotation_euler = (base.P(*alvo) - o.location).to_track_quat("-Z", "Y").to_euler()
        sc.camera = o
        sc.render.filepath = os.path.join(pasta, f"{nome}.png")
        bpy.ops.render.render(write_still=True)

if "--previa" in args:
    sc.render.engine = "BLENDER_WORKBENCH"
    sh = sc.display.shading
    sh.light, sh.color_type, sh.show_cavity, sh.show_shadows = "STUDIO", "MATERIAL", True, True
    fotografar(opt("--previa"))
    sys.exit(0)

C.luzes()
amostras = int(opt("--assar", "128"))
base.preparar_cycles(amostras)
sc.cycles.sample_clamp_indirect = 4.0
mundo = bpy.data.worlds.new("mundo")
sc.world = mundo
mundo.use_nodes = True
cor, forca = getattr(C, "MUNDO", ((0.05, 0.08, 0.25), 0.05))
bg = mundo.node_tree.nodes["Background"].inputs
bg[0].default_value, bg[1].default_value = (*cor, 1), forca
if "--render" in args:
    sc.cycles.samples = int(opt("--amostras", "48"))
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "Standard"
    fotografar(opt("--render"), 1280, 720)
    sys.exit(0)

uv_.PESO = getattr(C, "PESO", [])
uv_.pesar()
graduacao.EXPOR = {c: 1.6 for c in C.GRUPOS} | getattr(C, "EXPOR", {})
graduacao.AR = np.array(getattr(C, "AR", (0.03, 0.04, 0.105)), np.float32)
grupos = {}
for c in C.GRUPOS:
    if c not in SOLTOS:
        base.juntar_colecao(c, c)
    grupos[c] = malhas(c)
    for o in grupos[c]:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        mw = o.matrix_world
        r = mw.to_3x3().normalized()
        if c not in SOLTOS:  # bottoms on the ground: nobody sees them
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if (r @ f.normal).z < -0.99 and (mw @ f.calc_center_median()).z < 0.02], context="FACES_ONLY")
        bm.to_mesh(o.data)
        bm.free()
    uv_.desdobrar(grupos[c], getattr(C, "MARGEM", {}).get(c, 0.0008))
    print("uv", c, uv_.cobertura(grupos[c], C.GRUPOS[c]), flush=True)
if "--so-uv" in args:
    sys.exit(0)

def passes(nome, obs, tam):
    out = {}
    for passe, tipo, filtro in (("cor", "DIFFUSE", {"COLOR"}), ("luz", "DIFFUSE", {"DIRECT", "INDIRECT"}), ("brilho", "EMIT", None)):
        arq = os.path.join(CACHE, f"{nome}-{passe}.npy")
        if "--reusar" in args and os.path.exists(arq):
            out[passe] = np.load(arq)
            continue
        img = bpy.data.images.new(f"{nome}_{passe}", tam, tam, alpha=False, float_buffer=True)
        for m in {m for o in obs for m in o.data.materials if m}:
            nt = m.node_tree
            n = nt.nodes.get("alvo_assar") or nt.nodes.new("ShaderNodeTexImage")
            n.name, n.image = "alvo_assar", img
            nt.nodes.active = n
        sc.cycles.samples = amostras if passe == "luz" else 8
        bpy.ops.object.select_all(action="DESELECT")
        for o in obs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        kw = {"pass_filter": filtro} if filtro else {}
        bpy.ops.object.bake(type=tipo, margin=SANGRA, use_clear=True, uv_layer="assado", **kw)
        a = np.empty(tam * tam * 4, np.float32)
        img.pixels.foreach_get(a)
        out[passe] = a.reshape(tam, tam, 4)[..., :3].astype(np.float16)
        np.save(arq, out[passe])
        bpy.data.images.remove(img)
        print("assado", nome, passe, flush=True)
    return out

for nome, obs in grupos.items():
    tam = int(C.GRUPOS[nome] * K)
    p = passes(nome, obs, tam)
    srgb = graduacao.filme(p["cor"].astype(np.float32), limpar(p["luz"]), p["brilho"].astype(np.float32), nome)
    h, w, _ = srgb.shape
    img = bpy.data.images.new(nome, w, h, alpha=False)
    img.colorspace_settings.name = "Non-Color"
    img.pixels.foreach_set(np.concatenate([srgb, np.ones((h, w, 1), np.float32)], axis=2).astype(np.float32).ravel())
    img.filepath_raw, img.file_format = os.path.join(CACHE, f"{nome}.png"), "PNG"
    img.save()
    grupos[nome] = (obs, base.material_assado(nome, img.filepath_raw))

todos = []
for nome, (obs, m) in grupos.items():
    for o in obs:
        o.data.materials.clear()
        o.data.materials.append(m)
        for uv in [u.name for u in o.data.uv_layers if u.name != "assado"]:
            o.data.uv_layers.remove(o.data.uv_layers[uv])
        if nome in SOLTOS:
            p = o.location
            o["solto"] = 1
            o["px"], o["py"], o["pz"] = round(p.x, 4), round(p.z, 4), round(-p.y, 4)
            o.location = (0, 0, 0)
        todos.append(o)
bpy.ops.object.select_all(action="DESELECT")
for o in todos:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(SAIDA, "cena.glb"), export_format="GLB", use_selection=True, export_extras=True, export_yup=True,
                          export_image_format="WEBP", export_image_quality=88, export_texcoords=True, export_normals=False, export_materials="EXPORT",
                          export_cameras=False, export_lights=False)
marcas = []
for e in bpy.data.collections["marcas"].objects:
    d = {k: (round(v, 4) if isinstance(v, float) else v) for k, v in e.items() if isinstance(v, (int, float, str))}
    marcas.append({"nome": e.name.split(".")[0], **d, "x": round(e.location.x, 3), "y": round(e.location.z, 3), "z": round(-e.location.y, 3), "giro": round(e.rotation_euler.z, 4)})
json.dump(marcas, open(os.path.join(SAIDA, "marcas.json"), "w"), separators=(",", ":"))
print("exportado", os.path.getsize(os.path.join(SAIDA, "cena.glb")) // 1024, "KB", len(marcas), "marcas", flush=True)
