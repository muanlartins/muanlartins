# blender -b --factory-startup --python scripts/festa/blender/construir.py -- <comodo> [--previa DIR] [--assar AMOSTRAS --tamanho PX]
# Builds a room of the party's house (sala.py, …); --previa renders it in solid colours from a few cameras into DIR
# (to look at the modelling), --assar lights and bakes it and exports public/stream/festa/casa/<comodo>.glb with its
# texture (the light graded into the toon's look, base.graduar).
import sys, os, math, importlib
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import bpy
from mathutils import Vector
import base

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
comodo = args[0] if args else "sala"
def opt(nome, padrao=None):
    return args[args.index(nome) + 1] if nome in args else padrao

RAIZ = os.path.abspath(os.path.join(AQUI, "..", "..", ".."))
SAIDA = os.path.join(RAIZ, "public", "stream", "festa", "casa")
os.makedirs(SAIDA, exist_ok=True)

base.limpar()
mod = importlib.import_module(comodo)
mod.construir()
base.medir_assentos()
print("objetos", len(bpy.data.objects), "tris", sum(len(o.data.loop_triangles) if (o.type == "MESH" and (o.data.calc_loop_triangles() or True)) else 0 for o in bpy.data.objects), flush=True)

def camera(nome, olho, alvo, lente=24):
    c = bpy.data.cameras.new(nome)
    c.lens = lente
    o = bpy.data.objects.new(nome, c)
    bpy.context.scene.collection.objects.link(o)
    o.location = base.P(*olho)
    d = base.P(*alvo) - o.location
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return o

VISTAS = {
    "sala": [
        ("a", (8.5, 7.0, 2.3), (2.8, 1.8, 0.6)),
        ("b", (0.5, 7.0, 2.2), (5.5, 1.5, 0.7)),
        ("c", (4.5, 0.5, 2.1), (3.0, 5.5, 0.6)),
        ("d", (8.4, 0.7, 1.9), (1.0, 6.0, 0.8)),
        ("cima", (4.5, 3.8, 8.0), (4.5, 3.75, 0.0)),
    ],
    "cozinha": [
        ("a", (8.0, 8.6, 2.3), (11.0, 1.5, 0.7)),
        ("b", (12.5, 7.5, 2.1), (2.0, 5.5, 0.8)),
        ("c", (6.5, 2.2, 1.9), (1.0, 7.0, 0.9)),
        ("d", (1.2, 3.6, 2.0), (10.0, 4.0, 0.8)),
        ("cima", (7.5, 4.55, 10.0), (7.5, 4.5, 0.0)),
    ],
    "jogos": [
        ("a", (0.7, 9.3, 2.3), (6.0, 3.0, 0.6)),
        ("b", (8.6, 4.0, 2.1), (2.5, 7.5, 0.6)),
        ("c", (0.5, 5.0, 2.0), (11.0, 6.0, 1.0)),
        ("d", (11.0, 9.5, 2.2), (3.5, 2.0, 0.6)),
        ("cima", (6.0, 5.05, 9.5), (6.0, 5.0, 0.0)),
    ],
    "varanda": [
        ("a", (1.5, 4.0, 2.0), (16.0, 1.5, 0.7)),
        ("b", (27.5, 4.4, 2.0), (12.0, 1.5, 0.7)),
        ("c", (14.0, 9.0, 4.0), (14.0, 1.5, 0.5)),
        ("d", (6.6, 8.5, 2.2), (3.0, 3.5, 0.8)),
        ("churras", (24.2, 4.2, 1.8), (29.0, 2.0, 1.0)),
        ("rede", (2.3, 2.2, 1.5), (2.3, 4.8, 0.6)),
        ("cima", (14.5, 2.55, 16.0), (14.5, 2.5, 0.0)),
    ],
    "quintal": [
        ("a", (3.0, 0.5, 3.0), (14.0, 7.0, 0.0)),
        ("b", (22.0, 13.0, 3.0), (11.0, 5.0, 0.0)),
        ("c", (13.5, 11.0, 3.0), (13.5, 19.0, 0.6)),
        ("d", (24.0, 12.0, 2.5), (30.0, 18.0, 1.5)),
        ("cima", (18.0, 11.55, 26.0), (18.0, 11.5, 0.0)),
    ],
    "aniversario": [
        ("a", (0.0, 5.2, 1.7), (0.0, 0.0, 1.05)),
        ("mesa", (-1.3, 2.0, 1.5), (0.0, 0.0, 0.8)),
        ("bolo", (0.5, 1.15, 1.35), (0.0, 0.0, 1.0)),
        ("pipoca", (3.6, 2.6, 1.2), (2.75, 0.85, 0.7)),
        ("pecas", (7.4, 0.8, 1.6), (7.2, -2.0, 0.2)),
        ("cortado", (6.1, 4.2, 1.1), (6.0, 3.0, 0.9)),
        ("chapeu", (6.0, 6.55, 0.75), (6.0, 6.0, 0.6)),
        ("letras", (0.0, 8.0, 0.8), (0.0, 6.0, 0.7)),
    ],
    "lembrancas": [
        ("caixas", (1.3, 2.9, 1.3), (1.3, 0.5, 0.1)),
        ("itens1", (1.2, 3.75, 0.75), (1.2, 2.2, 0.2)),
        ("itens2", (4.4, 3.75, 0.75), (4.4, 2.2, 0.2)),
        ("itens3", (1.2, 4.6, 0.75), (1.2, 3.1, 0.2)),
        ("itens4", (4.4, 4.6, 0.75), (4.4, 3.1, 0.2)),
        ("itens5", (1.9, 5.15, 0.7), (1.9, 4.0, 0.2)),
        ("extras", (0.8, 6.7, 0.7), (0.8, 5.4, 0.15)),
        ("bolos", (3.7, 7.0, 1.0), (3.7, 5.4, 0.3)),
    ],
    "varal": [("a", (0.3, 3.6, 1.4), (0.0, 0.0, 1.0))],
    "frente": [
        ("a", (24.0, -8.0, 2.2), (13.0, 3.0, 1.6)),
        ("b", (2.0, -7.5, 6.0), (16.0, 4.0, 1.0)),
        ("c", (15.0, -6.0, 1.6), (15.0, 6.0, 1.6)),
        ("d", (31.0, 3.0, 2.0), (15.0, 3.5, 1.0)),
        ("hall", (14.6, 13.4, 1.7), (14.6, 6.5, 0.9)),
        ("garagem", (9.5, 0.8, 1.8), (3.0, 4.5, 0.8)),
        ("cima", (18.0, 5.0, 30.0), (18.0, 4.9, 0.0)),
    ],
}

if "--previa" in args:
    pasta = opt("--previa")
    os.makedirs(pasta, exist_ok=True)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_WORKBENCH"
    sc.display.shading.light = "STUDIO"
    sc.display.shading.color_type = "MATERIAL"
    sc.display.shading.show_cavity = True
    sc.display.shading.show_shadows = True
    sc.display.shading.show_object_outline = True
    sc.render.resolution_x, sc.render.resolution_y = 1600, 900
    for c in ("so_assar", "agua"):
        col = bpy.data.collections.get(c)
        if col:
            for o in col.objects:
                if o.name not in ("chao_fora",):
                    o.hide_render = True
    so = opt("--vistas", "").split(",") if "--vistas" in args else None  # only these views
    for nome, olho, alvo in VISTAS.get(comodo, []):
        if so and nome not in so:
            continue
        cam = camera("cam_" + nome, olho, alvo, 18 if nome != "cima" else 20)
        sc.camera = cam
        sc.render.filepath = os.path.join(pasta, f"{comodo}-{nome}.png")
        bpy.ops.render.render(write_still=True)
        print("previa", sc.render.filepath, flush=True)

if "--assar" in args:
    amostras = int(opt("--assar", "256"))
    tamanho = int(opt("--tamanho", "2048"))
    mod.luzes()
    # glass casts no shadow in the bake (Cycles' glass would keep the sun out of the room); the page draws it
    for c in ("vidros", "agua", "fios"):
        col = bpy.data.collections.get(c)
        if col:
            for o in col.all_objects:
                o.hide_render = True
    base.preparar_cycles(amostras)
    # what's big and plain (the room's RALOS prefixes: a lawn, walls, a tree's crown) apart, at a lower density
    ralos = getattr(mod, "RALOS", ())
    if ralos:
        chao = base.colecao("chao")
        for nome in ("estrutura", "moveis"):
            for o in list(bpy.data.collections[nome].objects):
                if o.type == "MESH" and o.name.startswith(ralos):
                    bpy.data.collections[nome].objects.unlink(o)
                    chao.objects.link(o)
    # the foliage apart, baked per vertex (base.FOLHAS)
    folhas = None
    fol = [o for nome in ("estrutura", "moveis") for o in bpy.data.collections[nome].objects
           if o.type == "MESH" and o.data.materials and all(m and m.name.split(".")[0] in base.FOLHAS for m in o.data.materials)]
    if fol:
        cf = base.colecao("folhas")
        for o in fol:
            for c in list(o.users_collection):
                c.objects.unlink(o)
            cf.objects.link(o)
        folhas = base.juntar_colecao("folhas", "folhas")
    base.juntar_colecao("moveis", "moveis")
    chao = base.juntar_colecao("chao", "chao") if ralos else None
    # the roofs: their own object, which the page hides when it looks inside
    if bpy.data.collections.get("telhado"):
        base.juntar_colecao("telhado", "telhado")
    # the parts the page moves: one object per group (a hammock, a swing, a float)
    animados = bpy.data.collections.get("animados")
    if animados:
        grupos = {}
        for o in list(animados.objects):
            grupos.setdefault(o.get("grupo", o.name), []).append(o)
        for g, os_ in grupos.items():
            with bpy.context.temp_override(active_object=os_[0], selected_editable_objects=os_, selected_objects=os_):
                if len(os_) > 1:
                    bpy.ops.object.join()
            os_[0].name = g
            # its origin where the page turns it: the hook line (hammock, swing) or its middle
            pivo = next((mk for mk in bpy.data.collections["marcas"].objects if mk.get("grupo") == g), None)
            if pivo is not None:
                alvo = pivo.location.copy()
                if pivo.get("pivo") is not None:
                    alvo.z = pivo["pivo"]
                elif pivo.get("gancho") is not None:
                    alvo.z = pivo["gancho"]
                o = os_[0]
                bpy.context.scene.cursor.location = alvo
                with bpy.context.temp_override(active_object=o, selected_editable_objects=[o], selected_objects=[o]):
                    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    obs = base.objetos_assaveis(["estrutura", "moveis", "chao", "animados", "telhado"])
    # the faces nobody sees: a box's bottom lying on the ground (a pavement's, a floor's, a rug's) takes texture for
    # nothing
    import bmesh
    for o in obs:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        mw = o.matrix_world
        rot = mw.to_3x3().normalized()
        fora = [f for f in bm.faces if (rot @ f.normal).z < -0.99 and (mw @ f.calc_center_median()).z < 0.02]
        if fora:
            bmesh.ops.delete(bm, geom=fora, context="FACES_ONLY")
            bm.to_mesh(o.data)
        bm.free()
    print("a assar:", [o.name for o in obs], flush=True)
    # a room of thousands of small pieces (slats, balloons) sets a thinner margin: each island's margin is a fixed share
    # of the texture, and thousands of them eat it
    base.desdobrar(obs, margem=getattr(mod, "MARGEM", 0.003), ralos={chao: getattr(mod, "RALO", 0.4)} if chao else None)
    if "--so-uv" in args:
        # the texel density each object got (a check before an 8-minute bake)
        import bmesh
        for o in obs:
            bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world)
            uv = bm.loops.layers.uv["assado"]
            A = U = 0.0
            for f in bm.faces:
                A += f.calc_area()
                ls = f.loops
                for i in range(1, len(ls) - 1):
                    U += abs((ls[i][uv].uv - ls[0][uv].uv).cross(ls[i + 1][uv].uv - ls[0][uv].uv)) / 2
            print(f"densidade {o.name:24s} {A:9.1f} m2  {(U * tamanho * tamanho / max(A, 1e-9)) ** 0.5:6.1f} texels/m", flush=True)
        sys.exit(0)
    imgs = base.assar(obs, tamanho, SAIDA, comodo)
    # the raw passes, to grade again without baking (scripts/festa/blender/graduar.py)
    import numpy as np
    cru = os.path.join(os.path.expanduser("~/.cache/muanlartins/festa"), comodo)
    os.makedirs(cru, exist_ok=True)
    for k, im in imgs.items():
        np.save(os.path.join(cru, f"{k}.npy"), np.array(im.pixels[:], dtype=np.float32).reshape(tamanho, tamanho, 4))
    png = base.graduar(imgs, os.path.join(SAIDA, f"{comodo}.png"))
    if folhas is not None:
        from graduar import mediana_luz
        w, h = imgs["luz"].size
        base.assar_vertices(folhas, mediana_luz(np.array(imgs["luz"].pixels[:], dtype=np.float32).reshape(h, w, 4)[..., :3]))
    m = base.material_assado(comodo, png)
    for o in obs:
        o.data.materials.clear()
        o.data.materials.append(m)
        for uv in list(o.data.uv_layers):
            if uv.name != "assado":
                o.data.uv_layers.remove(uv)
    for o in list(bpy.data.collections["so_assar"].objects):
        bpy.data.objects.remove(o)
    base.exportar(os.path.join(SAIDA, f"{comodo}.glb"), ["estrutura", "moveis", "chao", "folhas", "animados", "telhado", "vidros", "agua", "fios", "marcas"])
