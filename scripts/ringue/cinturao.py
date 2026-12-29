# blender -b --factory-startup --python scripts/ringue/cinturao.py -- <cinturao.glb> [previa.png]
# The champion's belt of ringue.html (Luan, 2026-12-29: "dar o prêmio mais bacana, com cinturão"): a leather strap with
# five gold plates, the great one with the Σ in relief over Klein enamel and "TEM A RAZÃO" on its band. The same belt
# twice, bent along two paths: "aberto" (a C, held overhead by both ends) and "vestido" (closed round a waist).
# Metres, for a character about 1 m tall; the origin in the belt's middle; the great plate faces the page's +Z.
# Materials by name: couro, ouro, esmalte, brilhante.
import bpy, sys, math, os
from mathutils import Vector
args = sys.argv[sys.argv.index("--") + 1:]
FONTE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/stream/space-grotesk.ttf")
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def mat(nome, cor, metal, rug):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*cor, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rug
    return m
COURO = mat("couro", (.012, .014, .04), 0, .42)
OURO = mat("ouro", (1, .63, .16), 1, .24)
ESMALTE = mat("esmalte", (.0, .03, .5), .25, .18)
BRILHO = mat("brilhante", (.85, .95, 1), .3, .05)
pecas = []
# everything is made flat: x along the belt, z up, y the way out (negative: out of the belt), then bent
def objeto(nome, v, f, m, liso=True):
    me = bpy.data.meshes.new(nome); me.from_pydata(v, [], f); me.update()
    o = bpy.data.objects.new(nome, me); sc.collection.objects.link(o)
    me.materials.append(m)
    for p in me.polygons: p.use_smooth = liso
    pecas.append(o); return o
def chapa(nome, contorno, y0, y1, m, chanfro=.004, aneis=4):
    """A plate: its outline [(x, z)] raised from y0 to y1, its edge bevelled, its face filled ring by ring (so it bends)."""
    n = len(contorno); v = []; f = []
    cx = sum(p[0] for p in contorno) / n; cz = sum(p[1] for p in contorno) / n
    def anel(k, y): 
        v.extend([(cx + (x - cx) * k, y, cz + (z - cz) * k) for x, z in contorno])
    r = max(math.hypot(x - cx, z - cz) for x, z in contorno)
    anel(1, y0); anel(1, y1 + (chanfro if y1 < y0 else -chanfro)); anel(1 - chanfro / r, y1)
    for i in range(1, aneis): anel((1 - chanfro / r) * (1 - i / aneis), y1)
    v.append((cx, y1, cz)); A = aneis + 2
    for j in range(A - 1):
        for i in range(n): f.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    for i in range(n): f.append(((A - 1) * n + i, (A - 1) * n + (i + 1) % n, A * n))
    o = objeto(nome, v, f, m); return o
def moldura(nome, contorno, k0, k1, y0, y1, m):
    """A raised rim between two sizes of an outline."""
    n = len(contorno); v = []; f = []
    cx = sum(p[0] for p in contorno) / n; cz = sum(p[1] for p in contorno) / n
    for k, y in ((k0, y0), (k0 * .985, y1), ((k0 + k1) / 2, y1 - .0022), (k1 * 1.015, y1), (k1, y0)):
        v.extend([(cx + (x - cx) * k, y, cz + (z - cz) * k) for x, z in contorno])
    for j in range(4):
        for i in range(n): f.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    return objeto(nome, v, f, m)
def curva(raio, n=96):
    return [(raio(a) * math.cos(a), raio(a) * math.sin(a)) for a in [i / n * math.tau for i in range(n)]]
def texto(t, tam, x, z, y0, y1, m, larg=None):
    cu = bpy.data.curves.new("t", "FONT"); cu.body = t; cu.font = bpy.data.fonts.load(FONTE, check_existing=True)
    cu.size = tam; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.extrude = abs(y1 - y0) / 2; cu.resolution_u = 3; cu.bevel_depth = .0004; cu.bevel_resolution = 0; cu.space_character = 1.12
    o = bpy.data.objects.new("t", cu); sc.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    xs = [p.co.x for p in me.vertices]; zs = [p.co.y for p in me.vertices]
    mx, mz = (max(xs) + min(xs)) / 2, (max(zs) + min(zs)) / 2
    k = min(1, larg / (max(xs) - min(xs))) if larg else 1
    v = [((p.co.x - mx) * k + x, (y0 + y1) / 2 - p.co.z, (p.co.y - mz) * k + z) for p in me.vertices]
    return objeto("texto", v, [tuple(p.vertices) for p in me.polygons], m, False)
def sigma(alt, x, z, y0, y1, m):
    """The mark's Σ, cut in metal (Space Grotesk has none): its outline, raised, its edges bevelled."""
    c = [(-.40, .5), (.40, .5), (.40, .33), (-.11, .33), (.17, 0), (-.11, -.33), (.40, -.33), (.40, -.5), (-.40, -.5), (-.40, -.37), (-.075, 0), (-.40, .37)]
    n = len(c); v = []; ch = .018
    def dentro(i, d):
        a, b, e = c[i - 1], c[i], c[(i + 1) % n]
        def nor(p, q): dx, dz = q[0] - p[0], q[1] - p[1]; l = math.hypot(dx, dz); return dz / l, -dx / l
        n1, n2 = nor(a, b), nor(b, e); k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]); return b[0] - 0 + (n1[0] + n2[0]) * k, b[1] + (n1[1] + n2[1]) * k
    for d, y in ((0, y0), (0, y1 + .0015), (ch, y1)): v += [(x + q[0] * alt, y, z + q[1] * alt) for q in [dentro(i, d) for i in range(n)]]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(2) for i in range(n)]
    f += [tuple(2 * n + i for i in q) for q in ((0, 1, 2, 3), (0, 3, 10, 11), (3, 4, 10), (4, 5, 10), (10, 5, 8, 9), (5, 6, 7, 8))]
    return objeto("sigma", v, f, m, False)
def gema(x, z, y, r):
    v = []; f = []; n = 8
    for k, h in ((1, 0), (.72, -.6)): v += [(x + r * k * math.cos(a), y + h * r, z + r * k * math.sin(a)) for a in [i / n * math.tau for i in range(n)]]
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n, 2 * n))]
    objeto("gema", v, f, BRILHO, False)
L = .80
# ---- the strap: thick, its edges rounded, a stitch line along each, swelling behind the great plate
def meia(x):
    k = max(0, 1 - abs(x) / .2); s = k * k * (3 - 2 * k)
    fim = max(0, (abs(x) - .36) / .04)
    return .040 + .022 * s - .018 * min(1, fim) ** 2
N = 64
perfil = [(-1, .001), (-1, -.005), (-.94, -.0085), (-.5, -.0095), (0, -.0098), (.5, -.0095), (.94, -.0085), (1, -.005), (1, .001)]
v = [(-L / 2 + L * i / N, y, z * meia(-L / 2 + L * i / N)) for i in range(N + 1) for z, y in perfil]
P = len(perfil); f = []
for i in range(N):
    for j in range(P): f.append((i * P + j, i * P + (j + 1) % P, (i + 1) * P + (j + 1) % P, (i + 1) * P + j))
f += [tuple(range(P)), tuple(range(N * P, (N + 1) * P))[::-1]]
objeto("tira", v, f, COURO)
for s in (-1, 1):
    v = []; f = []
    for i in range(N + 1):
        x = -L / 2 + .006 + (L - .012) * i / N; z = s * (meia(x) - .0065)
        v += [(x, -.0092, z - .0013), (x, -.0112, z), (x, -.0092, z + .0013)]
    for i in range(N): f += [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for j in range(2)]
    objeto("friso", v, f, OURO)
# ---- the great plate: a rounded shield with eight lobes, a rim, the enamel, the Σ, the band with the title
def grande(a): return .098 * (1 + .055 * math.cos(8 * a)) * (1 / (abs(math.cos(a)) ** 3.2 + abs(math.sin(a) / .92) ** 3.2) ** (1 / 3.2)) 
C = curva(grande, 96)
chapa("placa", C, -.006, -.0165, OURO, .004)
moldura("aro", C, .97, .86, -.0165, -.0215, OURO)
chapa("esmalte", [(x * .84, z * .84) for x, z in C], -.016, -.0178, ESMALTE, .001)
moldura("aro2", curva(lambda a: .058, 96), 1.0, .88, -.0175, -.022, OURO)
for o in pecas[-1:]:
    for p in o.data.vertices: p.co.z += .014
sigma(.082, 0, .014, -.0175, -.0262, OURO)
# rays from the ring to the rim
for i in range(24):
    a = i / 24 * math.tau
    if -.75 < math.sin(a) * 1.0 + .0 < -.45 or math.sin(a) < -.45: continue
    x0, z0, x1, z1 = .062 * math.cos(a), .014 + .062 * math.sin(a), .077 * math.cos(a), .014 + .072 * math.sin(a)
    px, pz = -math.sin(a) * .0022, math.cos(a) * .0022
    objeto("raio", [(x0 - px, -.0175, z0 - pz), (x0 + px, -.0175, z0 + pz), (x1, -.0175, z1), ((x0 + x1) / 2, -.0215, (z0 + z1) / 2)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], OURO, False)
# the band across the bottom, a little proud of the plate's sides
borda = [(-.108 + .216 * i / 24, -.0465 - .006 * math.sin(math.pi * i / 24)) for i in range(25)]
borda += [(x, z - .034) for x, z in borda[::-1]]
chapa("faixa", borda, -.017, -.0255, OURO, .002, 3)
chapa("faixa_e", [(x * .955, -.067 + (z + .067) * .84) for x, z in borda], -.0252, -.0262, ESMALTE, .0005, 3)
texto("TEM A RAZÃO", .0245, 0, -.0675, -.0258, -.0300, OURO, .184)
for i in range(16):
    a = i / 16 * math.tau
    if math.sin(a) < -.35: continue
    r = grande(a) * .915; gema(r * math.cos(a), r * math.sin(a), -.021, .0046)
# ---- two plates a side, smaller away from the middle
for s in (-1, 1):
    for x, r in ((.158, .043), (.252, .035)):
        c = [(s * x + px, pz) for px, pz in curva(lambda a: r * (1 + .07 * math.cos(4 * a)), 40)]
        chapa("lateral", c, -.007, -.0145, OURO, .003)
        moldura("aro_l", c, .95, .78, -.0145, -.018, OURO)
        chapa("esm_l", [(s * x + (px - s * x) * .77, pz * .77) for px, pz in c], -.014, -.0155, ESMALTE, .0008, 3)
        if x < .2: sigma(.034, s * x, 0, -.0152, -.02, OURO)
        else:
            e = [(s * x + (r * (.56 if i % 2 == 0 else .24)) * math.sin(i * math.pi / 5), (r * (.56 if i % 2 == 0 else .24)) * math.cos(i * math.pi / 5)) for i in range(10)]
            chapa("estrela", e, -.0152, -.0195, OURO, .001, 2)
    # the tip: studs
    for i in range(3): gema(s * (.305 + i * .024), 0, -.0095, .0042)
bpy.context.view_layer.update()
# ---- one mesh, its normals outward, bent along each path
for o in pecas:
    bpy.context.view_layer.objects.active = o
    for x in bpy.data.objects: x.select_set(x is o)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
for o in pecas: o.select_set(True)
bpy.context.view_layer.objects.active = pecas[0]; bpy.ops.object.join()
cinto = pecas[0]; cinto.name = "cinto"
def caminho(ponto, n=2000):
    """A path by its length: s (from the front's middle, signed) → (point, the way along, the way out)."""
    pts = [Vector(ponto(i / n)) for i in range(n + 1)]
    c = [0]
    for i in range(n): c.append(c[-1] + (pts[i + 1] - pts[i]).length)
    meio = c[-1] / 2
    def em(s):
        d = min(max(s + meio, 0), c[-1]); i = max(1, min(n, next((k for k, x in enumerate(c) if x >= d), n)))
        k = (d - c[i - 1]) / max(1e-9, c[i] - c[i - 1]); p = pts[i - 1].lerp(pts[i], k)
        t = (pts[min(n, i + 2)] - pts[max(0, i - 3)]).normalized()
        return p, t, Vector((t.y, -t.x))
    return em, c[-1]
def dobrar(nome, ponto):
    em, comp = caminho(ponto); me = cinto.data.copy(); k = comp / L; cache = {}
    for p in me.vertices:
        x, y, z = p.co; ch = round(x, 5)
        if ch not in cache: cache[ch] = em(x * (k if nome == "vestido" else 1))
        q, t, fora = cache[ch]; q2 = q + fora * -y
        p.co = (q2.x, q2.y, z)
    me.update(); o = bpy.data.objects.new(nome, me); sc.collection.objects.link(o); return o
# held: a C, the ends going back
def aberto(u):
    a = (u - .5) * 2 * 1.75; return (.235 * math.sin(a), .07 - .235 * (math.cos(a)) * .8)
# worn: an ellipse closed behind, the front towards -y
def vestido(u):
    a = (u - .5) * math.tau * .999; return (.15 * math.sin(a), -.122 * math.cos(a))
A = dobrar("aberto", aberto); V = dobrar("vestido", vestido)
bpy.data.objects.remove(cinto)
print("tris", [sum(len(p.vertices) - 2 for p in o.data.polygons) for o in (A, V)], "dims", [tuple(round(x, 3) for x in o.dimensions) for o in (A, V)])
bpy.ops.object.select_all(action="DESELECT"); A.select_set(True); V.select_set(True)
bpy.ops.export_scene.gltf(filepath=args[0], use_selection=True, export_apply=True, export_yup=True, export_texcoords=False)
if len(args) > 1:
    V.location = (.55, 0, 0)
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.25, .28, .4, 1)
    for loc, e, t in (((-.6, -1.2, 1), 30, .5), ((1, -1, .6), 16, .3), ((.2, -.6, -.8), 6, .8)):
        l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.size = t; o = bpy.data.objects.new("l", l); o.location = loc; sc.collection.objects.link(o)
        o.rotation_euler = (Vector((.25, 0, 0)) - o.location).to_track_quat("-Z", "Y").to_euler()
    c = bpy.data.cameras.new("c"); c.lens = 70; co = bpy.data.objects.new("c", c); co.location = (.27, -2.1, .2); sc.collection.objects.link(co); sc.camera = co
    co.rotation_euler = (Vector((.27, 0, 0)) - co.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.render.resolution_x, sc.render.resolution_y = 1500, 620; sc.render.filepath = args[1]; bpy.ops.render.render(write_still=True)
