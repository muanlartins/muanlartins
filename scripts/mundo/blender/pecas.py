# The world's pieces in Blender (mundo/estilo.md): everything chubby and rounded, toy proportions, low doors, big windows,
# no faces on buildings. Built from code over the Festa's helpers (scripts/festa/blender/base.py). A piece is coloured by
# its material's name (CORES); praca.py writes the colour, a soft gradient and the baked occlusion in the vertices, so
# a whole island is a handful of draws. What it's painted with (TEX: plaster, boards, bricks…) goes with each vertex as
# its UV: which tile of the painted textures (scripts/mundo/texturas/) and which way the piece is turned, so the page
# lays the tile along the piece. "creme|tabua" asks for a colour in another tile than its usual.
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
    magia="#3f74ff", magia2="#9cc0ff", janela="#ffe08a", lampada="#fff0b0", agua="#7fd4ff", nuvem="#ffffff", tela="#24306b", asfalto="#b3a6cf", tijolo="#e08a78", telha1="#ff7d68", telha2="#5a78c9", telha3="#4fb59a", telha4="#a184dc", telha5="#e0787f", telha6="#e9a94f", manteiga="#ffe7a6", sigma="#3f74ff", mostrador="#fff3cf",
)
# how each colour is drawn on the page: what glows, moves with the wind, or is water or cloud goes apart
GRUPO = {**{k: "magia" for k in ("magia", "magia2")}, **{k: "brilho" for k in ("mostrador", "janela", "lampada", "luz1", "luz2")}, "agua": "agua", "nuvem": "nuvem", "rocha": "pedra", "sigma": "sigma",
         **{k: "vento" for k in ("folha", "folha2", "cereja", "cereja2")}}

# the painted textures' tiles, in the order of texturas/pintar.py (0: only the colour)
TEX = {k: i for i, k in enumerate(("nada", "reboco", "madeira", "tabua", "pedra", "rocha", "grama", "folhagem", "tijolo", "pedrinhas"))}
TEX_DE = {**{k: "reboco" for k in ("creme", "pessego", "rosa", "menta", "ceu", "lilas", "lilas2", "coral", "manteiga")}, **{k: "madeira" for k in ("madeira", "madeira2")},
          **{k: "pedra" for k in ("creme2", "areia", "branco", *(f"telha{i}" for i in range(1, 7)))}, "rocha": "rocha", "rocha2": "rocha", "grama": "grama", "tijolo": "tijolo", "asfalto": "pedrinhas",
          **{k: "folhagem" for k in ("folha", "folha2", "cereja", "cereja2")}}

def M(nome):
    m = bpy.data.materials.get(nome)
    if not m:
        m = bpy.data.materials.new(nome)
        m.diffuse_color = _rgb(CORES[nome.split('|')[0]])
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
        nome, _, tex = me.materials[0].name.partition("|")
        tex = TEX[tex or TEX_DE.get(nome, "nada")]
        if tex == TEX["pedra"] and min(np.ptp(v[:, 0]), np.ptp(v[:, 1])) < 0.12: tex = 0 # a thin thing is only its colour
        giro = (math.atan2(mw[1][0], mw[0][0]) / TAU) % 1.0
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
        GUARDADO.setdefault(g, []).append((v, cantos, lados, liso, np.clip(cor, 0, 1), None if centro is None else np.array(mw @ Vector(centro)), (tex + 0.5) / 16, giro, nome))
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
        if g == "brilho": c[:, 3] = np.concatenate([np.full(len(p[0]), 0.3 if p[8] == "mostrador" else 1.0) for p in partes]) # how much it glows
        me.color_attributes.new("Col", "FLOAT_COLOR", "POINT").data.foreach_set("color", c.ravel())
        uv = np.concatenate([np.tile(np.array([p[6], p[7]], np.float32), (len(p[0]), 1)) for p in partes])
        me.uv_layers.new(name="UVMap").data.foreach_set("uv", uv[cantos].ravel())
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

def _dentro(p, d):
    """The outline `p` (counterclockwise) moved in by `d`, its corners kept sharp."""
    n, r = len(p), []
    for i in range(n):
        a, b, c = Vector(p[i - 1]), Vector(p[i]), Vector(p[(i + 1) % n])
        u, w = (b - a).normalized(), (c - b).normalized()
        nu, nw = Vector((-u.y, u.x)), Vector((-w.y, w.x))
        r.append(tuple(b + (nu + nw) * (d / max(0.2, 1 + nu.dot(nw)))))
    return r

def sigma_forma(k=1.0, esp=0.34, cor="sigma"):
    """The Σ, standing at the origin: straight strokes of one weight, sharp corners as the brand's mark, cut like a gem."""
    p = [(0.56, 0.74), (-0.56, 0.74), (-0.56, 0.575), (0.0, 0.0), (-0.56, -0.575), (-0.56, -0.74), (0.56, -0.74), (0.56, -0.385), (0.385, -0.385), (0.33, -0.525),
         (-0.21, -0.525), (0.30, 0.0), (-0.21, 0.525), (0.33, 0.525), (0.385, 0.385), (0.56, 0.385)]
    p = [(a * k, b * k) for a, b in p]
    q = _dentro(p, 0.055 * k)
    n, e = len(p), esp * k / 2
    # the front is +z of the page: Blender's -y
    vs = [(x, -e * 0.55, y) for x, y in p] + [(x, e * 0.55, y) for x, y in p] + [(x, -e, y) for x, y in q] + [(x, e, y) for x, y in q]
    fs = [tuple(range(2 * n, 3 * n)), tuple(reversed(range(3 * n, 4 * n)))]
    for i in range(n):
        j = (i + 1) % n
        fs += [(i, j, 2 * n + j, 2 * n + i), (n + j, n + i, 3 * n + i, 3 * n + j), (n + i, n + j, j, i)]
    me = bpy.data.meshes.new("sigma"); me.from_pydata(vs, [], fs); me.update()
    o = objeto("sigma", me); suave(o, False); me.materials.append(M(cor))
    return o

_FONTE = [None]
def letreiro(texto, tam, pos, cor="lampada", esp=0.06, peso=0.018):
    """Raised letters on a front (+z), centred at `pos`."""
    if not _FONTE[0]:
        _FONTE[0] = bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "brand", "fonts", "SpaceGrotesk.ttf"))
    cu = bpy.data.curves.new("letras", "FONT")
    cu.body, cu.font, cu.size, cu.extrude, cu.offset, cu.align_x, cu.align_y = texto, _FONTE[0], tam, esp / 2, peso * tam, "CENTER", "CENTER"
    cu.resolution_u = 4
    ob = bpy.data.objects.new("letras_c", cu); bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)
    o = objeto("letras", me); suave(o, False); me.materials.clear(); me.materials.append(M(cor))
    o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(*pos)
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

# ---------------------------------------------------------------- roofs: shingles laid one by one
def escamas(sup, linhas, colunas, cor, semente=0, volta=True, solta=0.0):
    """Shingles over a surface. sup(u, t) → a Blender point, u along the row, t from the eave (0) to the top (1);
    colunas(t) how many in the row at t. `volta`: the row closes on itself."""
    Q = random.Random(semente)
    vs, fs = [], []
    for j in range(linhas):
        t0 = j / linhas
        n = max(4, round(colunas(t0)))
        for i in range(n + (0 if volta else (j % 2))):
            u = (i + (0.5 if volta else (0.0 if j % 2 else 0.5)) * (1 if not volta else (j % 2))) / n
            m = 0.5 / n
            if not volta:
                u = min(max(u, m * 0.5), 1 - m * 0.5)
            b0 = len(vs)
            comp = 1.55 / linhas
            esc = 1 + Q.uniform(-0.04, 0.04)
            for tt, sobe in ((min(1, t0 + comp), -0.012), (t0 + comp * 0.42, 0.028), (t0 + 0.0, 0.052), (t0, -0.02)):
                for s in (-1, -0.55, 0, 0.55, 1):
                    q = min(1.0, max(0.0, tt + (abs(s) ** 2.4 * 0.42 / linhas if tt <= t0 + 1e-6 else 0)))
                    uu = u + s * m * 0.965 * esc
                    if not volta: uu = min(max(uu, 0), 1)
                    p = Vector(sup(uu, q))
                    e = 1e-3
                    if volta: du = Vector(sup(uu + e, q)) - Vector(sup(uu - e, q))
                    else: du = Vector(sup(min(uu + e, 1), q)) - Vector(sup(max(uu - e, 0), q))
                    dt = Vector(sup(uu, min(q + e, 1))) - Vector(sup(uu, max(q - e, 0)))
                    nm = du.cross(dt); nm = nm.normalized() if nm.length > 1e-12 else Vector((0, 0, 1))
                    vs.append(p + nm * (sobe + 0.014 * (1 - s * s) + solta))
            for a in range(3):
                for b in range(4):
                    k = b0 + a * 5 + b
                    fs.append((k, k + 5, k + 6, k + 1))
    me = bpy.data.meshes.new("escamas"); me.from_pydata(vs, [], fs); me.update()
    o = objeto("escamas", me); suave(o); me.materials.append(M(cor))
    o["aberto"] = 1; o["pintura"] = "telhas"
    return o
def _telhas(v, cor, mw):
    n = len(v) // 20
    R_ = np.random.default_rng(n)
    tom = np.repeat(R_.normal(0, 0.035, n), 20)[:, None]
    quente = np.repeat(R_.normal(0, 0.02, n), 20)[:, None] * np.array([1, 0, -1])
    z = ((v[:, 2] - v[:, 2].min()) / max(1e-6, np.ptp(v[:, 2])))[:, None]
    fila = np.tile(np.repeat(np.array([-0.17, -0.03, 0.05, -0.12]), 5), n)[:, None] # tucked under the next: darker
    return cor * (0.93 + 0.11 * z) + tom + quente + fila * cor
PINTURAS["telhas"] = _telhas

def sup_torno(perfil, pos=(0, 0, 0), quadrado=0.0):
    """The surface of a turned profile (from its eave to its tip), for escamas()."""
    ac = [0.0]
    for a, b in zip(perfil, perfil[1:]): ac.append(ac[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    o = P(*pos)
    def f(u, t):
        d = min(max(t, 0), 1) * ac[-1]
        i = 0
        while i < len(ac) - 2 and ac[i + 1] < d: i += 1
        k = (d - ac[i]) / max(1e-9, ac[i + 1] - ac[i])
        r = perfil[i][0] + (perfil[i + 1][0] - perfil[i][0]) * k; h = perfil[i][1] + (perfil[i + 1][1] - perfil[i][1]) * k
        a = TAU * u; c, s = math.cos(a), math.sin(a)
        q = 1 + ((abs(c) ** 5 + abs(s) ** 5) ** (-1 / 5) - 1) * quadrado
        return Vector((c * r * q, s * r * q, h)) + o
    f.raio = lambda t: math.hypot(*(f(0, t) - o)[:2])
    f.comp = ac[-1]
    return f

def telhado_redondo(perfil, y, cor, quadrado=0.0, telha=0.34, pos=(0, 0), semente=0):
    """A turned roof covered in shingles, its white eave."""
    r0, h0 = perfil[0]
    torno(perfil, (*pos, y), cor, 48, quadrado=quadrado)
    torno(curva([(r0 * 0.9, h0 - 0.1), (r0 * 1.0, h0 - 0.05), (r0 * 0.985, h0 + 0.05)]), (*pos, y), "branco", 48, quadrado=quadrado)
    s = sup_torno(perfil, (*pos, y), quadrado)
    escamas(s, max(3, round(s.comp / (telha * 0.72))), lambda t: TAU * s.raio(t) / telha, cor, semente)

def telhado_aguas(w, d, h, y, cor, telha=0.34, semente=0, curvo=0.42, parede=None):
    """A gable roof, its ridge along z, its two sides sweeping out at the eaves. w and d with the overhang."""
    hw = w / 2
    alt = lambda t: h * ((1 - curvo) * t + curvo * t * t)
    n = 10
    for s in (-1, 1):
        f = lambda u, t, s=s: Vector((s * hw * (1 - t), -(d / 2 - u * d) * s, y + alt(t))) # u runs so the outside faces out
        vs, fs = [], []
        for b in (0.0, -0.13):
            for i in range(n + 1):
                for u in (0, 1): vs.append(f(u, i / n) + Vector((0, 0, b)))
        m = 2 * (n + 1)
        for i in range(n):
            a = 2 * i
            fs += [(a, a + 1, a + 3, a + 2), (m + a + 2, m + a + 3, m + a + 1, m + a), (a, a + 2, m + a + 2, m + a), (a + 3, a + 1, m + a + 1, m + a + 3)]
        fs.append((1, 0, m, m + 1)); fs.append((2 * n, 2 * n + 1, m + 2 * n + 1, m + 2 * n))
        me = bpy.data.meshes.new("agua_"); me.from_pydata(vs, [], fs); me.update(); o = objeto("agua_", me); suave(o, False); me.materials.append(M(cor))
        comp = math.hypot(hw, h)
        escamas(f, max(3, round(comp / (telha * 0.72))), lambda t: d / telha, cor, semente + (s > 0), volta=False)
        for z in (-d / 2, d / 2): # barge boards
            fio([(s * hw * (1 - i / n), z, y + alt(i / n) - 0.03) for i in range(n + 1)], 0.075, "branco", 8)
        fio([(s * hw, -d / 2, y - 0.03), (s * hw, d / 2, y - 0.03)], 0.06, "branco", 8)
    fio([(0, -d / 2 - 0.02, y + h + 0.03), (0, d / 2 + 0.02, y + h + 0.03)], 0.085, cor, 8)
    if parede: # the gables under it
        for z in parede[1]:
            pw = parede[2] / 2
            t0 = 1 - pw / hw
            pts = [(-pw, y - 0.3), (pw, y - 0.3)] + [(hw * (1 - t), y + alt(t) - 0.09) for t in [t0 + (1 - t0) * i / 6 for i in range(7)]] + [(-hw * (1 - t), y + alt(t) - 0.09) for t in [1 - (1 - t0) * i / 6 for i in range(1, 7)]]
            o = contorno_plano("oitao", pts, 0.16, (0, 0, 0), M(parede[0])); suave(o, False)
            o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(0, z + 0.08, 0)

# ---------------------------------------------------------------- a house's parts
def vidraca(x, z, y, w=0.72, h=0.95, moldura="branco", folhas_=None, florida=False, luz=True):
    """A sash window with a round-cornered frame, shutters and a flower box."""
    cx(w + 0.2, 0.1, h + 0.2, (x, z, y - 0.1), moldura, 0.045, segs=2)
    cx(w, 0.12, h, (x, z + 0.02, y), "janela", 0.05, segs=2)
    cx(0.05, 0.06, h, (x, z + 0.075, y), moldura, 0.015, segs=1)
    cx(w, 0.06, 0.06, (x, z + 0.075, y + h * 0.5), moldura, 0.015, segs=1)
    cx(w + 0.32, 0.2, 0.09, (x, z + 0.05, y - 0.15), moldura, 0.03, segs=2)
    if folhas_:
        for s in (-1, 1):
            X = x + s * (w * 0.5 + 0.1 + w * 0.22)
            cx(w * 0.4, 0.07, h + 0.1, (X, z + 0.02, y - 0.05), folhas_, 0.03, segs=2)
            for i in range(6): cx(w * 0.29, 0.05, 0.05, (X, z + 0.05, y + 0.04 + i * (h - 0.08) / 6), folhas_, 0.015, segs=1)
    if florida:
        cx(w + 0.2, 0.26, 0.2, (x, z + 0.18, y - 0.36), "madeira", 0.05, segs=2)
        Q = random.Random(round(x * 100 + y * 10))
        for i in range(9):
            bola(Q.uniform(0.07, 0.1), (x + (i - 4) * w * 0.13, z + 0.18 + Q.uniform(-.06, .08), y - 0.13 + Q.uniform(0, 0.07)), ("folha2", "flor2", "folha", "flor", "folha2", "flor3", "folha", "cereja2", "folha2")[i], segs=8)
    if luz: marca("luz", (x, z + 0.75, y + h * 0.3), tipo="janela", cor="#ffc676", raio=2.6)

def alpendre(w, d, z, y=0.32, h=2.05, telha="telha1", porta_x=0.0, semente=0):
    """A porch along a front: deck, steps, posts, railing and its own little roof."""
    zc = z + d / 2
    cx(w, d, y, (0, zc, -0.05), "madeira|madeira", 0.05, segs=2)
    cx(w + 0.1, 0.12, y + 0.02, (0, z + d, -0.05), "branco", 0.04, segs=2)
    for i in range(2): cx(1.3, 0.34, 0.16 * (2 - i) - 0.05, (porta_x, z + d + 0.2 + i * 0.3, 0), "creme2", 0.04, segs=2)
    xs = [-w / 2 + 0.16, porta_x - 0.72, porta_x + 0.72, w / 2 - 0.16]
    for x in xs:
        cx(0.15, 0.15, h, (x, z + d - 0.14, y - 0.05), "branco", 0.03, segs=2)
        cx(0.27, 0.27, 0.12, (x, z + d - 0.14, y - 0.05), "branco", 0.03, segs=2); cx(0.25, 0.25, 0.1, (x, z + d - 0.14, y + h - 0.16), "branco", 0.03, segs=2)
    for a, b in ((xs[0], xs[1]), (xs[2], xs[3])): # railing
        if b - a < 0.4: continue
        for yy in (0.22, 0.68): cx(b - a, 0.07, 0.07, ((a + b) / 2, z + d - 0.14, y + yy), "branco", 0.02, segs=1)
        n = max(2, round((b - a) / 0.17))
        for i in range(1, n): cx(0.05, 0.05, 0.46, (a + (b - a) * i / n, z + d - 0.14, y + 0.24), "branco", 0.012, segs=1)
    # the roof: one side, shingled
    f = lambda u, t: Vector((-(w / 2 + 0.2) + u * (w + 0.4), -(z + d + 0.28) + t * (d + 0.3), y + h + 0.5 * (0.7 * t + 0.3 * t * t)))
    vs, fs = [], []
    for b in (0, -0.12):
        for i in range(6):
            for u in (0, 1): vs.append(f(u, i / 5) + Vector((0, 0, b)))
    for i in range(5):
        a = 2 * i
        fs += [(a, a + 1, a + 3, a + 2), (12 + a + 2, 12 + a + 3, 12 + a + 1, 12 + a), (a, a + 2, 12 + a + 2, 12 + a), (a + 3, a + 1, 12 + a + 1, 12 + a + 3)]
    fs.append((1, 0, 12, 13))
    me = bpy.data.meshes.new("al"); me.from_pydata(vs, [], fs); me.update(); o = objeto("al", me); suave(o, False); me.materials.append(M(telha))
    escamas(f, max(3, round((d + 0.5) / 0.26)), lambda t: (w + 0.4) / 0.34, telha, semente, volta=False)
    fio([(-w / 2 - 0.2, z + d + 0.28, y + h - 0.04), (w / 2 + 0.2, z + d + 0.28, y + h - 0.04)], 0.06, "branco", 8)
    torno(curva([(0.03, 0.22), (0.1, 0.16), (0.12, 0.0), (0.04, -0.06)], 3), (porta_x, z + d * 0.55, y + h - 0.12), "lampada", 12) # the porch light
    marca("luz", (porta_x, z + d * 0.7, y + h - 0.3), tipo="luz", cor="#ffcf86", raio=3.4)

def chamine(x, z, y, h=1.5, fumaca=True):
    cx(0.5, 0.42, h, (x, z, y), "tijolo", 0.03, segs=1)
    cx(0.62, 0.54, 0.14, (x, z, y + h - 0.05), "creme2", 0.04, segs=2)
    cil(0.12, 0.2, (x, z, y + h + 0.06), "tijolo|nada", bevel=0.03, verts=14)
    if fumaca: marca("fumaca", (x, z, y + h + 0.35), tipo="fumaca")

def casa_chale(parede="ceu", telha="telha1", porta_="dourado", venez="telha2", semente=0):
    """Two floors under a gable that faces the street, a porch across the front."""
    def f():
        w, d, h = 3.7, 3.3, 2.75
        cx(w + 0.14, d + 0.14, 0.42, (0, 0, -0.1), "tijolo", 0.04, segs=2)
        cx(w, d, h, (0, 0, 0.3), parede + "|tabua", 0.06, segs=2)
        telhado_aguas(w + 0.9, d + 0.8, 2.15, h + 0.12, telha, semente=semente, parede=(parede + "|tabua", (-d / 2 + 0.0, d / 2 - 0.02), w))
        for s in (-1, 1):
            for z in (-d / 2, d / 2): cx(0.16, 0.16, h, (s * (w / 2 - 0.02), z * 0.985, 0.3), "branco", 0.03, segs=2) # corner boards
        grupo(lambda: porta(0, d / 2 - 0.02, 0.9, 1.5, porta_), (0, 0, 0.3))
        for s in (-1, 1): vidraca(s * 1.2, d / 2, 1.0, 0.62, 0.9, folhas_=None)
        janela(0, d / 2 + 0.06, h + 0.98, 0.34)
        for s in (-1, 1):
            for z in (-0.75, 0.75):
                grupo(lambda: vidraca(0, 0, 0, 0.6, 0.85, folhas_=venez, luz=False), (s * w / 2, z, 1.35), s * math.pi / 2)
        alpendre(w + 0.2, 1.35, d / 2, telha=telha, semente=semente + 5)
        chamine(1.15, -0.85, h + 0.6, 1.75)
    return f

def casa_torreta(parede="rosa", telha="telha4", porta_="menta2", venez="lilas2", semente=0):
    """A tower on its corner with a pointed hat, the ridge along the street."""
    def f():
        w, d, h = 4.0, 3.1, 2.9
        cx(w + 0.14, d + 0.14, 0.42, (0, 0, -0.1), "creme2", 0.04, segs=2)
        cx(w, d, h, (0, 0, 0.3), parede + "|tabua", 0.06, segs=2)
        grupo(lambda: telhado_aguas(d + 0.9, w + 0.7, 1.75, h + 0.12, telha, semente=semente, parede=(parede + "|tabua", (-w / 2, w / 2 - 0.02), d)), (0, 0, 0), math.pi / 2)
        # a small gable over the door's side
        grupo(lambda: telhado_aguas(2.1, 2.3, 1.15, h + 0.12, telha, semente=semente + 3, parede=(parede + "|tabua", (0.75,), 1.5)), (-0.85, d / 2 - 0.62, 0))
        cx(1.5, 0.3, h, (-0.85, d / 2 + 0.06, 0.3), parede + "|tabua", 0.05, segs=2)
        # the tower
        X, Z, r = 1.55, 1.15, 1.02
        torno(curva([(r + 0.1, -0.1), (r + 0.1, 0.32), (r, 0.36)], 3), (X, Z, 0), "creme2", 36)
        torno([(r, 0.3), (r, 2.2)], (X, Z, 0), parede + "|reboco", 36)
        torno(curva([(r, 0), (r + 0.09, 0.06), (r + 0.09, 0.16), (r, 0.22)], 3), (X, Z, 2.1), "branco", 36)
        torno([(r, 2.3), (r, 4.0)], (X, Z, 0), parede + "|reboco", 36)
        telhado_redondo(curva([(r + 0.36, 0), (r + 0.1, 0.32), (0.55, 1.25), (0.2, 2.1), (0.03, 2.75)]), 3.95, telha, pos=(X, Z), semente=semente + 7)
        fio([(X, Z, 6.6), (X, Z, 7.15)], 0.03, "navy"); bola(0.1, (X, Z, 7.2), "dourado", segs=12)
        for a in (-0.5, 0.45, 1.4):
            for y in (1.0, 2.75):
                px, pz, _ = polar(r - 0.02, a)
                grupo(lambda: vidraca(0, 0, 0, 0.46, 0.8, luz=(a == -0.5)), (X + px, Z + pz, y), a)
        grupo(lambda: porta(0, 0, 0.92, 1.5, porta_), (-0.85, d / 2 + 0.2, 0.3))
        for i in range(2): cx(1.4, 0.4, 0.16 * (2 - i), (-0.85, d / 2 + 0.55 + i * 0.34, -0.03), "creme2", 0.04, segs=2)
        # a hood over the door
        grupo(lambda: telhado_aguas(1.5, 0.8, 0.5, 2.02, telha, 0.26, semente + 9), (-0.85, d / 2 + 0.55, 0))
        for s in (-1, 1): fio([(-0.85 + s * 0.6, d / 2 + 0.2, 1.55), (-0.85 + s * 0.6, d / 2 + 0.75, 1.98)], 0.045, "branco")
        marca("luz", (-0.85, d / 2 + 0.95, 1.8), tipo="luz", cor="#ffcf86", raio=3.2)
        vidraca(-0.85, d / 2 + 0.2, 2.35, 0.6, 0.72, florida=True)
        for z in (-0.6,): grupo(lambda: vidraca(0, 0, 0, 0.6, 0.9, folhas_=venez, luz=False), (-w / 2, z + 0.4, 1.3), -math.pi / 2)
        chamine(-1.1, -0.7, h + 0.7, 1.6)
    return f

def casa_terrea(parede="manteiga", telha="telha3", porta_="coral", venez="telha3", semente=0):
    """One wide floor: a garage on one side, a gable over the living room."""
    def f():
        w, d, h = 5.0, 3.2, 2.05
        cx(w + 0.14, d + 0.14, 0.4, (0, 0, -0.1), "tijolo", 0.04, segs=2)
        cx(w, d, h, (0, 0, 0.28), parede + "|tabua", 0.06, segs=2)
        grupo(lambda: telhado_aguas(d + 1.0, w + 0.7, 1.55, h + 0.1, telha, semente=semente, parede=(parede + "|tabua", (-w / 2, w / 2 - 0.02), d)), (0, 0, 0), math.pi / 2)
        X = 1.25
        cx(2.1, 0.9, h, (X, d / 2 + 0.3, 0.28), parede + "|tabua", 0.06, segs=2)
        grupo(lambda: telhado_aguas(2.8, 2.7, 1.3, h + 0.1, telha, semente=semente + 3, parede=(parede + "|tabua", (1.1,), 2.1)), (X, d / 2 - 0.38, 0))
        vidraca(X, d / 2 + 0.75, 0.95, 1.15, 1.0, folhas_=venez, florida=True)
        janela(X, d / 2 + 0.83, h + 0.68, 0.24)
        grupo(lambda: porta(0, 0, 0.92, 1.5, porta_), (-0.42, d / 2 - 0.02, 0.28))
        for i in range(2): cx(1.3, 0.4, 0.15 * (2 - i), (-0.42, d / 2 + 0.34 + i * 0.34, -0.03), "creme2", 0.04, segs=2)
        # the garage door
        G_ = -1.68
        cx(1.42, 0.12, 1.6, (G_, d / 2, 0.02), "branco", 0.05, segs=2)
        for i in range(4): cx(1.2, 0.14, 0.33, (G_, d / 2 + 0.03, 0.06 + i * 0.36), venez, 0.03, segs=2)
        for i in range(3): cx(0.28, 0.05, 0.17, (G_ - 0.4 + i * 0.4, d / 2 + 0.1, 1.22), "janela", 0.02, segs=1)
        for x in (-0.98,): # the lamp by the door
            cx(0.14, 0.14, 0.26, (x, d / 2 + 0.12, 1.45), "lampada", 0.04, segs=2); cx(0.2, 0.2, 0.06, (x, d / 2 + 0.12, 1.72), "navy", 0.02, segs=1)
            marca("luz", (x + 0.3, d / 2 + 0.8, 1.6), tipo="luz", cor="#ffcf86", raio=3.2)
        chamine(2.0, -0.5, h + 0.5, 1.45)
    return f

def casa_cogumelo(parede="creme", telha="telha1", porta_="menta2", semente=0):
    """The round one, with its shingled cap."""
    def f():
        w, h = 3.3, 2.25
        cx(w + 0.25, w * 0.86 + 0.25, 0.3, (0, 0, -0.1), "creme2", 0.1)
        cx(w, w * 0.86, h, (0, 0, 0.1), parede, 0.42, segs=6)
        telhado_redondo(curva([(w * 0.72, 0.06), (w * 0.7, 0.32), (w * 0.5, 1.28), (w * 0.2, 1.78), (0.05, 1.9)]), h, telha, 0.5, semente=semente)
        porta(0, w * 0.43 - 0.02, cor=porta_)
        for s in (-1, 1):
            janela(s * w * 0.33, w * 0.43, 1.35, 0.27, florida=True)
            marca("luz", (s * w * 0.33, w * 0.43 + 0.7, 1.5), tipo="janela", cor="#ffc676", raio=2.4)
        # a dormer
        cx(1.0, 1.1, 0.9, (0, w * 0.32, h + 0.36), parede, 0.2, segs=4)
        janela(0, w * 0.32 + 0.55, h + 0.82, 0.24)
        telhado_redondo(curva([(0.72, 0.0), (0.62, 0.22), (0.3, 0.55), (0.03, 0.66)]), h + 1.2, telha, pos=(0, w * 0.32), semente=semente + 2, telha=0.27)
        chamine(w * 0.3, -0.45, h + 0.8, 1.35)
        fio([(0, 0, h + 1.85), (0, 0, h + 2.35)], 0.035, "navy"); bola(0.11, (0, 0, h + 2.4), "dourado", segs=12)
    return f

# ---------------------------------------------------------------- the lots
def cerca(a, b, chao=lambda x, z: 0.0, h=0.62):
    """A white picket fence from a to b, points (x, z)."""
    L = math.hypot(b[0] - a[0], b[1] - a[1]); rot = math.atan2(-(b[1] - a[1]), b[0] - a[0])
    n = max(2, round(L / 0.24))
    for i in range(n + 1):
        x, z = a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n
        y = chao(x, z)
        if i % 8 == 0 or i == n:
            cx(0.15, 0.15, h + 0.12, (x, z, y - 0.05), "branco", 0.03, rot, segs=1); bola(0.095, (x, z, y + h + 0.12), "branco", segs=10)
        else:
            o = contorno_plano("ripa", [(-0.06, 0), (0.06, 0), (0.06, h - 0.1), (0.035, h - 0.02), (0, h), (-0.035, h - 0.02), (-0.06, h - 0.1)], 0.045, (0, 0, 0), M("branco")); suave(o, False)
            o.matrix_basis = Matrix.Translation(P(x, z, y)) @ Matrix.Rotation(rot, 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "X")
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    for yy in (0.16, 0.42): cx(L, 0.05, 0.07, (*m, chao(*m) + yy), "branco", 0.015, rot, segs=1)

def caixa_carta(cor="coral"):
    """The mailbox at each lot's edge, its flag up."""
    cx(0.11, 0.11, 0.95, (0, 0, -0.05), "madeira|nada", 0.025, segs=1)
    pts = [(-0.15, 0), (0.15, 0)] + [(0.15 * math.cos(a), 0.17 + 0.15 * math.sin(a)) for a in [math.pi * i / 8 for i in range(9)]]
    o = contorno_plano("carta", pts, 0.52, (0, 0, 0), M(cor)); suave(o, False)
    o.rotation_euler = Euler((math.pi / 2, 0, 0)); o.location = P(0, 0.26, 0.88)
    cx(0.2, 0.03, 0.2, (0, 0.265, 0.93), "branco", 0.03, segs=1)
    cx(0.03, 0.04, 0.26, (0.17, 0.05, 1.0), "dourado", 0.01, segs=1); cx(0.03, 0.15, 0.1, (0.17, 0.1, 1.2), "dourado", 0.01, segs=1)

def hidrante():
    torno(curva([(0.2, 0), (0.2, 0.07), (0.13, 0.1), (0.13, 0.42), (0.17, 0.46), (0.14, 0.58), (0.05, 0.66)], 4), (0, 0, 0), "coral|nada", 18)
    for s in (-1, 1): o = cil(0.07, 0.34, (s * 0.0, 0, 0.36), "dourado", bevel=0.02, base=False, verts=12); o.rotation_euler = Euler((0, math.pi / 2, 0))
    bola(0.05, (0, 0, 0.68), "dourado", segs=8)

def cesta():
    """A basketball hoop by a garage."""
    fio([(0, 0, 0), (0, 0, 2.5), (0, 0.25, 2.75)], 0.055, "navy")
    cx(1.15, 0.07, 0.8, (0, 0.3, 2.45), "branco", 0.05, segs=2); cx(0.44, 0.03, 0.32, (0, 0.35, 2.6), "coral|nada", 0.02, segs=1)
    fio([(math.sin(TAU * i / 16) * 0.24, 0.62 + math.cos(TAU * i / 16) * 0.24, 2.55) for i in range(17)], 0.022, "coral|nada", 6)
    for i in range(8):
        a, b = TAU * i / 8, TAU * (i + 1) / 8
        fio([(math.sin(a) * 0.24, 0.62 + math.cos(a) * 0.24, 2.55), (math.sin(b) * 0.15, 0.62 + math.cos(b) * 0.15, 2.18)], 0.008, "branco", 4)
    bola(0.14, (0.55, 0.9, 0.14), "telha6|nada", segs=16)

def canteiro(w, d, semente=0):
    """A flower bed."""
    Q = random.Random(semente)
    cx(w, d, 0.16, (0, 0, -0.05), "madeira2|nada", 0.05, segs=2)
    for i in range(round(w * d * 22)):
        x, z = Q.uniform(-w / 2 + .08, w / 2 - .08), Q.uniform(-d / 2 + .08, d / 2 - .08)
        c = Q.choice(["flor", "flor2", "flor3", "branco", "cereja2"])
        y = Q.uniform(0.18, 0.34)
        bola(0.085, (x, z, y - 0.09), "folha2", (1.1, 1, 1.1), 7)
        bola(0.065, (x, z, y), c, (1.15, 0.7, 1.15), 8)

def cerca_viva(a, b, chao=lambda x, z: 0.0, h=0.62, cor="folha2", semente=0):
    """A clipped hedge."""
    L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(2, round(L / 0.42))
    bs = []
    for i in range(n + 1):
        x, z = a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n
        bs += [(x, z, chao(x, z) + 0.2, 0.31), (x, z, chao(x, z) + h - 0.24, 0.29)]
    fofo(bs, cor, 0.1, 3)
    folhas(bs, cor, round(L * 60), 0.12, semente, -0.4)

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
    """The square's mailbox: where a Pix goes."""
    cil(0.1, 0.55, (0, 0, 0), "navy")
    cx(0.7, 0.5, 0.75, (0, 0, 0.5), "coral", 0.22, segs=6)
    cx(0.42, 0.06, 0.07, (0, 0.25, 1.02), "escuro", 0.03)
    grupo(lambda: letreiro("Pix", 0.24, (0, 0.27, 0.76), "branco", 0.03), (0, 0, 0))
    cx(0.06, 0.06, 0.4, (0.4, 0, 0.9), "dourado", 0.025)
    cx(0.06, 0.24, 0.16, (0.4, 0.1, 1.2), "dourado", 0.025)

def placa_obra():
    """The roadmap's lot: fence, crane, boxes."""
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
