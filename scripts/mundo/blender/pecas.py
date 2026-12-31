# The world's pieces in Blender (mundo/estilo.md): everything chubby and rounded, toy proportions, low doors, big windows,
# faces where they fit. Built from code over the Festa's helpers (scripts/festa/blender/base.py). A piece is coloured by
# its material's name (CORES); praca.py writes the colour, a soft gradient and the baked occlusion in the vertices, so
# a whole island is a handful of draws and needs no texture.
#
# Coordinates: the page's, (x, z, y): x east, z towards whoever looks from the south, y up.
import bpy, bmesh, math, os, random, sys
import numpy as np
from mathutils import Vector, Matrix, Euler, noise
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "festa", "blender"))
from base import *

CORES = dict(
    creme="#fff0d4", creme2="#f6d9ae", pessego="#ffc59c", areia="#ffe3b8", coral="#ff806c", coral2="#e4605c", dourado="#ffc845",
    menta="#97e4c6", menta2="#5cc3a4", rosa="#ffb6cf", rosa2="#ff8db4", lilas="#cdbcf6", lilas2="#a893e0", ceu="#a3dcff",
    branco="#fffaf0", madeira="#c98a5a", madeira2="#8f5a3d", navy="#26356e", rocha="#b49ac0", rocha2="#8d79ab", terra="#c79a78",
    grama="#95de7c", grama2="#74cc74", escuro="#3a3560", bochecha="#ff9d9d",
    folha="#8fdc7e", folha2="#5cc98d", cereja="#ffb9d2", cereja2="#ff96bd", luz1="#ff9a7a", luz2="#a6f0d2", flor="#fff3a8", flor2="#ff9fbf", flor3="#b8a4ff",
    magia="#3f74ff", magia2="#9cc0ff", janela="#ffe08a", lampada="#fff0b0", agua="#7fd4ff", nuvem="#ffffff", tela="#24306b",
)
# how each colour is drawn on the page: what glows, moves with the wind, or is water or cloud goes apart
GRUPO = {**{k: "magia" for k in ("magia", "magia2")}, **{k: "brilho" for k in ("janela", "lampada", "luz1", "luz2")}, "agua": "agua", "nuvem": "nuvem", "rocha": "pedra",
         **{k: "vento" for k in ("folha", "folha2", "cereja", "cereja2")}}

def M(nome):
    m = bpy.data.materials.get(nome)
    if not m:
        m = bpy.data.materials.new(nome)
        m.diffuse_color = _rgb(CORES[nome])
    return m
from base import _rgb

TAU = math.tau
def polar(r, a, y=0.0):
    """A point `r` from the middle at angle `a` (0: the south, towards the viewer; growing to the east)."""
    return (math.sin(a) * r, math.cos(a) * r, y)

def suave(o, liso=True):
    for p in o.data.polygons:
        p.use_smooth = liso
    return o

def cx(w, d, h, pos, cor, r=0.12, rot=0.0, **k):
    """A rounded box."""
    return suave(caixa("cx", w, d, h, pos, M(cor), bevel=r, segs=k.pop("segs", 4), rot=rot, **k))

def bola(r, pos, cor, escala=(1, 1, 1), segs=20):
    return esfera("bola", r, pos, M(cor), escala, segs)

def cil(r, h, pos, cor, r2=None, bevel=0.05, verts=28, **k):
    return cilindro("cil", r, h, pos, M(cor), verts=verts, bevel=bevel, segs=3, r2=r2, **k)

def fio(pontos, raio, cor, verts=8):
    return tubo("fio", pontos, raio, M(cor), verts)

def torno(perfil, pos, cor, verts=40, rot=0.0, achatar=1.0, quadrado=0.0):
    """A profile [(radius, height)…] turned about the vertical; `quadrado` (0…1) turns the round into a rounded square."""
    vs, fs = [], []
    n = 4.0
    for r, h in perfil:
        for i in range(verts):
            a = TAU * i / verts
            c, s = math.cos(a), math.sin(a)
            k = 1.0
            if quadrado:
                q = (abs(c) ** 5 + abs(s) ** 5) ** (-1 / 5)
                k = 1 + (q - 1) * quadrado
            vs.append((c * r * k, s * r * k * achatar, h))
    m = len(perfil)
    for j in range(m - 1):
        for i in range(verts):
            a, b = j * verts + i, j * verts + (i + 1) % verts
            fs.append((a, b, b + verts, a + verts))
    if perfil[0][0] > 1e-4: fs.append(tuple(reversed(range(verts))))
    if perfil[-1][0] > 1e-4: fs.append(tuple((m - 1) * verts + i for i in range(verts)))
    me = bpy.data.meshes.new("torno")
    me.from_pydata(vs, [], fs)
    me.update()
    o = objeto("torno", me)
    suave(o)
    o.data.materials.append(M(cor))
    o.location = P(*pos)
    o.rotation_euler = Euler((0, 0, rot))
    return o

def curva(pontos, n=6):
    """A profile smoothed (Catmull-Rom): a few control points make a chubby shape."""
    p = [pontos[0]] + list(pontos) + [pontos[-1]]
    s = []
    for i in range(1, len(p) - 2):
        for k in range(n):
            t = k / n
            s.append(tuple(0.5 * ((2 * p[i][c]) + (-p[i - 1][c] + p[i + 1][c]) * t + (2 * p[i - 1][c] - 5 * p[i][c] + 4 * p[i + 1][c] - p[i + 2][c]) * t * t
                                  + (-p[i - 1][c] + 3 * p[i][c] - 3 * p[i + 1][c] + p[i + 2][c]) * t ** 3) for c in range(len(p[0]))))
    s.append(tuple(pontos[-1]))
    return [(max(0.0, q[0]), *q[1:]) if len(q) == 2 else q for q in s]

def fofo(bolas, cor, voxel=0.12, lisura=4, rugoso=0.0, semente=0):
    """Balls melted into one soft mass: a tree's crown, a bush, a cloud. bolas: [(x, z, y, r)…]"""
    bm = bmesh.new()
    for x, z, y, r in bolas:
        bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r, matrix=Matrix.Translation(P(x, z, y)))
    me = bpy.data.meshes.new("fofo")
    bm.to_mesh(me); bm.free()
    o = objeto("fofo", me)
    r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = voxel
    s = o.modifiers.new("s", "SMOOTH"); s.factor = 0.6; s.iterations = lisura
    aplicar(o)
    if rugoso:
        for v in o.data.vertices:
            n = noise.noise(v.co * (1.1 / max(voxel, 0.05)) * 0.22 + Vector((semente, 0, 0)))
            v.co += v.normal * n * rugoso
    suave(o)
    o.data.materials.append(M(cor))
    return o

# ---------------------------------------------------------------- finished pieces leave the scene
# Blender goes over the whole scene at every step, so a scene of thousands of objects crawls. Each finished piece is
# painted, kept as arrays and taken out; montar() makes one object per group of what was kept.
GUARDADO = {}
PINTURAS = {}
_fundo = [0]

def recolher():
    bpy.context.view_layer.update()
    foram = [o for o in bpy.data.objects if o.type == "MESH"]
    for o in foram:
        me, mw = o.data, o.matrix_world
        n = len(me.vertices)
        if not n: continue
        if not o.get("aberto"): # every closed piece faces out, whichever way it was drawn
            bm = bmesh.new(); bm.from_mesh(me)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(me); bm.free()
        v = np.empty(n * 3, np.float32); me.vertices.foreach_get("co", v)
        v = v.reshape(-1, 3) @ np.array(mw.to_3x3()).T + np.array(mw.translation)
        cantos = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", cantos)
        lados = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get("loop_total", lados)
        liso = np.empty(len(me.polygons), bool); me.polygons.foreach_get("use_smooth", liso)
        nome = me.materials[0].name
        g = GRUPO.get(nome, "solido")
        cor = np.tile(np.array([int(CORES[nome][i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32), (n, 1))
        z0, z1 = v[:, 2].min(), v[:, 2].max()
        if o.get("pintura"):
            cor = PINTURAS[o["pintura"]](v, cor, mw)
        elif z1 - z0 > 0.4 and g not in ("magia", "brilho", "nuvem"):
            # painted: a touch deeper and cooler low, lighter and warmer on top
            t = ((v[:, 2] - z0) / (z1 - z0))[:, None]
            cor = cor * (np.array([0.88, 0.86, 0.93]) + np.array([0.14, 0.16, 0.07]) * t)
        centro = o.get("centro") # a crown is lit as one round thing, not leaf by leaf
        GUARDADO.setdefault(g, []).append((v, cantos, lados, liso, np.clip(cor, 0, 1), None if centro is None else np.array(mw @ Vector(centro))))
    malhas = {o.data for o in foram}
    bpy.data.batch_remove(foram)
    bpy.data.batch_remove([m for m in malhas if m.users == 0])

def montar():
    juntos = {}
    for g, partes in GUARDADO.items():
        base = np.cumsum([0] + [len(p[0]) for p in partes])
        v = np.concatenate([p[0] for p in partes]).astype(np.float32)
        cantos = np.concatenate([p[1] + b for p, b in zip(partes, base)]).astype(np.int32)
        lados = np.concatenate([p[2] for p in partes])
        me = bpy.data.meshes.new(g)
        me.vertices.add(len(v)); me.vertices.foreach_set("co", v.ravel())
        me.loops.add(len(cantos)); me.loops.foreach_set("vertex_index", cantos)
        me.polygons.add(len(lados))
        me.polygons.foreach_set("loop_start", np.concatenate([[0], np.cumsum(lados)[:-1]]).astype(np.int32))
        me.polygons.foreach_set("use_smooth", np.concatenate([p[3] for p in partes]))
        me.update(calc_edges=True); me.validate()
        # normals weighed by area: a wall stays flat to the eye and only its rounded edge turns
        nf = np.empty(len(me.polygons) * 3, np.float32); me.polygons.foreach_get("normal", nf); nf = nf.reshape(-1, 3)
        area = np.empty(len(me.polygons), np.float32); me.polygons.foreach_get("area", area)
        cantos = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", cantos)
        lados = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get("loop_total", lados)
        liso = np.empty(len(me.polygons), bool); me.polygons.foreach_get("use_smooth", liso)
        face = np.repeat(np.arange(len(lados)), lados)
        soma = np.zeros((len(v), 3))
        for k in range(3): soma[:, k] = np.bincount(cantos, (nf[:, k] * area)[face], len(v))
        soma /= np.maximum(np.linalg.norm(soma, axis=1, keepdims=True), 1e-12)
        for p, b in zip(partes, base):
            if p[5] is None: continue
            d = p[0] - p[5]; d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
            m = d * 0.6 + soma[b:b + len(d)] * 0.4
            soma[b:b + len(d)] = m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)
        me.normals_split_custom_set(np.where(liso[face][:, None], soma[cantos], nf[face]))
        c = np.ones((len(v), 4), np.float32); c[:, :3] = np.concatenate([p[4] for p in partes])
        me.color_attributes.new("Col", "FLOAT_COLOR", "POINT").data.foreach_set("color", c.ravel())
        o = bpy.data.objects.new(g, me); bpy.context.scene.collection.objects.link(o)
        me.materials.append(bpy.data.materials.new("m_" + g))
        juntos[g] = o
        print(g, len(v), "verts", len(lados), "faces", flush=True)
    return juntos

def grupo(f, pos, rot=0.0, escala=1.0):
    """What `f()` builds at the origin (its front to +z), moved, turned and scaled as one."""
    if not _fundo[0]: recolher()
    antes = set(bpy.data.objects)
    _fundo[0] += 1
    f()
    _fundo[0] -= 1
    m = Matrix.Translation(P(*pos)) @ Matrix.Rotation(rot, 4, "Z") @ Matrix.Scale(escala, 4)
    for o in set(bpy.data.objects) - antes:
        o.matrix_basis = m @ o.matrix_basis
    if not _fundo[0]: recolher()

# ---------------------------------------------------------------- faces: what makes a thing somebody
def carinha(x, z, y, k=1.0, boca="sorriso", cor="escuro"):
    """Two eyes, a mouth and cheeks on a front (+z), centred at (x, y)."""
    for s in (-1, 1):
        bola(0.11 * k, (x + s * 0.34 * k, z, y + 0.06 * k), cor, (0.8, 1.25, 0.45), 16)
        bola(0.035 * k, (x + s * 0.34 * k - 0.03 * k, z + 0.045 * k, y + 0.12 * k), "branco", (1, 1, 0.5), 10)
        bola(0.10 * k, (x + s * 0.58 * k, z - 0.01, y - 0.12 * k), "bochecha", (1.25, 0.7, 0.35), 14)
    n = 9
    arco = [(x + (i / (n - 1) - 0.5) * 0.3 * k, z + 0.03 * k, y - 0.1 * k - math.sin(math.pi * i / (n - 1)) * 0.1 * k) for i in range(n)]
    fio(arco, 0.026 * k, cor)

def sigma_forma(k=1.0, esp=0.16, cor="magia"):
    """The Σ, chubby, standing at the origin."""
    p = [(0.5, 0.34), (0.5, 0.56), (-0.52, 0.56), (-0.52, 0.36), (-0.02, 0.0), (-0.52, -0.36), (-0.52, -0.56), (0.5, -0.56), (0.5, -0.34), (-0.16, -0.34), (0.27, 0.0), (-0.16, 0.34)]
    o = contorno_plano("sigma", [(a * k, b * k) for a, b in p], esp * k, (0, 0, 0), M(cor))
    bpy.context.view_layer.update()
    for v in o.data.vertices: v.co.z -= esp * k / 2
    b = o.modifiers.new("b", "BEVEL"); b.width = 0.085 * k; b.segments = 5; b.limit_method = "ANGLE"; b.angle_limit = 0.6
    aplicar(o); suave(o)
    o.rotation_euler = Euler((math.pi / 2, 0, 0))
    return o

# ---------------------------------------------------------------- windows, doors, lamps
def janela(x, z, y, r=0.36, moldura="branco", vidro="janela", florida=False):
    """A round window on a front (+z), lit from inside."""
    o = cil(r * 1.22, 0.12, (x, z, y), moldura, bevel=0.05, rx=0, base=False); o.rotation_euler = Euler((math.pi / 2, 0, 0))
    o = cil(r, 0.16, (x, z, y), vidro, bevel=0.03, base=False); o.rotation_euler = Euler((math.pi / 2, 0, 0))
    cx(0.05, 0.05, r * 2, (x, z + 0.09, y - r), moldura, 0.02)
    cx(r * 2, 0.05, 0.05, (x, z + 0.09, y - 0.025), moldura, 0.02)
    if florida:
        cx(r * 2.5, 0.26, 0.2, (x, z + 0.14, y - r * 1.22 - 0.2), "madeira", 0.06)
        for i in range(5):
            bola(0.1, (x + (i - 2) * r * 0.5, z + 0.16, y - r * 1.22 + 0.05), ("flor2", "flor", "cereja2", "flor3", "flor2")[i], segs=10)

def porta(x, z, w=0.95, h=1.45, cor="coral", moldura="branco"):
    """A low door with a round top."""
    def arco(w, h, e, zz, c):
        r = w / 2
        pts = [(-r, 0), (r, 0)] + [(r * math.cos(a), h - r + r * math.sin(a)) for a in [math.pi * i / 14 for i in range(15)]]
        o = contorno_plano("arco", pts, e, (0, 0, 0), M(c))
        o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(x, zz + e, 0)
        b = o.modifiers.new("b", "BEVEL"); b.width = 0.035; b.segments = 3; b.limit_method = "ANGLE"; b.angle_limit = 0.9
        aplicar(o); suave(o)
    arco(w + 0.28, h + 0.14, 0.12, z - 0.02, moldura)
    arco(w, h, 0.16, z, cor)
    bola(0.05, (x + w * 0.3, z + 0.2, h * 0.45), "dourado", segs=12)
    o = cil(0.16, 0.2, (x, z + 0.06, h * 0.68), "janela", bevel=0.03, base=False); o.rotation_euler = Euler((math.pi / 2, 0, 0))
    cx(w + 0.5, 0.5, 0.12, (x, z + 0.3, 0), "creme2", 0.05)

def poste(x, z, y=0.0, h=2.3, cor="navy"):
    cil(0.16, 0.14, (x, z, y), cor, bevel=0.05)
    fio([(x, z, y + 0.1), (x, z, y + h)], 0.05, cor)
    bola(0.07, (x, z, y + h * 0.55), "dourado", segs=12)
    torno(curva([(0.05, 0), (0.17, 0.04), (0.2, 0.22), (0.13, 0.4), (0.05, 0.42)]), (x, z, y + h - 0.02), "lampada", 18)
    torno(curva([(0.25, 0.0), (0.2, 0.08), (0.05, 0.2), (0.0, 0.26)]), (x, z, y + h + 0.36), "coral", 18)
    bola(0.045, (x, z, y + h + 0.64), "dourado", segs=10)

def varal(a, b, folga=0.5, n=9):
    """Paper lanterns on a string between two points."""
    pts = [tuple(a[c] + (b[c] - a[c]) * t - (4 * folga * t * (1 - t) if c == 2 else 0) for c in range(3)) for t in [i / 24 for i in range(25)]]
    fio(pts, 0.014, "navy", 6)
    for i in range(1, n):
        p = pts[round(24 * i / n)]
        c = ("lampada", "luz1", "lampada", "luz2")[i % 4]
        torno(curva([(0.03, 0.2), (0.12, 0.14), (0.14, 0.0), (0.12, -0.12), (0.03, -0.18)], 3), (p[0], p[1], p[2] - 0.2), c, 12)

# ---------------------------------------------------------------- plants
def folhas(bolas, cor, n, tam, semente=0, base=-0.55):
    """Leaves laid over balls like scales, each a little dome: what makes a crown read as leaves and frays its edge."""
    Q = random.Random(semente)
    peso = [b[3] ** 2 for b in bolas]
    vs, fs, tons = [], [], []
    for _ in range(n * 3):
        if len(tons) >= n: break
        x, z, y, r = Q.choices(bolas, peso)[0]
        h = Q.uniform(base, 1); a = Q.random() * TAU; k = math.sqrt(max(0, 1 - h * h))
        d = Vector((math.sin(a) * k, -math.cos(a) * k, h))
        c = P(x, z, y) + d * r * 1.02
        if any((c - P(*b[:3])).length < b[3] * 0.94 for b in bolas): continue # inside another ball
        nrm = (d + Vector((Q.uniform(-.3, .3), Q.uniform(-.3, .3), Q.uniform(-.15, .4)))).normalized()
        # the tip hangs down the ball
        baixo = (Vector((0, 0, -1)) - nrm * -nrm.z); baixo = baixo.normalized() if baixo.length > 0.05 else Vector((1, 0, 0))
        lado = nrm.cross(baixo)
        t = tam * Q.uniform(0.75, 1.25)
        b0 = len(vs)
        vs.append(c + nrm * t * 0.22)
        for u, w in ((-0.75, 0), (-0.45, 0.55), (0.2, 0.6), (0.75, 0.3), (1.05, 0), (0.75, -0.3), (0.2, -0.6), (-0.45, -0.55)):
            vs.append(c + baixo * u * t + lado * w * t - nrm * t * 0.06)
        fs += [(b0, b0 + 1 + i, b0 + 1 + (i + 1) % 8) for i in range(8)]
        tons.append((h, Q.random()))
    me = bpy.data.meshes.new("folhas"); me.from_pydata(vs, [], fs); me.update()
    o = objeto("folhas", me); suave(o); me.materials.append(M(cor))
    o["aberto"] = 1
    o["pintura"] = "folhas"
    return o

def _folhas(v, cor, mw):
    z0, z1 = v[:, 2].min(), v[:, 2].max()
    n = len(v) // 9
    f = np.repeat(np.arange(n), 9)
    R_ = np.random.default_rng(n)
    t = ((v[::9, 2] - z0) / (z1 - z0))[f][:, None]
    ruido = R_.uniform(-0.05, 0.065, n)[f][:, None]
    c = cor * (0.84 + 0.2 * t) + np.array([0.10, 0.07, -0.02]) * t ** 2 + ruido
    c[::9] += 0.025 # each leaf's middle catches the light
    return c
PINTURAS["folhas"] = _folhas

def arvore(x, z, y=0.0, k=1.0, cor="folha", semente=0):
    R = random.Random(semente)
    torno(curva([(0.42 * k, -0.1), (0.22 * k, 0.25), (0.15 * k, 0.9 * k), (0.2 * k, 1.75 * k)]), (x, z, y), "madeira2", 14)
    bs = [(x, z, y + 2.5 * k, 1.0 * k)]
    for i in range(6):
        a = TAU * i / 6 + R.random() * 0.6
        r = (0.72 + R.random() * 0.25) * k
        bs.append((x + math.sin(a) * r, z + math.cos(a) * r, y + (2.1 + R.random() * 0.4) * k, (0.6 + R.random() * 0.2) * k))
    for i in range(3):
        a = TAU * i / 3 + R.random()
        bs.append((x + math.sin(a) * 0.45 * k, z + math.cos(a) * 0.45 * k, y + (3.05 + R.random() * 0.25) * k, (0.55 + R.random() * 0.15) * k))
    centro = tuple(P(x, z, y + 2.1 * k))
    fofo(bs, cor, 0.17 * k, 3)["centro"] = centro
    folhas(bs, cor, 330, 0.23 * k, semente)["centro"] = centro

def moita(x, z, y=0.0, k=1.0, cor="folha2", flores=None, semente=0):
    R = random.Random(semente)
    fofo([(x + R.uniform(-0.45, 0.45) * k, z + R.uniform(-0.3, 0.3) * k, y + 0.22 * k, R.uniform(0.28, 0.42) * k) for _ in range(6)], cor, 0.1 * k, 3, 0.0, semente)
    R = random.Random(semente)
    folhas([(x + R.uniform(-0.45, 0.45) * k, z + R.uniform(-0.3, 0.3) * k, y + 0.22 * k, R.uniform(0.28, 0.42) * k) for _ in range(6)], cor, 70, 0.13 * k, semente, 0.0)
    for i in range(9 if flores else 0):
        a = R.random() * TAU
        bola(0.065 * k, (x + math.sin(a) * 0.5 * k, z + math.cos(a) * 0.42 * k, y + (0.3 + R.random() * 0.25) * k), flores, segs=8)

def florzinha(x, z, y, cor, k=1.0):
    for i in range(5):
        a = TAU * i / 5
        bola(0.05 * k, (x + math.sin(a) * 0.055 * k, z + math.cos(a) * 0.055 * k, y + 0.12 * k), cor, (1, 0.6, 1), 8)
    bola(0.035 * k, (x, z, y + 0.14 * k), "dourado", segs=8)

# ---------------------------------------------------------------- street furniture
def banco(cor="coral"):
    for s in (-1, 1):
        torno(curva([(0.13, 0), (0.09, 0.15), (0.1, 0.36)], 3), (s * 0.6, 0, 0), "navy", 12)
    cx(1.6, 0.5, 0.12, (0, 0, 0.36), cor, 0.055)
    cx(1.6, 0.12, 0.42, (0, -0.26, 0.56), cor, 0.055, rx=0.14)

def correio():
    cil(0.1, 0.55, (0, 0, 0), "navy")
    cx(0.7, 0.5, 0.75, (0, 0, 0.5), "coral", 0.22, segs=6)
    cx(0.42, 0.06, 0.07, (0, 0.25, 1.02), "escuro", 0.03)
    carinha(0, 0.26, 0.82, 0.42)
    cx(0.06, 0.06, 0.4, (0.4, 0, 0.9), "dourado", 0.025)
    cx(0.06, 0.24, 0.16, (0.4, 0.1, 1.2), "dourado", 0.025)

def placa_obra():
    """The roadmap's lot: fence, crane and a sign with a face."""
    for i in range(6):
        cx(0.56, 0.12, 0.95, (-1.75 + i * 0.7, 1.5, 0), ("coral", "branco")[i % 2], 0.06)
    cx(4.4, 0.1, 0.12, (0, 1.42, 0.55), "madeira", 0.04)
    for a, b in ((-1.6, -1), (1.4, -1.2), (0, -0.4)): cx(1.0, 0.8, 0.55, (a, b, 0), "areia", 0.12)
    cx(0.42, 0.42, 4.6, (0.9, -0.9, 0), "dourado", 0.08)
    cx(4.2, 0.36, 0.36, (-0.3, -0.9, 4.4), "dourado", 0.09)
    cx(0.8, 0.8, 0.7, (0.9, -0.9, 3.75), "ceu", 0.2)
    cx(0.6, 0.55, 0.6, (1.75, -0.9, 3.95), "coral2", 0.12)
    fio([(-1.9, -0.9, 4.45), (-1.9, -0.9, 2.9)], 0.025, "navy")
    cx(0.8, 0.8, 0.8, (-1.9, -0.9, 2.1), "lilas", 0.12)

# ---------------------------------------------------------------- Zosia and Lumi, Luan's cats
def _pelo(v, cor, mw):
    """White below and in front, brown with dark stripes on the back; in the cat's own space."""
    inv = np.array(mw.inverted())
    q = v @ inv[:3, :3].T + inv[:3, 3]
    x, frente, y = q[:, 0], -q[:, 1], q[:, 2]
    listra = np.sin(frente * 26 + np.abs(x) * 7 + y * 8) > 0.25
    dorso = (frente < 0.05 - 0.12 * (y > 0.42)) & (y > 0.17)
    c = np.tile(np.array([1.0, 0.97, 0.92], np.float32), (len(v), 1))
    c[dorso] = (0.70, 0.55, 0.45)
    c[dorso & listra] = (0.24, 0.24, 0.32)
    return c
PINTURAS["gata"] = _pelo

def gata(nariz="rosa2", deitada=False, k=1.0):
    """Sitting up (Lumi, pink nose) or lying (Zosia, black nose)."""
    if deitada:
        corpo = [(0, -0.28, 0.17, 0.19), (0, -0.08, 0.19, 0.18), (0, 0.12, 0.2, 0.17), (0, 0.26, 0.3, 0.13), (0.09, 0.4, 0.06, 0.06), (0.1, 0.52, 0.055, 0.06), (-0.09, 0.4, 0.06, 0.06), (-0.1, 0.52, 0.055, 0.06), (0.17, -0.2, 0.09, 0.1)]
        cab = (0, 0.33, 0.52)
        rabo = [(0.05, -0.42, 0.12), (0.22, -0.5, 0.08), (0.38, -0.36, 0.06), (0.42, -0.14, 0.06), (0.36, 0.04, 0.06)]
    else:
        corpo = [(0, -0.16, 0.2, 0.22), (0, -0.05, 0.36, 0.18), (0, 0.06, 0.5, 0.14), (0.07, 0.16, 0.3, 0.07), (0.07, 0.18, 0.15, 0.06), (0.07, 0.2, 0.055, 0.07), (-0.07, 0.16, 0.3, 0.07), (-0.07, 0.18, 0.15, 0.06), (-0.07, 0.2, 0.055, 0.07), (0.17, 0.02, 0.08, 0.09), (-0.17, 0.02, 0.08, 0.09)]
        cab = (0, 0.12, 0.74)
        rabo = [(0, -0.36, 0.1), (0.2, -0.38, 0.06), (0.36, -0.22, 0.055), (0.38, 0.0, 0.055), (0.28, 0.16, 0.055)]
    o = fofo(corpo, "branco", 0.03, 5); o["pintura"] = "gata"
    fino = curva(rabo, 5)
    for i, p in enumerate(fino):
        bola(0.052, p, "madeira" if (i // 2) % 2 else "navy", segs=10)
    bola(0.06, fino[-1], "branco" if deitada else "navy", segs=10)
    x, z, y = cab
    c = fofo([(x, z, y, 0.2), (x + 0.07, z + 0.05, y - 0.05, 0.13), (x - 0.07, z + 0.05, y - 0.05, 0.13)], "branco", 0.03, 5)
    c["pintura"] = "cabeca"
    c["cy"], c["cz"] = y, z
    for s in (-1, 1):
        for r1, h, dz, cor in ((0.105, 0.27, 0, "madeira"), (0.07, 0.2, 0.035, "rosa")):
            e = cilindro("orelha", r1, h, (x + s * 0.125, z - 0.02 + dz, y + 0.1), M(cor), verts=16, r2=0.012, bevel=0.01, rz=s * 0.24, rx=-0.05)
        bola(0.048, (x + s * 0.078, z + 0.165, y + 0.015), "dourado" if deitada else "menta2", (1, 1.1, 0.5), 14)
        bola(0.03, (x + s * 0.078, z + 0.183, y + 0.015), "escuro", (0.7, 1.15, 0.5), 12)
        bola(0.01, (x + s * 0.078 - 0.012, z + 0.197, y + 0.032), "branco", segs=8)
        for d in (-0.02, 0.015): fio([(x + s * 0.1, z + 0.15, y - 0.055), (x + s * 0.27, z + 0.12, y - 0.05 + d * 2)], 0.004, "branco", 4)
    bola(0.022, (x, z + 0.2, y - 0.045), nariz, (1.2, 0.8, 0.7), 10)
    fio([(x - 0.04, z + 0.185, y - 0.085), (x - 0.02, z + 0.192, y - 0.095), (x, z + 0.195, y - 0.07), (x + 0.02, z + 0.192, y - 0.095), (x + 0.04, z + 0.185, y - 0.085)], 0.006, "escuro", 6)

def _cabeca(v, cor, mw):
    inv = np.array(mw.inverted()); q = v @ inv[:3, :3].T + inv[:3, 3]
    m = (q.min(0) + q.max(0)) / 2
    x, frente, y = q[:, 0] - m[0], -(q[:, 1] - m[1]), q[:, 2] - m[2]
    c = np.tile(np.array([1.0, 0.97, 0.92], np.float32), (len(v), 1))
    marrom = (y > 0.0) & (np.abs(x) > 0.028 + 0.0 * y) | (frente < 0.0) | ((np.abs(x) > 0.11) & (y > -0.06))
    c[marrom] = (0.70, 0.55, 0.45)
    c[marrom & (np.sin(x * 95) > 0.45) & (y > 0.08)] = (0.24, 0.24, 0.32)
    return c
PINTURAS["cabeca"] = _cabeca

def tufo(x, z, y, k=1.0, semente=0):
    """A tuft of grass: a few curved blades."""
    Q = random.Random(semente)
    vs, fs = [], []
    for i in range(5):
        a, inc, h = Q.random() * TAU, Q.uniform(0.1, 0.4), Q.uniform(0.16, 0.3) * k
        d, l = Vector((math.sin(a), math.cos(a), 0)), Vector((math.cos(a), -math.sin(a), 0)) * 0.035 * k
        b = P(x, z, y) + d * Q.uniform(0, 0.1) * k
        n = len(vs)
        vs += [b - l, b + l, b + d * inc * h * 0.5 + l * 0.8 + Vector((0, 0, h * 0.6)), b + d * inc * h * 0.5 - l * 0.8 + Vector((0, 0, h * 0.6)), b + d * inc * h * 1.6 + Vector((0, 0, h))]
        fs += [(n, n + 1, n + 2, n + 3), (n + 3, n + 2, n + 4)]
    return vs, fs
