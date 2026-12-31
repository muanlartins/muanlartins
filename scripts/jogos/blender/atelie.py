# The drawing's studio: a loft with a brick wall painted white, tall windows with the afternoon coming through, the giant
# easel whose canvas the page paints (`tela`), a stand of paint crates for who guesses, and everything a painter leaves
# about: pots, brushes, tubes, easels, a plaster bust in a beret. The canvas's picture, the frames that come down at the
# end (the loose `moldura`) and the brush are the page's (desenho.js).
import math, os, random
from base import caixa, cilindro, esfera, tubo, malha, mat, em, marca, contorno_plano, almofada, P
import bpy
from pecas import Monte, letra, luz, painel, spot, juntos, origem

GRUPOS = {"chao": 2048, "paredes": 4096, "coisas": 4096, "palco": 4096, "soltos": 2048}
SOLTOS = ("soltos",)
CAMERAS = [("frente", (0.2, 9.6, 2.3), (0.2, -1, 2.0), 34), ("esq", (1.5, 3.4, 1.7), (-5, -2, 1.8), 26), ("dir", (-1.5, 3.4, 1.7), (5, -2, 1.8), 26), ("cima", (5, 9, 7), (0, -1, 1), 28), ("soltos", (0, 18.5, 1.9), (0, 14, 1.2), 24)]
MUNDO = ((0.62, 0.72, 1.0), 0.45)
AR = (0.05, 0.06, 0.12)
EXPOR = {"chao": 1.3, "paredes": 1.35, "coisas": 1.4, "palco": 1.4, "soltos": 1.3}
PESO = [("piso", 0.7), ("tijolo", 0.8), ("tras", 0.1), ("teto", 0.2), ("letra", 1.4), ("caixote", 1.0), ("cavalete", 1.0), ("busto", 1.3)]
FONTE = os.path.expanduser("~/.local/share/muanlartins/podio/SG-Bold.ttf")
rnd = random.Random(5)
CORES = ["#e23b3b", "#ff8a2b", "#ffd02e", "#35b35a", "#3fc6e0", "#2456e6", "#8a45d6", "#ff7ab8"]
ZP = -4.4  # the back wall
TX, TZ, TW, TH, TY = -1.05, -0.7, 3.72, 2.79, 0.62  # the canvas: middle, depth, size, foot
MS = {}


def ms():
    t = lambda n, c, **o: mat(n, c, "couro", escala=6, **o)
    return dict(
        piso=mat("piso", "#c08a56", "tabuas", cor2="#a87242", junta="#5e3b22", comprido=1.9, largura=0.2), rejunte=mat("rejunte", "#c9c1b4", "cal"),
        tij=mat("tij", "#f3ede1", "cal"), tij2=mat("tij2", "#e4d8c6", "cal"), tij3=mat("tij3", "#cf8d6c", "cal"), azul=t("azul", "#1f49c9"), navy=t("navy", "#132766"),
        mad=t("mad", "#a86d3d"), madc=t("madc", "#d9a56a"), mad2=t("mad2", "#6e4426"), ferro=mat("ferro", "#26304f", "metal"), ceu=mat("ceu", "#8cc2ff", "emissao", forca=1.25), nuv=mat("nuv", "#f2f8ff", "emissao", forca=1.5), casas=mat("casas", "#5f97e6", "emissao", forca=1.0), casas2=mat("casas2", "#84b4f2", "emissao", forca=1.1), folha=mat("folha", "#3f9a55", "folha"), folha2=mat("folha2", "#2c7446", "folha"),
        barro=mat("barro", "#c8694a", "terracota"), gesso=mat("gesso", "#faf6ee", "cal"), pano=mat("pano", "#efe6d3", "tecido"), ouro=mat("ouro", "#e8b54a", "metal"), ouro2=mat("ouro2", "#b8822e", "metal"),
        luz=mat("luz", "#ffe6b0", "emissao", forca=5.0), prata=mat("prata", "#cdd5e6", "metal"), papel=mat("papel", "#fffdf6", "liso"), verm=t("verm", "#c93a42"), tapete=mat("tapete", "#23409e", "tecido"), tapete2=mat("tapete2", "#ffd166", "tecido"),
        **{f"c{i}": mat(f"c{i}", c, "liso") for i, c in enumerate(CORES)})


def respingo(x, z, r, c, y=0.012):
    """A splash of paint on the floor: a blob with its drops."""
    n = 22
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        q = r * (0.75 + 0.35 * abs(math.sin(a * 2.5 + r * 40)) * rnd.uniform(0.5, 1.2))
        pts.append((x + q * math.cos(a), z + q * math.sin(a), y + rnd.uniform(0, 0.002)))
    malha("respingo", pts, [tuple(reversed(range(n)))], MS[c], liso=False)
    for _ in range(5):
        a, d = rnd.uniform(0, 6.3), r * rnd.uniform(1.2, 2.0)
        cilindro("respingo", r * rnd.uniform(0.06, 0.16), 0.004, (x + d * math.cos(a), z + d * math.sin(a), y - 0.004), MS[c], 10)


def lata(x, z, y, c, k=1.0, pinceis=0):
    cilindro("lata", 0.12 * k, 0.24 * k, (x, z, y), MS["prata"], 20, bevel=0.008)
    cilindro("lata", 0.123 * k, 0.14 * k, (x, z, y + 0.05 * k), MS[c], 20)
    cilindro("lata", 0.108 * k, 0.012, (x, z, y + 0.236 * k), MS[c], 18)
    tubo("lata", [(x + 0.05 * k, z + 0.118 * k, y + 0.24 * k), (x + 0.055 * k, z + 0.127 * k, y + 0.12 * k)], 0.012 * k, MS[c], 6)
    for i in range(pinceis):
        a = rnd.uniform(0, 6.3)
        dx, dz = 0.1 * math.cos(a), 0.1 * math.sin(a)
        L = rnd.uniform(0.34, 0.5)
        tubo("pincel", [(x, z, y + 0.12 * k), (x + dx, z + dz, y + 0.12 * k + L)], 0.011, MS[rnd.choice(("madc", "c0", "c5", "mad2"))], 6)
        cilindro("pincel", 0.016, 0.05, (x + dx, z + dz, y + 0.12 * k + L), MS["prata"], 8)
        cilindro("pincel", 0.02, 0.07, (x + dx, z + dz, y + 0.17 * k + L), MS[f"c{rnd.randrange(8)}"], 8, r2=0.004)


def cavalete(x, z, giro, w, h, y0=0.55, pinta=None):
    """A studio easel with a small canvas on it, painted by `pinta(no)`."""
    antes = set(bpy.data.objects)
    for s in (-1, 1):
        tubo("cavalete", [(s * 0.38, 0.12, 0), (s * 0.07, -0.05, 1.75)], 0.026, MS["mad"], 6)
    tubo("cavalete", [(0, -0.6, 0), (0, -0.06, 1.7)], 0.026, MS["mad"], 6)
    caixa("cavalete", 0.8, 0.1, 0.04, (0, 0.12, y0 - 0.04), MS["mad"], bevel=0.008)
    caixa("telinha", w, 0.045, h, (0, 0.07, y0), MS["papel"], bevel=0.006, rx=-0.09)
    if pinta:
        pinta(lambda u, v: (u * w / 2, 0.1 - v * h * 0.09, y0 + v * h))
    from mathutils import Matrix
    o = juntos("cavalete_peq", antes)
    o.matrix_world = Matrix.Translation(P(x, z, 0)) @ Matrix.Rotation(giro, 4, "Z") @ o.matrix_world


def planta(x, z, k=1.0):
    cilindro("vaso", 0.2 * k, 0.34 * k, (x, z, 0), MS["barro"], 20, r2=0.26 * k, bevel=0.015)
    for i in range(11):
        a = i * 2.4
        L = rnd.uniform(0.7, 1.05) * k
        c, s = math.cos(a), math.sin(a)
        r0 = 0.35 + 0.3 * rnd.random()
        pts = [(0.03, 0.3), (0.3 * r0, 0.45 + 0.35 * L), (0.75 * r0, 0.45 + 0.75 * L), (1.15 * r0, 0.3 + 0.72 * L)]
        lar = [0.02, 0.12, 0.13, 0.01]
        vs = [(x + r * k * c - e * w * k * s, z + r * k * s + e * w * k * c, q * k) for (r, q), w in zip(pts, lar) for e in (-1, 1)]
        fs = [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(3)]
        malha("planta", vs, fs + [tuple(reversed(f)) for f in fs], MS["folha"] if i % 2 else MS["folha2"], liso=False)


def janela(x, y, w, h, z=ZP):
    """A tall window with its arch cut at 45°, the sky behind, the bars, a sill."""
    k = w * 0.26
    vao = [(-w / 2, 0), (w / 2, 0), (w / 2, h - k), (w / 2 - k, h), (-w / 2 + k, h), (-w / 2, h - k)]
    malha("vidraca", [(x + u, z + 0.03, y + v) for u, v in vao], [tuple(range(6))], MS["ceu"], liso=False)
    # the city out there: two rows of roofs and a cloud
    for q, (cor, alt) in enumerate((("casas2", 0.36), ("casas", 0.22))):
        u = -w / 2
        while u < w / 2 - 0.02:
            L = min(rnd.uniform(0.22, 0.42), w / 2 - u)
            t = h * alt * rnd.uniform(0.75, 1.25)
            bico = t + (L * 0.45 if rnd.random() < 0.5 else 0)
            zz = z + 0.034 + q * 0.004
            malha("vista", [(x + u, zz, y), (x + u + L, zz, y), (x + u + L, zz, y + t), (x + u + L / 2, zz, y + bico + 0.001), (x + u, zz, y + t)], [(0, 1, 2, 3, 4)], MS[cor], liso=False)
            u += L
    cx, cy = x + rnd.uniform(-0.3, 0.3) * w * 0.5, y + h * rnd.uniform(0.58, 0.72)
    for du, dv, k2 in ((-0.22, 0, 0.13), (0, 0.05, 0.19), (0.23, 0, 0.12)):
        malha("vista", [(cx + du + k2 * 1.4 * math.cos(t * math.pi / 8), z + 0.033 + 0.0004 * du, cy + dv + k2 * math.sin(t * math.pi / 8)) for t in range(16)], [tuple(range(16))], MS["nuv"], liso=False)
    a = Monte(0.012, 2)
    for (ax, ay), (bx, by) in zip(vao, vao[1:] + vao[:1]):
        L = math.hypot(bx - ax, by - ay)
        a.soma(L + 0.1, 0.16, 0.1, (x + (ax + bx) / 2, z + 0.08, y + (ay + by) / 2), (0, -math.atan2(by - ay, bx - ax), 0))
    for i in range(1, 3):
        a.soma(0.035, 0.06, h - (0 if i else k), (x - w / 2 + w * i / 3, z + 0.06, y + h / 2))
    for i in range(1, 4):
        a.soma(w, 0.06, 0.035, (x, z + 0.06, y + h * i / 4))
    a.objeto("moldura_janela", MS["ferro"])
    caixa("peitoril", w + 0.4, 0.34, 0.07, (x, z + 0.16, y - 0.11), MS["madc"], bevel=0.015)


def construir():
    MS.update(ms())
    m = MS
    em("chao")
    malha("piso", [(-8, 7, 0), (8, 7, 0), (8, ZP, 0), (-8, ZP, 0)], [(0, 1, 2, 3)], m["piso"], liso=False)
    # a drop cloth under the easel, creased, and the splashes
    nx, nz = 26, 16
    vs = [(TX - 2.7 + 5.4 * i / nx, 1.5 - 2.9 * j / nz, 0.012 + 0.012 * abs(math.sin(i * 1.3 + j * 0.8) * math.cos(j * 1.1 - i * 0.35)) * (0 if i in (0, nx) or j in (0, nz) else 1)) for j in range(nz + 1) for i in range(nx + 1)]
    malha("pano", vs, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)], m["pano"], liso=False)
    for i in range(20):
        respingo(TX + rnd.uniform(-2.4, 2.4), rnd.uniform(-0.6, 1.35), rnd.uniform(0.05, 0.17), f"c{rnd.randrange(8)}", 0.03)
    for i in range(14):
        respingo(rnd.uniform(-6.5, 6.5), rnd.uniform(-3.6, 4.4), rnd.uniform(0.03, 0.09), f"c{rnd.randrange(8)}")

    em("paredes")
    J = [(-5.3, 0.85, 1.9, 3.3), (5.3, 0.85, 1.9, 3.3)]
    J2 = [(-2.65, 1.0, 1.7, 3.1), (2.65, 1.0, 1.7, 3.1)]
    dentro = lambda x, y: any(abs(x - a) < c / 2 + 0.06 and b - 0.04 < y < b + d + 0.02 for a, b, c, d in J + J2)
    a, b, c = Monte(0.01, 1), Monte(0.01, 1), Monte(0.01, 1)
    for j in range(38):
        y = 0.075 + j * 0.14
        for i in range(-1, 41):
            x = -7.95 + i * 0.4 + (0.2 if j % 2 else 0)
            if dentro(x, y):
                continue
            q = rnd.random()  # here and there the paint has gone and the brick shows
            nu = math.sin(x * 1.1 + 2) * math.sin(y * 1.7 + x * 0.4) > 0.8 and q < 0.8
            (c if nu else b if q < 0.25 else a).soma(0.385, 0.08, 0.125, (x, ZP + rnd.uniform(-0.006, 0.008), y))
    a.objeto("tijolo", m["tij"], liso=False)
    b.objeto("tijolo2", m["tij2"], liso=False)
    c.objeto("tijolo3", m["tij3"], liso=False)
    malha("tras", [(-8, ZP - 0.01, 0), (8, ZP - 0.01, 0), (8, ZP - 0.01, 5.4), (-8, ZP - 0.01, 5.4)], [(0, 1, 2, 3)], m["rejunte"], liso=False)
    for x, y, w, h in J + J2:
        janela(x, y, w, h)
    for s in (-1, 1):
        x = s * 8
        malha("parede", [(x, 7, 0), (x, ZP, 0), (x, ZP, 5.4), (x, 7, 5.4)][:: (1 if s < 0 else -1)], [(0, 1, 2, 3)], m["azul"], liso=False)
        caixa("rodape", 0.06, 11.4, 0.2, (x - s * 0.03, 1.3, 0), m["navy"], bevel=0.01)
    caixa("rodape", 16, 0.08, 0.2, (0, ZP + 0.06, 0), m["navy"], bevel=0.01)
    # beams overhead, and lamps hanging from them
    for z in (-3.4, -0.4, 2.6):
        caixa("viga", 16, 0.26, 0.3, (0, z, 5.0), m["mad2"], bevel=0.02)
    malha("teto", [(-8, ZP, 5.4), (8, ZP, 5.4), (8, 7, 5.4), (-8, 7, 5.4)], [(0, 1, 2, 3)], m["navy"], liso=False)
    for x in (-5.2, 1.6, 5.2):
        tubo("lampada", [(x, -1.6, 5.4), (x, -1.6, 4.55)], 0.012, m["ferro"], 5)
        cilindro("lampada", 0.3, 0.2, (x, -1.6, 4.36), m["azul"] if x > 0 else m["verm"], 24, r2=0.07)
        esfera("lampada_luz", 0.09, (x, -1.6, 4.36), m["luz"], segs=12)

    em("palco")
    # the giant easel: two legs leaning, the mast behind, the tray with paint on it
    y1 = TY + TH
    for s in (-1, 1):
        tubo("cavalete", [(TX + s * (TW / 2 + 0.12), TZ - 0.17, 0), (TX + s * 0.42, TZ - 0.24, y1 + 0.75)], 0.07, m["mad"], 10)
    tubo("cavalete", [(TX, TZ - 1.5, 0), (TX, TZ - 0.36, y1 + 0.7)], 0.075, m["mad"], 10)
    caixa("cavalete", 1.2, 0.14, 0.16, (TX, TZ - 0.2, y1 + 0.55), m["mad"], bevel=0.02)
    caixa("cavalete", TW + 0.9, 0.34, 0.1, (TX, TZ + 0.12, TY - 0.13), m["madc"], bevel=0.02)
    caixa("cavalete", TW + 0.9, 0.04, 0.09, (TX, TZ + 0.28, TY - 0.06), m["mad"], bevel=0.012)
    caixa("cavalete", 0.5, 0.16, 0.12, (TX, TZ + 0.02, y1 + 0.02), m["mad"], bevel=0.02)
    # the canvas: its wrapped edge, its face apart for the page to draw on
    caixa("lona", TW + 0.09, 0.09, TH + 0.09, (TX, TZ - 0.055, TY - 0.045), m["papel"], bevel=0.015)
    marca("tela", (TX, TZ, TY), 0.0, w=TW, h=TH)
    for i, u in enumerate((-1.9, -1.72, -1.5, 1.45, 1.72, 1.9)):
        antes = set(bpy.data.objects)
        tubo("bisnaga", [(TX + u, TZ + 0.12, TY - 0.0), (TX + u + 0.12, TZ + 0.16, TY - 0.0)], 0.026, m[f"c{i}"], 8)
    # the stand: crates in four steps, each a pile of its own colour
    for fila in range(4):
        z = 0.75 - fila * 0.85
        h = 0.02 + fila * 0.42
        for i in range(5):
            x = 1.75 + i * 0.86
            if fila:
                a = Monte(0.012, 1)
                w, d = 0.84, 0.83
                n = max(2, round(h / 0.2))
                for q in range(n):
                    a.soma(w, 0.035, h / n - 0.025, (x, z + d / 2 - 0.02, h * (q + 0.5) / n))
                    if i == 0:
                        a.soma(0.035, d, h / n - 0.025, (x - w / 2 + 0.02, z, h * (q + 0.5) / n))
                for q in range(4):
                    a.soma(w, d / 4 - 0.018, 0.035, (x, z - d / 2 + d * (q + 0.5) / 4, h - 0.017))
                for e in (-1, 1):
                    a.soma(0.07, 0.045, h, (x + e * (w / 2 - 0.05), z + d / 2, h / 2))
                a.objeto("caixote", m[("madc", "mad", "madc", "azul", "madc", "verm", "mad")[(fila * 3 + i) % 7]], liso=False)
            marca("plateia", (x, z, h if fila else 0.0), -0.32, fila=fila)
    for i, (x, z, y, k) in enumerate(((1.2, 0.3, 0, 1.2), (1.28, -0.15, 0, 1.0), (1.12, -0.75, 0, 1.1), (6.1, 1.0, 0, 1.2), (6.35, 0.6, 0, 1.0))):
        lata(x, z, y, f"c{(i * 3 + 1) % 8}", k, 3 if i % 2 == 0 else 0)
    marca("artista", (TX - TW / 2 - 0.72, 0.15, 0), 0.0)

    em("coisas")
    planta(-7.2, -3.4, 1.35)
    planta(7.3, -3.5, 1.45)
    planta(-7.1, 1.9, 1.0)
    # the workbench on the left, under the window
    caixa("bancada", 2.3, 0.72, 0.07, (-5.45, -3.35, 0.86), m["madc"], bevel=0.02)
    for sx in (-1, 1):
        for sz in (-1, 1):
            caixa("bancada", 0.09, 0.09, 0.86, (-5.45 + sx * 1.05, -3.35 + sz * 0.27, 0), m["mad"], bevel=0.012)
    caixa("bancada", 2.1, 0.6, 0.05, (-5.45, -3.35, 0.25), m["mad"], bevel=0.01)
    for i in range(6):
        lata(-6.35 + i * 0.32, -3.45 + (i % 2) * 0.17, 0.93, f"c{i}", 0.85, 4 if i in (1, 4) else 0)
    for i in range(5):
        cilindro("rolo", 0.07, 0.7, (-6.3 + i * 0.17, -3.35, 0.38), m["papel"], 12, rx=math.pi / 2, base=False)
    lata(-4.9, -3.3, 0.3, "c6", 1.3)
    # the bust: head, neck and chest of plaster, a beret on it (its own joke, over the plinth)
    bx, bz = 6.7, -2.2
    caixa("pedestal", 0.62, 0.62, 1.05, (bx, bz, 0), m["gesso"], bevel=0.03)
    caixa("pedestal", 0.76, 0.76, 0.1, (bx, bz, 1.05), m["gesso"], bevel=0.02)
    esfera("busto", 0.3, (bx, bz, 1.32), m["gesso"], escala=(1.15, 0.75, 0.7), segs=24)
    cilindro("busto", 0.12, 0.3, (bx, bz, 1.42), m["gesso"], 20, r2=0.1)
    esfera("busto", 0.25, (bx, bz + 0.02, 1.88), m["gesso"], escala=(0.9, 1.1, 0.95), segs=28)
    esfera("busto", 0.045, (bx, bz + 0.26, 1.85), m["gesso"], escala=(0.8, 1.5, 1), segs=12)
    for s in (-1, 1):
        esfera("busto", 0.05, (bx + s * 0.09, bz + 0.215, 1.92), m["gesso"], escala=(1.1, 0.75, 0.5), segs=12)
        esfera("busto", 0.055, (bx + s * 0.23, bz, 1.87), m["gesso"], escala=(0.5, 1.2, 0.8), segs=12)
        tubo("busto", [(bx + s * 0.01, bz + 0.262, 1.785), (bx + s * 0.05, bz + 0.258, 1.8), (bx + s * 0.095, bz + 0.235, 1.785)], 0.016, m["mad2"], 6)
    esfera("busto_boina", 0.3, (bx + 0.03, bz - 0.01, 2.1), m["verm"], escala=(1.05, 0.38, 1.0), segs=24)
    tubo("busto_boina", [(bx + 0.03, bz, 2.2), (bx + 0.04, bz, 2.27)], 0.02, m["verm"], 6)

    def sol(no):
        for i in range(10):
            a = 2 * math.pi * i / 10
            tubo("tinta", [no(0.5 * math.cos(a) * 0.75, 0.6 + 0.22 * math.sin(a)), no(0.8 * math.cos(a) * 0.75, 0.6 + 0.34 * math.sin(a))], 0.012, m["c1"], 5)
        cilindro("tinta", 0.13, 0.012, (0, 0.105 - 0.05, no(0, 0.6)[2]), m["c2"], 20, rx=math.pi / 2 + 0.09, base=False)
        tubo("tinta", [no(-0.8 + 0.2 * i, 0.16 + 0.05 * math.sin(i * 1.6)) for i in range(9)], 0.02, m["c5"], 6)

    def gato(no):
        cara = [(-0.5, 0.45), (-0.52, 0.85), (-0.25, 0.68), (0.25, 0.68), (0.52, 0.85), (0.5, 0.45), (0.3, 0.2), (-0.3, 0.2), (-0.5, 0.45)]
        tubo("tinta", [no(*q) for q in cara], 0.014, m["navy"], 6)
        for s in (-1, 1):
            esfera("tinta", 0.022, no(s * 0.2, 0.5), m["c3"], segs=8)
            for d in (-0.05, 0.03):
                tubo("tinta", [no(s * 0.3, 0.36), no(s * 0.8, 0.36 + d)], 0.007, m["navy"], 4)
        tubo("tinta", [no(-0.12, 0.31), no(0, 0.36), no(0.12, 0.31)], 0.01, m["c7"], 5)

    cavalete(-4.55, -1.75, 0.5, 0.85, 1.05, pinta=sol)
    cavalete(5.9, -3.2, -0.35, 0.95, 0.9, pinta=gato)
    # canvases leaning on the walls, their faces to it or half painted
    for x, z, w, h, g, c in ((-7.55, 0.3, 1.2, 1.5, math.pi / 2, "c4"), (-7.4, 0.55, 0.9, 1.1, math.pi / 2, "papel"), (7.6, -0.9, 1.3, 1.6, -math.pi / 2, "c7"), (7.42, -0.6, 0.9, 1.0, -math.pi / 2, "papel"), (0.95, -4.05, 1.0, 1.3, 0, "papel")):
        caixa("telinha", w, 0.05, h, (x, z, 0.02), m[c], bevel=0.008, rot=g, rx=-0.12)
    # the sign on its board, high between the windows
    contorno_plano("placa", [(-1.05 + 0.12, 0), (1.05, 0), (1.05, 0.5), (0.93, 0.62), (-1.05, 0.62), (-1.05, 0.12)], 0.07, (3.97, ZP + 0.2, 4.2), m["azul"], rx=math.pi / 2)
    letra("letra", "ATELIÊ", 0.36, 0.06, (3.97, ZP + 0.24, 4.32), m["tapete2"], chanfro=0.01, fonte=FONTE)
    # paper planes of colour test strips pinned by the bench
    for i in range(8):
        malha("amostra", [(-3.92 + (i % 2) * 0.2, ZP + 0.07, 1.4 + (i // 2) * 0.3), (-3.76 + (i % 2) * 0.2, ZP + 0.07, 1.4 + (i // 2) * 0.3), (-3.76 + (i % 2) * 0.2, ZP + 0.07, 1.64 + (i // 2) * 0.3), (-3.92 + (i % 2) * 0.2, ZP + 0.07, 1.64 + (i // 2) * 0.3)], [(0, 1, 2, 3)], m[f"c{i}"], liso=False)

    em("soltos")
    # the exhibition's frame, for a picture of 1 × 0.75: gold mouldings run round it in one piece, mitred (bars set into
    # one another left black texels along their seams); its origin the picture's middle
    antes = set(bpy.data.objects)
    perfil = lambda ps: ([(sx * (0.5 + o), d, sz * (0.375 + o)) for o, d in ps for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(i * 4 + 4 + k, i * 4 + 4 + (k + 1) % 4, i * 4 + (k + 1) % 4, i * 4 + k) for i in range(len(ps) - 1) for k in range(4)])
    malha("quadrinho", *perfil([(0.03, 0.03), (0.042, 0.062), (0.075, 0.075), (0.1, 0.058), (0.125, 0.052), (0.14, 0.03), (0.14, -0.03), (0.0, -0.03)]), m["ouro"], liso=False)
    malha("quadrinho", *perfil([(0.0, 0.0), (0.0, 0.03), (0.03, 0.03)]), m["ouro2"], liso=False)
    for s in (-1, 1):
        tubo("quadrinho", [(s * 0.4, -0.02, 0.505), (s * 0.4, -0.02, 3.2)], 0.007, m["ferro"], 4)
    origem(juntos("moldura", antes), (0, 0, 0))
    # the brush that paints the canvas: long, its bristles' tip at the origin, the handle away from the picture
    antes = set(bpy.data.objects)
    cilindro("brocha", 0.012, 0.14, (0, 0, 0), m["pano"], 16, r2=0.055)
    cilindro("brocha", 0.055, 0.1, (0, 0, 0.14), m["prata"], 16, r2=0.045, bevel=0.006)
    tubo("brocha", [(0, 0, 0.22), (0, 0, 0.4)], 0.042, m["verm"], 12)
    cilindro("brocha", 0.042, 0.5, (0, 0, 0.4), m["verm"], 14, r2=0.02)
    esfera("brocha", 0.026, (0, 0, 0.91), m["ouro"], segs=12)
    origem(juntos("brocha", antes), (0, 0, 0))
    for i, o in enumerate(sorted(bpy.data.collections["soltos"].objects, key=lambda o: o.name)):
        o.location = P(-1.2 + i * 2.4, 14, 1.2)


def luzes():
    # the afternoon through the windows (the sun leaning across the floor), and a soft fill from the room's front
    luz("SUN", (-7, -12, 10), (0, 0, 0), 3.4, "#ffdfae", angle=math.radians(1.6))
    for x, y, w, h in ((-5.3, 0.85, 1.9, 3.3), (5.3, 0.85, 1.9, 3.3), (-2.65, 1.0, 1.7, 3.1), (2.65, 1.0, 1.7, 3.1)):
        painel((x, ZP + 0.3, y + h / 2), (x * 0.8, 3, 0.6), 95, "#d8e8ff", w, h)
    painel((-1, 7.5, 4.8), (0, -2, 1.4), 330, "#fff0da", 7, 3)
    painel((0, 1.0, 4.85), (0, 0.6, 0), 120, "#ffe9c8", 9, 4)
    for x in (-5.2, 1.6, 5.2):
        luz("POINT", (x, -1.6, 4.2), None, 45, "#ffd9a0", shadow_soft_size=0.25)
    painel((0, 17, 3), (0, 14, 1.2), 90, "#fff3dc", 5, 3)
