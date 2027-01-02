# STOP's newsroom at night: four rows of desks going up to the back wall, a typewriter, a green lamp and papers on each,
# everyone sitting at theirs (the chair's top, the typewriter's carriage and its sheet are loose: the page moves them); over them a split-flap board (the letter: the page's), the wall clock (its hands: the
# page's), tall windows on the city, shelves of bound volumes at the sides and a mezzanine for who only watches.
import math, os, random
from base import caixa, cilindro, esfera, malha, mat, em, marca, contorno_plano, P
import bpy
from pecas import Monte, letra, luz, painel, spot, juntos, origem, cano as tubo

GRUPOS = {"chao": 2048, "mesas": 4096, "coisas": 4096, "fundo": 4096, "longe": 1024, "podio": 1024, "pecas": 2048}
SOLTOS = ("podio", "pecas")
CAMERAS = [("podio", (1.2, 24.5, 1.9), (0, 20, 0.5), 32), ("geral", (0, 11.4, 4.1), (0, -2, 2.05), 34), ("perto", (1.4, 3.2, 1.9), (-0.3, 0.3, 0.85), 30), ("lado", (-3.4, -0.3, 1.5), (-0.3, 0.2, 0.7), 30), ("costas", (0.9, -2.6, 2.3), (-0.3, 0.4, 0.75), 30), ("quadro", (0, 3, 4.6), (0, -7, 4.2), 34), ("esq", (1, 3, 3), (-7, -4, 2.6), 26), ("cima", (5, 9, 8), (0, -3, 1), 28)]
MUNDO = ((0.14, 0.2, 0.5), 0.35)
AR = (0.05, 0.04, 0.10)
EXPOR = {"chao": 1.7, "mesas": 1.75, "coisas": 1.8, "fundo": 1.75, "longe": 1.9, "podio": 1.7, "pecas": 1.9}
PESO = [("piso", 0.5), ("parede", 0.5), ("letra", 1.5), ("maquina", 1.3), ("papel", 1.0), ("livro", 0.8)]
FONTE = os.path.expanduser("~/.local/share/muanlartins/podio/SG-Bold.ttf")
rnd = random.Random(10)
MS = {}
ZF = -7.6  # the back wall
CADEIRA = 0.5  # the seat's middle, behind the desk's


def ms():
    t = lambda n, c, **o: mat(n, c, "couro", escala=6, **o)
    return dict(
        piso=t("piso", "#7a4a2c", cor2="#8f5a36"), degrau=t("degrau", "#5d3722"), mesa=t("mesa", "#a4683a", cor2="#b97a48"), mesa2=t("mesa2", "#7c4a29"), couro=mat("couro", "#1f6b4f", "couro", escala=12),
        maq=mat("maquina", "#1d2647", "liso"), maq2=mat("maquina2", "#b3262f", "liso"), maq3=mat("maquina3", "#1f7a6a", "liso"), cromo=mat("cromo", "#cfd6e6", "metal"), tecla=mat("tecla", "#f6efdc", "liso"),
        papel=mat("papel", "#fbf6e6", "cal"), papel2=mat("papel2", "#efe3c2", "cal"), tinta=mat("tinta", "#2a2d44", "liso"), latao=mat("latao", "#d9a441", "metal"), verde=mat("verde", "#1fa36b", "emissao", forca=1.6), lampada=mat("lampada", "#ffe2a0", "emissao", forca=7),
        parede=mat("parede", "#c9a777", "cal"), lambri=t("lambri", "#6b3f25"), lambri2=t("lambri2", "#854f2e"), cortina=mat("cortina", "#8e2430", "tecido"), preto=mat("preto", "#14172b", "liso"), creme=mat("creme", "#f3ead4", "liso"),
        caneca=mat("caneca", "#f4f5f7", "liso"), cafe=mat("cafe", "#3b2116", "liso"), azul=mat("azul", "#1f49c9", "liso"), verm=mat("verm", "#d8343c", "liso"), ouro=mat("ouro", "#ffc42e", "liso"),
        noite=mat("noite", "#0c1a52", "emissao", forca=0.55), predio=mat("predio", "#16245f", "emissao", forca=0.5), janela=mat("janela", "#ffd98a", "emissao", forca=1.9), lua=mat("lua", "#fff3d0", "emissao", forca=2.2),
        **{f"l{i}": mat(f"livro{i}", c, "couro", escala=10) for i, c in enumerate(("#8e2430", "#1f4a8a", "#2f6b46", "#b5813a", "#5a3470", "#33384f"))})


ROLO = (-0.02, 0.2)  # the carriage's roller: how far from the desk's middle (towards us), how high over its top


def maquina(x, z, y, m):
    """A low portable seen from its back (the room faces us): body, ribbon spools, its keys on the far side. No carriage:
    that's a loose piece (`carro`), so the page can step it along."""
    caixa("maquina", 0.44, 0.2, 0.15, (x, z + 0.03, y + 0.012), m, bevel=0.04)
    caixa("maquina", 0.44, 0.24, 0.07, (x, z - 0.17, y + 0.012), m, bevel=0.03)
    for s in (-1, 1):
        cilindro("maquina", 0.058, 0.022, (x + s * 0.13, z - 0.06, y + 0.155), MS["cromo"], 20, bevel=0.006)
        cilindro("maquina", 0.02, 0.014, (x + s * 0.13, z - 0.06, y + 0.177), MS["preto"], 12)
        for d in (-0.2, 0.08):
            cilindro("maquina", 0.022, 0.014, (x + s * 0.18, z + d, y), MS["preto"], 10)
    # the maker's plate and the vents on its back
    caixa("latao", 0.15, 0.008, 0.034, (x, z + 0.132, y + 0.085), MS["latao"], bevel=0.003)
    v = Monte(0.0, 1)
    for k in range(9):
        v.soma(0.02, 0.006, 0.008, (x - 0.12 + k * 0.03, z + 0.131, y + 0.055))
    v.objeto("maquina", MS["preto"])
    # the rail the carriage runs on
    caixa("maquina", 0.5, 0.05, 0.014, (x, z + ROLO[0], y + 0.157), MS["cromo"], bevel=0.004)
    k = Monte(0.007, 1)
    for f in range(4):
        for i in range(9 - (f == 3) * 4):
            k.soma(0.032, 0.03, 0.016, (x - 0.172 + (f == 3) * 0.086 + i * 0.043 + (f % 2) * 0.012, z - 0.115 - f * 0.043, y + 0.118 - f * 0.012))
    k.objeto("tecla", MS["tecla"])


def carro(x, z, y, n):
    """The carriage, its middle at the origin: roller, knobs, the lever at the typist's left (our right)."""
    em("pecas")
    antes = set(bpy.data.objects)
    z, y = z + ROLO[0], y + ROLO[1]
    caixa("maquina", 0.4, 0.07, 0.022, (x, z, y - 0.03), MS["cromo"], bevel=0.006)
    tubo("maquina", [(x - 0.21, z, y), (x + 0.21, z, y)], 0.03, MS["preto"], 18)
    for s in (-1, 1):
        caixa("maquina", 0.018, 0.085, 0.06, (x + s * 0.2, z, y - 0.032), MS["cromo"], bevel=0.005)
        cilindro("maquina", 0.032, 0.03, (x + s * 0.235, z, y), MS["preto"], 18, rz=math.pi / 2, base=False, bevel=0.006)
    tubo("maquina", [(x - 0.17, z + 0.012, y + 0.036), (x + 0.17, z + 0.012, y + 0.036)], 0.006, MS["cromo"], 6)
    tubo("maquina", [(x + 0.21, z - 0.03, y + 0.02), (x + 0.245, z - 0.07, y + 0.045), (x + 0.26, z - 0.12, y + 0.06)], 0.009, MS["cromo"], 8)
    esfera("maquina", 0.015, (x + 0.26, z - 0.12, y + 0.06), MS["cromo"], segs=10)
    origem(juntos(f"carro{n}", antes), (x, z, y))


def folha(x, z, y):
    """The sheet in it, one unit tall from the roller up (the page stretches it as the lines go), bent away from the typist."""
    em("pecas")
    antes = set(bpy.data.objects)
    z, y = z + ROLO[0] + 0.022, y + ROLO[1]
    for s, m in ((1, MS["papel2"]), (-1, MS["papel"])):
        vs = [(x + u * 0.135, z + 0.06 * (q / 5) ** 1.5 + s * 0.002, y + 0.17 * q / 5) for q in range(6) for u in (-1, 1)]
        fs = [(2 * q, 2 * q + 1, 2 * q + 3, 2 * q + 2) for q in range(5)]
        malha("papel", vs, fs if s > 0 else [tuple(reversed(f)) for f in fs], m, liso=False)
    origem(juntos("folha", antes), (x, z, y))


def cadeira(x, z, y):
    """A typist's chair: what goes up and down with who sits on it (the seat's top at the origin), drawn at 0.46."""
    em("pecas")
    antes = set(bpy.data.objects)
    h = y + 0.46
    caixa("mesa", 0.46, 0.42, 0.05, (x, z, h - 0.1), MS["mesa2"], bevel=0.02)
    caixa("couro", 0.44, 0.4, 0.06, (x, z, h - 0.06), MS["couro"], bevel=0.028)
    cilindro("latao", 0.03, 0.32, (x, z, h - 0.41), MS["latao"], 16)
    for s in (-1, 1):
        tubo("latao", [(x + s * 0.13, z - 0.18, h - 0.06), (x + s * 0.14, z - 0.26, h + 0.02), (x + s * 0.13, z - 0.25, h + 0.3)], 0.014, MS["latao"], 8)
    n = 8
    vs = [(x + 0.23 * math.sin(a) * 1.0, z - 0.3 + 0.1 * (1 - math.cos(a)) + d, h + 0.16 + q) for d in (0, 0.035) for q in (0, 0.2) for a in [(-0.5 + k / n) * 2.0 for k in range(n + 1)]]
    W = n + 1
    fs = []
    for k in range(n):
        a, b, c, d = k, k + W, k + 2 * W, k + 3 * W
        fs += [(a, b, b + 1, a + 1), (c, c + 1, d + 1, d), (b, d, d + 1, b + 1), (a, a + 1, c + 1, c)]
    fs += [(0, 2 * W, 3 * W, W), (n, W + n, 3 * W + n, 2 * W + n)]
    malha("couro", vs, fs, MS["couro"], liso=False)
    origem(juntos("cadeira", antes), (x, z, h))


def abajur(x, z, y):
    cilindro("latao", 0.085, 0.025, (x, z, y), MS["latao"], 20, bevel=0.008)
    tubo("latao", [(x, z, y + 0.02), (x, z, y + 0.3)], 0.012, MS["latao"], 8)
    n = 12
    vs = [(x - 0.17 + 0.34 * s, z + 0.1 * math.cos(a), y + 0.27 + 0.1 * math.sin(a)) for s in (0, 1) for a in [math.pi * i / n for i in range(n + 1)]]
    W = n + 1
    f = [(i, i + 1, W + i + 1, W + i) for i in range(n)]
    malha("verde", vs, f + [tuple(reversed(q)) for q in f] + [tuple(range(W)), tuple(range(2 * W - 1, W - 1, -1))], MS["verde"], liso=False)
    tubo("lampada", [(x - 0.13, z, y + 0.285), (x + 0.13, z, y + 0.285)], 0.022, MS["lampada"], 8)


def mesa(x, z, y, i):
    """A desk for one, its front closed, and the foot of its chair: whoever's at it sits behind."""
    em("mesas")
    w, d, h = 1.5, 0.62, 0.74
    caixa("mesa", w, 0.05, h - 0.05, (x, z + d / 2 - 0.05, y), MS["mesa2"])
    for s in (-1, 0, 1):  # panels on the front
        caixa("mesa", w / 3 - 0.09, 0.03, h - 0.22, (x + s * w / 3, z + d / 2 - 0.02, y + 0.09), MS["mesa"], bevel=0.012)
    for s in (-1, 1):
        caixa("mesa", 0.05, d - 0.04, h - 0.05, (x + s * (w / 2 - 0.025), z, y), MS["mesa2"])
    caixa("mesa", w + 0.08, d + 0.08, 0.055, (x, z, y + h - 0.055), MS["mesa"], bevel=0.015)
    em("coisas")
    t = y + h
    maquina(x, z, t, MS[("maq", "maq3", "maq2")[i % 3]])
    lado = -1 if i % 2 else 1
    abajur(x + lado * 0.56, z + 0.08, t)
    zc = z - CADEIRA
    for k in range(5):
        a = k * 2 * math.pi / 5 + 0.3
        tubo("latao", [(x, zc, y + 0.1), (x + 0.25 * math.cos(a), zc + 0.25 * math.sin(a), y + 0.055)], 0.018, MS["cromo"], 8)
        esfera("maquina", 0.03, (x + 0.25 * math.cos(a), zc + 0.25 * math.sin(a), y + 0.03), MS["preto"], segs=10)
    cilindro("latao", 0.036, 0.16, (x, zc, y + 0.08), MS["latao"], 16)
    if i in (2, 7):  # the loose ones, lit where they stand: a carriage for each side the lamp is on
        carro(x, z, t, i % 2)
        if i == 2:
            folha(x, z, t)
            cadeira(x, zc, y)
        em("coisas")
    o = -lado * 0.53
    q = Monte(0.0, 1)
    for k in range(rnd.randint(4, 9)):
        q.soma(0.22, 0.28, 0.011, (x + o + rnd.uniform(-0.02, 0.02), z + 0.0 + rnd.uniform(-0.02, 0.02), t + 0.006 + k * 0.012), (0, 0, rnd.uniform(-0.25, 0.25)))
    q.objeto("papel", MS["papel"])
    if i % 3 == 0:
        cilindro("caneca", 0.045, 0.09, (x + o * 0.62, z + 0.18, t), MS[("caneca", "azul", "verm")[i % 9 // 3]], 16, bevel=0.008)
        cilindro("cafe", 0.038, 0.004, (x + o * 0.62, z + 0.18, t + 0.088), MS["cafe"], 16)
    elif i % 3 == 1:
        cilindro("caneca", 0.04, 0.1, (x + o * 0.62, z + 0.18, t), MS["ouro"], 12)
        for k in range(4):
            a = k * 1.6
            tubo("lapis", [(x + o * 0.62 + 0.015 * math.cos(a), z + 0.18 + 0.015 * math.sin(a), t + 0.03), (x + o * 0.62 + 0.04 * math.cos(a), z + 0.18 + 0.04 * math.sin(a), t + 0.19)], 0.007, MS[("verm", "azul", "ouro", "creme")[k]], 6)
    marca("mesa", (x, z - CADEIRA, y), 0.0, i=i, tampo=round(t, 3), mz=round(z, 3))


def janela(x, w=1.9, y0=2.2, h=3.2):
    """A tall window on the night: blocks with lit windows, curtains at its sides."""
    em("longe")
    malha("noite", [(x - w / 2, ZF - 0.3, y0), (x + w / 2, ZF - 0.3, y0), (x + w / 2, ZF - 0.3, y0 + h), (x - w / 2, ZF - 0.3, y0 + h)], [(0, 1, 2, 3)], MS["noite"], liso=False)
    u = x - w / 2
    acesas = Monte(0.0, 1)
    while u < x + w / 2 - 0.1:
        bw = min(rnd.uniform(0.3, 0.55), x + w / 2 - u)
        bh = rnd.uniform(0.7, 2.1)
        caixa("predio", bw - 0.03, 0.05, bh, (u + bw / 2, ZF - 0.24, y0), MS["predio"])
        for r in range(int(bh / 0.2)):
            for k in range(int(bw / 0.12)):
                if rnd.random() < 0.5:
                    acesas.soma(0.055, 0.012, 0.09, (u + 0.08 + k * 0.12, ZF - 0.21, y0 + 0.105 + r * 0.2))
        u += bw
    acesas.objeto("janelinha", MS["janela"])
    if x < 0:
        cilindro("lua", 0.24, 0.02, (x + 0.4, ZF - 0.22, y0 + h - 0.55), MS["lua"], 32, rx=math.pi / 2, base=False)
    em("fundo")
    for s in (-1, 0, 1):
        caixa("caixilho", 0.07, 0.12, h, (x + s * (w / 2), ZF + 0.02, y0), MS["creme"], bevel=0.01)
    for k in range(5):
        caixa("caixilho", w, 0.1, 0.06, (x, ZF + 0.02, y0 + h * k / 4 - 0.03), MS["creme"], bevel=0.01)
    caixa("peitoril", w + 0.4, 0.3, 0.09, (x, ZF + 0.1, y0 - 0.1), MS["lambri2"], bevel=0.02)
    for s in (-1, 1):  # curtains, gathered
        n = 22
        vs = []
        for j in range(7):
            q = j / 6
            larg = 0.5 - 0.22 * math.sin(math.pi * min(1, q * 1.15)) if q < 0.87 else 0.5
            for i in range(n + 1):
                f = i / n
                vs.append((x + s * (w / 2 + 0.28 - larg * f + 0.1), ZF + 0.17 + 0.045 * math.sin(f * 22), y0 - 0.35 + (h + 0.5) * q))
        W = n + 1
        fs = [(j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i) for j in range(6) for i in range(n)]
        malha("cortina", vs, fs if s < 0 else [tuple(reversed(f)) for f in fs], MS["cortina"])
    tubo("latao", [(x - w / 2 - 0.5, ZF + 0.18, y0 + h + 0.17), (x + w / 2 + 0.5, ZF + 0.18, y0 + h + 0.17)], 0.03, MS["latao"], 10)


def estante(x, z, lado, w=3.4, h=3.3):
    """Shelves of bound years along a side wall (`lado` -1 left, 1 right), the books of a colour in one mesh."""
    p = lambda u, v, y: (x - lado * v, z + lado * u, y)  # u along it, v out of the wall
    fundo = Monte(0.0, 1)
    fundo.soma(0.06, w, h, p(0, -0.17, h / 2))
    fundo.objeto("lambri", MS["lambri"])
    a = Monte(0.012, 1)
    for s in (-1, 1):
        a.soma(0.4, 0.08, h, p(s * w / 2, 0, h / 2))
    a.soma(0.46, w + 0.2, 0.1, p(0, 0.01, h + 0.05))
    livros = [Monte(0.0, 1) for _ in range(6)]
    filetes = Monte(0.0, 1)
    for k in range(6):
        y = 0.08 + k * (h - 0.12) / 6
        a.soma(0.38, w, 0.05, p(0, 0, y + 0.025))
        u = -w / 2 + 0.07
        while u < w / 2 - 0.12:
            lw = rnd.uniform(0.06, 0.12)
            if rnd.random() < 0.06:
                u += 0.14
                continue
            lh = rnd.uniform(0.33, 0.43)
            livros[(k * 2 + int((u + 2) * 2.3)) % 6].soma(0.26, lw - 0.006, lh, p(u + lw / 2, 0.03, y + 0.05 + lh / 2))
            for q in (0.22, 0.74):
                filetes.soma(0.004, lw - 0.004, 0.02, p(u + lw / 2, 0.163, y + 0.05 + lh * q))
            u += lw
    a.objeto("lambri", MS["lambri2"])
    for c, b in enumerate(livros):
        b.objeto("livro", MS[f"l{c}"])
    filetes.objeto("livro_f", MS["ouro"])


def podio():
    """Today's edition, bundled and tied: three piles of newspapers to stand on, at z = 20."""
    Z, m = 20, MS
    em("podio")
    antes = set(bpy.data.objects)
    for i, (x, h) in enumerate(((0, 0.95), (-1.3, 0.62), (1.3, 0.4))):
        y = 0.0
        claro, escuro = Monte(0.004, 1), Monte(0.004, 1)
        while y < h - 0.01:  # bundle over bundle, each of many folded papers
            alto = min(rnd.uniform(0.15, 0.2), h - y)
            if h - y - alto < 0.1:
                alto = h - y
            g, dx, dz = rnd.uniform(-0.05, 0.05), rnd.uniform(-0.025, 0.025), rnd.uniform(-0.025, 0.025)
            n = max(3, int(alto / 0.02))
            for k in range(n):
                (claro if k % 3 else escuro).soma(1.16 + rnd.uniform(-0.02, 0.02), 0.94 + rnd.uniform(-0.02, 0.02), alto / n - 0.002, (x + dx, Z + dz, y + (k + 0.5) * alto / n), (0, 0, g + rnd.uniform(-0.01, 0.01)))
            for q in (-0.3, 0.3):  # the string
                tubo("corda", [(x + q + dx, Z + 0.49 + dz, y), (x + q + dx, Z + 0.49 + dz, y + alto)], 0.012, m["verm"], 6)
            y += alto
        claro.objeto("papel", m["papel"])
        escuro.objeto("papel", m["papel2"])
        # the front page on top of each pile's face, its place in ink
        cilindro("placa", min(0.26, h * 0.4), 0.04, (x, Z + 0.52, h * 0.5), m[("ouro", "creme", "latao")[i]], 32, bevel=0.008, rx=math.pi / 2, base=False)
        a = min(0.3, h * 0.46)
        letra("letra", str(i + 1), a, 0.03, (x, Z + 0.545, h * 0.5 - a * 0.36), m["tinta"], chanfro=0.006, fonte=FONTE)
        marca("degrau", (x, 0, h), 0.0, lugar=i)
    origem(juntos("podio_redacao", antes), (0, Z, 0))


def construir():
    MS.update(ms())
    m = MS
    em("chao")
    n = 46
    for i in range(n):  # floorboards
        x = -9.2 + 18.4 * (i + 0.5) / n
        caixa("piso", 18.4 / n - 0.012, 16, 0.05, (x, 0.3, -0.05), m["piso"])
    # the rows' platforms: each higher than the one before
    FILAS = [(0.55, 0.0), (-1.25, 0.5), (-3.05, 1.0), (-4.85, 1.5)]
    for k, (z, y) in enumerate(FILAS):
        if y:
            frente = z + 0.62
            caixa("degrau", 12.6, frente - ZF, 0.5, (0, (frente + ZF) / 2, y - 0.5), m["degrau"])
            caixa("piso", 12.6, 1.8, 0.03, (0, frente - 0.9, y - 0.028), m["piso"])
            caixa("latao", 12.6, 0.04, 0.035, (0, frente + 0.005, y - 0.03), m["latao"], bevel=0.01)
    i = 0
    for k, (z, y) in enumerate(FILAS):
        for c in range(5):
            x = (c - 2) * 1.76 + (-0.44 if k % 2 == 0 else 0.44)  # each row half a desk off the one before: the faces in the gaps
            mesa(x, z, y, i)
            i += 1

    em("fundo")
    # the wall, in pieces round the windows
    JX = (-5.4, 5.4)
    for x0, x1 in ((-9.5, JX[0] - 0.95), (JX[0] + 0.95, JX[1] - 0.95), (JX[1] + 0.95, 9.5)):
        caixa("parede", x1 - x0, 0.1, 7.4, ((x0 + x1) / 2, ZF - 0.05, 0), m["parede"])
    for x in JX:
        caixa("parede", 1.9, 0.1, 2.2, (x, ZF - 0.05, 0), m["parede"])
        caixa("parede", 1.9, 0.1, 2.0, (x, ZF - 0.05, 5.4), m["parede"])
        janela(x)
    em("fundo")
    for s in (-1, 1):
        caixa("parede", 0.1, 17, 7.4, (s * 9.3, 0.5, 0), m["parede"])
        for k, z in enumerate((-5.4, -1.7, 2.0)):
            estante(s * 9.0, z, s)
    for i in range(38):  # panelling along the back
        x = -9.2 + i * 0.5
        caixa("lambri", 0.47, 0.05, 2.0, (x, ZF + 0.03, 0), m["lambri2"] if i % 2 else m["lambri"], bevel=0.012)
    caixa("lambri", 18.6, 0.12, 0.1, (0, ZF + 0.06, 2.0), m["lambri2"], bevel=0.02)
    # the board where the letter turns up: its frame; the flap is the page's
    bx, by, bw, bh = -0.95, 3.0, 2.1, 2.3
    caixa("moldura", bw + 0.3, 0.16, bh + 0.3, (bx, ZF + 0.1, by - 0.15), m["preto"], bevel=0.05)
    for a, b, w2, h2 in ((0, -0.1, bw + 0.34, 0.1), (0, bh, bw + 0.34, 0.1), (-bw / 2 - 0.1, -0.1, 0.1, bh + 0.2), (bw / 2 + 0.1, -0.1, 0.1, bh + 0.2)):
        caixa("latao", w2, 0.2, h2, (bx + a, ZF + 0.12, by + b), m["latao"], bevel=0.02)
    for k in range(12):  # bulbs round it
        t = k / 12
        per = 2 * (bw + bh)
        q = t * per
        px, py = (q - bw / 2, bh + 0.05) if q < bw else (bw / 2 + 0.1, bh - (q - bw)) if q < bw + bh else (bw / 2 - (q - bw - bh), -0.05) if q < 2 * bw + bh else (-bw / 2 - 0.1, q - 2 * bw - bh)
        esfera("lampada", 0.055, (bx + px, ZF + 0.26, by + py), m["lampada"], segs=10)
    marca("letra", (bx, ZF + 0.2, by), 0.0, w=bw, h=bh)
    # the clock
    cx, cy, cr = 1.75, 4.15, 0.95
    cilindro("latao", cr + 0.12, 0.16, (cx, ZF + 0.08, cy), m["latao"], 48, bevel=0.03, rx=math.pi / 2, base=False)
    cilindro("mostrador", cr, 0.03, (cx, ZF + 0.17, cy), m["creme"], 48, rx=math.pi / 2, base=False)
    for k in range(60):
        a = 2 * math.pi * k / 60
        g = k % 5 == 0
        r0 = cr * (0.78 if g else 0.88)
        tubo("ponto", [(cx + r0 * math.sin(a), ZF + 0.19, cy + r0 * math.cos(a)), (cx + cr * 0.94 * math.sin(a), ZF + 0.19, cy + cr * 0.94 * math.cos(a))], 0.018 if g else 0.007, m["preto"], 6)
    marca("relogio", (cx, ZF + 0.21, cy), 0.0, r=cr)
    # the paper's name, in brass
    letra("letra", "GAZETA DA TORCIDA", 0.42, 0.07, (0.35, ZF + 0.08, 6.02), m["ouro"], chanfro=0.012, fonte=FONTE)  # TODO(Luan): rascunho
    # the mezzanines for who only watches, over the shelves
    for s in (-1, 1):
        caixa("mezanino", 1.9, 9.2, 0.16, (s * 8.3, -1.6, 3.42), m["lambri2"], bevel=0.02)
        for k in range(24):
            z = -6.1 + k * 0.392
            tubo("latao", [(s * 7.4, z, 3.58), (s * 7.4, z, 3.95)], 0.014, m["latao"], 6)
        tubo("latao", [(s * 7.4, -6.2, 3.96), (s * 7.4, 3.0, 3.96)], 0.035, m["latao"], 10)
        for k in range(8):
            marca("plateia", (s * 7.95, 2.4 - k * 1.05, 3.58), 0.0, fila=0)
    # hanging lamps
    for x in (-4.2, 0.0, 4.2):
        for z in (-2.2, 2.2):
            tubo("fio", [(x, z, 7.4), (x, z, 6.3)], 0.012, m["preto"], 5)
            cilindro("pendente", 0.34, 0.2, (x, z, 6.1), m["verde"], 28, r2=0.08)
            esfera("lampada", 0.1, (x, z, 6.1), m["lampada"], segs=12)
    em("chao")
    f = Monte(0.0, 1)
    for _ in range(36):  # sheets that fell
        f.soma(0.2, 0.27, 0.006, (rnd.uniform(-7, 7), rnd.uniform(1.6, 6), 0.006), (0, 0, rnd.uniform(0, 3.1)))
    f.objeto("papel", m["papel"])
    for _ in range(14):
        esfera("bolinha", rnd.uniform(0.05, 0.08), (rnd.uniform(-7, 7), rnd.uniform(1.6, 5.5), 0.05), m["papel"], segs=7)
    marca("frente", (0, 2.6, 0))
    podio()


def luzes():
    painel((-2, 25, 4), (0, 20, 0.5), 200, "#ffe7c4", 4, 4)
    painel((2, 16, 5), (0, 20, 0.5), 90, "#b9ccff", 4, 3)
    painel((0, 9, 7), (0, -2, 1), 420, "#ffe7c4", 9, 3)
    for x in (-4.2, 0.0, 4.2):
        for z in (-2.2, 2.2):
            spot((x, z, 6.0), (x, z - 0.3, 0), 330, "#ffd9a0", 105, 0.8, 0.2)
    spot((0.3, 1.5, 6.6), (0.3, ZF, 4.1), 420, "#fff0d0", 62, 0.7, 0.2)
    for s in (-1, 1):
        painel((s * 5.4, ZF + 0.9, 3.8), (s * 3.4, 0, 1), 45, "#8fb0ff", 1.8, 3)
        spot((s * 5, 2, 6.6), (s * 8.9, -1.5, 2.8), 260, "#ffdcae", 80, 0.8, 0.2)
