# The western duel's street at sunset: the saloon in the middle with the crowd on its balcony, the bank and the sheriff's
# beside it, the church and its bell closing one end, the desert and the low sun the other. The duel runs along x, in
# front of the saloon. The sky, the dust and what moves (the bell, the tumbleweed, the crow, the bottle, a shutter) are
# the page's (faroeste.js).
import math, os, random
from base import caixa, cilindro, esfera, tubo, malha, mat, em, marca, contorno_plano, P
import bpy
from pecas import Monte, letra, luz, painel, spot, juntos, origem

GRUPOS = {"chao": 2048, "predios": 4096, "rua": 4096, "longe": 1024, "soltos": 1024}
SOLTOS = ("soltos",)
CAMERAS = [("frente", (0, 9.5, 3.2), (0, -3, 3.0), 26), ("soltos", (0, 18.5, 1.9), (0, 14, 1.2), 24), ("larga", (0, 7.4, 1.55), (0, -1, 1.5), 36), ("leste", (-4.4, 1.7, 1.7), (4, -0.4, 1.2), 28), ("oeste", (4.4, 1.7, 1.7), (-5, -0.6, 1.4), 28), ("sacada", (0.4, 1.4, 3.0), (0, -3, 3.1), 26), ("cima", (-7, 8, 6.5), (0, -1.5, 1), 28)]
MUNDO = ((0.42, 0.34, 0.62), 0.55)
AR = (0.075, 0.045, 0.11)
EXPOR = {"chao": 1.45, "predios": 1.55, "rua": 1.55, "longe": 1.5, "soltos": 1.6}
PESO = [("tras", 0.1), ("telhado", 0.3), ("tabua", 1.0), ("placa", 1.5), ("letra", 1.3), ("torre", 0.6), ("carroca", 0.8), ("barril", 1.1)]
FONTE = os.path.expanduser("~/.local/share/muanlartins/podio/SG-Bold.ttf")
rnd = random.Random(8)
Z = -3.3  # the fronts


def ms():
    t = lambda n, c, **o: mat(n, c, "couro", escala=6, **o)
    return dict(
        terra=mat("terra", "#c9854f", "cal"), sulco=mat("sulco", "#a9683b", "cal"), pedra=mat("pedra", "#b98a68", "cal"),
        azul=t("azul", "#1c4fd0"), azul2=t("azul2", "#0f348f"), creme=t("creme", "#f3e4c4"), ouro=mat("ouro", "#ffc94d", "metal"),
        mad=t("mad", "#8a5530"), mad2=t("mad2", "#6a3d20"), madc=t("madc", "#b67a48"), verde=t("verde", "#2f7d74"), verde2=t("verde2", "#1d5650"),
        tijolo=t("tijolo", "#c8604a"), tijolo2=t("tijolo2", "#8f3d31"), telha=t("telha", "#5a3644"), ferro=mat("ferro", "#3a3f57", "metal"),
        janela=mat("janela", "#ff9a3c", "emissao", forca=1.25), lampiao=mat("lampiao", "#ffd98a", "emissao", forca=4.0), escuro=mat("escuro", "#2a1420", "liso"),
        cacto=mat("cacto", "#4b8a55", "couro", escala=9), mesa=mat("mesa", "#c4583c", "cal"), mesa2=mat("mesa2", "#8f3f45", "cal"), palha=mat("palha", "#d8b26a", "couro", escala=12),
        corvo=mat("corvo", "#1b1f3a", "liso"), bico=mat("bico", "#ffb03a", "liso"), vidro=mat("vidrog", "#2f7d5a", "metal"), branco=mat("branco", "#f7f1e2", "cal"))


def tabuas(nome, x0, x1, y0, y1, z, m, passo=0.2, buracos=(), tras=True):
    """A front of overlapping boards, each a little askew, with rectangular holes [(x0, x1, y0, y1)]."""
    a = Monte(0.012, 1)
    n = max(1, round((y1 - y0) / passo))
    h = (y1 - y0) / n
    for i in range(n):
        y = y0 + (i + 0.5) * h
        cortes = [(x0, x1)]
        for bx0, bx1, by0, by1 in buracos:
            if y + h / 2 > by0 + 0.01 and y - h / 2 < by1 - 0.01:
                cortes = [p for c0, c1 in cortes for p in ((c0, min(c1, bx0)), (max(c0, bx1), c1)) if p[1] - p[0] > 0.02]
        for c0, c1 in cortes:
            # long boards are two, joined somewhere along it
            j = rnd.uniform(0.35, 0.65) if c1 - c0 > 2.2 else None
            for p0, p1 in ([(c0, c0 + (c1 - c0) * j), (c0 + (c1 - c0) * j, c1)] if j else [(c0, c1)]):
                a.soma(p1 - p0 - 0.008, 0.06, h * 1.12, ((p0 + p1) / 2, z + rnd.uniform(-0.006, 0.006), y), (math.radians(7), rnd.uniform(-0.002, 0.002), 0))
    a.objeto(nome, m, liso=False)
    if tras:
        malha("tras", [(x0, z - 0.06, y0), (x1, z - 0.06, y0), (x1, z - 0.06, y1), (x0, z - 0.06, y1)], [(0, 1, 2, 3)], MS["escuro"], liso=False)


def moldura(x, y, w, h, z, m, vidro=True, cruz=True, esp=0.09):
    """A window: its frame, its lit panes and the bars across them."""
    a = Monte(0.015, 2)
    for s in (-1, 1):
        a.soma(esp, 0.13, h + esp * 2, (x + s * (w / 2 + esp / 2), z + 0.03, y + h / 2))
    a.soma(w + esp * 2.8, 0.17, esp, (x, z + 0.04, y + h + esp / 2)).soma(w + esp * 3.4, 0.2, esp, (x, z + 0.05, y - esp / 2))
    if cruz:
        a.soma(0.035, 0.05, h, (x, z, y + h / 2)).soma(w, 0.05, 0.035, (x, z, y + h * 0.55))
    a.objeto("moldura", m)
    if vidro:
        malha("vidraca", [(x - w / 2, z - 0.03, y), (x + w / 2, z - 0.03, y), (x + w / 2, z - 0.03, y + h), (x - w / 2, z - 0.03, y + h)], [(0, 1, 2, 3)], MS["janela"], liso=False)


def veneziana(x, y, w, h, z, m, abre=0.0):
    a = Monte(0.008, 1)
    for s in (-1, 1):
        a.soma(0.05, 0.045, h, (x + s * (w / 2 - 0.025), z, y + h / 2))
    for k in (0.03, h - 0.03):
        a.soma(w, 0.045, 0.06, (x, z, y + k))
    n = int(h / 0.085)
    for i in range(n):
        a.soma(w - 0.1, 0.05, 0.05, (x, z, y + 0.07 + (h - 0.14) * (i + 0.5) / n), (math.radians(35), 0, 0))
    return a.objeto("veneziana", m)


def poste(x, z, y0, y1, m, r=0.075):
    caixa("poste", r * 2, r * 2, y1 - y0, (x, z, y0), m, bevel=0.018)
    caixa("poste_pe", r * 3, r * 3, 0.14, (x, z, y0), m, bevel=0.02)
    caixa("poste_topo", r * 3, r * 3, 0.1, (x, z, y1 - 0.1), m, bevel=0.02)
    for s in (-1, 1):  # the corbels, cut at 45°
        contorno_plano("mao_francesa", [(0, 0), (s * 0.34, 0.34), (s * 0.34, 0.42), (0, 0.42)] if s > 0 else [(0, 0.42), (-0.34, 0.42), (-0.34, 0.34), (0, 0)], 0.06, (x, z + 0.03, y1 - 0.5), m, rx=math.pi / 2)


def cerca(x0, x1, y, z, m, m2, h=0.62):
    a = Monte(0.012, 2)
    a.soma(x1 - x0, 0.09, 0.07, ((x0 + x1) / 2, z, y + h)).soma(x1 - x0, 0.06, 0.06, ((x0 + x1) / 2, z, y + 0.1))
    a.objeto("corrimao", m)
    n = round((x1 - x0) / 0.2)
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        tubo("balaustre", [(x, z, y + 0.1), (x, z, y + 0.22), (x, z, y + 0.36), (x, z, y + h)], 0.024, m2, 6)


def barril(x, z, y, k=1.0, deita=False):
    r = [0.2, 0.245, 0.26, 0.245, 0.2]
    n = 18
    vs = [(x + ri * k * math.cos(2 * math.pi * i / n), z + ri * k * math.sin(2 * math.pi * i / n), y + 0.62 * k * j / 4) for j, ri in enumerate(r) for i in range(n)]
    fs = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(4) for i in range(n)]
    malha("barril", vs, [tuple(reversed(f)) for f in fs], MS["madc"], liso=True)
    cilindro("barril_tampa", 0.19 * k, 0.03, (x, z, y + 0.59 * k), MS["mad"], n)
    for h, ri in ((0.08, 0.222), (0.2, 0.248), (0.42, 0.248), (0.54, 0.222)):
        cilindro("aro", ri * k + 0.008, 0.035 * k, (x, z, y + h * k), MS["ferro"], 24)


def lampiao(x, z, y):
    tubo("lampiao_ferro", [(x, z, y + 0.42), (x, z, y + 0.3)], 0.012, MS["ferro"], 6)
    cilindro("lampiao_ferro", 0.075, 0.05, (x, z, y + 0.24), MS["ferro"], 12, r2=0.03)
    cilindro("lampiao_luz", 0.055, 0.17, (x, z, y + 0.07), MS["lampiao"], 12)
    cilindro("lampiao_ferro", 0.075, 0.05, (x, z, y + 0.02), MS["ferro"], 12)


def roda(x, z, y, r, m, giro=0.0, rx=0.0):
    pts = [(x + r * math.cos(a) * math.cos(giro), z + r * math.cos(a) * math.sin(giro) + rx * r * math.sin(a), y + r * math.sin(a)) for a in [2 * math.pi * i / 28 for i in range(29)]]
    tubo("carroca_roda", pts, 0.045, m, 8)
    for i in range(5):
        a = math.pi * i / 5
        d = (r * math.cos(a) * math.cos(giro), r * math.cos(a) * math.sin(giro) + rx * r * math.sin(a), r * math.sin(a))
        tubo("carroca_raio", [(x - d[0], z - d[1], y - d[2]), (x + d[0], z + d[1], y + d[2])], 0.022, m, 6)
    esfera("carroca_cubo", 0.08, (x, z, y), MS["ferro"])


def cacto(x, z, k=1.0):
    tubo("cacto", [(x, z, -0.05), (x, z, 0.9 * k), (x, z, 1.5 * k), (x, z, 1.62 * k)], 0.15 * k, MS["cacto"], 12)
    esfera("cacto", 0.15 * k, (x, z, 1.62 * k), MS["cacto"])
    for s, y in ((-1, 0.62), (1, 0.85)):
        d = s * k * 0.707  # across the view from the street
        tubo("cacto", [(x, z, y * k), (x + 0.32 * d, z + 0.32 * d, y * k), (x + 0.4 * d, z + 0.4 * d, (y + 0.1) * k), (x + 0.4 * d, z + 0.4 * d, (y + 0.5) * k)], 0.095 * k, MS["cacto"], 10)
        esfera("cacto", 0.095 * k, (x + 0.4 * d, z + 0.4 * d, (y + 0.5) * k), MS["cacto"])


def fachada(x0, x1, y0, y1, cor, trim, nome, z=Z, degraus=(0.42, 0.26), letra_h=0.42, cor_letra="ouro", fundo="azul2"):
    """The false front over the roof: stepped at 45°, its board with the name."""
    w, xm = x1 - x0, (x0 + x1) / 2
    a, b = degraus
    c = 0.3
    out = [(x0, y0), (x1, y0), (x1, y1 - c - a), (x1 - 0.0, y1 - c), (x1 - w * 0.16, y1 - c), (x1 - w * 0.16 - c, y1), (x0 + w * 0.16 + c, y1), (x0 + w * 0.16, y1 - c), (x0, y1 - c)]
    contorno_plano("tabua_front", [(x - xm, y - y0) for x, y in out], 0.12, (xm, z + 0.02, y0), cor, rx=math.pi / 2)
    m = Monte(0.02, 2)
    seg = [out[3], out[4], out[5], out[6], out[7], out[8]]
    for (ax, ay), (bx, by) in zip(seg, seg[1:]):
        L = math.hypot(bx - ax, by - ay)
        m.soma(L + 0.1, 0.24, 0.12, ((ax + bx) / 2, z + 0.03, (ay + by) / 2 + 0.03), (0, -math.atan2(by - ay, bx - ax), 0))
    m.objeto("cornija", trim)
    pw, ph = w * 0.66, letra_h * 1.75
    py = y1 - c - ph * 0.62
    k = 0.12
    contorno_plano("placa", [(-pw / 2 + k, -ph / 2), (pw / 2, -ph / 2), (pw / 2, ph / 2 - k), (pw / 2 - k, ph / 2), (-pw / 2, ph / 2), (-pw / 2, -ph / 2 + k)], 0.07, (xm, z + 0.1, py), MS[fundo], rx=math.pi / 2)
    letra("letra", nome, letra_h, 0.07, (xm, z + 0.13, py - letra_h / 2), MS[cor_letra], chanfro=0.012, fonte=FONTE)


MS = {}


def construir():
    MS.update(ms())
    m = MS
    em("chao")
    # the dirt: a fine sheet with two ruts and small rises
    nx, nz = 90, 60
    alt = lambda x, z: 0.018 * math.sin(x * 1.7 + z * 0.9) * math.cos(z * 1.3 - x * 0.4) - sum(0.05 * math.exp(-((z - c - 0.12 * math.sin(x * 0.5)) / 0.13) ** 2) for c in (1.75, 3.1)) + 0.012 * math.sin(x * 6.1) * math.sin(z * 5.3)
    vs = [(-17 + 34 * i / nx, 8 - 14.5 * j / nz, alt(-17 + 34 * i / nx, 8 - 14.5 * j / nz)) for j in range(nz + 1) for i in range(nx + 1)]
    malha("terra", vs, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)], m["terra"])

    em("predios")
    # --- the saloon
    X = 3.35
    portas = (-0.62, 0.62, 0.28, 2.0)
    jan = [(-2.7, -1.5, 0.95, 1.95), (1.5, 2.7, 0.95, 1.95)]
    tabuas("tabua_saloon", -X, X, 0.28, 2.6, Z, m["azul"], buracos=[portas, *jan])
    tabuas("tabua_saloon2", -X, X, 2.6, 4.75, Z, m["azul"], buracos=[(-0.45, 0.45, 2.7, 4.3), (-2.55, -1.55, 3.05, 4.25), (1.55, 2.55, 3.05, 4.25)])
    for a, b, c, d in jan:
        moldura((a + b) / 2, c, b - a, d - c, Z, m["creme"])
    for x in (-2.05, 2.05):
        moldura(x, 3.05, 1.0, 1.2, Z, m["creme"])
        for s in (-1, 1):
            veneziana(x + s * 0.88, 3.02, 0.5, 1.26, Z + 0.06, m["azul2"])
    moldura(0, 2.7, 0.9, 1.6, Z, m["creme"])
    malha("vidraca", [(-0.62, Z - 0.5, 0.28), (0.62, Z - 0.5, 0.28), (0.62, Z - 0.5, 2.0), (-0.62, Z - 0.5, 2.0)], [(0, 1, 2, 3)], m["janela"], liso=False)
    a = Monte(0.02, 2)
    for s in (-1, 1):
        a.soma(0.12, 0.2, 1.85, (s * 0.68, Z + 0.04, 1.2))
    a.soma(1.6, 0.24, 0.14, (0, Z + 0.05, 2.1))
    a.objeto("moldura", m["creme"])
    for s in (-1, 1):
        o = veneziana(s * 0.31, 0.72, 0.58, 0.86, Z + 0.08, m["mad"])
    fachada(-X, X, 4.75, 6.5, m["azul"], m["creme"], "SALOON", letra_h=0.62)
    # the porch and the balcony over it
    F = -1.75
    a = Monte(0.012, 1)
    for i in range(round((X * 2 + 7.6) / 0.24)):
        a.soma(0.23, F - Z, 0.08, (-X - 3.8 + 0.12 + i * 0.24, (F + Z) / 2, 0.24 + rnd.uniform(-0.006, 0.006)))
    a.objeto("tabua_varanda", m["madc"], liso=False)
    caixa("varanda_frente", X * 2 + 7.6, 0.07, 0.24, (0, F, 0), m["mad2"], bevel=0.01)
    a = Monte(0.012, 1)
    for i in range(round(X * 2 / 0.24)):
        a.soma(0.23, F - Z + 0.1, 0.08, (-X + 0.12 + i * 0.24, (F + Z) / 2 + 0.05, 2.56))
    a.objeto("tabua_sacada", m["madc"], liso=False)
    caixa("sacada_frente", X * 2 + 0.1, 0.09, 0.2, (0, F + 0.06, 2.42), m["creme"], bevel=0.02)
    for x in (-X + 0.08, -1.15, 1.15, X - 0.08):
        poste(x, F - 0.08, 0.28, 2.44, m["creme"])
        caixa("poste_sacada", 0.13, 0.13, 0.84, (x, F, 2.6), m["creme"], bevel=0.015)
    for p, q in ((-X + 0.15, -1.22), (-1.08, 1.08), (1.22, X - 0.15)):
        cerca(p, q, 2.6, F, m["creme"], m["creme"])
    for x in (-1.15, 1.15):
        lampiao(x, F + 0.16, 1.62)
    for i in range(9):
        marca("sacada", (-2.95 + i * 0.7375, F - 0.42, 2.6), 0.0)
    for i in range(8):
        marca("sacada", (-2.58 + i * 0.7375, F - 0.95, 2.6), 0.0, fila=1)
    for x in (-6.4, -5.6, -4.8, 4.8, 5.6, 6.4, -0.75, 0.05, 0.8):
        marca("varanda", (x, F - 0.5, 0.28), 0.0)
    # --- the bank, brick and cream
    bx0, bx1 = -7.2, -3.55
    a = Monte(0.012, 1)
    n = 0
    for j in range(24):
        y = 0.34 + j * 0.15
        for i in range(-1, 11):
            x = bx0 + 0.18 + i * 0.36 + (0.18 if j % 2 else 0)
            if x < bx0 + 0.1 or x > bx1 - 0.1 or (y < 2.35 and abs(x + 6.35) < 0.62) or (0.95 < y < 2.25 and abs(x + 4.55) < 0.66):
                continue
            a.soma(0.345, 0.09, 0.135, (x, Z + rnd.uniform(-0.008, 0.012), y))
    a.objeto("tabua_banco", m["tijolo"], liso=False)
    malha("tras", [(bx0, Z - 0.02, 0.2), (bx1, Z - 0.02, 0.2), (bx1, Z - 0.02, 4), (bx0, Z - 0.02, 4)], [(0, 1, 2, 3)], m["tijolo2"], liso=False)
    moldura(-4.55, 1.0, 1.15, 1.2, Z + 0.02, m["creme"])
    moldura(-6.35, 0.28, 1.0, 2.0, Z + 0.02, m["creme"], cruz=False)
    a = Monte(0.015, 2)
    a.soma(0.98, 0.08, 1.98, (-6.35, Z + 0.02, 1.27))
    for y in (0.75, 1.7):
        a.soma(0.7, 0.12, 0.66, (-6.35, Z + 0.02, y))
    a.objeto("porta", m["mad2"])
    esfera("macaneta", 0.045, (-5.98, Z + 0.12, 1.2), m["ouro"])
    fachada(bx0, bx1, 3.85, 5.3, m["creme"], m["tijolo2"], "BANCO", letra_h=0.4, fundo="tijolo2")
    # --- the sheriff's, bare wood
    sx0, sx1 = 3.55, 7.2
    tabuas("tabua_xerife", sx0, sx1, 0.28, 3.9, Z, m["madc"], buracos=[(5.85, 6.85, 0.28, 2.3), (4.0, 5.2, 1.0, 2.15)])
    moldura(4.6, 1.0, 1.2, 1.15, Z, m["mad2"], cruz=False)
    for i in range(6):  # the cell's bars
        tubo("grade", [(4.1 + i * 0.2, Z + 0.02, 1.0), (4.1 + i * 0.2, Z + 0.02, 2.15)], 0.022, m["ferro"], 8)
    moldura(6.35, 0.28, 1.0, 2.0, Z, m["mad2"], cruz=False)
    a = Monte(0.012, 1)
    for i in range(5):
        a.soma(0.19, 0.06, 1.96, (5.95 + i * 0.2, Z + 0.03, 1.27))
    a.soma(0.95, 0.09, 0.12, (6.35, Z + 0.05, 0.75)).soma(0.95, 0.09, 0.12, (6.35, Z + 0.05, 1.75))
    a.objeto("porta", m["mad"])
    fachada(sx0, sx1, 3.9, 5.35, m["madc"], m["mad2"], "XERIFE", letra_h=0.38, fundo="mad2")
    est = lambda r: [(r * (1 if i % 2 == 0 else 0.42) * math.sin(math.pi * i / 5), r * (1 if i % 2 == 0 else 0.42) * math.cos(math.pi * i / 5)) for i in range(10)][::-1]
    contorno_plano("placa_estrela", est(0.34), 0.07, (5.38, Z + 0.1, 3.5), m["ouro"], rx=math.pi / 2)
    for x0, x1, cor in ((bx0, bx1, "tijolo2"), (sx0, sx1, "mad")):  # their own porch roofs, shingled
        a = Monte(0.01, 1)
        for j in range(4):
            for i in range(round((x1 - x0) / 0.3)):
                a.soma(0.29, 0.44, 0.04, (x0 + 0.15 + i * 0.3, Z + 0.22 + j * 0.36, 2.98 - j * 0.115), (math.radians(17), 0, rnd.uniform(-0.03, 0.03)))
        a.objeto("telhado", m["telha"], liso=False)
        for x in (x0 + 0.12, x1 - 0.12):
            poste(x, F - 0.08, 0.28, 2.56, m["mad"] if cor == "mad" else m["creme"])
    # the sides of the row, and the roofs' backs
    for x0, x1, h, c in ((-X, X, 5.6, "azul2"), (bx0, bx1, 4.6, "tijolo2"), (sx0, sx1, 4.6, "mad2")):
        caixa("tras_predio", x1 - x0 - 0.04, 2.6, h, ((x0 + x1) / 2, Z - 1.4, 0), m[c])

    em("rua")
    # the general store and a stable further along each way, a little forward
    tabuas("tabua_armazem", -12.2, -8.2, 0, 3.6, Z + 0.3, m["verde"], buracos=[(-11.6, -10.2, 0.8, 2.0), (-9.7, -8.7, 0, 2.2)])
    moldura(-10.9, 0.8, 1.4, 1.2, Z + 0.3, m["creme"])
    moldura(-9.2, 0.0, 1.0, 2.2, Z + 0.3, m["creme"], cruz=False)
    fachada(-12.2, -8.2, 3.6, 4.9, m["verde"], m["creme"], "ARMAZÉM", z=Z + 0.3, letra_h=0.36, fundo="verde2")
    caixa("tras_predio", 3.96, 2.6, 4.2, (-10.2, Z - 1.1, 0), m["verde2"])
    tabuas("tabua_estabulo", 8.4, 12.6, 0, 3.3, Z + 0.2, m["tijolo"], passo=0.24, buracos=[(9.4, 11.6, 0, 2.5)])
    contorno_plano("tabua_empena", [(-2.1, 0), (2.1, 0), (1.2, 1.2), (-1.2, 1.2)], 0.1, (10.5, Z + 0.24, 3.3), m["tijolo"], rx=math.pi / 2)
    a = Monte(0.02, 2)
    for s in (-1, 1):
        a.soma(0.14, 0.16, 2.6, (10.5 + s * 1.16, Z + 0.24, 1.3)).soma(1.6, 0.18, 0.14, (10.5 + s * 1.66, Z + 0.28, 3.95), (0, s * math.radians(53), 0))
        a.soma(1.05, 0.08, 0.12, (10.5 + s * 0.55, Z + 0.24, 1.2), (0, s * math.radians(58), 0)).soma(1.08, 0.1, 0.1, (10.5 + s * 0.55, Z + 0.24, 2.3)).soma(1.08, 0.1, 0.1, (10.5 + s * 0.55, Z + 0.24, 0.12))
    a.soma(2.6, 0.2, 0.14, (10.5, Z + 0.28, 4.52)).soma(2.6, 0.18, 0.14, (10.5, Z + 0.24, 2.56))
    a.objeto("moldura", m["creme"])
    caixa("tras_predio", 4.16, 2.6, 3.9, (10.5, Z - 1.25, 0), m["tijolo2"])
    # the church closing the west end, its tower with the bell
    cx, cz = -15.2, 0.6
    a = Monte(0.012, 1)
    for i in range(16):
        a.soma(0.06, 3.6, 0.23, (cx + 1.2, cz, 0.12 + i * 0.21), (0, math.radians(7), 0))
    for i in range(12):
        for s in (-1, 1):
            a.soma(1.5, 0.06, 0.23, (cx + 0.5, cz + s * 0.75, 3.4 + i * 0.21), (math.radians(-7 * s), 0, 0))
        a.soma(0.06, 1.5, 0.23, (cx + 1.25, cz, 3.4 + i * 0.21), (0, math.radians(7), 0))
    a.objeto("torre", m["branco"], liso=False)
    a = Monte(0.02, 2)
    for u in (-1, 1):
        for s in (-1, 1):
            a.soma(0.18, 0.18, 1.3, (cx + 0.5 + u * 0.68, cz + s * 0.68, 6.5))
    a.soma(1.8, 1.8, 0.16, (cx + 0.5, cz, 5.88)).soma(1.8, 1.8, 0.16, (cx + 0.5, cz, 7.2)).soma(0.1, 1.5, 0.1, (cx + 0.5, cz, 7.05))
    a.soma(0.12, 0.12, 0.9, (cx + 0.5, cz, 9.0)).soma(0.12, 0.6, 0.12, (cx + 0.5, cz, 9.1))
    a.objeto("moldura", m["azul2"])
    cilindro("telhado_torre", 1.2, 1.5, (cx + 0.5, cz, 7.28), m["telha"], 4, r2=0.02, rot=math.pi / 4)
    for x, z, w, h, y in ((cx + 1.26, cz, 1.1, 2.0, 0),):
        malha("porta_igreja", [(x + 0.03, z + w / 2, y), (x + 0.03, z - w / 2, y), (x + 0.03, z - w / 2, y + h), (x + 0.03, z, y + h + 0.5), (x + 0.03, z + w / 2, y + h)], [(0, 1, 2, 3, 4)], m["mad2"], liso=False)
    marca("sino", (cx + 0.5, cz, 6.98), 0.0)
    # the street's things
    for x, z, k in ((-3.75, -1.35, 1), (-4.25, -1.3, 0.9), (3.75, -1.3, 1), (7.6, -1.6, 1), (7.95, -1.15, 0.85)):
        barril(x, z, 0, k)
    barril(-3.98, -1.33, 0.6, 0.8)
    for x, z, y, k, g in ((-7.7, -1.5, 0, 0.62, 0.2), (-7.75, -1.55, 0.62, 0.45, -0.15), (4.3, -1.25, 0, 0.5, 0.3)):
        a = Monte(0.012, 2)
        a.soma(k, k, k, (x, z, y + k / 2), (0, 0, g))
        a.objeto("caixote", m["madc"])
        a = Monte(0.008, 1)
        for s in (-1, 1):
            a.soma(k * 1.04, k * 1.04, k * 0.12, (x, z, y + k / 2 + s * k * 0.45), (0, 0, g))
        a.objeto("caixote_ripa", m["mad"])
    for s in (-1, 1):  # hitching rails and a trough
        for i in (0, 1):
            tubo("palanque", [(s * (4.9 + i * 1.5), -1.05, 0), (s * (4.9 + i * 1.5), -1.05, 0.72)], 0.05, m["mad"], 8)
        tubo("palanque", [(s * 4.7, -1.05, 0.62), (s * 6.6, -1.05, 0.62)], 0.042, m["madc"], 8)
    caixa("cocho", 1.3, 0.5, 0.42, (-5.6, -0.72, 0), m["mad"], bevel=0.03)
    caixa("cocho_agua", 1.16, 0.36, 0.02, (-5.6, -0.72, 0.4), m["azul"])
    # a wagon at the east end
    gx, gz = 9.6, -1.2
    caixa("carroca", 2.0, 0.95, 0.08, (gx, gz, 0.62), m["madc"], bevel=0.01)
    for s in (-1, 1):
        caixa("carroca", 2.0, 0.06, 0.4, (gx, gz + s * 0.46, 0.68), m["mad"], bevel=0.01)
        for dx, r in ((-0.62, 0.42), (0.66, 0.5)):
            roda(gx + dx, gz + s * 0.6, r + 0.02, r, m["mad2"])
    for i in range(5):
        esfera("palha", 0.3, (gx - 0.7 + i * 0.34, gz + rnd.uniform(-0.1, 0.1), 1.0 + rnd.uniform(0, 0.12)), m["palha"], escala=(1, 1.2, 0.7))
    a = Monte(0.02, 2)
    for i in range(70):
        k = rnd.uniform(0.03, 0.11)
        x, z = rnd.uniform(-13, 13), rnd.choice([rnd.uniform(-1.6, -0.9), rnd.uniform(1.4, 6)])
        a.soma(k * 1.3, k, k * 0.7, (x, z, k * 0.2), (rnd.uniform(0, 1), rnd.uniform(0, 1), rnd.uniform(0, 3)))
    a.objeto("pedrinha", m["pedra"])

    em("longe")
    malha("terra_longe", [(16.9, 60, -0.02), (120, 60, -0.02), (120, -70, -0.02), (16.9, -70, -0.02)], [(0, 1, 2, 3)], m["terra"], liso=False)
    malha("terra_longe", [(-120, -6.4, -0.03), (17, -6.4, -0.03), (17, -70, -0.03), (-120, -70, -0.03)], [(0, 1, 2, 3)], m["terra"], liso=False)
    malha("terra_longe", [(-120, 60, -0.03), (-16.9, 60, -0.03), (-16.9, -6.4, -0.03), (-120, -6.4, -0.03)], [(0, 1, 2, 3)], m["terra"], liso=False)

    malha("terra_longe", [(-16.95, 60, -0.03), (16.95, 60, -0.03), (16.95, 7.0, -0.09), (-16.95, 7.0, -0.09)], [(0, 1, 2, 3)], m["terra"], liso=False)

    def mesa_(x, z, r, h, k=1.0):
        n = 14
        jeito = [rnd.uniform(0.82, 1.15) for _ in range(n)]
        aneis = [(1.75, 0), (1.3, 0.28), (1.05, 0.36), (1.0, 0.72), (0.94, 0.75), (0.92, 1.0)]
        vs = [(x + r * f * j * math.cos(2 * math.pi * i / n), z + r * f * j * k * math.sin(2 * math.pi * i / n), h * y) for f, y in aneis for i, j in enumerate(jeito)]
        fs = [tuple(reversed((a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i))) for a in range(len(aneis) - 1) for i in range(n)]
        malha("mesa", vs, fs + [tuple(reversed(range((len(aneis) - 1) * n, len(aneis) * n)))], m["mesa"], liso=False)

    for x, z, r, h, k in ((62, -26, 7, 15, 1), (82, -8, 5, 19, 1), (70, 16, 9, 11, 1.3), (48, -44, 9, 13, 1), (-30, -40, 8, 14, 1), (-62, -22, 9, 17, 1), (-52, 20, 8, 12, 1), (6, -58, 10, 15, 1.2), (30, -60, 6, 18, 1)):
        mesa_(x, z, r, h, k)
    for x, z, k in ((19, -4.2, 1.5), (23, 3.5, 1.2), (28, -9, 1.7), (21.5, -8, 1.0), (34, 1, 1.5), (-19, 5.5, 1.4), (17.5, 4.6, 1.1)):
        cacto(x, z, k)

    em("soltos")
    # the tumbleweed: a ball of dry twigs
    antes = set(bpy.data.objects)
    for i in range(26):
        u = [rnd.gauss(0, 1) for _ in range(3)]
        v = [rnd.gauss(0, 1) for _ in range(3)]
        nu = math.sqrt(sum(q * q for q in u))
        u = [q / nu for q in u]
        d = sum(a * b for a, b in zip(u, v))
        v = [b - d * a for a, b in zip(u, v)]
        nv = math.sqrt(sum(q * q for q in v))
        v = [q / nv for q in v]
        r = rnd.uniform(0.2, 0.3)
        ar = rnd.uniform(2.5, 5)
        tubo("rolinho", [tuple(r * (1 + 0.12 * math.sin(3 * t)) * (math.cos(t) * a + math.sin(t) * b) for a, b in zip(u, v)) for t in [ar * q / 9 for q in range(10)]], 0.009, m["palha"], 5)
    origem(juntos("rolinho", antes), (0, 0, 0))
    antes = set(bpy.data.objects)
    prof = [(0.05, 0.0), (0.16, -0.04), (0.2, -0.2), (0.24, -0.42), (0.34, -0.58), (0.36, -0.62), (0.31, -0.62), (0.2, -0.42)]
    n = 24
    vs = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), y) for r, y in prof for i in range(n)]
    malha("sinao", vs, [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(len(prof) - 1) for i in range(n)], m["ouro"])
    esfera("badalo", 0.08, (0, 0, -0.62), m["ferro"])
    origem(juntos("sinao", antes), (0, 0, 0))
    # the crow: a body and two wings, hinged at the shoulders
    antes = set(bpy.data.objects)
    esfera("ave", 0.12, (0, 0, 0), m["corvo"], escala=(0.8, 1.6, 0.8))
    esfera("ave", 0.085, (0, 0.2, 0.07), m["corvo"])
    cilindro("ave", 0.035, 0.12, (0, 0.27, 0.06), m["bico"], 8, r2=0.004, rx=math.pi / 2)
    contorno_plano("ave", [(-0.05, 0), (0.05, 0), (0.1, 0.22), (-0.1, 0.22)], 0.02, (0, -0.14, 0.0), m["corvo"], rot=math.pi)
    origem(juntos("ave", antes), (0, 0, 0))
    for s, nome in ((-1, "asa_e"), (1, "asa_d")):
        antes = set(bpy.data.objects)
        pts = [(0, -0.1), (s * 0.3, -0.16), (s * 0.52, -0.04), (s * 0.46, 0.06), (s * 0.22, 0.12), (0, 0.1)]
        contorno_plano(nome + "x", pts if s > 0 else pts[::-1], 0.018, (0, 0, 0), m["corvo"])
        origem(juntos(nome, antes), (0, 0, 0))
    antes = set(bpy.data.objects)
    cilindro("garrafinha", 0.06, 0.2, (0, 0, 0), m["vidro"], 16, bevel=0.012)
    cilindro("garrafinha", 0.058, 0.06, (0, 0, 0.2), m["vidro"], 16, r2=0.022)
    cilindro("garrafinha", 0.022, 0.09, (0, 0, 0.26), m["vidro"], 12)
    cilindro("garrafinha", 0.062, 0.09, (0, 0, 0.06), m["creme"], 16)
    origem(juntos("garrafinha", antes), (0, 0, 0))
    # each lit on its own, off the street (their origins stay the pivots; the page places them)
    for i, o in enumerate(sorted(bpy.data.collections["soltos"].objects, key=lambda o: o.name)):
        o.location = P(-6 + i * 2.4, 14, 1.2)


def luzes():
    # the sun, low in the east and a little to the front, long shadows along the row; the sky's violet comes from the world
    luz("SUN", (30, 14, 13), (0, -1, 1), 6.2, "#ffb067", angle=0.03)
    painel((0, 11, 7), (0, -2, 1.5), 620, "#ffc99a", 18, 5)
    painel((0, 2, 9), (0, -2, 0), 260, "#8f8cff", 20, 6)
    for x in (-1.15, 1.15):
        luz("POINT", (x, -1.45, 1.7), None, 34, "#ffb95c", shadow_soft_size=0.1)
    spot((0, -3.9, 1.8), (0, -0.5, 0), 160, "#ffb040", 80, 0.7, 0.1)
    luz("POINT", (0, -2.7, 2.3), None, 22, "#ffb95c", shadow_soft_size=0.2)
