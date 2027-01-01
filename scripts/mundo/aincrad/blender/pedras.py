# What the tower adds to the world's pieces (../../blender/pecas.py): chiselled stone, bells, and parts that move.
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "blender"))
from terra import *

def cinzel(pos, tam, cor="rocha2", semente=0, planos=15, duro=13, rot=(0, 0, 0), sub=4, musgo=0.0):
    """A stone cut by a chisel: flat faces with soft edges, `tam` (x, z, y) half sizes."""
    Q = random.Random(semente)
    ns = [Vector((0, 0, 1)), Vector((0, 0, -1)), Vector((1, 0, 0)), Vector((-1, 0, 0)), Vector((0, 1, 0)), Vector((0, -1, 0))]
    hs = [1.0] * 6
    while len(ns) < 6 + planos:
        v = Vector((Q.gauss(0, 1), Q.gauss(0, 1), Q.gauss(0, 1))).normalized()
        ns.append(v); hs.append(Q.uniform(1.0, 1.22))
    N = np.array(ns); H = np.array(hs)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    d = np.array([v.co for v in bm.verts]); d /= np.linalg.norm(d, axis=1, keepdims=True)
    r = (np.clip(d @ N.T / H, 0, None) ** duro).sum(1) ** (-1 / duro)
    for v, p in zip(bm.verts, d * r[:, None]): v.co = (p[0] * tam[0], p[1] * tam[1], p[2] * tam[2])
    me = bpy.data.meshes.new("cinzel"); bm.to_mesh(me); bm.free()
    o = objeto("cinzel", me); suave(o); me.materials.append(M(cor))
    o.location = P(*pos); o.rotation_euler = Euler(rot)
    o["pintura"] = "pedra_musgo" if musgo else "pedra_lisa"; o["musgo"] = musgo
    return o

def _pedra(v, cor, mw, musgo=0.0):
    z0, z1 = v[:, 2].min(), v[:, 2].max()
    t = ((v[:, 2] - z0) / max(1e-3, z1 - z0))[:, None]
    n = np.array([noise.noise(Vector(p) * 1.3) for p in v])[:, None]
    c = cor * (np.array([0.80, 0.78, 0.90]) + np.array([0.24, 0.24, 0.12]) * t) * (1 + 0.10 * n)
    if musgo:
        k = np.clip((t - (0.80 - 0.25 * musgo) + 0.30 * n) * 9, 0, 1)
        c = c * (1 - k) + (np.array([0.47, 0.76, 0.42]) + np.array([0.18, 0.14, 0.04]) * (n + 0.5)) * k
    return c
PINTURAS["pedra_lisa"] = lambda v, c, m: _pedra(v, c, m)
PINTURAS["pedra_musgo"] = lambda v, c, m: _pedra(v, c, m, 1.0)

def sino(pos, k=1.0, badalo=True, cor="dourado"):
    """A bell hanging from `pos`, its mouth `k` metres wide."""
    x, z, y = pos
    torno(curva([(0.0, 0.0), (0.12, -0.01), (0.22, -0.07), (0.27, -0.2), (0.3, -0.45), (0.36, -0.66), (0.47, -0.8), (0.5, -0.87), (0.45, -0.88), (0.40, -0.80), (0.0, -0.62)], 5), (x, z, y), cor, 36).scale = (k, k, k)
    for h, r in ((-0.24, 0.292), (-0.60, 0.352)):
        n = 30; fio([(x + math.sin(TAU * i / n) * r * k, z + math.cos(TAU * i / n) * r * k, y + h * k) for i in range(n + 1)], 0.022 * k, "branco", 6)
    fio([(x + math.sin(TAU * i / 12) * 0.075 * k, z, y + 0.06 * k + math.cos(TAU * i / 12) * 0.075 * k) for i in range(13)], 0.026 * k, cor, 8)
    if badalo: bola(0.115 * k, (x, z, y - 0.9 * k), "navy", segs=14); fio([(x, z, y - 0.4 * k), (x, z, y - 0.85 * k)], 0.03 * k, "navy", 6)

# ---------------------------------------------------------------- bodies in parts, each turning on its own joint
def partes(bicho, lista):
    """lista: [(part, parent, (x, z, y) of its joint, what builds it)]. Returns what montar_bichos() needs."""
    out = []
    for nome, pai, junta, f in lista:
        GUARDADO.clear(); f(); recolher()
        out.append((bicho, nome, pai, junta, {g: list(p) for g, p in GUARDADO.items()}))
    GUARDADO.clear()
    return out

def montar_bichos(todos, saida, rapido=False):
    import pecas, terra
    sc = bpy.context.scene
    malhas, juntas = {}, {}
    for bicho, nome, pai, junta, grupos in todos:
        GUARDADO.clear(); GUARDADO.update(grupos)
        J = montar()
        for g, o in J.items():
            o.name = f"{bicho}__{nome}__{g}"; o.data.name = o.name
            o.data.materials[0] = bpy.data.materials.get("m_" + g) or o.data.materials[0]
            malhas[(bicho, nome, g)] = o
        juntas[(bicho, nome)] = (pai, junta)
    for bicho in {t[0] for t in todos}: # each one's shade from its own body only
        for k, o in malhas.items(): o.hide_render = k[0] != bicho
        for k, o in malhas.items():
            if k[0] == bicho and k[2] == "solido": terra._assar({"solido": o}, rapido)
    vazios = {}
    for (bicho, nome), (pai, j) in juntas.items():
        e = bpy.data.objects.new(f"{bicho}__{nome}", None); sc.collection.objects.link(e); vazios[(bicho, nome)] = e
    for (bicho, nome), (pai, j) in juntas.items():
        e, p = vazios[(bicho, nome)], P(*j)
        if pai: e.parent = vazios[(bicho, pai)]; e.location = p - P(*juntas[(bicho, pai)][1])
        else: e.location = p
    for (bicho, nome, g), o in malhas.items():
        p = P(*juntas[(bicho, nome)][1])
        o.data.transform(Matrix.Translation(-p)); o.parent = vazios[(bicho, nome)]; o.hide_render = False
        o.data.color_attributes.active_color = o.data.color_attributes["Col"]
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=saida, export_format="GLB", use_selection=True, export_yup=True, export_texcoords=True, export_extras=True, export_normals=True, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_materials="EXPORT")
    print("done", os.path.getsize(saida) // 1024, "KB", flush=True)
