# The jan-ken-pon's temple courtyard on a festival night: the hall with its curved roof and the crowd on the veranda,
# the great drum in its middle, two drums on the ground for whoever beats time, the torii at one end, the pagoda and the
# stalls at the other, stone lanterns, banners and cherry trees. The two play along x, in front of the steps. The sky,
# the moon, the petals and the paper lanterns that sway (one of each here, their places marked) are the page's
# (jokenpo.js).
import math, random
from base import caixa, cilindro, esfera, tubo, malha, mat, em, marca, contorno_plano, objeto, pintar, P
import bpy, bmesh
from pecas import Monte, luz, painel, spot, juntos, origem

GRUPOS = {"chao": 2048, "salao": 4096, "patio": 4096, "longe": 1024, "soltos": 512}
SOLTOS = ("soltos",)
CAMERAS = [("frente", (0, 9.5, 3.0), (0, -3, 2.3), 28), ("larga", (0, 7.4, 1.35), (0, 0, 1.3), 34), ("leste", (-4.2, 2.0, 1.6), (4, -0.5, 1.3), 30), ("oeste", (4.2, 2.0, 1.6), (-4, -0.5, 1.4), 30), ("torcida", (0.4, 1.2, 1.9), (0, -3.6, 1.6), 30), ("cima", (-7, 9, 6.5), (0, -1.5, 1), 28), ("soltos", (0, 18.5, 1.9), (0, 14, 1.2), 24)]
MUNDO = ((0.16, 0.19, 0.5), 0.5)
AR = (0.02, 0.03, 0.12)
EXPOR = {"chao": 1.5, "salao": 1.5, "patio": 1.5, "longe": 1.5, "soltos": 1.4}
PESO = [("telha", 0.6), ("tras", 0.1), ("coluna", 1.3), ("letra", 1.4), ("pele", 1.3), ("flor", 0.35), ("copa", 0.35), ("tambor", 1.2)]
rnd = random.Random(5)
Y0 = 0.78  # the veranda's floor
LANTERNAS = []
MS = {}


def ms():
    t = lambda n, c, **o: mat(n, c, "couro", escala=6, **o)
    return dict(
        laje=mat("laje", "#8b90b4", "cal"), laje2=mat("laje2", "#767ca6", "cal"), junta=mat("junta", "#3c4272", "cal"), brita=mat("brita", "#b4b4cc", "cal"),
        pedra=mat("pedra", "#8f95b8", "cal"), pedra2=mat("pedra2", "#6a719c", "cal"), verm=t("verm", "#d8362e"), verm2=t("verm2", "#8f1f26"),
        mad=t("mad", "#8a5a3a"), mad2=t("mad2", "#54321f"), madc=t("madc", "#c48f58"), branco=mat("branco", "#efe9da", "cal"), telha=t("telha", "#2c3a78"), telha2=t("telha2", "#1d2756"),
        ouro=mat("ouro", "#ffc94d", "metal"), papel=mat("papel", "#ffb974", "emissao", forca=1.15), luzp=mat("luzp", "#ffc46a", "emissao", forca=2.6), preto=mat("preto", "#171a38", "liso"),
        pele=mat("pele", "#f3e2bd", "cal"), corda=mat("corda", "#e5cf97", "couro", escala=14), klein=t("klein", "#1c46d6"), navy=mat("navy", "#0b1a55", "liso"),
        flor=mat("flor", "#ffb3cb", "couro", escala=16), flor2=mat("flor2", "#f58bb0", "couro", escala=16), tronco=t("tronco", "#5a3c40"), copa=mat("copa", "#24506a", "couro", escala=7), copa2=mat("copa2", "#1a3a5c", "couro", escala=7),
        monte=mat("monte", "#2b3a7c", "cal"), monte2=mat("monte2", "#3d4f9a", "cal"), neve=mat("neve", "#c9d3f5", "cal"), pano=mat("pano", "#f4efe2", "liso"),
        vermluz=mat("vermluz", "#ff5b3a", "emissao", forca=1.15), vermluz2=mat("vermluz2", "#e63d28", "emissao", forca=1.0), brluz=mat("brluz", "#fff0c4", "emissao", forca=1.2), brluz2=mat("brluz2", "#ffdc96", "emissao", forca=1.05))


def torno(nome, prof, pos, m, n=24, liso=True, eixo="y", torce=None):
    """A shape turned from its profile [(radius, height)], standing at pos (or lying along z)."""
    x, z, y = pos
    bm = bmesh.new()
    aneis = []
    for j, (r, h) in enumerate(prof):
        an = []
        for i in range(n):
            a = 2 * math.pi * i / n + (torce or 0)
            c, s = r * math.cos(a), r * math.sin(a)
            an.append(bm.verts.new(P(x + c, z + s, y + h) if eixo == "y" else P(x + c, z + h, y + s)))
        aneis.append(an)
    for a, b in zip(aneis, aneis[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(aneis[0])
    bm.faces.new(aneis[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    o = objeto(nome, me)
    for p in me.polygons:
        p.use_smooth = liso and len(p.vertices) == 4
    return pintar(o, m)


def telhado(cx, cz, y, W, D, H, wr, m, m2, passo=0.2, canto=0.34, dr=0.0, telhas=True, nome="telha", fecha=True):
    """A hipped roof that curves up to its ridge and lifts at the corners: its sheet, its rows of round tiles, its ridge."""
    def ponto(u, v, t):
        """On the ring at t (0 the eaves, 1 the ridge), towards (u, v) of the square [-1, 1]²."""
        return (cx + u * (W + (wr - W) * t), cz + v * (D + (dr - D) * t), y + H * (0.42 * t + 0.58 * t * t) + canto * (1 - t) ** 2 * (abs(u * v)) ** 3)
    n, nt = 16, 8
    lados = [[(-1 + 2 * i / n, 1) for i in range(n)], [(1, 1 - 2 * i / n) for i in range(n)], [(1 - 2 * i / n, -1) for i in range(n)], [(-1, -1 + 2 * i / n) for i in range(n)]]
    volta = [p for l in lados for p in l]
    N = len(volta)
    bm = bmesh.new()
    aneis = [[bm.verts.new(P(*ponto(u, v, t / nt))) for u, v in volta] for t in range(nt + 1)]
    baixo = [bm.verts.new(P(*(lambda p: (p[0], p[1], p[2] - 0.12))(ponto(u, v, 0)))) for u, v in volta]
    dentro = [bm.verts.new(P(cx + u * W * 0.6, cz + v * D * 0.6, y + 0.1)) for u, v in volta]
    for a, b in [*zip(aneis, aneis[1:]), (baixo, aneis[0]), (dentro, baixo)]:
        for i in range(N):
            try:
                bm.faces.new((a[i], a[(i + 1) % N], b[(i + 1) % N], b[i]))
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0005)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    pintar(objeto(nome, me), m2)
    if telhas:
        for k in range(round(2 * W / passo) + 1):
            x = -W + k * passo
            # up the front slope until it meets the hip
            pts = []
            for j in range(7):
                t = j / 6
                w = W + (wr - W) * t
                if abs(x) > w:
                    break
                p = ponto(x / w, 1, t)
                pts.append((p[0], p[1], p[2] + 0.02))
            if len(pts) > 1:
                tubo(nome + "_fila", pts, 0.055, m, 6)
                cilindro(nome + "_ponta", 0.062, 0.05, (pts[0][0], pts[0][1] + 0.0, pts[0][2] - 0.02), m, 10, rx=math.pi / 2)
        for s in (-1, 1):
            tubo(nome + "_quina", [tuple(a + b for a, b in zip(ponto(s, 1, j / 8), (0, 0.02, 0.05))) for j in range(9)], 0.1, m, 8)
            for k in range(round(2 * D / passo) + 1):
                z = -D + k * passo
                pts = []
                for j in range(7):
                    t = j / 6
                    d = D + (dr - D) * t
                    if abs(z) > d or d < 0.01:
                        break
                    p = ponto(s, z / d, t)
                    pts.append((p[0], p[1], p[2] + 0.02))
                if len(pts) > 1:
                    tubo(nome + "_fila", pts, 0.05, m, 6)
    if fecha:
        a = Monte(0.03, 2)
        a.soma(wr * 2 + 0.3, 0.24, 0.2, (cx, cz, y + H + 0.08)).soma(wr * 2 + 0.44, 0.34, 0.09, (cx, cz, y + H + 0.2))
        for s in (-1, 1):
            a.soma(0.16, 0.36, 0.5, (cx + s * (wr + 0.2), cz, y + H + 0.18), (0, -s * 0.18, 0))
        a.objeto(nome + "_cume", m)
        for s in (-1, 1):
            cilindro("ouro_cume", 0.1, 0.05, (cx + s * (wr + 0.2), cz + 0.19, y + H + 0.22), MS["ouro"], 16, rx=math.pi / 2)


def toro(x, z, k=1.0):
    """A stone lantern, its fire box lit."""
    m, m2 = MS["pedra"], MS["pedra2"]
    torno("toro", [(0.27 * k, 0), (0.27 * k, 0.08 * k), (0.2 * k, 0.15 * k), (0.1 * k, 0.2 * k), (0.085 * k, 0.45 * k), (0.1 * k, 0.72 * k), (0.23 * k, 0.8 * k), (0.23 * k, 0.87 * k)], (x, z, 0), m, 6, liso=False)
    for sx in (-1, 1):
        for sz in (-1, 1):
            caixa("toro", 0.06 * k, 0.06 * k, 0.24 * k, (x + sx * 0.13 * k, z + sz * 0.13 * k, 0.86 * k), m)
    caixa("toro_luz", 0.22 * k, 0.22 * k, 0.22 * k, (x, z, 0.87 * k), MS["luzp"])
    telhado(x, z, 1.1 * k, 0.33 * k, 0.33 * k, 0.2 * k, 0.05 * k, m2, m2, canto=0.07 * k, dr=0.05 * k, telhas=False, nome="toro_teto", fecha=False)
    torno("toro", [(0.06 * k, 0), (0.09 * k, 0.05 * k), (0.07 * k, 0.12 * k), (0.01 * k, 0.17 * k)], (x, z, 1.28 * k), m, 10)


def cerejeira(x, z, k=1.0, semente=1):
    r = random.Random(semente)
    m = MS["tronco"]
    tubo("tronco", [(x, z, -0.05), (x + 0.08 * k, z, 0.7 * k), (x - 0.05 * k, z + 0.03, 1.35 * k)], 0.15 * k, m, 10)
    pontas = []
    for i in range(6):
        a = i / 6 * 2 * math.pi + r.uniform(-0.3, 0.3)
        L = r.uniform(0.8, 1.15) * k
        p = (x + math.cos(a) * L, z + math.sin(a) * L * 0.8, r.uniform(1.95, 2.6) * k)
        tubo("tronco", [(x - 0.05 * k, z + 0.03, 1.25 * k), (x + math.cos(a) * L * 0.45, z + math.sin(a) * L * 0.4, 1.65 * k), p], 0.065 * k, m, 7)
        pontas.append(p)
    pontas.append((x, z, 2.75 * k))
    for j, p in enumerate(pontas):
        for q in range(5):
            R = r.uniform(0.34, 0.54) * k
            c = (p[0] + r.uniform(-0.42, 0.42) * k, p[1] + r.uniform(-0.36, 0.36) * k, p[2] + r.uniform(-0.16, 0.3) * k)
            bm = bmesh.new()
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=R)
            for v in bm.verts:
                v.co *= r.uniform(0.86, 1.12)
                v.co.z *= 0.72
                v.co += P(*c)
            me = bpy.data.meshes.new("flor")
            bm.to_mesh(me)
            bm.free()
            pintar(objeto("flor", me), MS["flor" if (j + q) % 3 else "flor2"])


def cedro(x, z, h, m):
    for j in range(4):
        r = h * (0.2 - 0.036 * j)
        torno("copa", [(r, 0), (r * 0.62, h * 0.14), (r * 0.12, h * 0.36)], (x, z, h * (0.12 + 0.2 * j)), m, 9, liso=False, torce=j)


def taiko(x, z, vira=0.0):
    """The ground drum: its red barrel on a wooden cradle, the skin up and a little towards us, roped and studded."""
    antes = set(bpy.data.objects)
    torno("tambor", [(0.35, 0), (0.43, 0.14), (0.45, 0.24), (0.43, 0.34), (0.36, 0.48)], (x, z, 0.24), MS["verm"], 28)
    torno("tambor_pele", [(0.36, 0), (0.385, 0.02), (0.385, 0.05), (0.33, 0.06)], (x, z, 0.7), MS["pele"], 28)
    torno("tambor_pele", [(0.36, 0.02), (0.385, 0.03), (0.385, 0.0), (0.34, -0.01)], (x, z, 0.22), MS["pele"], 28)
    for i in range(20):
        a = 2 * math.pi * i / 20
        esfera("tambor_cravo", 0.017, (x + 0.385 * math.cos(a), z + 0.385 * math.sin(a), 0.7), MS["preto"], segs=8)
    a = Monte(0.012, 2)
    for s in (-1, 1):
        a.soma(0.09, 0.9, 0.09, (x + s * 0.3, z, 0.06)).soma(0.08, 0.08, 0.34, (x + s * 0.42, z + 0.3, 0.2), (0, s * 0.25, 0)).soma(0.08, 0.08, 0.34, (x + s * 0.42, z - 0.3, 0.2), (0, s * 0.25, 0))
    a.soma(0.9, 0.09, 0.08, (x, z + 0.3, 0.13)).soma(0.9, 0.09, 0.08, (x, z - 0.3, 0.13))
    a.objeto("tambor_pe", MS["mad2"])


def sigma(x, z, y, h, m, esp=0.012):
    """The channel's Σ, `h` tall, its foot at (x, z, y), facing +z (the letters' font has none)."""
    # in convex pieces: the two bars with their serifs, and the two strokes that meet at the middle
    for k, pts in enumerate((
        [(-0.4, 0), (0.42, 0), (0.42, 0.14), (-0.4, 0.14)], [(0.3, 0.1), (0.42, 0.1), (0.42, 0.26), (0.34, 0.26)],
        [(-0.4, 0.86), (0.4, 0.86), (0.4, 1), (-0.4, 1)], [(0.32, 0.74), (0.4, 0.74), (0.4, 0.9), (0.28, 0.9)],
        [(-0.4, 0.1), (-0.17, 0.1), (0.16, 0.5), (-0.07, 0.5)], [(-0.07, 0.5), (0.16, 0.5), (-0.17, 0.9), (-0.4, 0.9)],
    )):
        contorno_plano("letra", [(a * h, b * h) for a, b in pts], esp, (x, z + esp + 0.0004 * k, y), m, rx=math.pi / 2)


def bandeira(x, z, cor, h=3.0):
    tubo("mastro", [(x, z, 0), (x, z, h)], 0.028, MS["mad"], 8)
    tubo("mastro", [(x - 0.04, z, h - 0.12), (x + 0.56, z, h - 0.12)], 0.018, MS["mad"], 6)
    esfera("mastro_bola", 0.05, (x, z, h + 0.02), MS["ouro"])
    n = 12
    onda = lambda j: 0.05 * math.sin(j * 0.9 + x) * (j / n)
    vs = [(x + 0.03 + 0.5 * i / 2, z + onda(j) * (0.4 + 0.5 * i), h - 0.14 - 1.75 * j / n) for j in range(n + 1) for i in range(3)]
    fs = [(j * 3 + i, (j + 1) * 3 + i, (j + 1) * 3 + i + 1, j * 3 + i + 1) for j in range(n) for i in range(2)]
    malha("bandeira", vs, fs, cor, espessura=0.012)
    sigma(x + 0.29, z + 0.04, h - 0.66, 0.32, MS["branco"] if cor is not MS["pano"] else MS["verm"])


def barraca(x, z, cor, giro):
    """A festival stall: posts, a striped awning, a lit counter; `giro` (page) turns its front from +z."""
    antes = set(bpy.data.objects)
    a = Monte(0.015, 2)
    for sx in (-1, 1):
        a.soma(0.08, 0.08, 2.0, (sx * 0.95, 0.5, 1.0)).soma(0.08, 0.08, 2.2, (sx * 0.95, -0.5, 1.1))
    a.soma(2.0, 0.6, 0.08, (0, 0.3, 0.82)).soma(1.94, 0.05, 0.75, (0, 0.52, 0.42))
    a.objeto("barraca", MS["madc"])
    caixa("barraca_fundo", 1.9, 0.05, 1.9, (0, -0.5, 0.1), MS["mad"])
    n = 8
    for i in range(n):
        x0, x1 = -1.1 + 2.2 * i / n, -1.1 + 2.2 * (i + 1) / n
        m = cor if i % 2 else MS["pano"]
        malha("barraca_toldo", [(x0, -0.6, 2.3), (x1, -0.6, 2.3), (x1, 0.85, 1.92), (x0, 0.85, 1.92), (x1, 0.88, 1.68), (x0, 0.88, 1.68)], [(3, 2, 1, 0), (5, 4, 2, 3)], m, liso=False, espessura=0.02)
    caixa("luz_barraca", 1.5, 0.05, 0.1, (0, -0.2, 2.0), MS["luzp"])
    for i in range(7):  # what's on the counter: candied apples on sticks
        xx = -0.75 + 0.25 * i
        esfera("maca", 0.07, (xx, 0.32, 1.02), MS["verm"], segs=12)
        tubo("maca_pau", [(xx, 0.32, 0.86), (xx, 0.32, 1.0)], 0.01, MS["pano"], 5)
    o = juntos("barraca", antes)
    o.location = P(x, z, 0)
    o.rotation_euler = (0, 0, giro)


def lanterna(nome, a, b):
    """A paper lantern hung from its top, ribbed."""
    antes = set(bpy.data.objects)
    n = 10
    raio = lambda q: 0.17 * (0.55 + 0.45 * math.sin(math.pi * min(1, max(0, q)) * 0.86 + 0.22))
    for i in range(n):
        q0, q1 = i / n, (i + 1) / n
        torno(nome, [(raio(q0) * 0.97, -0.09 - 0.36 * q0), (raio((q0 + q1) / 2) * 1.03, -0.09 - 0.36 * (q0 + q1) / 2), (raio(q1) * 0.97, -0.09 - 0.36 * q1)], (0, 0, 0), a if i % 2 else b, 20)
    for y in (-0.075, -0.47):
        cilindro(nome, 0.095, 0.035, (0, 0, y - 0.01), MS["preto"], 18, bevel=0.006)
    tubo(nome, [(0, 0, 0.02), (0, 0, -0.08)], 0.008, MS["preto"], 5)
    tubo(nome, [(0, 0, -0.48), (0, 0, -0.62)], 0.016, MS["ouro"], 6)
    origem(juntos(nome, antes), (0, 0, 0))


def fio(a, b, n, cai=0.35, tipo=0):
    """A string of lanterns' places between two points, and the string."""
    pts = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - cai * 4 * t * (1 - t)) for t in [i / 16 for i in range(17)]]
    tubo("fio", pts, 0.01, MS["preto"], 5)
    for i in range(n):
        t = (i + 0.5) / n
        LANTERNAS.append(((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - cai * 4 * t * (1 - t)), (i + tipo) % 2))


def construir():
    MS.update(ms())
    m = MS
    em("chao")
    malha("junta", [(-17, 8, -0.03), (17, 8, -0.03), (17, -7, -0.03), (-17, -7, -0.03)], [(0, 1, 2, 3)], m["junta"], liso=False)
    # raked gravel off the path, its lines round the lanterns' feet
    nx, nz = 150, 26
    for z0, z1 in ((8, 2.75), (-0.95, -7)):
        vs = [(-17 + 34 * i / nx, z0 + (z1 - z0) * j / nz, 0.0 + 0.014 * math.sin((z0 + (z1 - z0) * j / nz) * 24 + 0.8 * math.sin(i * 0.12))) for j in range(nz + 1) for i in range(nx + 1)]
        malha("brita", vs, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)], m["brita"])
    # the path: big slabs, no two alike
    for fila, (z0, z1) in enumerate(((2.75, 1.55), (1.52, 0.3), (0.27, -0.95))):
        a, b = Monte(0.02, 2), Monte(0.02, 2)
        x = -17 + rnd.uniform(0, 0.8)
        while x < 17:
            w = rnd.uniform(0.95, 1.7)
            (a if rnd.random() < 0.6 else b).soma(w - 0.035, z0 - z1 - 0.005, 0.1, (x + w / 2, (z0 + z1) / 2, -0.032 + rnd.uniform(-0.006, 0.006)), (rnd.uniform(-0.004, 0.004), rnd.uniform(-0.004, 0.004), 0))
            x += w
        a.objeto("laje", m["laje"])
        b.objeto("laje", m["laje2"])
    for x in (-0.8, 0, 0.8):  # from the path to the steps
        a = Monte(0.02, 2)
        a.soma(0.76, 0.95, 0.09, (x, -1.45, -0.01))
        a.objeto("laje", m["laje"])

    em("salao")
    W, F, B = 4.3, -2.75, -5.2
    a = Monte(0.03, 2)
    a.soma(W * 2 + 0.2, F - B, 0.4, (0, (F + B) / 2, 0.2))
    a.objeto("base_pedra", m["pedra2"])
    a = Monte(0.012, 2)
    n = 26
    for i in range(n):
        a.soma(W * 2 / n - 0.012, F - B + 0.2, 0.09, (-W + W * 2 * (i + 0.5) / n, (F + B) / 2 + 0.05, Y0 - 0.045))
    a.objeto("piso", m["madc"])
    a = Monte(0.02, 2)
    a.soma(W * 2 + 0.3, 0.14, 0.14, (0, F + 0.12, Y0 - 0.13))
    for x in [-W + 0.1 + i * (2 * W - 0.2) / 8 for i in range(9)]:
        a.soma(0.14, 0.14, 0.3, (x, F - 0.05, 0.5))
    a.objeto("viga", m["mad2"])
    for i in range(4):  # the steps
        caixa("degrau", 2.5, 0.34, 0.17, (0, F + 0.95 - 0.25 * i, 0.02 + 0.17 * i), m["madc"], bevel=0.015)
    for s in (-1, 1):
        tubo("guarda", [(s * 1.32, F + 1.05, 0.1), (s * 1.32, F + 1.05, 0.55), (s * 1.32, F + 0.9, 0.66), (s * 1.32, F + 0.1, Y0 + 0.44)], 0.045, m["verm"], 8)
        torno("ouro_guarda", [(0.05, 0), (0.07, 0.04), (0.05, 0.1), (0.01, 0.16)], (s * 1.32, F + 1.05, 0.55), m["ouro"], 12)
    # the pillars, their brackets and the beams
    for x in (-W + 0.15, -1.65, 1.65, W - 0.15):
        cilindro("coluna", 0.13, 2.35, (x, F - 0.12, Y0), m["verm"], 20)
        cilindro("coluna_pe", 0.18, 0.1, (x, F - 0.12, Y0), m["ouro"], 20, bevel=0.015)
        a = Monte(0.02, 2)
        for j, w in enumerate((0.34, 0.6, 0.9)):
            a.soma(w, 0.3 + 0.1 * j, 0.09, (x, F - 0.12, Y0 + 2.12 + 0.12 * j))
        a.objeto("mao_coluna", m["branco"])
    a = Monte(0.02, 2)
    a.soma(W * 2 + 0.5, 0.16, 0.2, (0, F - 0.12, Y0 + 1.98)).soma(W * 2 + 0.7, 0.2, 0.16, (0, F - 0.1, Y0 + 2.5))
    a.objeto("viga_frente", m["verm"])
    a = Monte(0.01, 1)
    for i in range(31):
        a.soma(0.09, 1.5, 0.09, (-W - 0.55 + (2 * W + 1.1) * i / 30, F + 0.1, Y0 + 2.63), (0.06, 0, 0))
    a.objeto("caibro", m["branco"])
    # the back wall: lit paper doors and the opening where the great drum stands
    malha("papel_luz", [(-W, B + 0.42, Y0), (W, B + 0.42, Y0), (W, B + 0.42, Y0 + 2.2), (-W, B + 0.42, Y0 + 2.2)], [(0, 1, 2, 3)], m["papel"], liso=False)
    a = Monte(0.008, 1)
    for i in range(33):
        x = -W + 2 * W * i / 32
        if abs(x) > 1.2:
            a.soma(0.07 if i % 4 == 0 else 0.025, 0.06, 2.2, (x, B + 0.46, Y0 + 1.1))
    for y in (0.05, 0.62, 0.98, 1.34, 1.7, 2.1):
        for s in (-1, 1):
            a.soma(W - 1.2, 0.05, 0.1 if y < 0.1 or y > 2 else 0.025, (s * (W + 1.2) / 2, B + 0.46, Y0 + y))
    for s in (-1, 1):
        a.soma(W - 1.2, 0.05, 0.5, (s * (W + 1.2) / 2, B + 0.45, Y0 + 0.3))
    a.objeto("grade", m["mad2"])
    for s in (-1, 1):  # the side walls
        caixa("parede", 0.1, 1.9, 2.3, (s * W, B + 1.2, Y0), m["branco"])
    caixa("tras", 2 * W, 0.1, 2.4, (0, B + 0.2, Y0), m["mad2"])
    # the great drum, its skin to us
    zt = B + 1.0
    torno("tambor_grande", [(0.72, 0), (0.86, 0.16), (0.9, 0.36), (0.86, 0.56), (0.74, 0.74)], (0, zt - 0.5, Y0 + 1.15), m["verm"], 40, eixo="z")
    torno("tambor_grande_pele", [(0.74, 0), (0.78, 0.02), (0.78, 0.07), (0.7, 0.085)], (0, zt + 0.24, Y0 + 1.15), m["pele"], 40, eixo="z")
    for i in range(30):
        a_ = 2 * math.pi * i / 30
        esfera("tambor_cravo", 0.027, (0.785 * math.cos(a_), zt + 0.28, Y0 + 1.15 + 0.785 * math.sin(a_)), m["ouro"], segs=8)
    sigma(0, zt + 0.335, Y0 + 0.77, 0.76, m["klein"])
    a = Monte(0.02, 2)
    for s in (-1, 1):
        a.soma(0.14, 0.7, 1.0, (s * 0.72, zt - 0.1, Y0 + 0.35), (0, s * 0.3, 0))
    a.soma(1.7, 0.8, 0.1, (0, zt - 0.1, Y0 + 0.05))
    a.objeto("tambor_pe", m["mad2"])
    # the railing, open at the steps
    for s in (-1, 1):
        a = Monte(0.012, 2)
        x0, x1 = 1.32, W
        for y, h in ((0.44, 0.07), (0.27, 0.045), (0.1, 0.045)):
            a.soma(x1 - x0, 0.07, h, (s * (x0 + x1) / 2, F + 0.05, Y0 + y))
        for i in range(5):
            a.soma(0.085, 0.09, 0.47, (s * (x0 + (x1 - x0) * i / 4), F + 0.05, Y0 + 0.235))
        a.objeto("grade_verm", m["verm"])
    # the rope and its folded paper, under the beam
    n = 60
    corda = [(-1.6 + 3.2 * i / n, F + 0.06, Y0 + 1.86 - 0.22 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    for f in (0, math.pi):
        tubo("corda", [(x, z + 0.035 * math.cos(i * 0.9 + f), y + 0.035 * math.sin(i * 0.9 + f)) for i, (x, z, y) in enumerate(corda)], 0.05, m["corda"], 7)
    for x in (-1.05, -0.35, 0.35, 1.05):
        y = Y0 + 1.86 - 0.22 * math.sin(math.pi * (x + 1.6) / 3.2)
        a = Monte(0.0)
        for j in range(4):
            a.soma(0.11, 0.008, 0.13, (x + (0.045 if j % 2 else -0.045), F + 0.12 + 0.01 * (j % 2), y - 0.12 - 0.115 * j), (0, 0.35 * (1 if j % 2 else -1), 0))
        a.objeto("papelzinho", m["pano"])
    telhado(0, (F + B) / 2 - 0.1, Y0 + 2.68, W + 1.3, 2.5, 1.95, 2.6, m["telha"], m["telha2"])

    em("patio")
    for x, z, k in ((-4.6, -1.35, 1.0), (4.6, -1.35, 1.0), (-5.6, 3.3, 1.05), (5.6, 3.3, 1.05), (9.0, -1.35, 1.0), (9.0, 3.3, 1.0), (-10.5, -1.35, 1), (-10.5, 3.3, 1)):
        toro(x, z, k)
    for s in (-1, 1):
        taiko(s * 3.05, -1.55)
        marca("tambor", (s * 3.05, -2.22, 0), 0.0)
    for x, z, c in ((-5.6, -2.4, "klein"), (5.0, -2.4, "verm"), (-7.4, 3.6, "verm"), (7.2, 3.7, "klein"), (-6.5, -2.6, "pano"), (6.0, -2.6, "pano")):
        bandeira(x, z, m[c])
    cerejeira(-7.6, -3.4, 1.25, 3)
    cerejeira(7.4, -3.7, 1.3, 9)
    cerejeira(-9.5, 5.0, 1.2, 12)
    cerejeira(10.8, 5.2, 1.25, 14)
    barraca(7.9, -1.5 - 0.7, m["verm"], -0.5)
    barraca(10.6, -1.3, m["klein"], -0.75)
    barraca(8.0, 4.4, m["klein"], -2.6)
    # the torii across the path's west end
    X = -8.6
    for z in (-1.0, 2.8):
        tubo("torii", [(X, z + (0.12 if z > 0 else -0.12), 0), (X, z, 3.35)], 0.17, m["verm"], 18)
        cilindro("torii_pe", 0.25, 0.42, (X, z + (0.11 if z > 0 else -0.11), 0), m["preto"], 18, bevel=0.03)
    caixa("torii", 0.2, 4.7, 0.24, (X, 0.9, 2.62), m["verm"], bevel=0.02)
    caixa("torii", 0.16, 0.3, 0.5, (X, 0.9, 2.86), m["verm"], bevel=0.02)
    caixa("torii_ouro", 0.24, 0.34, 0.44, (X, 0.9, 2.89), m["ouro"], bevel=0.02)
    for h, w, e, c in ((3.36, 5.6, 0.26, "verm"), (3.6, 6.2, 0.36, "preto")):
        n = 12
        vs, fs = [], []
        for i in range(n + 1):
            q = -1 + 2 * i / n
            z, y = 0.9 + q * w / 2, h + 0.24 * abs(q) ** 2.6
            vs += [(X - e / 2, z, y), (X + e / 2, z, y), (X + e / 2, z, y + 0.24), (X - e / 2, z, y + 0.24)]
        for i in range(n):
            for j in range(4):
                fs.append((i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j))
        fs += [(0, 1, 2, 3), tuple(n * 4 + j for j in (3, 2, 1, 0))]
        malha("torii_topo", vs, fs, m[c], liso=False)
    # the plaster wall behind it all, capped with tiles
    for s in (-1, 1):
        a = Monte(0.02, 2)
        a.soma(11.5, 0.3, 1.5, (s * 11.2, -5.1, 0.75))
        a.objeto("muro", m["branco"])
        caixa("muro_pe", 11.6, 0.36, 0.4, (s * 11.2, -5.1, 0), m["pedra2"], bevel=0.02)
        telhado(s * 11.2, -5.1, 1.5, 5.9, 0.42, 0.3, 5.85, m["telha"], m["telha2"], canto=0.0, passo=0.22, fecha=False)
        tubo("telha_muro", [(s * 11.2 - 5.8, -5.1, 1.83), (s * 11.2 + 5.8, -5.1, 1.83)], 0.09, m["telha"], 8)
    # the strings of lanterns: under the eaves, and out over the yard to two poles
    fio((-5.2, -1.4, 3.42), (5.2, -1.4, 3.42), 12, 0.12)
    for s in (-1, 1):
        tubo("mastro", [(s * 6.4, 3.0, 0), (s * 6.4, 3.0, 3.9)], 0.05, m["mad"], 8)
        fio((s * 5.3, -1.4, 3.5), (s * 6.4, 3.0, 3.8), 5, 0.4, 1)
        fio((s * 6.4, 3.0, 3.8), (s * 11.5, -1.0, 3.6), 6, 0.4)
        tubo("mastro", [(s * 11.5, -1.0, 0), (s * 11.5, -1.0, 3.7)], 0.05, m["mad"], 8)
    for p, t in LANTERNAS:
        marca("lanterna", p, 0.0, tipo=t)
    for i, x in enumerate((-3.75, -3.1, -2.45, -1.85, 1.85, 2.45, 3.1, 3.75)):
        marca("varanda", (x, F - 0.42, Y0), 0.0, fila=0)
    for x in (-1.35, -0.72, 0.72, 1.35):
        marca("varanda", (x, F - 0.55 if abs(x) > 1 else F - 0.5, Y0), 0.0, fila=0)
    for x in (-3.4, -2.75, -2.1, 2.1, 2.75, 3.4):
        marca("varanda", (x, F - 1.12, Y0 + 0.16), 0.0, fila=1)

    em("longe")
    malha("brita_longe", [(-90, 70, -0.12), (90, 70, -0.12), (90, -80, -0.12), (-90, -80, -0.12)], [(0, 1, 2, 3)], m["copa2"], liso=False)
    # the pagoda, five roofs over the trees
    px, pz = 27, -8
    y = 0
    for j in range(5):
        w = 3.1 - 0.42 * j
        caixa("pagode", w * 1.25, w * 1.25, 1.7, (px, pz, y), m["verm"])
        for s in (-0.5, 0, 0.5):
            caixa("pagode_luz", w * 0.24, 0.08, 0.7, (px + s * w * 0.8, pz + w * 0.63, y + 0.5), m["luzp"])
            caixa("pagode_luz", 0.08, w * 0.24, 0.7, (px - w * 0.63, pz + s * w * 0.8, y + 0.5), m["luzp"])
        telhado(px, pz, y + 1.6, w * 1.35, w * 1.35, 0.95, w * 0.5, m["telha"], m["telha2"], canto=0.55, dr=w * 0.5, telhas=False, nome="telha_pagode", fecha=False)
        y += 2.15
    tubo("pagode_ouro", [(px, pz, y), (px, pz, y + 3.0)], 0.1, m["ouro"], 8)
    for i in range(5):
        cilindro("pagode_ouro", 0.34 - 0.04 * i, 0.08, (px, pz, y + 0.7 + 0.35 * i), m["ouro"], 14)
    for i in range(46):
        x = -34 + 68 * i / 45 + rnd.uniform(-0.7, 0.7)
        cedro(x, -9.5 - rnd.uniform(0, 5), rnd.uniform(5.0, 8.2), m["copa" if i % 2 else "copa2"])
    for x, z in [(-16, -4.5), (-18, 7.5), (-19.5, -1.5), (-22, 3.8), (-24, -6), (-20, 11), (18, 8), (21, 11), (20, -5), (23.5, 4.5), (-15.5, 9.5), (34, 2), (31, 9)]:
        cedro(x, z, rnd.uniform(5.5, 8.5), m["copa" if rnd.random() < 0.5 else "copa2"])

    def serra(x, z, r, h, neve=False):
        n = 40
        jeito = [rnd.uniform(0.92, 1.08) for _ in range(n)]
        f = [(1.0, 0), (0.66, 0.2), (0.4, 0.47), (0.24, 0.72), (0.1, 0.98), (0.07, 1.0)]
        for a0, a1, mm in ((0, 3, "monte"), (3, 5, "neve" if neve else "monte")):
            vs = [(x + r * q * j * math.cos(2 * math.pi * i / n), z + r * q * j * math.sin(2 * math.pi * i / n), h * y + (0.03 * h * (i % 3 - 1) if neve and k == 3 else 0)) for k, (q, y) in enumerate(f) if a0 <= k <= a1 for i, j in enumerate(jeito)]
            L = a1 - a0
            fs = [tuple(reversed((a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i))) for a in range(L) for i in range(n)]
            malha("monte", vs, fs, m[mm], liso=True)
    serra(-16, -78, 40, 27, True)
    serra(38, -70, 30, 11)
    serra(-62, -30, 28, 12)
    serra(72, 6, 30, 12)
    serra(-70, 14, 26, 10)

    em("soltos")
    lanterna("lanternav", m["vermluz"], m["vermluz2"])
    lanterna("lanternab", m["brluz"], m["brluz2"])
    antes = set(bpy.data.objects)
    tubo("baqueta", [(0, 0, -0.06), (0, 0, 0.3)], 0.016, m["madc"], 10)
    esfera("baqueta", 0.02, (0, 0, 0.3), m["madc"], segs=10)
    origem(juntos("baqueta", antes), (0, 0, 0))
    for i, o in enumerate(sorted(bpy.data.collections["soltos"].objects, key=lambda o: o.name)):
        o.location = P(-1.2 + i * 1.2, 14, 1.2)


def luzes():
    # the moon from behind the hall's left, cold; everything warm is a lantern
    luz("SUN", (-9, 11, 14), (0, -1, 0), 1.1, "#93a8ff", angle=0.05)
    painel((0, 9, 6), (0, -2, 1.2), 520, "#ffbf86", 14, 4)
    painel((0, 0, 9), (0, -1, 0), 200, "#7f8cff", 24, 8)
    for (x, z, y), t in LANTERNAS:
        luz("POINT", (x, z, y - 0.42), None, 58 if t == 0 else 46, "#ff8a4e" if t == 0 else "#ffd48a", shadow_soft_size=0.16)
    for x in (-3.1, -1.1, 1.1, 3.1):
        luz("POINT", (x, -3.7, Y0 + 1.9), None, 26, "#ffc06a", shadow_soft_size=0.15)
    spot((0, -1.4, 3.1), (0, -4.2, Y0 + 1.1), 210, "#ffd9a0", 55, 0.6, 0.1)
    for x, z in ((7.9, -1.7), (10.6, -0.8), (8.0, 4.0)):
        luz("POINT", (x, z, 1.7), None, 26, "#ffc06a", shadow_soft_size=0.15)
    painel((22, 2, 7), (27, -8, 6), 900, "#ff9a6a", 6, 6)
    luz("SUN", (30, 40, 26), (0, -40, 0), 0.7, "#8ea0ff", angle=0.2)
