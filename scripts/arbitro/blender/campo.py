# blender -b --factory-startup --python scripts/arbitro/blender/campo.py -- [--previa DIR] [--assar AMOSTRAS --tamanho PX]
# The referee's pitch (public/stream/arbitro.html): the edge of a penalty box at night, on the Festa's pipeline
# (scripts/festa/blender/base.py: modelled from code, lit and baked in Cycles, graded into the toon's look). What the
# moments' cameras see, always looking towards the goal (−z): the mown grass with its worn lines, the goal, the LED
# boards, the stand round the end with its aisles, rails and roof, the two floodlight towers. Page metres (x east, y up,
# z towards the camera); the action is round the origin, just outside the box; a character stands 1.5 tall.
#
# Out: public/stream/arbitro/campo.glb (`campo`, the set in one texture; `gramado` and `gramado_longe`, their own;
# `rede_*`, the net's sheets, their UVs in metres, and `placa_*`, the boards' faces, both drawn by the page;
# `prop_*`, the stretcher, the card, the whistle and the medics' bag, with the set's texture; `gente_*` and `cadeira`,
# the crowd's prototypes, one material a part, repeated by the page; empties `lugar`: the seats, packed in the `lugares`
# empty's extras), the textures beside it as WebP.
import sys, os, math, random, json
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, "..", "..", "festa", "blender"))
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix
import base
from base import P, em, mat, caixa, cilindro, esfera, tubo, malha, marca, colecao
from graduar import tonalizar, mediana_luz

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = lambda n, d=None: args[args.index(n) + 1] if n in args else d
RAIZ = os.path.abspath(os.path.join(AQUI, "..", "..", ".."))
SAIDA = opt("--saida", os.path.join(RAIZ, "public", "stream", "arbitro"))
CRU = os.path.expanduser("~/.cache/muanlartins/arbitro")
os.makedirs(SAIDA, exist_ok=True)
os.makedirs(CRU, exist_ok=True)

KLEIN, NAVY, BRANCO = "#002fa7", "#0b1a4a", "#f4f5f7"
# the pitch's marks (a small-sided goal end, to the characters' size)
LINHA, AREA, PEQUENA, MARCA, GOL_X, GOL_L, GOL_H, GOL_F = -9.0, -3.2, -7.1, -5.3, 1.2, 5.4, 2.15, 1.7
PLACAS, MURO = -12.2, -14.2
FILAS, ESPELHO, PISO, BASE_Y = 15, 0.42, 0.82, 1.25
rnd = random.Random(8)

# ------------------------------------------------------------------ the grass, painted (numpy): stripes, blades, lines
def ruido(h, w, cel, sem):
    """Smooth noise 0..1 with cells of `cel` pixels."""
    g = np.random.default_rng(sem).random((h // cel + 3, w // cel + 3), np.float32)
    y, x = np.arange(h) / cel, np.arange(w) / cel
    yi, xi = y.astype(int), x.astype(int)
    fy, fx = (y - yi)[:, None], (x - xi)[None]
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    a, b, c, d = g[yi][:, xi], g[yi][:, xi + 1], g[yi + 1][:, xi], g[yi + 1][:, xi + 1]
    return ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy).astype(np.float32)

def pintar_grama(x0, x1, z0, z1, w, sem):
    """The pitch seen from above, sRGB: row 0 the far edge (z0)."""
    h = round(w * (z1 - z0) / (x1 - x0))
    ppm = w / (x1 - x0)
    X = (x0 + (np.arange(w) + 0.5) / ppm).astype(np.float32)[None].repeat(h, 0)
    Z = (z0 + (np.arange(h) + 0.5) / ppm).astype(np.float32)[:, None].repeat(w, 1)
    largo = ruido(h, w, max(4, int(ppm * 1.6)), sem)
    medio = ruido(h, w, max(3, int(ppm * 0.28)), sem + 1)
    # the blades: noise pulled along z (they lean with the mower)
    fino = ruido(h, w, 3, sem + 2)
    fio = np.zeros_like(fino)
    for k in range(7):
        fio += np.roll(fino, k * 2, 0) / 7
    fio = (fio - fio.mean()) / max(fio.std(), 1e-4)
    # the mower's stripes across the pitch, their edges a little ragged
    faixa = np.sin((Z + (medio - 0.5) * 0.10) * math.pi / 1.45)
    faixa = np.clip(faixa * 7, -1, 1) * 0.5 + 0.5
    claro, escuro = np.array([0.40, 0.66, 0.27]), np.array([0.27, 0.53, 0.22])
    cor = escuro + (claro - escuro) * faixa[..., None]
    cor = cor * (1 + (largo - 0.5)[..., None] * 0.16 + (medio - 0.5)[..., None] * 0.10 + fio[..., None] * 0.055)
    # worn: the goalmouth, the spot, where the keeper and the wall stand
    gasto = np.zeros_like(X)
    for cx, cz, rx, rz, k in ((GOL_X, LINHA + 0.5, 2.6, 0.9, 1.0), (GOL_X, MARCA, 0.5, 0.35, 0.7), (GOL_X, LINHA + 1.9, 1.6, 0.6, 0.45), (-2.6, -1.9, 0.7, 0.4, 0.35), (3.4, 1.5, 0.6, 0.35, 0.3)):
        d = ((X - cx) / rx) ** 2 + ((Z - cz) / rz) ** 2
        gasto = np.maximum(gasto, np.clip(1.25 - d, 0, 1) * k)
    gasto = np.clip(gasto * 1.5 - (1 - medio) * 0.75, 0, 1)
    terra = np.array([0.56, 0.45, 0.27])
    cor = cor * (1 - gasto[..., None] * 0.85) + terra * (1 + fio[..., None] * 0.05) * gasto[..., None] * 0.85
    # the lines: chalk 11 cm wide, thinner where the grass comes through
    E = 0.055
    def seg(ax, az, bx, bz):
        dx, dz = bx - ax, bz - az
        t = np.clip(((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz), 0, 1)
        return np.hypot(X - ax - t * dx, Z - az - t * dz)
    A, B = 6.4, 3.6
    d = seg(-30, LINHA, 30, LINHA)
    for m, f in ((A, AREA), (B, PEQUENA)):
        d = np.minimum(d, seg(GOL_X - m, LINHA, GOL_X - m, f))
        d = np.minimum(d, seg(GOL_X + m, LINHA, GOL_X + m, f))
        d = np.minimum(d, seg(GOL_X - m, f, GOL_X + m, f))
    arco = np.abs(np.hypot(X - GOL_X, Z - MARCA) - 3.0)
    d = np.minimum(d, np.where(Z > AREA, arco, 9))
    d = np.minimum(d, np.maximum(0, np.hypot(X - GOL_X, Z - MARCA) - 0.06))
    borda = np.clip((E - d) * ppm + 0.5, 0, 1)
    cal = np.clip(borda * (0.93 + fio * 0.10 - (medio < 0.22) * 0.35 - gasto * 0.4), 0, 1)
    cor = cor * (1 - cal[..., None]) + np.array([0.94, 0.95, 0.90]) * cal[..., None]
    return np.clip(cor, 0, 1).astype(np.float32)

def imagem(nome, srgb):
    h, w = srgb.shape[:2]
    im = bpy.data.images.new(nome, w, h, alpha=False)
    a = np.ones((h, w, 4), np.float32)
    a[..., :3] = np.flipud(srgb)
    im.pixels.foreach_set(a.ravel())
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nt = m.node_tree
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = im
    nt.links.new(t.outputs[0], nt.nodes["Principled BSDF"].inputs["Base Color"])
    nt.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.95
    return m

def chao(nome, x0, x1, z0, z1, y, m):
    o = malha(nome, [(x0, z1, y), (x1, z1, y), (x1, z0, y), (x0, z0, y)], [(0, 1, 2, 3)], m, liso=False)
    uv = o.data.uv_layers.new(name="assado")
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = c
    return o

# ------------------------------------------------------------------ the materials
def materiais():
    return {
        "trave": mat("trave", "#f7f8fb"), "rede_ferro": mat("rede_ferro", "#c9d1de"),
        "concreto": mat("concreto", "#8d95ab", "cal", escala=3), "concreto2": mat("concreto2", "#6f7894", "cal", escala=3),
        "muro": mat("muro", "#23366f", "cal"), "friso": mat("friso", BRANCO), "aco": mat("aco", "#3a456b", "metal"),
        "aco2": mat("aco2", "#59658c", "metal"), "teto": mat("teto", "#c3cbe0", "cal"), "preto": mat("preto", "#141a30"),
        "lampada": mat("lampada", "#fffbe8", "emissao", forca=9.0), "pista": mat("pista", "#7a4a42", "cal", escala=8),
        "bandeira": mat("bandeira", "#ffcf3f"), "lona": mat("lona", "#ff7a1f", "tecido"), "lona2": mat("lona2", "#ffa35c", "tecido"),
        "aluminio": mat("aluminio", "#c4ccd9", "metal"), "punho": mat("punho", "#1c2338", "couro"), "cruz": mat("cruz", "#e0242b"),
        "branco": mat("branco_prop", "#f7f8fa"), "bolsa": mat("bolsa", "#d8262d", "tecido"), "bolsa2": mat("bolsa2", "#a3161f", "tecido"),
        "fivela": mat("fivela", "#20263d"),
    }

# ------------------------------------------------------------------ the set
def caminho():
    """The stand's front edge seen from above, from the left wing round the end to the right: (x, z, outward normal)
    every step, the corners rounded."""
    pts = []
    R, L, A = 7.0, 13.5, math.radians(52)
    passo = 0.5
    ala = 13.0
    n = int(ala / passo)
    cx, cz = L, MURO + R  # the right corner's centre
    fim = (cx + R * math.sin(A), cz - R * math.cos(A))
    dirr = (math.cos(A), math.sin(A))
    direita = [(fim[0] + dirr[0] * k * passo, fim[1] + dirr[1] * k * passo, math.sin(A), -math.cos(A)) for k in range(1, n + 1)]
    na = int(R * A / passo)
    canto = [(cx + R * math.sin(A * k / na), cz - R * math.cos(A * k / na), math.sin(A * k / na), -math.cos(A * k / na)) for k in range(na + 1)]
    meio = [(x, MURO, 0.0, -1.0) for x in np.arange(-L + passo, L - 0.01, passo)]
    esq = [(-x, z, -nx, nz) for x, z, nx, nz in reversed(canto + direita)]
    return esq + [(float(x), z, nx, nz) for x, z, nx, nz in meio] + canto + direita

def varrer(nome, perfil, material, pts=None, liso=False):
    """A profile [(out, y)…] (out from the stand's front edge) swept along its path."""
    pts = pts or caminho()
    vs, fs = [], []
    n = len(perfil)
    for x, z, nx, nz in pts:
        for d, y in perfil:
            vs.append((x + nx * d, z + nz * d, y))
    for i in range(len(pts) - 1):
        for k in range(n - 1):
            a = i * n + k
            fs.append((a, a + 1, a + n + 1, a + n))
    o = malha(nome, vs, fs, material, liso=liso)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
    # facing the pitch
    c = o.data.polygons[len(o.data.polygons) // 2]
    return o

def orientar(o, olho):
    """An open sheet's faces turned towards a page point."""
    e = P(*olho)
    bm = bmesh.new(); bm.from_mesh(o.data)
    for f in bm.faces:
        if f.normal.dot(e - f.calc_center_median()) < 0:
            f.normal_flip()
    bm.to_mesh(o.data); bm.free()
    return o

def torre(x, z, altura, gira, m):
    """A floodlight tower: a lattice mast on its base, the head a frame of lamps leaning over the pitch."""
    b, t = 0.75, 0.32
    cantos = lambda k, y: [(x + sx * k, z + sz * k, y) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    caixa("torre_base", 2.2, 2.2, 0.6, (x, z, 0), m["concreto2"], bevel=0.06, segs=1)
    n = 9
    for i in range(n):
        y0, y1 = 0.6 + (altura - 0.6) * i / n, 0.6 + (altura - 0.6) * (i + 1) / n
        k0, k1 = b + (t - b) * i / n, b + (t - b) * (i + 1) / n
        c0, c1 = cantos(k0, y0), cantos(k1, y1)
        for j in range(4):
            tubo("torre_perna", [c0[j], c1[j]], 0.075, m["aco2"], verts=6)
            tubo("torre_x", [c0[j], c1[(j + 1) % 4]], 0.035, m["aco2"], verts=4)
            tubo("torre_h", [c1[j], c1[(j + 1) % 4]], 0.035, m["aco2"], verts=4)
    # the head: 5 × 4 lamps, each a deep bowl with its bright glass
    fx, fz = math.sin(gira), math.cos(gira)
    lx, lz = math.cos(gira), -math.sin(gira)
    baixa = 0.42
    for r in range(4):
        for c in range(5):
            u, v = (c - 2) * 0.95, r * 0.9
            px, pz, py = x + lx * u + fx * (0.55 - v * 0.12), z + lz * u + fz * (0.55 - v * 0.12), altura + 0.4 + v
            cilindro("holofote", 0.40, 0.42, (px, pz, py), m["preto"], verts=14, r2=0.26, rot=gira, rx=-math.pi / 2 + baixa + math.pi, base=False)
            cilindro("lampada_torre", 0.33, 0.05, (px + fx * 0.2, pz + fz * 0.2, py - 0.09), m["lampada"], verts=14, rot=gira, rx=-math.pi / 2 + baixa + math.pi, base=False)
    for v in (0.0, 0.9, 1.8, 2.7):
        tubo("torre_travessa", [(x + lx * -2.4, z + lz * -2.4, altura + 0.4 + v), (x + lx * 2.4, z + lz * 2.4, altura + 0.4 + v)], 0.06, m["aco2"], verts=6)
    for u in (-2.4, 2.4):
        tubo("torre_quadro", [(x + lx * u, z + lz * u, altura), (x + lx * u, z + lz * u, altura + 3.4)], 0.06, m["aco2"], verts=6)

def construir(m):
    em("estrutura")
    pts = caminho()
    # the track round the grass
    orientar(varrer("pista", [(0.02, 0.012), (-2.6, 0.012)], m["pista"]), (0, 0, 30))
    # the front wall, its coping and stripe; the steps; the back wall
    orientar(varrer("muro", [(0, 0), (0, BASE_Y - 0.12)], m["muro"]), (0, 0, 1))
    orientar(varrer("muro_friso", [(-0.02, 0.62), (-0.02, 0.74)], m["friso"]), (0, 0, 0.7))
    orientar(varrer("muro_tampa", [(-0.06, BASE_Y - 0.14), (-0.06, BASE_Y), (0.3, BASE_Y)], m["concreto"]), (0, 4, 6))
    for f in range(FILAS):
        d0, y = 0.3 + f * PISO, BASE_Y + f * ESPELHO
        orientar(varrer("degrau", [(d0, y), (d0 + PISO, y), (d0 + PISO, y + ESPELHO)], m["concreto"] if f % 2 else m["concreto2"]), (0, 6, 24))
    dt, yt = 0.3 + FILAS * PISO, BASE_Y + FILAS * ESPELHO
    orientar(varrer("fundo", [(dt, yt), (dt, yt + 3.4)], m["muro"]), (0, 0, 9))
    orientar(varrer("fundo_friso", [(dt - 0.03, yt + 1.2), (dt - 0.03, yt + 1.6)], m["friso"]), (0, 0, 9))
    # the roof: a thin shell over the back half, its fascia, trusses under it and a row of lamps on the edge
    orientar(varrer("teto", [(dt + 0.2, yt + 3.4), (dt - 8.0, yt + 4.5)], m["teto"]), (0, 0, 0))
    orientar(varrer("teto_testeira", [(dt - 8.0, yt + 4.35), (dt - 8.0, yt + 5.0)], m["muro"]), (0, 0, 9))
    orientar(varrer("teto_friso", [(dt - 8.03, yt + 4.62), (dt - 8.03, yt + 4.76)], m["friso"]), (0, 0, 9))
    for i in range(3, len(pts), 8):
        x, z, nx, nz = pts[i]
        q = lambda d, y: (x + nx * d, z + nz * d, y)
        tubo("treliça", [q(dt, yt + 3.2), q(dt - 7.9, yt + 4.35)], 0.06, m["aco2"], verts=6)
        tubo("treliça", [q(dt, yt + 1.9), q(dt - 5.0, yt + 3.75)], 0.05, m["aco2"], verts=6)
        for a, b in ((0.0, 2.2), (2.2, 4.6)):
            tubo("treliça_z", [q(dt - a, yt + 1.95 + a * 0.36), q(dt - b, yt + 3.2 + b * 0.145)], 0.035, m["aco2"], verts=4)
    for i in range(1, len(pts), 5):
        x, z, nx, nz = pts[i]
        caixa("spot_teto", 0.5, 0.22, 0.18, (x + nx * (dt - 7.7), z + nz * (dt - 7.7), yt + 4.12), m["lampada"], rot=math.atan2(-nx, -nz))
    # the rail along the front, the aisles' rails
    em("moveis")
    topo = [(x + nx * 0.12, z + nz * 0.12, BASE_Y + 0.62) for x, z, nx, nz in pts]
    tubo("grade", topo, 0.03, m["aluminio"], verts=6)
    tubo("grade", [(x, z, BASE_Y + 0.32) for x, z, _ in topo], 0.018, m["aluminio"], verts=4)
    for i in range(0, len(topo), 3):
        x, z, y = topo[i]
        cilindro("grade_pe", 0.022, 0.62, (x, z, BASE_Y), m["aluminio"], verts=6)
    # the goal: round posts and bar, the net's frame behind
    x0, x1, zf = GOL_X - GOL_L / 2, GOL_X + GOL_L / 2, LINHA - GOL_F
    R = 0.062
    for x in (x0, x1):
        cilindro("trave", R, GOL_H, (x, LINHA, 0), m["trave"], verts=20)
        esfera("trave_junta", R, (x, LINHA, GOL_H), m["trave"], segs=16)
        tubo("gol_esteio", [(x, LINHA, GOL_H), (x, LINHA - 0.75, GOL_H - 0.03), (x, zf, 0.02)], 0.026, m["rede_ferro"], verts=8)
        tubo("gol_pe", [(x, LINHA, 0.02), (x, zf, 0.02)], 0.026, m["rede_ferro"], verts=8)
    tubo("travessao", [(x0, LINHA, GOL_H), (x1, LINHA, GOL_H)], R, m["trave"], verts=20)
    tubo("gol_pe", [(x0, zf, 0.02), (x1, zf, 0.02)], 0.026, m["rede_ferro"], verts=8)
    # corner flags
    for x, s in ((-13.0, -1), (13.0, 1)):
        cilindro("escanteio", 0.022, 1.25, (x, LINHA, 0), m["friso"], verts=8)
        malha("escanteio_bandeira", [(x, LINHA, 1.24), (x + s * 0.2, LINHA + 0.05, 1.2), (x + s * 0.42, LINHA - 0.02, 1.12), (x + s * 0.2, LINHA + 0.04, 0.98), (x, LINHA, 0.9)], [(0, 1, 3, 4), (1, 2, 3)], m["bandeira"], espessura=0.01)
    # the LED boards: a body with feet; the face the page's
    larg, n = 4.6, 6
    for k in range(n):
        x = (k - (n - 1) / 2) * (larg + 0.06)
        em("moveis")
        caixa("placa_corpo", larg, 0.16, 0.9, (x, PLACAS - 0.10, 0.05), m["preto"], bevel=0.03, segs=2)
        for dx in (-1.9, 0, 1.9):
            caixa("placa_pe", 0.08, 0.6, 0.06, (x + dx, PLACAS - 0.24, 0), m["preto"])
        em("placas")
        o = malha(f"placa_{k}", [(x - larg / 2 + .05, PLACAS, 0.1), (x + larg / 2 - .05, PLACAS, 0.1), (x + larg / 2 - .05, PLACAS, 0.9), (x - larg / 2 + .05, PLACAS, 0.9)], [(0, 1, 2, 3)], m["preto"], liso=False)
        uv = o.data.uv_layers.new(name="u")
        for i, c in enumerate(((k, 0), (k + 1, 0), (k + 1, 1), (k, 1))):
            uv.data[i].uv = (c[0] / n, c[1])
    # the net: the roof, the back falling in a belly, the sides; UVs in metres
    em("redes")
    def folha(nome, fn, nu, nv, mu, mv):
        vs = [fn(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
        fs = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
        o = malha(nome, vs, fs, m["trave"])
        uv = o.data.uv_layers.new(name="u")
        for l in o.data.loops:
            v = l.vertex_index
            uv.data[l.index].uv = ((v % (nu + 1)) / nu * mu, (v // (nu + 1)) / nv * mv)
    zt = LINHA - 0.75
    folha("rede_teto", lambda u, v: (x0 + (x1 - x0) * u, LINHA + (zt - LINHA) * v, GOL_H - 0.03 * v - 0.05 * math.sin(v * math.pi) * (0.6 + 0.4 * math.sin(u * 9))), 16, 3, GOL_L, 0.75)
    folha("rede_fundo", lambda u, v: (x0 + (x1 - x0) * u, zt + (zf - zt) * v - 0.16 * math.sin(v * math.pi) * math.sin(u * math.pi) ** 0.5, (GOL_H - 0.03) * (1 - v) + 0.02), 18, 9, GOL_L, 2.35)
    for x in (x0, x1):
        def lado(u, v, x=x):
            zb = zt + (zf - zt) * v
            return (x + (0.05 if x > GOL_X else -0.05) * math.sin(u * math.pi) * math.sin(v * math.pi), LINHA + (zb - LINHA) * u, (GOL_H - 0.03) * (1 - v) + 0.02)
        folha("rede_lado", lado, 6, 8, 1.3, 2.1)
    em("estrutura")
    for s in (-1, 1):
        torre(s * 20.5, -25.5, 13.5, -s * 0.55, m)

def lugares():
    """Every seat: [x, z, y, turn, row], packed; the aisles left open."""
    pts = caminho()
    out = []
    for f in range(FILAS):
        d, y = 0.3 + (f + 0.52) * PISO, BASE_Y + f * ESPELHO
        linha = [(x + nx * d, z + nz * d, nx, nz) for x, z, nx, nz in pts]
        # walk the row, a seat every 0.62 m
        s, prox = 0.0, 0.3
        for (ax, az, anx, anz), (bx, bz, bnx, bnz) in zip(linha, linha[1:]):
            c = math.hypot(bx - ax, bz - az)
            while prox <= s + c:
                t = (prox - s) / c
                x, z = ax + (bx - ax) * t, az + (bz - az) * t
                if abs((abs(x) % 9.0) - 6.6) > 0.55:
                    out.append([round(x, 2), round(z, 2), round(y, 2), round(math.atan2(-(anx + bnx), -(anz + bnz)), 3), f])
                prox += 0.62
            s += c
    return out

# ------------------------------------------------------------------ the props (each at the origin)
def rolo(nome, w, d, h, pos, material, raio, segs=4, **k):
    return caixa(nome, w, d, h, pos, material, bevel=raio, segs=segs, **k)

def cruz(nome, tam, braco, prof, x, z, y, material, s=1):
    """A cross in one piece (two crossed boxes fight over their middle), centred on y, its back on z, facing s·z."""
    a, b = tam / 2, braco / 2
    c = [(-b, -a), (b, -a), (b, -b), (a, -b), (a, b), (b, b), (b, a), (-b, a), (-b, b), (-a, b), (-a, -b), (-b, -b)]
    vs = [(x + u, z, y + v) for u, v in c] + [(x + u, z + s * prof, y + v) for u, v in c]
    n = len(c)
    o = malha(nome, vs, [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], material, liso=False)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    return o

def props(m):
    grupos = {}
    def grupo(nome):
        em("prop_" + nome); grupos[nome] = True
    # the stretcher along x, its canvas's top at y 0: two poles with grips, the canvas sagging and stitched round them,
    # spreader bars, feet, two straps with buckles, a pillow, the red cross on its side skirts
    grupo("maca")
    C, L = 1.72, 0.56
    def lona(u, v):
        x, z = (u - 0.5) * C, (v - 0.5) * L
        a = 1 - (2 * v - 1) ** 2
        return (x, z, -0.055 * a ** 0.8 * (0.75 + 0.25 * math.cos((u - 0.5) * math.pi)) + 0.012 * math.sin(u * 41) * a * (1 - a) * 2)
    nu, nv = 30, 12
    vs = [lona(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    fs = [(j * (nu + 1) + i, (j + 1) * (nu + 1) + i, (j + 1) * (nu + 1) + i + 1, j * (nu + 1) + i + 1) for j in range(nv) for i in range(nu)]
    malha("maca_lona", vs, fs, m["lona"], espessura=0.018)
    for s in (-1, 1):
        z = s * L / 2
        tubo("maca_vara", [(-1.19, z, 0), (1.19, z, 0)], 0.022, m["aluminio"], verts=12)
        rolo("maca_manga", C, 0.066, 0.066, (0, z, 0), m["lona"], 0.03, base=False)
        for x in (-1.1, 1.1):
            tubo("maca_punho", [(x - 0.1, z, 0), (x + 0.1, z, 0)], 0.031, m["punho"], verts=12)
        # the skirt with the cross
        caixa("maca_saia", C * 0.5, 0.012, 0.17, (0, z + s * 0.034, -0.17), m["branco"], bevel=0.004, segs=1)
        cruz("maca_cruz", 0.12, 0.038, 0.006, 0, z + s * 0.040, -0.085, m["cruz"], s)
        for x in (-0.72, 0.72):
            tubo("maca_pe", [(x - 0.09, z, 0), (x - 0.09, z, -0.13), (x + 0.09, z, -0.13), (x + 0.09, z, 0)], 0.014, m["aluminio"], verts=8)
    for x in (-0.72, 0.72):
        tubo("maca_travessa", [(x, -L / 2, -0.06), (x, L / 2, -0.06)], 0.014, m["aluminio"], verts=8)
    base.almofada("maca_travesseiro", 0.30, 0.42, 0.10, (-0.64, 0, -0.035), m["branco"], fofura=0.4)
    # the card: a thick rounded plastic, its foot (where the fingers hold it) at y 0
    grupo("cartao")
    rolo("cartao", 0.25, 0.016, 0.35, (0, 0, 0), m["branco"], 0.0075, segs=2)
    # the whistle: the pea's drum, the mouthpiece, the ring
    grupo("apito")
    cilindro("apito_tambor", 0.034, 0.042, (0, 0, 0), m["aluminio"], verts=20, bevel=0.005, rz=math.pi / 2, base=False)
    rolo("apito_bocal", 0.040, 0.075, 0.024, (0, 0.045, 0.010), m["aluminio"], 0.006, base=True)
    caixa("apito_janela", 0.026, 0.014, 0.004, (0, 0.028, 0.034), m["punho"])
    tubo("apito_argola", [(0, -0.05 + 0.014 * math.cos(a), 0.014 * math.sin(a)) for a in np.linspace(0, math.tau, 13)], 0.003, m["aco"], verts=6)
    # the medics' bag: a soft red case with its flap, handles and the cross
    grupo("bolsa")
    base.almofada("bolsa_corpo", 0.44, 0.24, 0.30, (0, 0, 0), m["bolsa"], fofura=0.22)
    rolo("bolsa_aba", 0.42, 0.26, 0.07, (0, 0, 0.23), m["bolsa2"], 0.03)
    for z in (-0.06, 0.06):
        tubo("bolsa_alca", [(-0.11, z, 0.28), (-0.09, z * 0.6, 0.37), (0.09, z * 0.6, 0.37), (0.11, z, 0.28)], 0.012, m["punho"], verts=8)
    caixa("bolsa_circulo", 0.15, 0.01, 0.15, (0, 0.128, 0.06), m["branco"], bevel=0.004, segs=1)
    cruz("bolsa_cruz", 0.11, 0.034, 0.006, 0, 0.133, 0.135, m["cruz"])
    return list(grupos)

def gente():
    """The crowd's prototypes, chibi as everyone: a part per material (pele, camisa, cabelo, calca, pano), feet at y 0,
    1.32 tall. Smooth and light: some 400 triangles each."""
    p = {k: mat("g_" + k, c) for k, c in (("pele", "#f2c9a8"), ("camisa", "#3a6cff"), ("cabelo", "#3b2a20"), ("calca", "#26304f"), ("pano", "#ffffff"))}
    nomes = []
    def corpo(nome, cabelo, bracos, pano=False):
        em("gente_" + nome); nomes.append("gente_" + nome)
        for s in (-1, 1):
            tubo("perna", [(s * 0.085, 0, 0.02), (s * 0.085, 0.01, 0.24), (s * 0.075, 0, 0.44)], 0.066, p["calca"], verts=8)
        perfil = [(0.13, 0.38), (0.165, 0.46), (0.16, 0.60), (0.175, 0.72), (0.12, 0.80), (0.055, 0.83)]
        vs, fs, n = [], [], 10
        for r, y in perfil:
            vs += [(math.cos(a / n * math.tau) * r, math.sin(a / n * math.tau) * r * 0.72, y) for a in range(n)]
        for i in range(len(perfil) - 1):
            for k in range(n):
                fs.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
        o = malha("tronco", vs, fs, p["camisa"])
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
        esfera("cabeca", 0.215, (0, 0.01, 1.05), p["pele"], escala=(1, 1.02, 0.96), segs=14)
        if cabelo == "curto":
            esfera("cabelo", 0.232, (0, -0.025, 1.085), p["cabelo"], escala=(1, 0.93, 0.97), segs=14)
        elif cabelo == "longo":
            esfera("cabelo", 0.236, (0, -0.03, 1.08), p["cabelo"], escala=(1.02, 0.93, 1.0), segs=14)
            esfera("cabelo", 0.19, (0, -0.10, 0.90), p["cabelo"], escala=(1.05, 0.7, 1.15), segs=10)
        elif cabelo == "bone":
            esfera("cabelo", 0.234, (0, -0.02, 1.10), p["pano"], escala=(1, 0.98, 0.86), segs=14)
            caixa("aba", 0.26, 0.17, 0.025, (0, 0.27, 1.12), p["pano"], bevel=0.01, segs=1)
        elif cabelo == "coque":
            esfera("cabelo", 0.232, (0, -0.025, 1.085), p["cabelo"], escala=(1, 0.93, 0.97), segs=14)
            esfera("cabelo", 0.10, (0, -0.08, 1.34), p["cabelo"], segs=10)
        for s in (-1, 1):
            pts = {"alto": [(s * 0.15, 0, 0.74), (s * 0.29, 0.02, 0.93), (s * 0.27, 0.05, 1.24)],
                   "baixo": [(s * 0.15, 0, 0.74), (s * 0.235, 0.02, 0.58), (s * 0.20, 0.10, 0.44)],
                   "palma": [(s * 0.15, 0, 0.74), (s * 0.235, 0.10, 0.62), (s * 0.05, 0.27, 0.74)],
                   "faixa": [(s * 0.15, 0, 0.74), (s * 0.30, 0.03, 0.96), (s * 0.31, 0.06, 1.30)]}[bracos]
            meio = tuple(pts[0][i] + (pts[1][i] - pts[0][i]) * 0.55 for i in range(3))
            tubo("manga", [pts[0], meio], 0.062, p["camisa"], verts=8)
            tubo("braco", [meio, pts[1], pts[2]], 0.042, p["pele"], verts=8)
            esfera("mao", 0.055, pts[2], p["pele"], segs=8)
        if pano:
            vs = [(-0.40 + 0.80 * i / 8, 0.07 + 0.02 * math.sin(i * 1.9), 1.39 - 0.17 * j - 0.03 * math.sin(i / 8 * math.pi)) for j in range(2) for i in range(9)]
            malha("faixa", vs, [(i, i + 1, i + 10, i + 9) for i in range(8)], p["pano"], espessura=0.012)
    corpo("a", "curto", "alto")
    corpo("b", "longo", "baixo")
    corpo("c", "bone", "palma")
    corpo("d", "coque", "faixa", True)
    corpo("e", "curto", "baixo")
    em("cadeira"); nomes.append("cadeira")
    c = mat("g_cadeira", "#1f4fd8")
    caixa("cadeira_assento", 0.46, 0.40, 0.05, (0, 0.02, 0.36), c, bevel=0.02, segs=1)
    caixa("cadeira_encosto", 0.46, 0.05, 0.42, (0, -0.2, 0.38), c, bevel=0.02, segs=1, rx=0.14)
    return nomes

def juntar(col, nome):
    obs = [o for o in colecao(col).objects if o.type == "MESH"]
    for o in obs:
        o.data.transform(o.matrix_world); o.matrix_world = Matrix()
    if len(obs) > 1:
        with bpy.context.temp_override(active_object=obs[0], selected_editable_objects=obs, selected_objects=obs):
            bpy.ops.object.join()
    obs[0].name = nome
    return obs[0]

# ------------------------------------------------------------------ build
import time
t0 = time.time()
base.limpar()
for c in ("estrutura", "moveis", "placas", "redes", "marcas", "chaos"):
    colecao(c)
m = materiais()
em("chaos")
PERTO, LONGE = (-11, 11, -9.6, 3.4), (-34, 34, -16, 14)
g1 = pintar_grama(*PERTO, 4096, 3)
g2 = pintar_grama(*LONGE, 2048, 9)
gramado = chao("gramado", *PERTO, 0.004, imagem("grama_perto", g1))
longe = chao("gramado_longe", *LONGE, 0.0, imagem("grama_longe", g2))
construir(m)
nomes_props = props(m)
nomes_gente = gente()
L = lugares()
e = marca("lugares", (0, 0, 0), 0.0, lugares=json.dumps(L, separators=(",", ":")))
cenario = [juntar("estrutura", "campo"), juntar("moveis", "campo_moveis")]
objs_props = [juntar("prop_" + n, "prop_" + n) for n in nomes_props]
objs_gente = [juntar(n, n) for n in nomes_gente]
redes = colecao("redes").objects
print("lugares", len(L), "tempo", round(time.time() - t0, 1), "gente tris", [(o.name, sum(len(f.vertices) - 2 for f in o.data.polygons)) for o in objs_gente], flush=True)

sc = bpy.context.scene
def camera(olho, alvo, lente):
    c = bpy.data.cameras.new("c"); c.lens = lente; c.sensor_width = 36
    o = bpy.data.objects.new("c", c); sc.collection.objects.link(o)
    o.location = P(*olho)
    o.rotation_euler = (P(*alvo) - o.location).to_track_quat("-Z", "Y").to_euler()
    sc.camera = o

def luzes():
    """Night, under the floodlights: the two towers behind the goal and two more behind the camera (the key), the sky's
    deep blue, and a little warmth off the stand's roof."""
    w = bpy.data.worlds.new("noite"); sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.10, 0.17, 0.42, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.55
    for x, z, y, forca, cor in ((-19, -24, 15, 5200, (0.86, 0.92, 1)), (19, -24, 15, 5200, (0.86, 0.92, 1)), (-17, 20, 17, 15000, (1, 0.965, 0.88)), (17, 20, 17, 9500, (1, 0.965, 0.88))):
        l = bpy.data.lights.new("torre", "AREA"); l.energy = forca * 1.3; l.size = 3.2; l.color = cor
        o = bpy.data.objects.new("torre", l); sc.collection.objects.link(o)
        o.location = P(x, z, y)
        o.rotation_euler = (P(0, -6, 1) - o.location).to_track_quat("-Z", "Y").to_euler()

if "--previa" in args:
    pasta = opt("--previa"); os.makedirs(pasta, exist_ok=True)
    luzes()
    for o in objs_gente:
        o.hide_render = True
    # the seats and a crowd, only for the picture
    protos = {o.name: o for o in objs_gente}
    for x, z, y, g, f in L:
        for n in ("cadeira", rnd.choice(nomes_gente[:5])):
            c = protos[n].copy(); c.hide_render = False
            sc.collection.objects.link(c); c.location = P(x, z, y); c.rotation_euler = (0, 0, g)
    esp = {"maca": (-1.2, 0.6, 0.18), "cartao": (0.9, 0.8, 0.1), "apito": (1.3, 1.0, 0.1), "bolsa": (0.6, 1.1, 0)}
    for o in objs_props:
        o.location = P(*esp[o.name[5:]])
    base.preparar_cycles(48); sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "Standard"
    sc.render.resolution_x, sc.render.resolution_y = 1000, 562
    sc.render.image_settings.file_format = "JPEG"
    for k, (olho, alvo, lente) in {"geral": ((0, 5.6, 1.35), (0, -3, 1.0), 42), "baixa": ((-0.9, 3.0, 0.55), (0.5, -4, 1.9), 34), "props": ((0.1, 3.0, 1.3), (0, 0.7, 0.1), 50), "alto": ((0, 22, 14), (0, -8, 1), 30)}.items():
        if opt("--vista") and k not in opt("--vista").split(","): continue
        camera(olho, alvo, lente)
        sc.render.filepath = os.path.join(os.path.abspath(pasta), f"campo-{k}.jpg")
        bpy.ops.render.render(write_still=True)
    print("previa", round(time.time() - t0, 1), flush=True)
    sys.exit(0)

if "--assar" in args:
    am, tam = int(opt("--assar", 96)), int(opt("--tamanho", 4096))
    luzes()
    base.preparar_cycles(am)
    for o in list(redes) + list(colecao("placas").objects) + objs_gente:
        o.hide_render = True
    # the props lit apart, out of the way of the scene's bake but under its light
    for i, o in enumerate(objs_props):
        o.location = P(-3 + i * 2.0, 6.5, 0.6)
    obs = cenario + objs_props
    for o in obs:
        bm = bmesh.new(); bm.from_mesh(o.data)
        if o in cenario:
            fora = [f for f in bm.faces if f.normal.z < -0.99 and f.calc_center_median().z < 0.03]
            bmesh.ops.delete(bm, geom=fora, context="FACES_ONLY")
        bm.to_mesh(o.data); bm.free()
        for uv in list(o.data.uv_layers):
            o.data.uv_layers.remove(uv)
    base.desdobrar(obs, margem=0.0006)
    # the props close to the camera get far more of the texture than a wall 20 m away
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs_props:
        for l in o.data.uv_layers["assado"].data:
            l.uv = (l.uv[0] * 9, l.uv[1] * 9)
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(shape_method="AABB", rotate=True, margin_method="FRACTION", margin=0.0006)
    bpy.ops.object.mode_set(mode="OBJECT")
    print("uv", round(time.time() - t0, 1), flush=True)

    def passe(quais, px, tipo, filtro=None, am_=None):
        img = bpy.data.images.new(tipo, px, px if isinstance(px, int) else px, alpha=False, float_buffer=True)
        for mt in {x for o in quais for x in o.data.materials if x}:
            nt = mt.node_tree
            n = nt.nodes.get("alvo") or nt.nodes.new("ShaderNodeTexImage"); n.name = "alvo"; n.image = img
            for k in nt.nodes: k.select = False
            n.select = True; nt.nodes.active = n
        bpy.ops.object.select_all(action="DESELECT")
        for o in quais: o.select_set(True)
        bpy.context.view_layer.objects.active = quais[0]
        sc.cycles.samples = am_ or am
        kw = dict(margin=6, use_clear=True, uv_layer="assado")
        bpy.ops.object.bake(type="DIFFUSE", pass_filter=filtro, **kw) if filtro else bpy.ops.object.bake(type="EMIT", **kw)
        a = np.empty(px * px * 4, np.float32); img.pixels.foreach_get(a); bpy.data.images.remove(img)
        print("assado", tipo, round(time.time() - t0, 1), flush=True)
        return a.reshape(px, px, 4)[..., :3]
    crus = {"cor": passe(obs, tam, "cor", {"COLOR"}, 6), "brilho": passe(obs, tam, "brilho", None, 4), "luz": passe(obs, tam, "luz", {"DIRECT", "INDIRECT"}),
            "luz_perto": passe([gramado], 1024, "luz_perto", {"DIRECT", "INDIRECT"}, am * 3), "luz_longe": passe([longe], 1024, "luz_longe", {"DIRECT", "INDIRECT"}, am * 3)}
    np.savez(os.path.join(CRU, "campo.npz"), grama_perto=g1, grama_longe=g2, **{k: v.astype(np.float16) for k, v in crus.items()})
    print("cru", round(time.time() - t0, 1), flush=True)
    for o in objs_props:
        o.location = (0, 0, 0)
    ms = {n: bpy.data.materials.new(n) for n in ("assado", "gramado", "gramado_longe", "pagina")}
    for quais, mt in ((obs, "assado"), ([gramado], "gramado"), ([longe], "gramado_longe"), (list(redes) + list(colecao("placas").objects), "pagina")):
        for o in quais:
            o.data.materials.clear(); o.data.materials.append(ms[mt])
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs + [gramado, longe, e] + objs_gente + list(redes) + list(colecao("placas").objects):
        o.hide_render = False; o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(SAIDA, "campo.glb"), export_format="GLB", use_selection=True, export_extras=True, export_yup=True,
                              export_texcoords=True, export_normals=True, export_materials="EXPORT", export_image_format="NONE", export_cameras=False, export_lights=False)
    print("fim", round(time.time() - t0, 1), flush=True)
