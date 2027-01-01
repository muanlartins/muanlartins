# blender -b --factory-startup --python scripts/xadrez/blender/pecas_xadrez.py -- [--previa FILE]
# The chess set (public/stream/xadrez/pecas.glb): six pieces turned on a lathe (the knight carved), chunky and trimmed in brass, as
# they're seen small on the live. Each at its own origin, its foot 1 wide (the page scales them to the square); +z forward.
import bpy, bmesh, math, os, sys
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
AQUI = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
bpy.ops.wm.read_factory_settings(use_empty=True)
mt = bpy.data.materials.new("peca"); latao = bpy.data.materials.new("latao"); latao.diffuse_color = (0.9, 0.6, 0.15, 1)
S = 48

def torno(perfil, lisos=()):
    """Turned: the profile [(r, h)…], its points joined by a smooth curve except at the ones repeated (an edge)."""
    bm = bmesh.new()
    voltas = []
    for r, h in perfil:
        voltas.append([bm.verts.new((math.cos(a) * r, math.sin(a) * r, h)) for a in (k / S * math.tau for k in range(S))] if r > 1e-4 else [bm.verts.new((0, 0, h))])
    for a, b in zip(voltas, voltas[1:]):
        for k in range(S):
            q = [a[k % len(a)], a[(k + 1) % len(a)], b[(k + 1) % len(b)], b[k % len(b)]]
            u = list(dict.fromkeys(q))
            if len(u) > 2: bm.faces.new(u)
    return bm

def curva(pts, n=6, raio=True):
    """A Catmull-Rom through the points."""
    out = []
    for i in range(len(pts) - 1):
        a, b, c, d = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        for k in range(n):
            t = k / n
            out.append(tuple(max(0.0 if raio else -9.0, 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) if j == 0 else 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    return out + [pts[-1]]

PE = [(0, 0), (0.45, 0), (0.49, 0.02), (0.5, 0.06), (0.5, 0.12), (0.475, 0.165), (0.43, 0.18)]
SAIA = [(0.43, 0.25), (0.45, 0.27), (0.445, 0.31), (0.39, 0.35)]
def bola(r, h, n=12, de=-1.1): return [(math.cos(a) * r, h + math.sin(a) * r) for a in (de + (math.pi / 2 - de) * k / n for k in range(n + 1))]
def colar(r, h, e=0.1): return [(r - 0.07, h), (r - 0.015, h + 0.15 * e), (r, h + 0.5 * e), (r - 0.015, h + 0.85 * e), (r - 0.07, h + e)]

def juntar(bm, outro, metal=False):
    for f in outro.faces: f.material_index = 1 if metal else f.material_index
    me = bpy.data.meshes.new("x"); outro.to_mesh(me); bm.from_mesh(me); outro.free()
def anel(r, h, e):
    """A brass ring let into the wood, `e` thick."""
    return torno([(r - 0.09, h - e), (r - 0.03, h - e), (r, h - e * 0.45), (r, h + e * 0.45), (r - 0.03, h + e), (r - 0.09, h + e)])
def esfera(r, x, y, z, u=16):
    b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=u, v_segments=u // 2, radius=r); bmesh.ops.translate(b, verts=b.verts, vec=(x, y, z)); return b
def caixa(w, d, h, x, y, z, rz=0, chanfro=0.2):
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1)
    for v in b.verts: v.co = Vector((v.co.x * w, v.co.y * d, v.co.z * h))
    bmesh.ops.bevel(b, geom=b.edges[:], offset=min(w, d, h) * chanfro, segments=2, affect="EDGES")
    bmesh.ops.rotate(b, verts=b.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(rz, 3, "Z"))
    bmesh.ops.translate(b, verts=b.verts, vec=(x, y, z)); return b
def com_pe(perfil):
    bm = torno(PE + SAIA + perfil)
    juntar(bm, anel(0.465, 0.215, 0.04), True)
    return bm

# Each told from the others by its head alone, seen small and from above: a ball, a slit mitre with its bead, a wide
# tower, a crown of brass pearls, a cross. Short necks and broad heads.
def peao(): return com_pe(curva([(0.36, 0.38), (0.25, 0.5), (0.2, 0.64)]) + colar(0.33, 0.66, 0.09) + bola(0.3, 1.0))
def bispo():
    bm = com_pe(curva([(0.37, 0.38), (0.25, 0.56), (0.2, 0.8)]) + colar(0.35, 0.82) + curva([(0.24, 0.93), (0.34, 1.1), (0.31, 1.3), (0.17, 1.5), (0.06, 1.58)]) + [(0, 1.6)])
    juntar(bm, esfera(0.1, 0, 0, 1.64), True)
    # the mitre's cut, wide enough to be seen from the camera
    corte = caixa(0.6, 0.9, 0.095, 0.3, 0, 1.33)
    bmesh.ops.rotate(corte, verts=corte.verts, cent=(0.1, 0, 1.3), matrix=Matrix.Rotation(-0.85, 3, "Y"))
    return bm, corte
def torre():
    bm = com_pe(curva([(0.39, 0.38), (0.32, 0.52), (0.3, 0.78)]) + [(0.34, 0.84), (0.42, 0.9), (0.44, 0.94), (0.44, 1.12), (0.44, 1.12), (0.3, 1.12), (0.3, 1.12), (0.29, 1.0), (0, 1.0)])
    for k in range(6): juntar(bm, caixa(0.15, 0.27, 0.22, math.cos((k + 0.5) / 6 * math.tau) * 0.365, math.sin((k + 0.5) / 6 * math.tau) * 0.365, 1.2, (k + 0.5) / 6 * math.tau, 0.14))
    juntar(bm, anel(0.335, 0.8, 0.035), True)
    return bm
def dama():
    bm = com_pe(curva([(0.39, 0.38), (0.25, 0.6), (0.2, 0.96)]) + colar(0.36, 0.98) + curva([(0.24, 1.09), (0.28, 1.25), (0.44, 1.5)]) + [(0.44, 1.5), (0.43, 1.54), (0.36, 1.54), (0.28, 1.46), (0.2, 1.5)] + bola(0.17, 1.52, 8, 0))
    for k in range(8): juntar(bm, esfera(0.095, math.cos(k / 8 * math.tau) * 0.38, math.sin(k / 8 * math.tau) * 0.38, 1.58, 12), True)
    juntar(bm, esfera(0.11, 0, 0, 1.74), True)
    return bm
def rei():
    bm = com_pe(curva([(0.4, 0.38), (0.27, 0.62), (0.22, 1.06)]) + colar(0.38, 1.08) + curva([(0.26, 1.19), (0.3, 1.34), (0.42, 1.58)]) + [(0.42, 1.58), (0.42, 1.64), (0.38, 1.66)] + curva([(0.36, 1.67), (0.24, 1.76), (0.0, 1.8)]))
    juntar(bm, anel(0.44, 1.6, 0.035), True)
    juntar(bm, caixa(0.14, 0.14, 0.44, 0, 0, 1.98), True); juntar(bm, caixa(0.14, 0.38, 0.14, 0, 0, 2.02), True)
    return bm
def cavalo():
    """Carved: the head built of volumes, then melted into one skin (voxels) and smoothed, as wood is."""
    lado = [(-0.32, 0.3), (-0.4, 0.62), (-0.39, 0.95), (-0.28, 1.24), (-0.1, 1.42), (0.06, 1.42), (0.2, 1.33), (0.34, 1.12), (0.48, 0.94), (0.5, 0.8), (0.4, 0.71), (0.26, 0.76), (0.13, 0.8), (0.07, 0.72), (0.14, 0.58), (0.29, 0.44), (0.32, 0.3)]
    lado = curva(lado + [lado[0]], 3, raio=False)[:-1]
    b = bmesh.new(); camadas = []
    for w, k in ((-0.25, 0.6), (-0.21, 0.84), (-0.12, 0.98), (0, 1.0), (0.12, 0.98), (0.21, 0.84), (0.25, 0.6)):
        volta = []
        for y, z in lado:
            fino = 1 - 0.36 * max(0, min(1, (y - 0.1) / 0.3)) - 0.15 * max(0, min(1, (z - 1.2) / 0.3))
            base_ = max(0, min(1, (0.55 - z) / 0.2)); e = k + (1 - k) * base_
            volta.append(b.verts.new((w * fino * (1 + 0.25 * base_), y * e, 0.85 + (z - 0.85) * e)))
        camadas.append(volta)
    for a, c in zip(camadas, camadas[1:]):
        for i in range(len(lado)): b.faces.new((a[i], a[(i + 1) % len(lado)], c[(i + 1) % len(lado)], c[i]))
    b.faces.new(camadas[0][::-1]); b.faces.new(camadas[-1])
    def ovo(x, y, z, rx, ry, rz_, gira=0):
        o = esfera(1, 0, 0, 0, 20)
        for v in o.verts: v.co = Vector((v.co.x * rx, v.co.y * ry, v.co.z * rz_))
        bmesh.ops.rotate(o, verts=o.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(gira, 3, "X")); bmesh.ops.translate(o, verts=o.verts, vec=(x, y, z)); juntar(b, o)
    for s in (-1, 1):
        ovo(s * 0.13, 0.02, 1.0, 0.13, 0.19, 0.2)          # the cheek
        ovo(s * 0.075, 0.43, 0.87, 0.085, 0.1, 0.1)        # the nostrils' side
        ovo(s * 0.13, 0.17, 1.24, 0.07, 0.12, 0.05, -0.7)  # the brow
        ovo(s * 0.115, -0.03, 1.52, 0.055, 0.075, 0.17, 0.15)  # the ear
    for k in range(6):  # the mane, in locks that fall back
        z = 0.58 + k * 0.165; y = (-0.4, -0.43, -0.41, -0.35, -0.24, -0.1)[k]
        ovo(0, y, z, 0.1, 0.12, 0.115, -0.5)
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    me = bpy.data.meshes.new("cabeca"); b.to_mesh(me); b.free()
    o = bpy.data.objects.new("cabeca", me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o
    for tipo, p in (("REMESH", {"mode": "VOXEL", "voxel_size": 0.02}), ("SMOOTH", {"factor": 0.5, "iterations": 4}), ("DECIMATE", {"ratio": 0.32})):
        m = o.modifiers.new("m", tipo)
        for k, v in p.items(): setattr(m, k, v)
        bpy.ops.object.modifier_apply(modifier="m")
    bm = com_pe([(0.33, 0.37), (0, 0.37)])
    bm.from_mesh(o.data); bpy.data.objects.remove(o)
    for s in (-1, 1): juntar(bm, esfera(0.052, s * 0.175, 0.175, 1.17, 12), True)
    return bm

def sombrear(me):
    """In the UVs, where the page's shader reads them: u 1 on the brass, v how open to the sky (rays from each vertex)."""
    bm = bmesh.new(); bm.from_mesh(me); arvore = BVHTree.FromBMesh(bm); bm.free()
    raios = []
    for k in range(72):
        z = 1 - (k + 0.5) / 36; a = k * 2.399963
        raios.append(Vector((math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z)))
    abertura = []
    for v in me.vertices:
        n = v.normal; de = v.co + n * 0.008; soma = total = 0.0
        for r in raios:
            c = r.dot(n)
            if c <= 0.05: continue
            total += c
            chao = -de.z / r.z if r.z < 0 else 9
            if chao < 0.9: soma += c * 0.35 * chao / 0.9; continue  # the board close under it
            if arvore.ray_cast(de, r, 0.9)[0] is None: soma += c
        abertura.append(soma / max(total, 1e-6))
    uv = me.uv_layers.new(name="UVMap").data
    for p in me.polygons:
        for i in p.loop_indices: uv[i].uv = (float(p.material_index), abertura[me.loops[i].vertex_index])

def objeto(nome, f):
    r = f(); corte = None
    if isinstance(r, tuple): r, corte = r
    bmesh.ops.recalc_face_normals(r, faces=r.faces)
    me = bpy.data.meshes.new(nome); r.to_mesh(me); r.free()
    o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mt); me.materials.append(latao)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    if corte:
        c = bpy.data.meshes.new("corte"); bmesh.ops.recalc_face_normals(corte, faces=corte.faces); corte.to_mesh(c); co = bpy.data.objects.new("corte", c); bpy.context.scene.collection.objects.link(co)
        b = o.modifiers.new("b", "BOOLEAN"); b.object = co; b.operation = "DIFFERENCE"; b.solver = "EXACT"
        bpy.ops.object.modifier_apply(modifier="b"); bpy.data.objects.remove(co)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(42))
    o.select_set(False)
    sombrear(me)
    return o
def relogio():
    """The table's double clock: a wooden wedge, its dark face (the page draws the times over it: 1 wide, 0.44 tall,
    leaning back, centred at z 0.27) and a button over each side."""
    bm = bmesh.new()
    perfil = [(-0.26, 0), (0.2, 0), (0.2, 0.08), (0.06, 0.52), (-0.2, 0.52)]
    a, b = ([bm.verts.new((x, -y, z)) for y, z in perfil] for x in (-0.58, 0.58))
    n = len(perfil)
    bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.03, segments=3, affect="EDGES")
    for s in (-1, 1):
        c = bmesh.new(); bmesh.ops.create_cone(c, cap_ends=True, segments=24, radius1=0.075, radius2=0.065, depth=0.09)
        bmesh.ops.translate(c, verts=c.verts, vec=(s * 0.36, 0.07, 0.55)); juntar(bm, c)
    return bm
todas = [objeto(n, f) for n, f in (("p", peao), ("n", cavalo), ("b", bispo), ("r", torre), ("q", dama), ("k", rei), ("relogio", relogio))]
if "--previa" in args:
    sc = bpy.context.scene
    for i, o in enumerate(todas): o.location.x = (i - 2.5) * 1.25; o.rotation_euler.z = -0.9
    c = bpy.data.cameras.new("c"); c.lens = 55; oc = bpy.data.objects.new("c", c); sc.collection.objects.link(oc)
    oc.location = (0, -12.5, 4.2); oc.rotation_euler = (Vector((0, 0, 0.85)) - oc.location).to_track_quat("-Z", "Y").to_euler(); sc.camera = oc
    sc.render.engine = "BLENDER_WORKBENCH"; sc.display.shading.light = "STUDIO"; sc.display.shading.color_type = "MATERIAL"; sc.display.shading.show_cavity = True
    sc.render.resolution_x, sc.render.resolution_y = 1200, 420; sc.render.image_settings.file_format = "JPEG"
    sc.render.filepath = os.path.abspath(args[args.index("--previa") + 1]); bpy.ops.render.render(write_still=True)
else:
    saida = os.path.join(AQUI, "..", "..", "..", "public", "stream", "xadrez", "pecas.glb")
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(saida), export_format="GLB", export_yup=True, export_normals=True, export_texcoords=True, export_materials="NONE")
print("tris", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in todas})
