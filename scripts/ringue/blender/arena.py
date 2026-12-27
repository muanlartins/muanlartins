# The boxing arena, modelled: the ring at the origin, the ringside, the raked stands in a chamfered square around it,
# the truss and the hall. Page coordinates as the Festa's (x east, y up, z south; P(x, z, y)): the ring's canvas at
# ALTO, its posts at ±MEIO. Collections: `lona`, `ringue`, `salao` (one texture each), `soltos` (what the page
# repeats or moves: a prototype each, one texture), `vertice` (thin metal, its light baked per vertex), `copias` (the
# prototypes' repeats, only so the bake has their shadows) and `marcas`.
import math, os, random, sys
import bpy, bmesh
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "festa", "blender"))
import base
from base import P, em, mat, caixa, cilindro, tubo, malha, marca, colecao, aplicar

ARTE = os.path.expanduser("~/.cache/muanlartins/ringue/arte")
MEIO, ALTO, ABA = 2.05, 0.5, 0.42
BORDA = MEIO + ABA
VERMELHO, AZUL, NAVY, KLEIN, OURO = "#d92638", "#2563f0", "#0a1233", "#002fa7", "#ffcf5c"
# the stands: FILAS rows, the first one's edge D0 from the centre on the straight sides, whose half width is H0
FILAS, D0, H0, PISO, ESPELHO, BASE = 8, 5.25, 4.15, 0.62, 0.30, 0.34
PASSO = 0.5  # between seats
CORREDORES = (-2.05, 2.05)
rnd = random.Random(11)


# ---------------------------------------------------------------- helpers
def imagem(nome, arquivo, uv="arte"):
    """A printed cloth: its drawing by the piece's own UVs."""
    if nome in base.MATS:
        return base.MATS[nome]
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(os.path.join(ARTE, arquivo), check_existing=True)
    t.extension = "EXTEND"
    u = nt.nodes.new("ShaderNodeUVMap")
    u.uv_map = uv
    nt.links.new(u.outputs[0], t.inputs[0])
    nt.links.new(t.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.7
    base.MATS[nome] = m
    return m


def pano(nome, material, origem, eixo_u, eixo_v, w, h, nu=1, nv=1, relevo=None):
    """A cloth w × h: from its top left corner `origem` (page x, z, y) along eixo_u and down eixo_v (page x, z, y
    unit vectors); `relevo(u, v)` pushes it out (metres) along its normal."""
    u_, v_ = Vector(eixo_u), Vector(eixo_v)
    # the outward normal: page axes (x, z, y) are left handed, so u × v already points at the reader
    n = u_.cross(v_).normalized()
    vs, uvs = [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            a, b = i / nu, j / nv
            p = Vector(origem) + u_ * (a * w) + v_ * (b * h)
            if relevo:
                p += n * relevo(a, b)
            vs.append(tuple(p))
            uvs.append((a, 1 - b))
    fs = []
    for j in range(nv):
        for i in range(nu):
            k = j * (nu + 1) + i
            fs.append((k, k + nu + 1, k + nu + 2, k + 1))
    o = malha(nome, vs, fs, material, liso=nu > 1 or nv > 1)
    c = o.data.uv_layers.new(name="arte")
    for l in o.data.loops:
        c.data[l.index].uv = uvs[l.vertex_index]
    # facing the reader, whatever the handedness
    alvo = P(*n)
    if o.data.polygons[len(o.data.polygons) // 2].normal.dot(alvo) < 0:
        o.data.flip_normals()
    return o


class Barras:
    """Many thin bars in one mesh (a truss, a rail): prisms between two page points."""

    def __init__(self):
        self.v, self.f = [], []

    def barra(self, a, b, r, n=5):
        a, b = P(*a), P(*b)
        d = (b - a).normalized()
        l = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))).normalized()
        k = d.cross(l)
        i0 = len(self.v)
        for p in (a, b):
            for i in range(n):
                t = i / n * math.tau
                self.v.append(p + l * (math.cos(t) * r) + k * (math.sin(t) * r))
        for i in range(n):
            j = (i + 1) % n
            self.f.append((i0 + i, i0 + j, i0 + n + j, i0 + n + i))
        return self

    def objeto(self, nome, material):
        me = bpy.data.meshes.new(nome)
        me.from_pydata([tuple(v) for v in self.v], [], self.f)
        me.update()
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = True
        return base.pintar(base.objeto(nome, me), material)


def trelica(b, a, c, lado=0.26, vao=0.42, r=0.017, cima=None):
    """A box truss from page point a to c into Barras b: four chords, the frames and the diagonals."""
    A, C = Vector(a), Vector(c)
    d = (C - A).normalized()
    s = d.cross(Vector((0, 0, 1))).normalized() if abs(d.z) < 0.9 else Vector((1, 0, 0))
    u = s.cross(d).normalized()
    n = max(1, round((C - A).length / vao))
    q = [(s * x + u * y) * (lado / 2) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for k in q:
        b.barra(A + k, C + k, r, 6)
    for i in range(n + 1):
        p = A + (C - A) * (i / n)
        for j in range(4):
            if i % 2 == 0:
                b.barra(p + q[j], p + q[(j + 1) % 4], r * 0.6, 4)
            if i < n:
                p2 = A + (C - A) * ((i + 1) / n)
                e, f_ = (q[j], q[(j + 1) % 4]) if (i + j) % 2 else (q[(j + 1) % 4], q[j])
                b.barra(p + e, p2 + f_, r * 0.6, 4)


def girar(x, z, a):
    """A point of the south side taken to the side at angle a (0 south, then as the page's turn about y)."""
    return (x * math.cos(a) + z * math.sin(a), -x * math.sin(a) + z * math.cos(a))


LADOS = {"sul": 0.0, "leste": math.pi / 2, "norte": math.pi, "oeste": -math.pi / 2}


def materiais():
    m = {}
    m["concreto"] = mat("concreto", "#454d6b", "cal", escala=1.2)
    m["piso"] = mat("piso_salao", "#4a5274", "couro", cor2="#59628a", escala=1.6)
    m["aco"] = mat("aco", "#b9c1d2", "metal")
    m["aco_escuro"] = mat("aco_escuro", "#39415c", "metal")
    m["preto"] = mat("preto", "#151a2c", "couro")
    m["parede"] = mat("parede", "#252d52", "cal", escala=2)
    m["ouro"] = mat("ouro", "#ffcf5c", "metal")
    m["latao"] = mat("latao", "#e0a63a", "metal")
    m["vermelho"] = mat("vermelho", VERMELHO)
    m["azul"] = mat("azul", AZUL)
    m["branco"] = mat("branco", "#eef1f7", "tecido")
    m["klein"] = mat("klein", "#0d3cc4", "tecido")
    m["pano"] = mat("pano", "#0a1233", "tecido")
    m["quente"] = mat("quente", "#ffe2b0", "emissao", forca=5)
    m["fita_a"] = mat("fita_a", "#ff2b45", "emissao", forca=4)
    m["fita_b"] = mat("fita_b", "#2f74ff", "emissao", forca=4)
    m["fita_n"] = mat("fita_n", "#cfe0ff", "emissao", forca=1.6)
    return m


# ---------------------------------------------------------------- the ring
def ringue(m):
    em("lona")
    o = pano("lona", imagem("arte_lona", "lona.png"), (-BORDA, -BORDA, ALTO), (1, 0, 0), (0, 1, 0), 2 * BORDA, 2 * BORDA, 24, 24)
    em("ringue")
    # the padded edge the canvas folds over, and the frame under it
    for nome, a in LADOS.items():
        x, z = girar(0, BORDA - 0.012, a)
        cilindro(f"borda_{nome}", 0.045, 2 * BORDA + 0.05, (x, z, ALTO - 0.047), mat("vinil", "#132a78", "couro", escala=30), verts=16, base=False, rot=a, rz=0)
        o = bpy.context.view_layer.objects.get(f"borda_{nome}") or bpy.data.objects[f"borda_{nome}"]
        o.rotation_euler = (0, math.pi / 2, a) if nome in ("sul", "norte") else (math.pi / 2, 0, 0)
        # the skirt: hung from the edge, softly pleated, loose at the hem
        u = girar(1, 0, a)
        c = girar(-BORDA, BORDA + 0.022, a)
        fase = rnd.random() * 9

        def prega(s, t, f=fase):
            onda = math.sin(s * 96 + f) * 0.5 + math.sin(s * 57 + f * 2) * 0.35 + math.sin(s * 21 + f) * 0.3
            return onda * (0.004 + 0.018 * t * t) + 0.022 * t
        pano(f"saia_{nome}", imagem("arte_saia", "saia.png"), (c[0], c[1], ALTO - 0.07), (u[0], u[1], 0), (0, 0, -1), 2 * BORDA, ALTO - 0.085, 150, 5, prega)
    caixa("base_ringue", 2 * BORDA - 0.04, 2 * BORDA - 0.04, ALTO - 0.06, (0, 0, 0), m["preto"])
    # the posts, just outside the ropes' corners, capped, with their pads inside
    for x, z, k, cor in ((-1, -1, "a", "vermelho"), (1, 1, "b", "azul"), (1, -1, "n", "branco"), (-1, 1, "n", "branco")):
        px, pz = x * (MEIO + 0.05), z * (MEIO + 0.05)
        cilindro("poste", 0.046, 0.86, (px, pz, ALTO), m["aco"], verts=18, bevel=0.006)
        cilindro("poste_pe", 0.09, 0.025, (px, pz, ALTO), m["aco_escuro"], verts=18, bevel=0.006)
        cilindro("poste_topo", 0.058, 0.05, (px, pz, ALTO + 0.85), m["ouro"], verts=18, bevel=0.015, segs=3)
        giro = math.atan2(-x, -z)
        f = (math.sin(giro), math.cos(giro))  # towards the ring's middle
        l = (math.cos(giro), -math.sin(giro))
        w, h = 0.25, 0.74
        c = (px + f[0] * 0.235, pz + f[1] * 0.235)

        def fofo(s, t):
            # three stuffed sections, pinched at the seams, rounded at the sides
            lado = max(0.0, 1 - (2 * s - 1) ** 4)
            seg = abs(math.sin(t * math.pi * 3)) ** 0.45
            return 0.012 + 0.052 * lado * (0.35 + 0.65 * seg)
        # read from the middle of the ring: its left is the reader's left
        pano("almofada", imagem(f"arte_almofada_{k}", f"almofada_{k}.png"), (c[0] - l[0] * w / 2, c[1] - l[1] * w / 2, ALTO + 0.06 + h),
             (l[0], l[1], 0), (0, 0, -1), w, h, 12, 36, fofo)
        caixa("almofada_corpo", w + 0.004, 0.07, h + 0.01, (c[0] - f[0] * 0.03, c[1] - f[1] * 0.03, ALTO + 0.055), m[cor], bevel=0.03, segs=4, rot=giro)
        # the laces behind it, round the post
        for i in range(5):
            y = ALTO + 0.14 + i * 0.145
            for s in (-1, 1):
                tubo("cadarco", [(c[0] - f[0] * 0.06 + l[0] * 0.09 * s, c[1] - f[1] * 0.06 + l[1] * 0.09 * s, y),
                                 (px + l[0] * 0.05 * s, pz + l[1] * 0.05 * s, y + 0.02)], 0.006, m["branco"], verts=4)
    # the ropes: their own object, which the page shakes
    antes = set(bpy.data.objects)
    ALT = (0.17, 0.35, 0.53, 0.71)
    cores = (m["branco"], mat("corda_a", "#e0293d"), m["branco"], mat("corda_b", "#2563f0"))
    for nome, a in LADOS.items():
        L = MEIO - 0.13
        for y, cor in zip(ALT, cores):
            pts = []
            for i in range(25):
                s = i / 24 * 2 - 1
                x, z = girar(s * L, MEIO - 0.03, a)
                pts.append((x, z, ALTO + y - 0.012 * (1 - s * s)))
            tubo("corda", pts, 0.021, cor, verts=8)
            for s in (-1, 1):
                x1, z1 = girar(s * L, MEIO - 0.03, a)
                x2, z2 = girar(s * (MEIO + 0.03), MEIO + 0.03, a)
                tubo("esticador", [(x1, z1, ALTO + y - 0.0), (x2, z2, ALTO + y)], 0.013, m["aco"], verts=6)
                for d in (0.10, 0.62):
                    xa, za = girar(s * (L - d), MEIO - 0.03, a)
                    xb, zb = girar(s * (L - d - 0.06), MEIO - 0.03, a)
                    s2 = (L - d) / L
                    yy = ALTO + y - 0.012 * (1 - s2 * s2)
                    tubo("fita_corda", [(xa, za, yy), (xb, zb, yy)], 0.0235, m["preto"], verts=8)
        for s in (-0.62, 0.62):  # the spacers, tied across the four ropes
            x, z = girar(s, MEIO - 0.03, a)
            tubo("espacador", [(x, z, ALTO + ALT[0] - 0.02), (x, z, ALTO + ALT[-1] + 0.012)], 0.011, m["branco"], verts=6)
            for y in ALT:
                caixa("no_corda", 0.05, 0.052, 0.036, (x, z, ALTO + y - 0.012), m["preto"], bevel=0.012, rot=a, base=False)
    juntar("cordas", antes, "ringue")
    # the steel steps at the two corners
    for x, z, k in ((-1, -1, "a"), (1, 1, "b")):
        cx, cz = x * (BORDA + 0.04), z * 1.62
        for i in range(3):
            h = 0.125 * (3 - i)
            px = cx + x * (0.13 + i * 0.26)
            caixa("degrau", 0.27, 0.72, 0.03, (px, cz, h - 0.03), m["aco"], bevel=0.008)
            caixa("degrau_fita", 0.03, 0.72, 0.006, (px + x * 0.115, cz, h), m["vermelho" if k == "a" else "azul"])
            for s in (-0.34, 0.34):
                caixa("degrau_lado", 0.25, 0.02, h - 0.03, (px, cz + s, 0), m["aco_escuro"])
        b = Barras()
        for s in (-0.38, 0.38):
            b.barra((cx + x * 0.72, cz + s, 0), (cx + x * 0.72, cz + s, 0.62), 0.014, 8)
            b.barra((cx + x * 0.05, cz + s, 0.3), (cx + x * 0.05, cz + s, 0.98), 0.014, 8)
            b.barra((cx + x * 0.72, cz + s, 0.62), (cx + x * 0.05, cz + s, 0.98), 0.014, 8)
        b.objeto("corrimao_degrau", m["aco"])


def juntar(nome, antes, col):
    """What was made since `antes` as one object in collection `col`."""
    obs = [o for o in bpy.data.objects if o not in antes and o.type == "MESH"]
    with bpy.context.temp_override(active_object=obs[0], selected_editable_objects=obs, selected_objects=obs):
        bpy.ops.object.join()
    o = obs[0]
    o.name = nome
    with bpy.context.temp_override(active_object=o, selected_editable_objects=[o], selected_objects=[o]):
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for c in list(o.users_collection):
        c.objects.unlink(o)
    colecao(col).objects.link(o)
    return o


# ---------------------------------------------------------------- ringside
def mesa(m, nome, x, z, w, giro, arte, monitores=0):
    """A table with its printed cloth to the front; monitors face whoever sits behind it."""
    D, H = 0.42, 0.42
    f, l = (math.sin(giro), math.cos(giro)), (math.cos(giro), -math.sin(giro))
    caixa(f"mesa_{nome}", w, D, 0.03, (x, z, H - 0.03), m["pano"], bevel=0.008, rot=giro)
    o = (x + f[0] * (D / 2 + 0.004) - l[0] * w / 2, z + f[1] * (D / 2 + 0.004) - l[1] * w / 2, H - 0.004)
    pano(f"toalha_{nome}", imagem(f"arte_mesa_{arte}", f"mesa_{arte}.png"), o, (l[0], l[1], 0), (0, 0, -1), w, H - 0.02, 40, 3,
         lambda s, t: 0.010 * t * math.sin(s * 40) + 0.012 * t)
    for s in (-1, 1):
        caixa("mesa_lado", 0.02, D, H - 0.03, (x + l[0] * s * (w / 2 - 0.01), z + l[1] * s * (w / 2 - 0.01), 0), m["pano"], rot=giro)
    for i in range(monitores):
        s = (i + 0.5) / monitores * w - w / 2
        px, pz = x + l[0] * s + f[0] * 0.08, z + l[1] * s + f[1] * 0.08
        caixa("monitor", 0.32, 0.03, 0.2, (px, pz, H + 0.05), m["preto"], bevel=0.008, rot=giro)
        caixa("monitor_pe", 0.1, 0.09, 0.012, (px, pz, H), m["preto"], bevel=0.004, rot=giro)
        caixa("monitor_haste", 0.03, 0.02, 0.06, (px, pz, H), m["preto"], rot=giro)
        # the screen, towards who sits (its reader looks along f)
        b = (px - f[0] * 0.0165 + l[0] * 0.15, pz - f[1] * 0.0165 + l[1] * 0.15, H + 0.238)
        pano("tela_monitor", tela(), b, (-l[0], -l[1], 0), (0, 0, -1), 0.30, 0.176)
    return f, l, H


def tela(n="tela_monitor", arquivo="monitor.png", forca=1.6):
    if n in base.MATS:
        return base.MATS[n]
    t = imagem(n, arquivo)
    nt = t.node_tree
    b = nt.nodes["Principled BSDF"]
    img = next(x for x in nt.nodes if x.type == "TEX_IMAGE")
    nt.links.new(img.outputs[0], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = forca
    return t


def luminaria(m, x, z, y, giro):
    f = (math.sin(giro), math.cos(giro))
    cilindro("lum_pe", 0.04, 0.012, (x, z, y), m["preto"], verts=12)
    tubo("lum_haste", [(x, z, y), (x, z, y + 0.12), (x + f[0] * 0.03, z + f[1] * 0.03, y + 0.17), (x + f[0] * 0.09, z + f[1] * 0.09, y + 0.17)], 0.005, m["aco_escuro"], verts=6)
    cilindro("lum_cupula", 0.045, 0.04, (x + f[0] * 0.1, z + f[1] * 0.1, y + 0.145), m["preto"], verts=14, r2=0.018)
    cilindro("lum_luz", 0.036, 0.004, (x + f[0] * 0.1, z + f[1] * 0.1, y + 0.142), m["quente"], verts=12)


def beira(m):
    em("ringue")
    # north, facing the camera across the ring: the commentators in the middle, the judges by them, the bell
    f, l, H = mesa(m, "narracao", 0.0, -3.22, 1.7, 0.0, "narracao", 2)
    for s in (-0.18, 0.18):  # the two headset microphones' stands
        tubo("mic", [(s, -3.18, H), (s, -3.2, H + 0.1), (s, -3.26, H + 0.15)], 0.006, m["preto"], verts=6)
        base.esfera("mic_bola", 0.017, (s, -3.27, H + 0.155), m["preto"], segs=10)
    for x in (-1.62, 1.62):
        mesa(m, "jurados", x, -3.22, 1.15, 0.0, "jurados", 0)
        for s in (-0.34, 0.34):
            luminaria(m, x + s, -3.3, 0.42, math.pi)
            caixa("papel", 0.13, 0.17, 0.004, (x + s, -3.27, 0.42), m["branco"], rot=0.1 * s)
    mesa(m, "tempo", 2.72, -3.22, 0.72, 0.0, "tempo", 0)
    caixa("sino_base", 0.24, 0.16, 0.02, (2.72, -3.2, 0.42), mat("madeira_sino", "#7a4a26", "madeira", cor2="#54301a"), bevel=0.006)
    # chairs behind the tables' people live in the ringside prototypes (marks)
    # the barriers: a chamfered square, open at the two tunnels (north-west and north-east)
    B, HB = 4.72, 3.75
    for nome, a in LADOS.items():
        n = 6
        for i in range(n):
            s0, s1 = -HB + 2 * HB * i / n, -HB + 2 * HB * (i + 1) / n
            x, z = girar((s0 + s1) / 2, B + 0.03, a)
            caixa("barreira", (s1 - s0) - 0.03, 0.05, 0.48, (x, z, 0.03), m["aco_escuro"], bevel=0.012, rot=a)
            for s in (s0 + 0.25, s1 - 0.25):
                x, z = girar(s, B + 0.07, a)
                caixa("barreira_pe", 0.05, 0.34, 0.03, (x, z, 0), m["aco"], bevel=0.008, rot=a)
        x0, z0 = girar(-HB, B + 0.03, a)
        x1, z1 = girar(HB, B + 0.03, a)
        tubo("barreira_topo", [(x0, z0, 0.53), (x1, z1, 0.53)], 0.026, m["preto"], verts=10)
        c = girar(0, B - 0.004, a)
        # where the page hangs the moving LED boards, facing the ring
        marca(f"led_{nome}", (c[0], c[1], 0.29), a + math.pi, tipo="led", largura=2 * HB - 0.06, altura=0.36, lado=nome)
    # the flat cables on the floor, from the tables out to the tunnel, taped
    for k, dz in enumerate((0, 0.07, 0.14)):
        pts = [(-0.4 + k * 0.1, -3.5 - dz, 0.012), (-1.9, -3.72 - dz, 0.012), (-2.9 - dz, -3.95 - dz, 0.012), (-3.75, -4.25 - dz, 0.012), (-4.6 - dz * 0.3, -4.75 - dz, 0.012)]
        tubo("cabo", pts, 0.012, m["preto"], verts=5)
    for x, z, r in ((-1.2, -3.66, 0.12), (-3.3, -4.12, 0.5)):
        caixa("fita_cabo", 0.09, 0.34, 0.006, (x, z, 0.018), m["ouro"], rot=r)
    # equipment cases by the tunnel
    for x, z, w, d, h, r in ((3.35, -3.72, 0.62, 0.4, 0.42, 0.5), (3.42, -3.66, 0.42, 0.3, 0.26, 0.2), (-3.4, 3.8, 0.6, 0.42, 0.44, 0.8)):
        y = 0.42 if w == 0.42 else 0
        caixa("caixa_som", w, d, h, (x, z, y), m["preto"], bevel=0.015, rot=r)
        for e in (0.02, h - 0.045):
            caixa("caixa_som_aco", w + 0.012, d + 0.012, 0.025, (x, z, y + e), m["aco"], bevel=0.005, rot=r)


# ---------------------------------------------------------------- what the page repeats or moves
def soltos(m):
    """The prototypes, built where the light finds them, with their repeats as linked copies in `copias`."""
    prot = {}
    def proto(nome, fazer, x, z, y, giro):
        antes = set(bpy.data.objects)
        em("soltos")
        fazer()
        o = juntar(nome, antes, "soltos")
        # built at the origin facing +z, then set in its place (its origin stays its own)
        o.location = P(x, z, y)
        o.rotation_euler = (0, 0, giro)
        prot[nome] = o
        return o
    def copia(nome, x, z, y, giro, **extras):
        o = bpy.data.objects.new(nome + "_copia", prot[nome].data)
        o.location = P(x, z, y)
        o.rotation_euler = (0, 0, giro)
        colecao("copias").objects.link(o)
        marca(f"m_{nome}", (x, z, y), giro, tipo=nome, **extras)

    def cadeira(cor):
        # a padded folding chair: bent tube legs crossing, a stuffed seat and back
        def f():
            for o in (base.almofada("ass", 0.38, 0.35, 0.05, (0, 0.0, 0.365), m[cor], fofura=0.6), base.almofada("enc", 0.38, 0.05, 0.2, (0, -0.185, 0.56), m[cor], rx=0.12, fofura=0.1)):
                leve = o.modifiers.new("leve", "DECIMATE")
                leve.ratio = 0.11
                aplicar(o)
            for s in (-1, 1):
                tubo("t1", [(s * 0.19, 0.19, 0.01), (s * 0.19, 0.02, 0.34), (s * 0.19, -0.155, 0.56), (s * 0.19, -0.2, 0.78)], 0.012, m["aco"], verts=6)
                tubo("t2", [(s * 0.165, -0.2, 0.01), (s * 0.165, 0.13, 0.355)], 0.012, m["aco"], verts=6)
            tubo("t3", [(-0.19, -0.2, 0.78), (0.19, -0.2, 0.78)], 0.012, m["aco"], verts=6)
            tubo("t4", [(-0.165, -0.185, 0.03), (0.165, -0.185, 0.03)], 0.01, m["aco"], verts=6)
            tubo("t5", [(-0.19, 0.16, 0.07), (0.19, 0.16, 0.07)], 0.01, m["aco"], verts=6)
        return f

    def poltrona(cor):
        # the stands' seat: a moulded shell on a rail, few triangles (there are hundreds)
        def f():
            caixa("a", 0.42, 0.32, 0.05, (0, 0.03, 0.32), m[cor], bevel=0.02, segs=1)
            caixa("e", 0.42, 0.05, 0.36, (0, -0.15, 0.36), m[cor], bevel=0.02, segs=1, rx=0.16)
            caixa("p", 0.06, 0.2, 0.32, (0, -0.04, 0), m["aco_escuro"])
        return f

    for k, cor, x, giro in (("a", "vermelho", -3.3, math.pi / 2), ("b", "azul", 3.3, -math.pi / 2)):
        primeiro = True
        for fila in range(2):
            for i in range(6):
                px, pz = x + math.copysign(fila * 0.68, x), -1.7 + i * 0.68 + (0.0 if fila == 0 else 0.0)
                if primeiro:
                    proto(f"cadeira_{k}", cadeira(cor), px, pz, 0, giro)
                    marca(f"m_cadeira_{k}", (px, pz, 0), giro, tipo=f"cadeira_{k}", fila=fila)
                    primeiro = False
                else:
                    copia(f"cadeira_{k}", px, pz, 0, giro, fila=fila)
    # the tables' chairs, dark
    proto("cadeira_n", cadeira("preto"), -0.42, -3.72, 0, 0)
    marca("m_cadeira_n", (-0.42, -3.72, 0), 0, tipo="cadeira_n", fila=0)
    for x in (0.42, -1.62, 1.62, 2.72):
        copia("cadeira_n", x, -3.72, 0, 0, fila=0)
    # the stands' seats
    m["poltrona_a"] = mat("poltrona_a", "#c3223a")
    m["poltrona_b"] = mat("poltrona_b", "#2a55c8")
    m["poltrona_n"] = mat("poltrona_n", "#44507e")
    for lado, a in LADOS.items():
        k = {"oeste": "a", "leste": "b"}.get(lado, "n")
        for i in range(FILAS):
            h = H0 + i * PISO * math.tan(math.pi / 8)
            y = BASE + i * ESPELHO
            n = int((2 * h - 0.2) / PASSO)
            for j in range(n):
                s = (j - (n - 1) / 2) * PASSO
                if any(abs(s - c) < 0.47 for c in CORREDORES):
                    continue
                x, z = girar(s, D0 + i * PISO + 0.44, a)
                # facing the ring's middle, a little
                giro = a + math.pi + math.atan2(s, D0 + i * PISO + 0.44) * -0.35
                if f"poltrona_{k}" not in prot:
                    if i == 2 and abs(s) < 0.3:
                        proto(f"poltrona_{k}", poltrona(f"poltrona_{k}"), x, z, y, giro)
                    pendentes.append((f"poltrona_{k}", x, z, y, giro, i, lado))
                else:
                    pendentes.append((f"poltrona_{k}", x, z, y, giro, i, lado))
    for c in range(4):  # the chamfers, but where the tunnels come in (north-west, north-east)
        a = math.pi / 4 + c * math.pi / 2
        if c in (1, 2):
            continue
        for i in range(2, FILAS):
            d = D0 + i * PISO
            h = H0 + i * PISO * math.tan(math.pi / 8)
            w = (d - h) * math.sqrt(2)
            D = (d + h) / math.sqrt(2)
            n = int((w - 0.35) / PASSO)
            for j in range(n):
                s = (j - (n - 1) / 2) * PASSO
                x, z = girar(s, D + 0.44, a)
                pendentes.append(("poltrona_n", x, z, BASE + i * ESPELHO, a + math.pi, i, "quina"))
    for nome, x, z, y, giro, i, lado in pendentes:
        if (prot[nome].location - P(x, z, y)).length < 0.01:  # the prototype itself: no twin inside it
            marca(f"m_{nome}", (x, z, y), giro, tipo=nome, fila=i, lado=lado)
        else:
            copia(nome, x, z, y, giro, fila=i, lado=lado)

    # the corner stools, the bucket and the bottle by them
    for k, cor, s in (("a", "vermelho", -1), ("b", "azul", 1)):
        def banco():
            base.cilindro("b1", 0.165, 0.055, (0, 0, 0.265), m[cor], verts=28, bevel=0.02, segs=3)
            base.cilindro("b2", 0.03, 0.2, (0, 0, 0.07), m["aco"], verts=12)
            for i in range(4):
                t = i * math.pi / 2 + 0.4
                tubo("b3", [(0, 0, 0.13), (math.cos(t) * 0.09, math.sin(t) * 0.09, 0.09), (math.cos(t) * 0.16, math.sin(t) * 0.16, 0.012)], 0.012, m["aco"], verts=6)
            bx = 0.3
            base.cilindro("balde", 0.065, 0.15, (bx, -0.06, 0), m["aco"], verts=22, r2=0.085, bevel=0.004)
            base.cilindro("agua", 0.077, 0.004, (bx, -0.06, 0.149), mat("agua_balde", "#8fc6ea", "liso"), verts=20)
            base.cilindro("squeeze", 0.026, 0.11, (bx - 0.12, 0.04, 0), m["branco"], verts=14, bevel=0.006)
            base.cilindro("squeeze_t", 0.018, 0.035, (bx - 0.12, 0.04, 0.11), m[cor], verts=12, r2=0.007)
            base.almofada("toalha", 0.17, 0.11, 0.035, (bx + 0.02, 0.1, 0), m["branco"], rot=0.3, fofura=0.5)
        proto(f"banquinho_{k}", banco, s * MEIO * 0.80, s * MEIO * 0.80, ALTO, math.atan2(-s, -s))

    # the bell on its table, a gong with its hammer
    def sino():
        # a dish lathed: rim, shoulder, boss
        perfil = [(0.0, 0.035), (0.02, 0.034), (0.03, 0.024), (0.06, 0.02), (0.078, 0.008), (0.084, -0.012), (0.080, -0.013), (0.0, -0.005)]
        N, vs, fs = 28, [], []
        for r, d in perfil:
            for i in range(N):
                t = i / N * math.tau
                vs.append((math.cos(t) * r, 0.02 + d, 0.12 + math.sin(t) * r))
        for j in range(len(perfil) - 1):
            for i in range(N):
                a_, b_ = j * N + i, j * N + (i + 1) % N
                fs.append((a_, b_, b_ + N, a_ + N))
        o = malha("sino_disco", vs, fs, m["latao"])
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
        tubo("sino_haste", [(0, -0.02, 0.0), (0, -0.02, 0.12), (0, 0.02, 0.12)], 0.008, m["aco"], verts=8)
        tubo("martelo", [(0.13, 0.03, 0.01), (0.09, 0.03, 0.12)], 0.006, m["aco"], verts=6)
        base.esfera("martelo_b", 0.016, (0.088, 0.03, 0.125), m["preto"], segs=10)
    proto("sino", sino, 2.72, -3.2, 0.44, 0)

    # the moving heads: the yoke and the head, hung (origins at the clamp and at the head's axis)
    def garfo():
        caixa("g0", 0.2, 0.14, 0.08, (0, 0, -0.08), m["preto"], bevel=0.015, segs=2)
        for s in (-1, 1):
            caixa("g1", 0.025, 0.07, 0.19, (s * 0.105, 0, -0.26), m["preto"], bevel=0.008, segs=2)
    def cabecote():
        # pointing down (−y)
        base.cilindro("c0", 0.075, 0.2, (0, 0, -0.15), m["preto"], verts=18, r2=0.06, bevel=0.012)
        base.cilindro("c1", 0.08, 0.03, (0, 0, -0.165), m["aco_escuro"], verts=18, bevel=0.006)
        base.cilindro("c2", 0.064, 0.006, (0, 0, -0.169), mat("lente", "#ffffff", "emissao", forca=9), verts=18)
    proto("garfo", garfo, 0.0, -3.1, 4.72, 0)
    proto("cabecote", cabecote, 0.0, -3.1, 4.50, 0)
    for a in LADOS.values():
        for s in (-1.7, 1.7):
            x, z = girar(s, 3.1, a)
            marca("m_movel", (x, z, 4.72), a, tipo="movel")


pendentes = []


# ---------------------------------------------------------------- the hall
def contorno(i, extra=0.0):
    """The chamfered square's 8 corners at row i's front edge (south, east, north, west), page (x, z)."""
    d = D0 + i * PISO + extra
    h = H0 + (i * PISO + extra) * math.tan(math.pi / 8)
    pts = []
    for a in (0.0, math.pi / 2, math.pi, -math.pi / 2):
        pts += [girar(-h, d, a), girar(h, d, a)]
    return pts  # sides: (0,1) south, (1,2) its chamfer to the east…


BOCA = 0.86  # half the tunnels' width


def segmentos(i, extra=0.0):
    """The front edge of row i as straight stretches, cut open at the tunnels: [(p, q)]."""
    c = contorno(i, extra)
    out = []
    for k in range(8):
        p, q = Vector(c[k]), Vector(c[(k + 1) % 8])
        if k in (3, 5):  # the north-east and north-west chamfers
            meio, L = (p + q) / 2, (q - p).length / 2
            d = (q - p).normalized()
            if L > BOCA + 0.02:
                out += [(p, meio - d * BOCA), (meio + d * BOCA, q)]
        else:
            out.append((p, q))
    return out


def salao(m):
    em("salao")
    R = 11.2
    malha("piso", [(-R, -R, 0), (R, -R, 0), (R, R, 0), (-R, R, 0)], [(0, 3, 2, 1)], m["piso"], liso=False)
    # the ringside's carpets, each corner's, edged in gold, the chairs on them
    for x, cor, c2 in ((-1, "#7a2536", "#8b2f42"), (1, "#24439a", "#2c4fb0")):
        caixa("piso_tapete_ouro", 1.72, 4.42, 0.008, (x * 3.66, 0, 0), m["ouro"])
        caixa("piso_tapete", 1.66, 4.36, 0.012, (x * 3.66, 0, 0), mat(f"carpete{x}", cor, "tecido", cor2=c2, escala=26))
    caixa("piso_tapete_n", 7.0, 1.25, 0.010, (0, -3.62, 0), mat("carpete_n", "#2b3872", "tecido", cor2="#34438a", escala=26))
    # the stands: each row's riser and tread, with its nosing
    nari = mat("nariz", "#5a6690", "cal", escala=8)
    for i in range(FILAS):
        y0 = 0 if i == 0 else BASE + (i - 1) * ESPELHO
        y1 = BASE + i * ESPELHO
        for (p, q), (r, s) in zip(segmentos(i), segmentos(i, PISO) if i < 99 else []):
            malha("espelho", [(p.x, p.y, y0), (q.x, q.y, y0), (q.x, q.y, y1), (p.x, p.y, y1)], [(0, 1, 2, 3)], m["concreto"], liso=False)
            malha("degrau_piso", [(p.x, p.y, y1), (q.x, q.y, y1), (s.x, s.y, y1), (r.x, r.y, y1)], [(0, 1, 2, 3)], m["concreto"], liso=False)
            d = (q - p)
            if d.length > 0.2:
                c = (p + q) / 2
                fora = Vector((c.x, c.y)).normalized()
                caixa("nariz", d.length, 0.05, 0.014, (c.x + fora.x * 0.02, c.y + fora.y * 0.02, y1), nari, rot=math.atan2(-d.y, d.x))
    corrigir_normais()
    # the aisles' half steps and their lit edges
    for nome, a in LADOS.items():
        fita = m[{"oeste": "fita_a", "leste": "fita_b"}.get(nome, "fita_n")]
        for i in range(FILAS):
            y0 = 0 if i == 0 else BASE + (i - 1) * ESPELHO
            for c in CORREDORES:
                x, z = girar(c, D0 + i * PISO - 0.15, a)
                h = ESPELHO / 2 if i else BASE / 2
                caixa("meio_degrau", 0.5, 0.3, h, (x, z, y0), m["concreto"], rot=a, bevel=0.01, segs=1)
                for k, (dd, yy) in enumerate(((-0.15, y0 + h), (0.15, y0 + 2 * h))):
                    x, z = girar(c, D0 + i * PISO - 0.15 + dd + 0.012, a)
                    caixa("fita_degrau", 0.44, 0.012, 0.008, (x, z, yy), fita, rot=a)
    # behind the last row: the wall round the hall, with the upper ring's fascia
    c0 = contorno(FILAS, 0.02)
    topo = BASE + (FILAS - 1) * ESPELHO
    for k in range(8):
        p, q = c0[k], c0[(k + 1) % 8]
        malha("parede", [(*p, 0), (*q, 0), (*q, 8.2), (*p, 8.2)], [(0, 1, 2, 3)], m["parede"], liso=False)
        # pilasters and a base band, so the wall isn't a blank
        P0, Q0 = Vector(p), Vector(q)
        d = Q0 - P0
        n = max(2, round(d.length / 2.4))
        dentro = -((P0 + Q0) / 2).normalized()
        g = math.atan2(-d.y, d.x)
        for i in range(n + 1):
            pt = P0 + d * (i / n) + dentro * 0.08
            caixa("pilastra", 0.3, 0.18, 8.2 - topo, (pt.x, pt.y, topo), m["concreto"], rot=g, bevel=0.02, segs=1)
        meio = (P0 + Q0) / 2 + dentro * 0.16
        for y, h, e in ((topo + 1.18, 0.09, 0.34), (topo + 1.77, 0.09, 0.34)):
            caixa("friso", d.length, e, h, (meio.x, meio.y, y), m["aco_escuro"], rot=g, bevel=0.015, segs=1)
        marca(f"fita_{k}", (meio.x + dentro.x * 0.1, meio.y + dentro.y * 0.1, topo + 1.52), math.atan2(dentro.x, dentro.y), tipo="led", largura=d.length - 0.3, altura=0.46, lado="alto")
        # the banners between the pilasters, over the fascia
        for i in range(n):
            if d.length < 3 and i != n // 2:
                continue
            pt = P0 + d * ((i + 0.5) / n) + dentro * 0.13
            tipo = "a" if pt.x < -5.5 else "b" if pt.x > 5.5 else "n"
            u = d.normalized()
            # left to right for a reader in the ring
            esq = Vector((dentro.y, -dentro.x))
            W, H = 1.15, 2.68
            o = pt - esq * W / 2
            pano("faixa", imagem(f"arte_faixa_{tipo}", f"faixa_{tipo}.png"), (o.x, o.y, topo + 4.85), (esq.x, esq.y, 0), (0, 0, -1), W, H, 14, 2,
                 lambda s, t: 0.02 * math.sin(s * 9) * t)
            tubo("vara", [(o.x - esq.x * 0.05, o.y - esq.y * 0.05, topo + 4.86), (o.x + esq.x * (W + 0.05), o.y + esq.y * (W + 0.05), topo + 4.86)], 0.025, m["ouro"], verts=6)
    malha("teto", [(-R, -R, 8.2), (R, -R, 8.2), (R, R, 8.2), (-R, R, 8.2)], [(0, 1, 2, 3)], mat("teto", "#10152a", "cal"), liso=False)
    # the tunnels at the two north corners: side walls down the stands, the lit portal at the back
    for x, k in ((-1, "a"), (1, "b")):
        dg = Vector((x, -1)).normalized()  # out along the diagonal
        ld = Vector((-dg.y, dg.x))
        ini, fim = 6.62, (contorno(FILAS)[3][0] + 0) * 0 + 10.9
        for s in (-1, 1):
            for i in range(FILAS):
                # each row's cheek: up to its tread, its rail over it
                d0 = (D0 + H0 + i * (PISO + PISO * math.tan(math.pi / 8))) / math.sqrt(2)
                d1 = d0 + (PISO + PISO * math.tan(math.pi / 8)) / math.sqrt(2)
                y = BASE + i * ESPELHO
                c = dg * ((d0 + d1) / 2) + ld * s * (BOCA + 0.03)
                caixa("face_tunel", 0.07, d1 - d0 + 0.004, y + 0.30, (c.x, c.y, 0), m["parede"], rot=math.atan2(dg.x, dg.y))
                caixa("face_topo", 0.1, d1 - d0 + 0.004, 0.025, (c.x, c.y, y + 0.30), m["aco"], rot=math.atan2(dg.x, dg.y))
            c = dg * 8.3 + ld * s * (BOCA - 0.012)
            caixa("fita_tunel", 0.012, 3.3, 0.03, (c.x, c.y, 0.1), m[f"fita_{k}"], rot=math.atan2(dg.x, dg.y))
        # the portal
        gp = math.atan2(-dg.x, -dg.y)
        d = 9.0
        for s in (-1, 1):
            c = dg * d + ld * s * (BOCA + 0.02)
            caixa("portal", 0.16, 0.3, 1.95, (c.x, c.y, 0), m["preto"], rot=gp, bevel=0.02)
            c = dg * (d - 0.156) + ld * s * (BOCA + 0.02)
            caixa("portal_fita", 0.05, 0.012, 1.8, (c.x, c.y, 0.05), m[f"fita_{k}"], rot=gp)
        c = dg * d
        caixa("portal_viga", 2 * BOCA + 0.2, 0.3, 0.55, (c.x, c.y, 1.95), m["preto"], rot=gp, bevel=0.02)
        c = dg * (d - 0.156)
        caixa("portal_fita", 2 * BOCA + 0.09, 0.012, 0.05, (c.x, c.y, 1.86), m[f"fita_{k}"], rot=gp)
        c = dg * (d - 0.165)
        marca(f"portal_{k}", (c.x, c.y, 2.23), gp, tipo="portal", largura=2 * BOCA + 0.05, altura=0.44, lado=k)
        # its throat: walls, roof, a carpet out to the ringside
        for s in (-1, 1):
            c = dg * (d + 0.95) + ld * s * (BOCA + 0.02)
            caixa("garganta", 0.06, 1.7, 1.95, (c.x, c.y, 0), m["parede"], rot=gp)
        c = dg * (d + 0.95)
        caixa("garganta_teto", 2 * BOCA, 1.7, 0.05, (c.x, c.y, 1.92), m["preto"], rot=gp)
        # the light at its end, for whoever walks out against it
        c = dg * (d + 1.76)
        caixa("tunel_fundo", 2 * BOCA, 0.03, 1.9, (c.x, c.y, 0), mat(f"tunel_{k}", "#ff3048" if k == "a" else "#2f6dff", "emissao", forca=0.07), rot=gp)
        for dd in (0.6, 1.2):
            for s in (-1, 1):
                c = dg * (d + dd) + ld * s * (BOCA - 0.02)
                caixa("fita_arco", 0.03, 0.05, 1.9, (c.x, c.y, 0), m[f"fita_{k}"], rot=gp)
            c = dg * (d + dd)
            caixa("fita_arco", 2 * BOCA, 0.05, 0.03, (c.x, c.y, 1.87), m[f"fita_{k}"], rot=gp)
        c = dg * 7.35
        caixa("tapete", 1.2, 5.2, 0.012, (c.x, c.y, 0), m["vermelho" if k == "a" else "azul"], rot=gp)
    # the rails at the front of the stands
    em("vertice")
    b = Barras()
    for p, q in segmentos(0, 0.05):
        L = (q - p).length
        if L < 0.6:
            continue
        for y in (0.28, 0.5):
            b.barra((p.x, p.y, BASE + y), (q.x, q.y, BASE + y), 0.014, 6)
        n = max(1, round(L / 1.0))
        for i in range(n + 1):
            t = p + (q - p) * (i / n)
            b.barra((t.x, t.y, BASE), (t.x, t.y, BASE + 0.5), 0.014, 6)
    b.objeto("guarda_corpo", m["aco"])


def corrigir_normais():
    """Faces built from page points on every side of the hall: each turned to the ring or up."""
    for o in bpy.data.collections["salao"].objects:
        if not o.name.startswith(("espelho", "degrau_piso")):
            continue
        for p in o.data.polygons:
            alvo = Vector((0, 0, 1)) if o.name.startswith("degrau_piso") else -Vector((p.center.x, p.center.y, 0))
            if p.normal.dot(alvo) < 0:
                o.data.flip_normals()
                break


# ---------------------------------------------------------------- overhead
TOPO = 5.0


def alto(m):
    em("vertice")
    b = Barras()
    q = 3.1
    for a in LADOS.values():
        x0, z0 = girar(-q, q, a)
        x1, z1 = girar(q, q, a)
        trelica(b, (x0, z0, TOPO), (x1, z1, TOPO), 0.3, 0.44, 0.02)
    trelica(b, (-q, 0, TOPO), (q, 0, TOPO), 0.26, 0.46, 0.017)
    for s in (-0.7, 0.7):  # the jumbotron's hangers
        for t in (-0.45, 0.45):
            b.barra((s, t, TOPO - 0.1), (s, t, 4.2), 0.012, 5)
    b.objeto("trelica", m["aco"])
    c = Barras()
    for x in (-q, q):
        for z in (-q, q):
            c.barra((x, z, TOPO + 0.15), (x, z, 7.4), 0.012, 5)
            caixa("talha", 0.16, 0.16, 0.28, (x, z, TOPO + 0.35), m["ouro"], bevel=0.02, segs=2)
    # the roof's big trusses
    for z in (-7.2, -3.6, 0, 3.6, 7.2):
        trelica(c, (-10.5, z, 7.5), (10.5, z, 7.5), 0.55, 0.95, 0.035)
    for x in (-5, 5):
        trelica(c, (x, -10.5, 7.5), (x, 10.5, 7.5), 0.45, 0.95, 0.03)
    c.objeto("vigas", m["aco_escuro"])
    # the par cans, two rows of light on the ring, aimed
    for a in LADOS.values():
        for j in range(7):
            s = (j - 3) * 0.78
            if abs(abs(s) - 1.56) < 0.1:
                continue
            x, z = girar(s, q - 0.02, a)
            alvo = Vector((x * 0.25, z * 0.25, ALTO))
            o0 = Vector((x, z, TOPO - 0.36))
            antes = set(bpy.data.objects)
            cilindro("lata", 0.085, 0.2, (0, 0, -0.1), m["preto"], verts=14, r2=0.07, bevel=0.008, segs=1)
            cilindro("lata_aro", 0.095, 0.02, (0, 0, -0.115), m["aco_escuro"], verts=14)
            cilindro("lata_luz", 0.078, 0.005, (0, 0, -0.121), mat("lampada", "#fff3da", "emissao", forca=12), verts=14)
            o = juntar("par", antes, "vertice")
            # its −z (Blender) towards the target
            d = (P(*alvo) - P(*o0)).normalized()
            o.rotation_euler = (-d).to_track_quat("Z", "Y").to_euler()
            o.location = P(*o0)
            tubo("alca", [(x, z, TOPO - 0.15), (x, z, TOPO - 0.3)], 0.014, m["aco_escuro"], verts=5)
    # the jumbotron: its frame, the page draws the four screens
    W, H, Y = 1.9, 1.0, 3.72
    for s in (-1, 1):
        for y in (Y - H / 2 - 0.05, Y + H / 2 + 0.05):
            caixa("telao_aro", W + 0.12, 0.1, 0.1, (0, s * W / 2, y), m["preto"], bevel=0.02, base=False)
            caixa("telao_aro", 0.1, W + 0.12, 0.1, (s * W / 2, 0, y), m["preto"], bevel=0.02, base=False)
        for t in (-1, 1):
            caixa("telao_canto", 0.1, 0.1, H + 0.1, (s * W / 2, t * W / 2, Y), m["preto"], bevel=0.02, base=False)
    caixa("telao_miolo", W - 0.08, W - 0.08, H + 0.1, (0, 0, Y), m["preto"], base=False)
    em("ringue")
    pano("tela_fundo", tela("telao_fundo", "fundo.png", 1.0), (-W * 0.42, W * 0.42, Y - H / 2 - 0.115), (1, 0, 0), (0, -1, 0), W * 0.84, W * 0.84)
    em("vertice")
    for nome, a in LADOS.items():
        x, z = girar(0, W / 2 + 0.012, a)
        marca(f"telao_{nome}", (x, z, Y), a, tipo="telao", largura=W - 0.1, altura=H)


# ---------------------------------------------------------------- the light
def luz(nome, tipo, pos, alvo, forca, cor, **o):
    d = bpy.data.lights.new(nome, tipo)
    d.energy = forca
    d.color = base._rgb(cor)[:3]
    for k, v in o.items():
        setattr(d, k, v)
    ob = bpy.data.objects.new(nome, d)
    colecao("luzes").objects.link(ob)
    ob.location = P(*pos)
    if alvo:
        ob.rotation_euler = (P(*alvo) - P(*pos)).to_track_quat("-Z", "Y").to_euler()
    return ob


def luzes():
    # the ring's pool: hard spots from the truss (the ropes' crossed shadows) and a soft panel under the jumbotron
    for a in LADOS.values():
        for s in (-2.3, 0, 2.3):
            x, z = girar(s, 3.0, a)
            luz("spot", "SPOT", (x, z, 4.6), (x * 0.12, z * 0.12, ALTO), 300, "#fff1d8", spot_size=math.radians(62), spot_blend=0.6, shadow_soft_size=0.05)
    luz("painel", "AREA", (0, 0, 4.55), (0, 0, 0), 150, "#eaf1ff", shape="SQUARE", size=3.4)
    # the stands: each side's colour from the truss, dim, deeper up the rows
    for nome, a in LADOS.items():
        cor = {"oeste": "#ff2a44", "leste": "#2a62ff"}.get(nome, "#4a63ff")
        f = {"oeste": 250, "leste": 240}.get(nome, 230)
        for s in (-2.4, 2.4):
            p, t = girar(s, 3.3, a), girar(s * 1.2, 8.2, a)
            luz("lavagem", "SPOT", (*p, 5.2), (*t, 1.4), f, cor, spot_size=math.radians(85), spot_blend=0.9, shadow_soft_size=0.25)
        # the banners' own lamps
        for s in (-3, 0, 3):
            p, t = girar(s, 8.6, a), girar(s, 10.2, a)
            luz("faixa", "SPOT", (*p, 7.6), (*t, 4.8), 75, "#ffe9cf", spot_size=math.radians(70), spot_blend=0.8, shadow_soft_size=0.1)
    # ringside: a warm fill low on the chairs, so the front rows read
    for x in (-1, 1):
        luz("beira", "AREA", (x * 3.0, 0, 4.4), (x * 4.0, 0, 0.4), 95, "#ffe6d2", shape="RECTANGLE", size=0.6, size_y=4.5)
    luz("sul", "AREA", (0, 3.0, 4.4), (0, 3.6, 0), 45, "#e6ecff", shape="RECTANGLE", size=5.0, size_y=0.5)
    luz("mesas", "AREA", (0, -2.8, 4.3), (0, -3.7, 0.4), 95, "#ffe6d2", shape="RECTANGLE", size=5.0, size_y=0.5)
    for x, k, cor in ((-1, "a", "#ff2036"), (1, "b", "#2060ff")):
        d = Vector((x, -1)).normalized()
        luz(f"tunel_{k}", "AREA", (*(d * 10.2), 1.2), (*(d * 7), 0.5), 60, cor, shape="SQUARE", size=1.3)
        luz(f"tunel2_{k}", "AREA", (*(d * 8.6), 1.9), (*(d * 8.0), 0.0), 25, cor, shape="SQUARE", size=0.9)


def construir():
    m = materiais()
    ringue(m)
    beira(m)
    soltos(m)
    salao(m)
    alto(m)
