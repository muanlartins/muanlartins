"""Models Pisco, the camera filter's mascot head (public/stream/filtros/pisco/), and writes pisco.glb.

  blender -b --factory-startup --python scripts/pisco/modelar.py -- public/stream/filtros/pisco/pisco.glb [preview-folder]

Pisco is an original character: a cream plush speech balloon, the whole of it its face, with petrol blue piping sewn
round its outline, its tail hanging from a lower corner, two felt side buttons and, on top, a text cursor that blinks
(its name). (The first draft, a blue hood with a face cut in it, looked like someone else's character.)
Units are centimetres, three.js's axes (x right, y up, z to the camera), the origin inside the head at its eyes' level.
The parts keep their names: filtros/pisco/index.js moves Haste (the antenna, from its base) and Cursor and drives the
shape keys (Olho*: piscar, feliz; Boca: aberta, sorriso). The occlusion is baked into the vertices' colours.
"""

import math
import sys

import bmesh
import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1 :]
A, B, C, N = 14.2, 12.2, 11.6, 2.65  # the balloon: half sizes and how square it is
bpy.ops.wm.read_factory_settings(use_empty=True)
V = lambda x, y, z: Vector((x, -z, y))  # three.js's axes to Blender's


def spow(v, e):
    return math.copysign(abs(v) ** e, v)


def frente(x, y):
    """The balloon's front surface over (x, y)."""
    return C * max(0.0, 1 - abs(x / A) ** N - abs(y / B) ** N) ** (1 / N)


def material(nome, cor, rug=0.9):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    rgb = [int(cor[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    b.inputs["Base Color"].default_value = (*lin, 1)
    b.inputs["Roughness"].default_value = rug
    return m


PELO = material("Pelo", "#fdeccb")
VIVO = material("Vivo", "#2f9fb0", 0.75)
PRETO = material("Olho", "#14202e", 0.12)
BRILHO = material("Brilho", "#ffffff", 0.2)
ROSA = material("Bochecha", "#f59a8f")
BOCA = material("Boca", "#5a1f33", 0.6)
LINGUA = material("Lingua", "#f07a80", 0.5)
LUZ = material("Cursor", "#ffe27a", 0.35)


def objeto(nome, verts, faces, mat, liso=True):
    me = bpy.data.meshes.new(nome)
    me.from_pydata([V(*v) for v in verts], [], faces)
    o = bpy.data.objects.new(nome, me)
    bpy.context.collection.objects.link(o)
    me.materials.append(mat)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = liso
    return o


def grade(f, nu, nv):
    verts = [f(i / nu * 2 * math.pi, j / nv * math.pi - math.pi / 2) for j in range(nv + 1) for i in range(nu)]
    faces = [(j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i) for j in range(nv) for i in range(nu)]
    return verts, faces


def tubo(nome, pontos, raio, mat, fechado=False, lados=12):
    """A tube along points; `raio` a number or a function of 0..1."""
    r = raio if callable(raio) else lambda k: raio
    P = [Vector(p) for p in pontos]
    n = len(P)
    verts, faces = [], []
    lado = None
    for i, p in enumerate(P):
        a, b = P[(i - 1) % n if fechado else max(0, i - 1)], P[(i + 1) % n if fechado else min(n - 1, i + 1)]
        t = (b - a).normalized()
        ref = lado if lado else (Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0)))
        lado = (ref - t * ref.dot(t)).normalized()
        outro = t.cross(lado)
        for k in range(lados):
            g = k / lados * 2 * math.pi
            verts.append(p + (lado * math.cos(g) + outro * math.sin(g)) * r(i / max(1, n - 1)))
    for i in range(n if fechado else n - 1):
        for k in range(lados):
            j = (i + 1) % n
            faces.append((i * lados + k, i * lados + (k + 1) % lados, j * lados + (k + 1) % lados, j * lados + k))
    if not fechado:
        faces += [tuple(range(lados)), tuple(range((n - 1) * lados, n * lados))]
    return objeto(nome, verts, faces, mat)


# ---------- the balloon and its tail, one skin ----------
vs, fs = grade(lambda u, v: (A * spow(math.cos(v), 2 / N) * spow(math.cos(u), 2 / N), B * spow(math.sin(v), 2 / N), C * spow(math.cos(v), 2 / N) * spow(math.sin(u), 2 / N)), 96, 56)
corpo = objeto("Corpo", vs, fs, PELO)
cauda = []
for i in range(25):
    k = i / 24
    cauda.append((6.6 + 3.2 * k + 4.6 * k * k, -8.2 - 9.4 * k + 1.8 * k**3, 2.5 + 1.5 * k))
rabo = tubo("Rabo", cauda, lambda k: 3.7 * (1 - k) ** 0.8 + 0.55, PELO, lados=28)
bpy.ops.object.select_all(action="DESELECT")
rabo.select_set(True)
corpo.select_set(True)
bpy.context.view_layer.objects.active = corpo
bpy.ops.object.join()
rm = corpo.modifiers.new("r", "REMESH")
rm.mode, rm.voxel_size, rm.use_smooth_shade = "VOXEL", 0.42, True
sm = corpo.modifiers.new("s", "SMOOTH")
sm.factor, sm.iterations = 0.5, 10
de = corpo.modifiers.new("d", "DECIMATE")
de.ratio = 0.3
for nome in ("r", "s", "d"):
    bpy.ops.object.modifier_apply(modifier=nome)
corpo.data.materials.clear()
corpo.data.materials.append(PELO)
for p in corpo.data.polygons:
    p.use_smooth = True

# ---------- what's sewn on the front: 2D shapes laid on the surface ----------
def almofada(nome, contorno, mat, alto, base=0.0, aneis=10, n=56, perfil=0.5, chaves=None):
    """A cushion on the face, domed `alto` over the surface: `contorno(g, s)` its point at angle `g`, `s` of the way
    from its middle line to its outline. `chaves`: {name: outline} as shape keys of the same points."""

    def pontos(f):
        cx, cy = f(0, 0)
        out = [(cx, cy, frente(cx, cy) + base + alto)]
        for a in range(1, aneis + 1):
            s = a / aneis
            for i in range(n):
                px, py = f(i / n * 2 * math.pi, s)
                out.append((px, py, frente(px, py) + base + alto * (1 - s**2.4) ** perfil))
        return out

    faces = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    for a in range(aneis - 1):
        o0, o1 = 1 + a * n, 1 + (a + 1) * n
        faces += [(o0 + i, o1 + i, o1 + (i + 1) % n, o0 + (i + 1) % n) for i in range(n)]
    o = objeto(nome, pontos(contorno), faces, mat)
    if chaves:
        o.shape_key_add(name="Basis")
        for k, f in chaves.items():
            sk = o.shape_key_add(name=k)
            sk.value = 0  # Blender 5 adds them fully on
            for d, p in zip(sk.data, pontos(f)):
                d.co = V(*p)
    return o


# the piping, round the balloon's outline as a balloon's line is drawn (the tail hides where it leaves)
def volta(g):
    return (A + 0.55) * spow(math.cos(g), 2 / N), (B + 0.55) * spow(math.sin(g), 2 / N), 0.8


tubo("Debrum", [volta(i / 160 * 2 * math.pi) for i in range(160)], 0.95, VIVO, True)

elipse = lambda cx, cy, rx, ry: lambda g, s: (cx + rx * s * math.cos(g), cy + ry * s * math.sin(g))


def arco(cx, cy, rx, alt, esp):
    """A crescent as an outline with the ellipse's points: a closed (alt < 0) or a happy (alt > 0) eye."""

    def f(g, s):
        x = s * math.cos(g)
        return cx + rx * x, cy + alt * (1 - x * x) + esp * s * math.sin(g)

    return f


ALTO = 0.4  # over the skin, clear of the face's short fuzz
for lado, s in (("E", -1), ("D", 1)):
    ex, ey = s * 5.0, 0.6
    almofada(f"Olho{lado}", elipse(ex, ey, 1.75, 2.5), PRETO, 0.55, ALTO, chaves={"piscar": arco(ex, ey - 0.2, 1.9, -0.7, 0.5), "feliz": arco(ex, ey - 0.7, 2.0, 1.8, 0.72)})
    almofada(f"Brilho{lado}", elipse(ex - 0.55, ey + 1.0, 0.58, 0.72), BRILHO, 0.12, ALTO + 0.5, aneis=4, n=24)
    almofada(f"Bochecha{lado}", elipse(s * 8.0, -3.3, 1.6, 1.05), ROSA, 0.25, ALTO - 0.05, aneis=6, n=32)


def boca(larg, sobe, abre):
    """The mouth: its corners `sobe` over its middle, open by `abre`."""

    def f(g, s):
        x, y = s * math.cos(g), s * math.sin(g)
        cima = -3.6 + sobe * x * x
        return larg * x, cima + (0.2 * y if y > 0 else (0.2 + abre) * y)

    return f


almofada("Boca", boca(2.0, 0.85, 0.12), BOCA, 0.12, ALTO + 0.06, chaves={"aberta": boca(2.1, 0.4, 3.0), "sorriso": boca(3.0, 1.4, 0.2)})
almofada("Lingua", elipse(0, -4.0, 0.05, 0.03), LINGUA, 0.1, ALTO + 0.14, aneis=6, n=32, chaves={"aberta": elipse(0, -5.55, 1.2, 0.72), "sorriso": elipse(0, -4.0, 0.05, 0.03)})

# ---------- the side buttons ----------
for s in (-1, 1):
    n = 40
    perfil = [(0, 2.7), (1.4, 2.6), (2.6, 2.3), (3.4, 1.7), (3.7, 0.9), (3.7, -0.6)]
    vs = [(s * (A - 0.5 + 2.7), 0.6, -0.5)]
    for r, h in perfil[1:]:
        vs += [(s * (A - 0.5 + h), 0.6 + r * math.sin(i / n * 2 * math.pi), -0.5 + r * math.cos(i / n * 2 * math.pi)) for i in range(n)]
    fs = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    for a in range(len(perfil) - 2):
        fs += [(1 + a * n + i, 1 + (a + 1) * n + i, 1 + (a + 1) * n + (i + 1) % n, 1 + a * n + (i + 1) % n) for i in range(n)]
    objeto(f"Botao{'E' if s < 0 else 'D'}", vs, fs, VIVO)

# ---------- the antenna: a bent stalk and the cursor on it ----------
BASE = Vector((0, B - 0.5, 0.5))
haste = tubo("Haste", [(1.1 * math.sin(k / 16 * math.pi), k / 16 * 4.3, 0) for k in range(17)], lambda k: 0.62 - 0.2 * k, VIVO, lados=16)
gola = tubo("Gola", [(1.35 * math.cos(i / 32 * 2 * math.pi), 0.55, 1.35 * math.sin(i / 32 * 2 * math.pi)) for i in range(32)], 0.5, VIVO, True)
barra = lambda y0, y1, x0, x1, nome, r=0.62: tubo(nome, [(x0 + (x1 - x0) * k / 8, y0 + (y1 - y0) * k / 8, 0) for k in range(9)], lambda k: r * max(0.55, 1 - abs(2 * k - 1) ** 10), LUZ, lados=20)
partes = [barra(4.2, 10.4, 0, 0, "Cursor", 0.6), barra(10.4, 10.4, -1.9, 1.9, "c1", 0.42), barra(4.3, 4.3, -1.9, 1.9, "c2", 0.42)]
bpy.ops.object.select_all(action="DESELECT")
for o in partes:
    o.select_set(True)
bpy.context.view_layer.objects.active = partes[0]
bpy.ops.object.join()
cursor = partes[0]
for o in (haste, gola):
    o.location = V(*BASE)
cursor.parent = haste
bpy.context.view_layer.update()

# ---------- occlusion baked into the vertices' colours ----------
cena = bpy.context.scene
cena.render.engine = "CYCLES"
cena.cycles.samples = 64
mundo = bpy.data.worlds.new("m")
cena.world = mundo
mundo.light_settings.distance = 6
malhas = [o for o in bpy.data.objects if o.type == "MESH"]
for o in malhas:
    o.data.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    o.data.color_attributes.active_color_index = 0
# (the eyes, cheeks and mouth move, and their shade would stay on the skin: they're out of the bake, unshaded)
moveis = [o for o in malhas if o.name.startswith(("Olho", "Brilho", "Boca", "Lingua", "Bochecha"))]
bpy.ops.object.select_all(action="DESELECT")
for o in malhas:
    if o in moveis:
        o.hide_render = True
        for d in o.data.color_attributes[0].data:
            d.color = (1, 1, 1, 1)
    else:
        o.select_set(True)
bpy.context.view_layer.objects.active = corpo
cena.render.bake.target = "VERTEX_COLORS"
bpy.ops.object.bake(type="AO")
for o in moveis:
    o.hide_render = False
bpy.ops.export_scene.gltf(filepath=args[0], export_format="GLB", export_yup=True, export_morph=True, export_morph_normal=True, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_animations=False)
print("tris", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in malhas})

# ---------- previews: front, 3/4, side, back ----------
if len(args) > 1:
    cena.cycles.samples = 16
    cena.render.resolution_x = cena.render.resolution_y = 420
    cena.view_settings.view_transform = "Standard"
    mundo.use_nodes = True
    mundo.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.57, 0.62, 1)
    for pos, e in (((-30, 40, 50), 26000), ((45, 10, 30), 9000), ((0, 35, -50), 16000)):
        l = bpy.data.lights.new("l", "AREA")
        l.energy, l.size = e, 25
        lo = bpy.data.objects.new("l", l)
        lo.location = V(*pos)
        lo.rotation_euler = (-lo.location).to_track_quat("-Z", "Y").to_euler()
        cena.collection.objects.link(lo)
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
    cam.data.lens = 60
    cena.collection.objects.link(cam)
    cena.camera = cam
    for nome, g in (("frente", 0), ("tres-quartos", 38), ("lado", 90), ("costas", 180)):
        r = math.radians(g)
        cam.location = V(72 * math.sin(r), 8, 72 * math.cos(r))
        cam.rotation_euler = (V(0, 1.5, 0) - cam.location).to_track_quat("-Z", "Y").to_euler()
        cena.render.filepath = f"{args[1]}/{nome}.png"
        bpy.ops.render.render(write_still=True)
