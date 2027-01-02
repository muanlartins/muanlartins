# The arcade where everybody waits and votes for the next game (Luan, 2027-01-01: "Um fliperama faz bastante sentido"): a
# dark room with a confetti carpet, neon on the back wall, a claw machine and a pinball at the left, the prize counter
# and the popcorn at the right. The machines along the back are the page's: one loose cabinet, its body white, which
# jogos/fliperama.js repeats once a game in that game's colour, with its screen and its sign.
import math, os, random
from base import caixa, cilindro, esfera, malha, mat, em, marca, P
import base
import bpy, bmesh
from pecas import Monte, letra, painel, spot, juntos, origem, cano

GRUPOS = {"chao": 3072, "fundo": 3072, "lados": 3072, "maquina": 2048}
SOLTOS = ("maquina",)
CAMERAS = [("geral", (0, 12.4, 3.5), (0, -0.6, 2.0), 32), ("maquina", (1.9, 34.2, 2.1), (0, 30, 1.35), 36), ("maquina_lado", (4, 31.2, 1.8), (0, 30, 1.3), 34), ("maquina_perto", (0.4, 32, 2.1), (0, 30.3, 1.25), 34), ("esq", (-3.5, 5.5, 2.3), (-7.6, -0.6, 1.3), 30), ("dir", (3.5, 5.5, 2.3), (7.6, -0.6, 1.3), 30), ("neon", (0, 4, 3.6), (0, -4, 4), 26)]
MUNDO = ((0.10, 0.08, 0.34), 0.30)
AR = (0.040, 0.036, 0.120)
EXPOR = {"chao": 1.8, "fundo": 1.75, "lados": 1.85, "maquina": 1.55}
PESO = [("carpete", 0.55), ("parede", 0.45), ("teto", 0.05), ("neon", 0.7), ("botao", 1.5), ("painel", 1.2), ("lateral", 1.0)]
FONTE = os.path.expanduser("~/.local/share/muanlartins/podio/SG-Bold.ttf")
ZF = -4.4  # the back wall
XL = 9.4   # the side walls
rnd = random.Random(21)
MS = {}


def ms():
    neon = lambda n, c, f=5.0: mat(n, c, "emissao", forca=f)
    return dict(
        carpete=mat("carpete", "#1a1650", "tecido", cor2="#211c62"), rosa=mat("rosa", "#ff4f9a", "tecido"), ciano=mat("ciano", "#28c8e8", "tecido"), amar=mat("amar", "#ffc42e", "tecido"), lilas=mat("lilas", "#7a5cff", "tecido"), verde=mat("verde", "#35d69a", "tecido"),
        parede=mat("parede", "#231d6b", "cal"), lambri=mat("lambri", "#16236e", "couro", escala=6), lambri2=mat("lambri2", "#1d2f8c", "couro", escala=6), rodape=mat("rodape", "#0d1440", "liso"), teto=mat("teto", "#0c0f36", "liso"),
        branco=mat("corpo", "#f1f2f8", "liso"), branco2=mat("corpo2", "#cfd3e4", "liso"), preto=mat("preto", "#14162e", "couro", escala=14), preto2=mat("preto2", "#262a4e", "liso"), cromo=mat("cromo", "#ccd4ea", "metal"), ouro=mat("ouro", "#ffc42e", "metal"),
        verm=mat("verm", "#e8323e", "liso"), azul=mat("azul", "#2a5cf0", "liso"), creme=mat("creme", "#f6ecd4", "liso"), madeira=mat("balcao", "#7c3f9e", "liso"), turq=mat("turq", "#18b9b0", "liso"), rosa2=mat("rosa2", "#ff6fb0", "liso"), lar=mat("laranja", "#ff8a3a", "liso"), am2=mat("am2", "#ffd23e", "liso"), vd2=mat("vd2", "#3ccf7a", "liso"), marrom=mat("marrom", "#9a6238", "couro", escala=12),
        nr=neon("neon_r", "#ff3f92"), nc=neon("neon_c", "#35dcff"), na=neon("neon_a", "#ffc93a"), nl=neon("neon_l", "#8d6bff"), nv=neon("neon_v", "#46f0a8"), nb=neon("neon_b", "#f4f5ff", 4.0), luz=neon("luz", "#fff0cf", 6.0), vidro=mat("vidro_fundo", "#2c4fb8", "emissao", forca=0.5),
    )


# ---------------------------------------------------------------- the cabinet
LARG, ALT = 1.3, 2.72
# its side, from the front's foot round to the back (z forwards, y)
PERFIL = [(0.46, 0.0), (0.46, 0.84), (0.72, 0.98), (0.72, 1.1), (0.4, 1.2), (0.16, 2.06), (0.5, 2.18), (0.5, 2.64), (0.42, ALT), (-0.5, ALT), (-0.58, 2.6), (-0.58, 0.0)]


def lateral(nome, x, esp, pts, material, z0, chanfro=0.018):
    """A side panel: the outline in (z, y), `esp` thick from x - esp/2, its edges rounded."""
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new(P(x - esp / 2, z0 + z, y)) for z, y in pts])
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in (g for g in r["geom"] if isinstance(g, bmesh.types.BMVert)):
        v.co.x += esp
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    lados = [e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) < 1e-6]
    bmesh.ops.bevel(bm, geom=lados, offset=chanfro, segments=2, affect="EDGES", profile=0.6)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    return base.pintar(base.objeto(nome, me), material)


def faixa(nome, a, b, w, esp, material, z0, bevel=0.01):
    """A board between the sides, from (z, y) a to b seen from the side, `esp` thick behind its face."""
    (za, ya), (zb, yb) = a, b
    c = math.hypot(zb - za, yb - ya)
    ang = math.atan2(-(zb - za), yb - ya)  # how far it leans back
    nz, ny = math.cos(ang), math.sin(ang)  # its face's normal
    return caixa(nome, w, esp, c, (0, z0 + (za + zb) / 2 - nz * esp / 2, (ya + yb) / 2 - ny * esp / 2), material, bevel=bevel, base=False, rx=-ang)


def maquina():
    Z, m = 30.0, MS
    em("maquina")
    w = LARG - 0.14
    antes = set(bpy.data.objects)
    for s in (-1, 1):
        lateral("lateral", s * (LARG / 2 - 0.035), 0.07, PERFIL, m["branco"], Z)
    faixa("corpo", (0.43, 0.14), (0.43, 0.86), w, 0.05, m["branco"], Z)
    faixa("corpo", (0.47, 2.2), (0.47, 2.26), w, 0.3, m["branco2"], Z)
    faixa("corpo", (0.47, 2.57), (0.47, 2.64), w, 0.3, m["branco2"], Z)
    caixa("corpo", w, 0.9, 0.05, (0, Z - 0.05, ALT - 0.07), m["branco"], bevel=0.015)
    caixa("corpo", w, 0.05, ALT - 0.1, (0, Z - 0.53, 0.05), m["branco2"])
    faixa("corpo", (0.45, 0.85), (0.7, 0.985), w, 0.04, m["branco2"], Z)
    origem(juntos("corpo", antes), (0, Z, 0))

    antes = set(bpy.data.objects)
    caixa("preto", w, 0.86, 0.14, (0, Z - 0.06, 0.0), m["preto"])
    # the control board, tilted to whoever plays
    faixa("painel", (0.705, 1.0), (0.705, 1.085), w, 0.04, m["preto2"], Z)
    faixa("painel", (0.7, 1.085), (0.395, 1.18), w, 0.05, m["preto"], Z, bevel=0.012)
    sobe = (1.18 - 1.085) / (0.7 - 0.395)
    topo = lambda z: 1.085 + (0.7 - z) * sobe
    for s in (-1, 1):  # two sticks, six buttons each
        x = s * 0.29 - 0.12
        cilindro("painel", 0.055, 0.012, (x, Z + 0.53, topo(0.53)), m["cromo"], 20, bevel=0.004)
        cano("painel", [(x, Z + 0.53, topo(0.53)), (x + 0.008, Z + 0.535, topo(0.53) + 0.12)], 0.013, m["cromo"])
        esfera("botao", 0.046, (x + 0.01, Z + 0.536, topo(0.53) + 0.145), m["verm"] if s < 0 else m["azul"], segs=18)
        for k in range(6):
            bx, bz = x + 0.125 + (k % 3) * 0.085, 0.575 - (k // 3) * 0.085 + (k % 3 == 1) * 0.014
            cor = m[("verm", "am2", "azul", "vd2", "rosa2", "lar")[(k + (s > 0) * 2) % 6]]
            cilindro("botao", 0.034, 0.014, (bx, Z + bz, topo(bz)), m["preto2"], 18, bevel=0.004)
            cilindro("botao", 0.026, 0.03, (bx, Z + bz, topo(bz)), cor, 18, bevel=0.008)
    for s, c in ((-1, "am2"), (1, "am2")):
        cilindro("botao", 0.022, 0.024, (s * 0.05, Z + 0.44, topo(0.44)), m[c], 14, bevel=0.005)
    # the screen's frame, leaning back; the picture is the page's
    a, b = (0.385, 1.2), (0.155, 2.05)
    lean = math.atan2(a[0] - b[0], b[1] - a[1])
    faixa("moldura", (a[0] - 0.05, a[1]), (b[0] - 0.05, b[1]), w, 0.05, m["preto"], Z)
    faixa("moldura", (0.42, 1.15), (0.34, 1.24), w, 0.06, m["preto"], Z, bevel=0.0)  # down to the board, and up to the hood
    faixa("moldura", (0.11, 2.0), (0.09, 2.2), w, 0.05, m["preto"], Z, bevel=0.0)
    caixa("moldura", w, 0.44, 0.03, (0, Z + 0.25, 2.14), m["preto"], bevel=0.0, rx=-0.33)
    alt_t = math.hypot(a[0] - b[0], b[1] - a[1])
    em_tela = lambda u, v, n: (u, Z + a[0] - 0.05 - v * math.sin(lean) + n * math.cos(lean), a[1] + v * math.cos(lean) + n * math.sin(lean))
    tw, th = 1.0, 0.75
    v0 = (alt_t - th) / 2
    for (u, v, lw, lh) in ((0, v0 - 0.03, tw + 0.12, 0.06), (0, v0 + th + 0.03, tw + 0.12, 0.06), (-tw / 2 - 0.03, alt_t / 2, 0.06, th), (tw / 2 + 0.03, alt_t / 2, 0.06, th)):
        caixa("moldura", lw, 0.045, lh, em_tela(u, v, 0.02), m["preto2"], bevel=0.014, base=False, rx=-lean)
    x, z, y = em_tela(0, alt_t / 2, 0.008)
    marca("tela", (x, z - Z, y), 0.0, w=tw, h=th, lean=round(lean, 4))
    marca("letreiro", (0, 0.462, 2.415), 0.0, w=w - 0.02, h=0.31)
    caixa("moldura", w, 0.03, 0.32, (0, Z + 0.43, 2.255), m["preto"])
    # the speaker under the hood
    g = Monte(0.0, 1)
    for k in range(9):
        g.soma(0.62 - 0.0 * k, 0.012, 0.012, (0, Z + 0.24 + k * 0.022, 2.098 + k * 0.0078))
    g.objeto("preto", m["preto2"])
    # the coin door, its two slots lit
    caixa("porta", 0.52, 0.03, 0.46, (0, Z + 0.445, 0.24), m["preto2"], bevel=0.012)
    caixa("porta", 0.46, 0.02, 0.4, (0, Z + 0.462, 0.27), m["preto"], bevel=0.01)
    for s in (-1, 1):
        caixa("ficha", 0.1, 0.03, 0.14, (s * 0.11, Z + 0.465, 0.48), m["cromo"], bevel=0.01)
        caixa("ficha", 0.05, 0.012, 0.075, (s * 0.11, Z + 0.484, 0.515), m["luz"])
        caixa("ficha", 0.012, 0.012, 0.045, (s * 0.11, Z + 0.49, 0.53), m["preto"])
        caixa("ficha", 0.13, 0.02, 0.07, (s * 0.11, Z + 0.468, 0.33), m["cromo"], bevel=0.008)
    cilindro("ficha", 0.022, 0.02, (0.2, Z + 0.475, 0.42), m["cromo"], 14, rx=math.pi / 2, base=False)
    # the T-moulding, lit, along the edge of each side
    for s in (-1, 1):
        borda = [(s * (LARG / 2 - 0.035), Z + z + (0.012 if z > 0 else 0), y + (0.012 if y > 2.6 else 0)) for z, y in PERFIL[:-2]]
        cano("moldura_luz", borda, 0.022, m["nb"], 8)
    origem(juntos("pecas", antes), (0, Z, 0))


# ---------------------------------------------------------------- the room
def forma(nome, tipo, x, z, r, g, m):
    """One of the carpet's shapes, flat on it."""
    y = 0.004 + rnd.random() * 0.004
    if tipo == "risco":
        pts = [(x + math.cos(g) * (k - 4) * r * 0.45 - math.sin(g) * math.sin(k * 1.6) * r * 0.4, z + math.sin(g) * (k - 4) * r * 0.45 + math.cos(g) * math.sin(k * 1.6) * r * 0.4) for k in range(9)]
        e = r * 0.13
        vs, fs = [], []
        for k, (a, b) in enumerate(pts):
            p, q = pts[max(0, k - 1)], pts[min(8, k + 1)]
            d = math.hypot(q[0] - p[0], q[1] - p[1])
            nx, nz = -(q[1] - p[1]) / d * e, (q[0] - p[0]) / d * e
            vs += [(a + nx, b + nz, y), (a - nx, b - nz, y)]
            if k:
                fs.append((2 * k - 2, 2 * k, 2 * k + 1, 2 * k - 1))
        return malha(nome, vs, fs, m, liso=False)
    n = {"tri": 3, "disco": 20, "quad": 4, "anel": 24}[tipo]
    roda = lambda q: [(x + q * math.cos(g + 2 * math.pi * k / n), z - q * math.sin(g + 2 * math.pi * k / n), y) for k in range(n)]
    if tipo in ("anel", "tri") and (tipo == "anel" or rnd.random() < 0.5):
        vs = roda(r) + roda(r * 0.62)
        return malha(nome, vs, [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)], m, liso=False)
    return malha(nome, roda(r), [tuple(range(n))], m, liso=False)


def neon(pts, m, r=0.035, fecha=False, z=ZF + 0.14):
    """A neon tube on the back wall: (x, y) points, held by little clips."""
    p = [(x, z, y) for x, y in (pts + pts[:1] if fecha else pts)]
    cano("neon", p, r, m, 10)
    for i in range(0, len(pts), max(1, len(pts) // 4)):
        caixa("preto", 0.03, 0.12, 0.03, (pts[i][0], z - 0.06, pts[i][1]), MS["preto2"], base=False)


def pelucia(x, z, y, r, cor, tipo, giro=0.0):
    """A stuffed toy: a round one with ears, for the claw machine and the shelves."""
    m = MS
    esfera("pelucia", r, (x, z, y + r * 0.9), m[cor], (1, 1, 0.92), segs=16)
    fx, fz = math.sin(giro), math.cos(giro)
    lx, lz = math.cos(giro), -math.sin(giro)
    for s in (-1, 1):
        ex, ez = x + lx * s * r * 0.55, z + lz * s * r * 0.55
        if tipo == "urso":
            esfera("pelucia", r * 0.36, (ex, ez, y + r * 1.68), m[cor], segs=12)
        elif tipo == "gato":
            cilindro("pelucia", r * 0.34, r * 0.6, (ex, ez, y + r * 1.45), m[cor], 10, r2=r * 0.05)
        else:
            esfera("pelucia", r * 0.24, (ex * 0.5 + x * 0.5, ez * 0.5 + z * 0.5, y + r * 2.0), m[cor], (1, 2.6, 0.8), segs=12)
        esfera("olho", r * 0.1, (x + lx * s * r * 0.34 + fx * r * 0.9, z + lz * s * r * 0.34 + fz * r * 0.9, y + r * 1.05), m["preto"], segs=8)
    esfera("pelucia", r * 0.3, (x + fx * r * 0.86, z + fz * r * 0.86, y + r * 0.78), m["creme"], (1, 1, 0.8), segs=12)


def grua(x, z):
    """The claw machine: a lit glass box of toys (no glass: nothing to sort), the claw over them."""
    m = MS
    w, h = 1.5, 2.7
    caixa("grua", w, 1.3, 0.95, (x, z, 0), m["rosa2"], bevel=0.05)
    caixa("grua", w + 0.06, 1.36, 0.08, (x, z, 0.93), m["creme"], bevel=0.03)
    for sx in (-1, 1):
        for sz in (-1, 1):
            caixa("grua", 0.08, 0.08, 1.2, (x + sx * (w / 2 - 0.04), z + sz * 0.6, 1.0), m["creme"], bevel=0.02)
    caixa("grua", w + 0.06, 1.36, 0.5, (x, z, 2.2), m["rosa2"], bevel=0.05)
    caixa("luz", w - 0.3, 0.9, 0.02, (x, z, 2.175), m["luz"])
    caixa("grua_fundo", w - 0.1, 0.03, 1.2, (x, z - 0.6, 1.0), m["vidro"])
    letra("letra", "PEGUE 1", 0.24, 0.05, (x, z + 0.7, 2.33), m["creme"], chanfro=0.008, fonte=FONTE)
    cores = ("verm", "am2", "turq", "lar", "vd2", "azul", "creme", "rosa2", "marrom")
    for k in range(26):
        pelucia(x + rnd.uniform(-0.55, 0.55), z + rnd.uniform(-0.42, 0.45), 0.98 + (k > 15) * 0.2 + rnd.uniform(0, 0.06), rnd.uniform(0.13, 0.18), cores[k % 9], ("urso", "gato", "coelho")[k % 3], rnd.uniform(-0.7, 0.7))
    cano("garra", [(x + 0.15, z, 2.18), (x + 0.15, z, 1.86)], 0.02, m["cromo"])
    esfera("garra", 0.08, (x + 0.15, z, 1.84), m["cromo"], segs=14)
    for k in range(3):
        a = k * 2.094 + 0.5
        cano("garra", [(x + 0.15, z, 1.82), (x + 0.15 + 0.15 * math.cos(a), z + 0.15 * math.sin(a), 1.72), (x + 0.15 + 0.07 * math.cos(a), z + 0.07 * math.sin(a), 1.56)], 0.016, m["cromo"])
    caixa("grua_saida", 0.5, 0.04, 0.34, (x - 0.35, z + 0.65, 0.22), m["preto"], bevel=0.02)
    caixa("grua", 0.66, 0.26, 0.05, (x + 0.24, z + 0.74, 0.84), m["creme"], bevel=0.02)
    cano("garra", [(x + 0.1, z + 0.76, 0.88), (x + 0.1, z + 0.77, 1.0)], 0.014, m["cromo"])
    esfera("botao", 0.05, (x + 0.1, z + 0.77, 1.03), m["azul"], segs=14)
    cilindro("botao", 0.05, 0.04, (x + 0.38, z + 0.76, 0.88), m["verm"], 18, bevel=0.01)
    for s in (-1, 1):
        cano("neon", [(x + s * (w / 2 + 0.04), z + 0.69, 0.1), (x + s * (w / 2 + 0.04), z + 0.69, 2.66)], 0.022, m["nc"])


def fliper(x, z, giro):
    """A pinball, side on to the room: cabinet on legs, the tilted field with its bumpers, the lit head at its end."""
    em("lados")
    antes = set(bpy.data.objects)
    m = MS
    Zo = 60.0  # built straight, then turned into its place
    for sx in (-1, 1):
        for sz, h in ((0.8, 0.74), (-0.8, 0.86)):
            cano("cromo", [(sx * 0.36, Zo + sz, 0), (sx * 0.34, Zo + sz * 0.97, h)], 0.028, m["cromo"])
    caixa("fliper", 0.84, 1.9, 0.26, (0, Zo, 0.92), m["azul"], bevel=0.03, base=False, rx=0.075)
    caixa("fliper_campo", 0.7, 1.72, 0.02, (0, Zo, 1.055), m["turq"], base=False, rx=0.075)
    for s in (-1, 1):
        caixa("cromo", 0.05, 1.92, 0.05, (s * 0.4, Zo, 1.07), m["cromo"], bevel=0.015, base=False, rx=0.075)
    yc = lambda dz: 1.066 - dz * 0.075
    for bx, bz, c in ((-0.14, -0.35, "verm"), (0.14, -0.35, "am2"), (0, -0.1, "rosa2")):
        cilindro("fliper", 0.085, 0.07, (bx, Zo + bz, yc(bz)), m["creme"], 20, bevel=0.01)
        cilindro("fliper", 0.1, 0.02, (bx, Zo + bz, yc(bz) + 0.07), m[c], 20, bevel=0.006)
    for s in (-1, 1):
        cano("botao", [(s * 0.2, Zo + 0.56, yc(0.56) + 0.03), (s * 0.05, Zo + 0.66, yc(0.66) + 0.03)], 0.022, m["verm"])
        cano("neon", [(s * 0.3, Zo + 0.2, yc(0.2) + 0.02), (s * 0.3, Zo - 0.6, yc(-0.6) + 0.02)], 0.012, m["na"])
    caixa("fliper", 0.98, 0.28, 0.86, (0, Zo - 0.98, 1.16), m["azul"], bevel=0.03)
    caixa("luz", 0.84, 0.02, 0.7, (0, Zo - 0.835, 1.24), m["nl"])
    for k in range(5):
        cilindro("fliper", 0.05 + 0.02 * (k % 2), 0.02, (-0.28 + 0.14 * k, Zo - 0.82, 1.45 + 0.14 * math.sin(k * 2)), m[("am2", "rosa2", "creme", "verm", "turq")[k]], 20, rx=math.pi / 2, base=False)
    caixa("preto", 0.5, 0.02, 0.1, (0, Zo - 0.825, 1.76), m["preto"])
    cilindro("cromo", 0.03, 0.12, (0.28, Zo + 1.0, 0.9), m["cromo"], 14, rx=math.pi / 2, base=False)
    o = origem(juntos("fliper", antes), (0, Zo, 0))
    o.location = P(x, z, 0)
    o.rotation_euler.z = giro


def balcao(x, z):
    """The prize counter: a front of lit panels, glass jars, and behind it shelves of toys up to the sign."""
    m = MS
    # along the right wall, facing the room (-x)
    caixa("balcao", 0.8, 4.2, 0.95, (x, z, 0), m["madeira"], bevel=0.04)
    caixa("balcao", 0.95, 4.35, 0.08, (x - 0.03, z, 0.95), m["creme"], bevel=0.03)
    for k in range(5):
        caixa("balcao", 0.05, 0.66, 0.6, (x - 0.41, z - 1.64 + k * 0.82, 0.18), m["turq"] if k % 2 else m["rosa2"], bevel=0.02)
        cilindro("am2", 0.14, 0.03, (x - 0.45, z - 1.64 + k * 0.82, 0.48), m["am2"], 24, rz=math.pi / 2, base=False)
    cano("neon", [(x - 0.47, z - 2.1, 0.9), (x - 0.47, z + 2.1, 0.9)], 0.02, m["nr"])
    for k, c in enumerate(("verm", "am2", "vd2", "azul")):  # jars of sweets
        zz = z - 1.3 + k * 0.42
        cilindro("pote", 0.13, 0.24, (x - 0.12, zz, 1.03), m[c], 20, bevel=0.03)
        cilindro("pote", 0.1, 0.06, (x - 0.12, zz, 1.27), m["cromo"], 20, bevel=0.015)
    # the till
    caixa("caixa_reg", 0.4, 0.46, 0.22, (x + 0.02, z + 1.3, 1.03), m["verm"], bevel=0.03)
    caixa("caixa_reg", 0.1, 0.4, 0.26, (x + 0.16, z + 1.3, 1.22), m["creme"], bevel=0.02)
    # the shelves on the wall
    for k in range(3):
        y = 1.35 + k * 0.72
        caixa("prateleira", 0.5, 4.2, 0.06, (XL - 0.3, z, y), m["creme"], bevel=0.015)
        cano("neon", [(XL - 0.56, z - 2.1, y + 0.0), (XL - 0.56, z + 2.1, y + 0.0)], 0.014, m["nc" if k % 2 else "na"])
        zz = z - 1.85
        while zz < z + 1.95:
            r = rnd.uniform(0.17, 0.23)
            if rnd.random() < 0.25:
                cx = rnd.uniform(0.28, 0.4)
                caixa("premio", 0.3, cx, rnd.uniform(0.28, 0.44), (XL - 0.3, zz, y + 0.06), m[rnd.choice(("azul", "lar", "turq", "verm"))], bevel=0.02)
            else:
                pelucia(XL - 0.32, zz, y + 0.06, r, rnd.choice(("verm", "am2", "turq", "lar", "vd2", "creme", "rosa2", "marrom")), rnd.choice(("urso", "gato", "coelho")), -math.pi / 2 + rnd.uniform(-0.3, 0.3))
            zz += r * 2 + 0.07
    letra("letra", "PRÊMIOS", 0.46, 0.08, (XL - 0.1, z, 3.62), m["na"], rot=-math.pi / 2, chanfro=0.012, fonte=FONTE)


def pipoqueira(x, z):
    m = MS
    caixa("pipoca", 0.8, 0.7, 0.8, (x, z, 0.16), m["verm"], bevel=0.04)
    for s in (-1, 1):
        cilindro("roda", 0.22, 0.05, (x + s * 0.42, z + 0.1, 0.22), m["am2"], 24, rz=math.pi / 2, base=False, bevel=0.01)
    caixa("pipoca", 0.86, 0.76, 0.06, (x, z, 0.96), m["creme"], bevel=0.02)
    for sx in (-1, 1):
        for sz in (-1, 1):
            caixa("pipoca", 0.05, 0.05, 0.72, (x + sx * 0.37, z + sz * 0.31, 1.02), m["ouro"])
    caixa("luz", 0.7, 0.03, 0.66, (x, z - 0.31, 1.03), m["luz"])
    for k in range(150):  # the popcorn's heap
        a, q = rnd.uniform(0, 6.3), rnd.uniform(0, 1) ** 0.5
        esfera("grao", rnd.uniform(0.03, 0.045), (x + 0.32 * q * math.cos(a), z + 0.27 * q * math.sin(a), 1.04 + (1 - q) * 0.3 * rnd.random() ** 0.5 + 0.03), m["creme" if k % 4 else "am2"], segs=6)
    caixa("pipoca", 0.9, 0.8, 0.2, (x, z, 1.74), m["verm"], bevel=0.05)
    letra("letra", "PIPOCA", 0.13, 0.03, (x, z + 0.41, 1.78), m["creme"], chanfro=0.004, fonte=FONTE)


def banqueta(x, z, cor):
    m = MS
    cilindro("cromo", 0.22, 0.04, (x, z, 0), m["cromo"], 24, bevel=0.012)
    cilindro("cromo", 0.035, 0.56, (x, z, 0.03), m["cromo"], 14)
    cilindro("banco", 0.23, 0.12, (x, z, 0.57), m[cor], 28, bevel=0.045)


def construir():
    MS.update(ms())
    m = MS
    em("chao")
    caixa("carpete", 2 * XL + 0.4, 15, 0.05, (0, 2.9, -0.05), m["carpete"])
    usados = []
    cores, tipos = ("rosa", "ciano", "amar", "lilas", "verde"), ("risco", "tri", "disco", "risco", "anel", "quad")
    for k in range(3000):
        x, z, r = rnd.uniform(-XL, XL), rnd.uniform(ZF, 9.6), rnd.uniform(0.09, 0.2)
        if any((x - a) ** 2 + (z - b) ** 2 < (r + c + 0.17) ** 2 for a, b, c in usados):
            continue
        usados.append((x, z, r))
        forma("carpete_f", tipos[len(usados) % 6], x, z, r, rnd.uniform(0, 6.3), m[cores[(len(usados) * 3 + len(usados) // 5) % 5]])

    em("fundo")
    caixa("parede", 2 * XL + 0.4, 0.1, 6.4, (0, ZF - 0.05, 0), m["parede"])
    n = 30
    for i in range(n):  # upholstered panels up to the machines' shoulders
        x = -XL + 2 * XL * (i + 0.5) / n
        caixa("lambri", 2 * XL / n - 0.02, 0.08, 2.9, (x, ZF + 0.03, 0.1), m["lambri2" if i % 2 else "lambri"], bevel=0.03)
    caixa("rodape", 2 * XL, 0.12, 0.14, (0, ZF + 0.06, 0), m["rodape"], bevel=0.02)
    caixa("rodape", 2 * XL, 0.16, 0.1, (0, ZF + 0.07, 3.0), m["rodape"], bevel=0.02)
    cano("neon", [(-XL, ZF + 0.17, 3.05), (XL, ZF + 0.17, 3.05)], 0.03, m["nr"])
    cano("neon", [(-XL, ZF + 0.17, 3.17), (XL, ZF + 0.17, 3.17)], 0.018, m["nc"])
    letra("letra", "FLIPERAMA", 0.92, 0.12, (0, ZF + 0.12, 3.75), m["nb"], chanfro=0.02, fonte=FONTE)
    for d, c, r in ((0.26, "nr", 0.035), (0.42, "nc", 0.024)):  # the sign's two frames, cut at 45°
        a, b, k = 3.3 + d, 0.5 + d, 0.35
        neon([(-a + k, 4.21 - b), (a - k, 4.21 - b), (a, 4.21 - b + k), (a, 4.21 + b - k), (a - k, 4.21 + b), (-a + k, 4.21 + b), (-a, 4.21 + b - k), (-a, 4.21 - b + k)], m[c], r, True)
    # a stick, a bolt, a heart and a star in neon at its sides
    c = lambda x, y, r, n=22, a0=0.0: [(x + r * math.cos(a0 + 2 * math.pi * k / n), y + r * math.sin(a0 + 2 * math.pi * k / n)) for k in range(n)]
    neon([(x + 0.0, y) for x, y in ((-5.5, 3.6), (-4.5, 3.6), (-4.5, 3.85), (-5.5, 3.85))], m["nl"], 0.03, True)
    neon([(-5.0, 3.87), (-4.9, 4.45)], m["nb"], 0.03)
    neon(c(-4.88, 4.68, 0.22), m["nr"], 0.035, True)
    neon([(-6.35, 4.95), (-7.0, 4.18), (-6.62, 4.18), (-6.85, 3.5), (-6.15, 4.42), (-6.52, 4.42)], m["na"], 0.035, True)
    cora = [(5.0 + 0.032 * 16 * math.sin(t) ** 3, 4.25 + 0.032 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in [2 * math.pi * k / 30 for k in range(30)]]
    neon(cora, m["nr"], 0.035, True)
    neon([(6.7 + (0.55 if k % 2 == 0 else 0.24) * math.sin(k * math.pi / 5), 4.22 + (0.55 if k % 2 == 0 else 0.24) * math.cos(k * math.pi / 5)) for k in range(10)], m["na"], 0.035, True)
    caixa("teto", 2 * XL + 0.4, 15, 0.1, (0, 2.9, 6.3), m["teto"])
    for k, cor in enumerate(("nl", "nc", "nr")):  # hoops of light going back along the ceiling
        z = -2.4 + k * 2.6
        cano("neon", [(-XL + 0.1, z, 4.5), (-XL + 0.1, z, 5.3), (-XL + 1.0, z, 6.15), (XL - 1.0, z, 6.15), (XL - 0.1, z, 5.3), (XL - 0.1, z, 4.5)], 0.035, m[cor])

    em("lados")
    for s in (-1, 1):
        caixa("parede", 0.1, 15, 6.4, (s * (XL + 0.05), 2.9, 0), m["parede"])
        for i in range(16):
            z = ZF + 0.3 + i * 0.66
            caixa("lambri", 0.08, 0.64, 1.1, (s * (XL - 0.03), z, 0.1), m["lambri2" if i % 2 else "lambri"], bevel=0.03)
        cano("neon", [(s * (XL - 0.1), ZF, 1.28), (s * (XL - 0.1), 6.2, 1.28)], 0.026, m["nr"])
    grua(-8.3, -1.1)
    em("lados")
    fliper(-8.1, 1.6, math.pi / 2 + 0.12)
    em("lados")
    balcao(7.95, 0.2)
    pipoqueira(8.3, 3.3)
    for x, z, c in ((6.85, -0.9, "turq"), (6.85, 0.4, "rosa2"), (-6.9, 2.9, "am2")):
        banqueta(x, z, c)
    marca("frente", (0, 2.6, 0))
    maquina()


def luzes():
    # the cabinet's own, far from the room: a soft key from the front, the neon's pink and blue at its sides
    painel((-1.6, 33.6, 3.6), (0, 30, 1.3), 150, "#fff3e0", 3, 3)
    painel((2.6, 32.4, 2.2), (0, 30, 1.3), 46, "#9fc4ff", 2, 3)
    painel((-3.0, 30.4, 1.6), (0, 30, 1.3), 34, "#ff9fd0", 2, 3)
    painel((0, 29, 5), (0, 30, 1.5), 50, "#c9b8ff", 3, 2)
    # the room
    painel((0, 6.5, 6.1), (0, 0, 0), 430, "#ffe6d6", 11, 4)
    for x in (-5.2, 0, 5.2):
        spot((x, 1.5, 6.1), (x, 0.8, 0), 300, "#ffd9f0" if x else "#fff0d8", 80, 0.9, 0.4)
        painel((x, ZF + 1.6, 5.9), (x, ZF, 2.2), 60, "#a89bff", 4, 0.6)
    spot((-6.2, 3.2, 5.6), (-8.2, 0.1, 1.2), 360, "#ffe9d2", 62, 0.8, 0.3)
    spot((5.6, 3.0, 5.6), (8.6, 0.2, 1.5), 420, "#fff0d8", 70, 0.8, 0.3)
