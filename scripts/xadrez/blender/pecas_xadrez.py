# blender -b --factory-startup --python scripts/xadrez/blender/pecas_xadrez.py -- [--previa FILE]
# The chess set (public/stream/xadrez/pecas.glb): six pieces turned on a lathe (the knight carved), chunky, as they're
# seen small on the live. Each at its own origin, its foot 1 wide (the page scales them to the square); +z forward.
import bpy, bmesh, math, os, sys
from mathutils import Vector
AQUI = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
bpy.ops.wm.read_factory_settings(use_empty=True)
mt = bpy.data.materials.new("peca")
S = 40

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

PE = [(0, 0), (0.47, 0), (0.5, 0.03), (0.5, 0.1), (0.46, 0.14), (0.42, 0.155), (0.43, 0.2), (0.38, 0.25)]
def bola(r, h, n=9, de=-1.1): return [(math.cos(a) * r, h + math.sin(a) * r) for a in (de + (math.pi / 2 - de) * k / n for k in range(n + 1))]
def colar(r, h): return [(r - 0.05, h), (r, h + 0.02), (r + 0.01, h + 0.045), (r, h + 0.07), (r - 0.06, h + 0.09)]

def juntar(bm, outro):
    me = bpy.data.meshes.new("x"); outro.to_mesh(me); bm.from_mesh(me); outro.free()
def caixa(w, d, h, x, y, z, rz=0):
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1)
    for v in b.verts: v.co = Vector((v.co.x * w, v.co.y * d, v.co.z * h))
    bmesh.ops.bevel(b, geom=b.edges[:], offset=min(w, d, h) * 0.18, segments=2, affect="EDGES")
    bmesh.ops.rotate(b, verts=b.verts, cent=(0, 0, 0), matrix=__import__("mathutils").Matrix.Rotation(rz, 3, "Z"))
    bmesh.ops.translate(b, verts=b.verts, vec=(x, y, z)); return b

def peao(): return torno(PE + curva([(0.36, 0.26), (0.22, 0.42), (0.17, 0.62)]) + colar(0.27, 0.64) + bola(0.25, 0.94))
def bispo():
    bm = torno(PE + curva([(0.37, 0.26), (0.23, 0.46), (0.17, 0.82)]) + colar(0.3, 0.84) + colar(0.25, 0.94) + curva([(0.17, 1.03), (0.27, 1.2), (0.22, 1.42), (0.07, 1.6)]) + bola(0.085, 1.66, 6))
    # the mitre's cut
    corte = caixa(0.5, 0.07, 0.34, 0.2, 0, 1.44)
    bmesh.ops.rotate(corte, verts=corte.verts, cent=(0.1, 0, 1.42), matrix=__import__("mathutils").Matrix.Rotation(-0.6, 3, "Y"))
    return bm, corte
def torre():
    bm = torno(PE + curva([(0.38, 0.26), (0.28, 0.45), (0.25, 0.85)]) + [(0.3, 0.9), (0.36, 0.95), (0.37, 0.99), (0.37, 1.18), (0.37, 1.18), (0.27, 1.18), (0.26, 1.06), (0, 1.06)])
    for k in range(6):
        a = (k + 0.5) / 6 * math.tau
        juntar(bm, caixa(0.13, 0.2, 0.18, math.cos(a) * 0.315, math.sin(a) * 0.315, 1.24, a))
    return bm
def dama():
    bm = torno(PE + curva([(0.39, 0.26), (0.24, 0.52), (0.18, 1.05)]) + colar(0.32, 1.07) + colar(0.26, 1.17) + curva([(0.19, 1.26), (0.24, 1.45), (0.36, 1.66)]) + [(0.36, 1.68), (0.3, 1.68), (0.2, 1.62), (0.14, 1.68)] + bola(0.1, 1.76, 6))
    for k in range(8):
        a = k / 8 * math.tau; b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=12, v_segments=8, radius=0.075)
        bmesh.ops.translate(b, verts=b.verts, vec=(math.cos(a) * 0.33, math.sin(a) * 0.33, 1.71)); juntar(bm, b)
    return bm
def rei():
    bm = torno(PE + curva([(0.4, 0.26), (0.25, 0.55), (0.2, 1.15)]) + colar(0.34, 1.17) + colar(0.28, 1.27) + curva([(0.2, 1.36), (0.25, 1.52), (0.34, 1.74)]) + [(0.35, 1.78), (0.32, 1.82)] + curva([(0.3, 1.82), (0.2, 1.9), (0.0, 1.94)]))
    juntar(bm, caixa(0.1, 0.1, 0.36, 0, 0, 2.1)); juntar(bm, caixa(0.1, 0.3, 0.1, 0, 0, 2.13))
    return bm
def cavalo():
    bm = torno(PE + colar(0.37, 0.25) + [(0.28, 0.35), (0, 0.35)])
    # the head in profile (forward y, up z), thick in the middle, thinner at the muzzle and the mane
    lado = [(-0.30, 0.33), (-0.37, 0.62), (-0.36, 0.92), (-0.25, 1.2), (-0.08, 1.38), (-0.05, 1.54), (0.05, 1.42), (0.17, 1.33), (0.30, 1.14), (0.44, 0.94), (0.46, 0.83), (0.38, 0.75), (0.24, 0.79), (0.12, 0.84), (0.04, 0.78), (0.10, 0.62), (0.26, 0.46), (0.29, 0.33)]
    lado = curva(lado + [lado[0]], 3, raio=False)[:-1]
    b = bmesh.new()
    cx, cy = 0.0, 0.85
    camadas = []
    for w, k in ((-0.2, 0.72), (-0.17, 0.9), (-0.09, 1.0), (0.09, 1.0), (0.17, 0.9), (0.2, 0.72)):
        anel = []
        for y, z in lado:
            fino = 1 - 0.34 * max(0, min(1, (y - 0.12) / 0.34)) - 0.2 * max(0, min(1, (z - 1.25) / 0.3))
            base_ = max(0, min(1, (0.5 - z) / 0.17))
            e = k + (1 - k) * base_
            anel.append(b.verts.new((w * fino * (1 + 0.15 * base_), cx + (y - cx) * e, cy + (z - cy) * e)))
        camadas.append(anel)
    n = len(lado)
    for a, c in zip(camadas, camadas[1:]):
        for i in range(n): b.faces.new((a[i], a[(i + 1) % n], c[(i + 1) % n], c[i]))
    b.faces.new(camadas[0][::-1]); b.faces.new(camadas[-1])
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    juntar(bm, b)
    for s in (-1, 1):
        o = bmesh.new(); bmesh.ops.create_uvsphere(o, u_segments=12, v_segments=8, radius=0.045); bmesh.ops.translate(o, verts=o.verts, vec=(s * 0.145, 0.16, 1.14)); juntar(bm, o)
        juntar(bm, caixa(0.07, 0.1, 0.2, s * 0.09, -0.07, 1.47))
    for k in range(6):
        z = 0.62 + k * 0.145; y = (-0.385, -0.395, -0.37, -0.31, -0.22, -0.13)[k]
        juntar(bm, caixa(0.1, 0.12, 0.13, 0, y, z))
    return bm

def objeto(nome, f):
    r = f(); corte = None
    if isinstance(r, tuple): r, corte = r
    bmesh.ops.recalc_face_normals(r, faces=r.faces)
    me = bpy.data.meshes.new(nome); r.to_mesh(me); r.free()
    o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mt)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    if corte:
        c = bpy.data.meshes.new("corte"); bmesh.ops.recalc_face_normals(corte, faces=corte.faces); corte.to_mesh(c); co = bpy.data.objects.new("corte", c); bpy.context.scene.collection.objects.link(co)
        b = o.modifiers.new("b", "BOOLEAN"); b.object = co; b.operation = "DIFFERENCE"; b.solver = "EXACT"
        bpy.ops.object.modifier_apply(modifier="b"); bpy.data.objects.remove(co)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(42))
    o.select_set(False)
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
    sc.render.engine = "BLENDER_WORKBENCH"; sc.display.shading.light = "STUDIO"; sc.display.shading.show_cavity = True
    sc.render.resolution_x, sc.render.resolution_y = 1200, 420; sc.render.image_settings.file_format = "JPEG"
    sc.render.filepath = os.path.abspath(args[args.index("--previa") + 1]); bpy.ops.render.render(write_still=True)
else:
    saida = os.path.join(AQUI, "..", "..", "..", "public", "stream", "xadrez", "pecas.glb")
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(saida), export_format="GLB", export_yup=True, export_normals=True, export_texcoords=False, export_materials="NONE")
print("tris", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in todas})
