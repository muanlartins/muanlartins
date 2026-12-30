# The quiz's studio: the audience's bleachers under the big screen, and in front of them four platforms on posts over a
# pool of foam cubes, each with a trapdoor of two leaves: whoever stands on a wrong answer goes down into the foam.
import math, os, random
from base import P, caixa, cilindro, esfera, tubo, malha, mat, em, marca, contorno_plano
import base, bpy
from pecas import Monte, letra, luz, painel, spot, trelica, juntos, origem

GRUPOS = {"palco": 4096, "fundo": 4096, "soltos": 2048}
SOLTOS = ("soltos",)
CAMERAS = [("larga", (0, 10.4, 3.7), (0, -1.2, 2.2), 31), ("perto", (-1.2, 4.6, 2.2), (-2.4, -0.6, 1.3), 35), ("lado", (6.5, 5.5, 2.6), (-1, -1.5, 1.4), 30), ("cima", (0, 5, 8), (0, -1.5, 0), 26)]
MUNDO = ((0.05, 0.09, 0.30), 0.12)
AR = (0.028, 0.045, 0.125)
EXPOR = {"palco": 1.5, "fundo": 1.7, "soltos": 1.45}
PESO = [("piso", 0.7), ("parede", 0.45), ("teto", 0.05), ("espuma", 1.0), ("degrau", 0.7), ("frente", 0.9), ("aleta", 0.35), ("trelica", 0.25), ("tanque", 0.4), ("letra", 0.8)]
FONTE = os.path.expanduser("~/.local/share/muanlartins/podio/SG-Bold.ttf")  # brand/fonts/SpaceGrotesk.ttf at 700
NAVY, KLEIN, CLARO, PAPEL, OURO = "#0b1a4d", "#0b3bc4", "#85a7ff", "#eef1fb", "#ffc94d"
XS = (-3.96, -1.32, 1.32, 3.96)
ALTO, LARG, FUNDO = 1.25, 2.34, 1.72
rnd = random.Random(7)


def ms():
    return dict(
        navy=mat("navy", NAVY, "metal"), navy2=mat("navy2", "#132a78", "metal"), klein=mat("klein", KLEIN, "couro", escala=5), klein2=mat("klein2", "#2a5cf0", "liso"),
        papel=mat("papel", PAPEL, "cal"), ouro=mat("ouro", OURO, "metal"), aco=mat("aco", "#5a6796", "metal"), preto=mat("preto", "#080f2c", "liso"),
        piso=mat("piso", "#16318f", "tabuas", cor2="#1b3aa6", comprido=1.2, largura=1.2, desloca=0.0, junta="#5f86ff"),
        led=mat("led", "#cfe0ff", "emissao", forca=5.0), ledk=mat("ledk", "#4f7dff", "emissao", forca=4.0), ledo=mat("ledo", "#ffd98a", "emissao", forca=5.0),
        carpete=mat("carpete", "#1a2f86", "tecido"), estofado=mat("estofado", "#f3f5fd", "tecido"))


def plataforma(x, m):
    """One platform: its frame, posts and apron, and the trapdoor's two leaves apart, hinged at the sides."""
    antes = set(bpy.data.objects)
    y, w, d = ALTO, LARG, FUNDO
    for s in (-1, 1):
        caixa("viga", 0.1, d, 0.2, (x + s * (w / 2 - 0.05), 0, y - 0.2), m["papel"], bevel=0.02)
        caixa("viga", w - 0.2, 0.1, 0.2, (x, s * (d / 2 - 0.05), y - 0.2), m["papel"], bevel=0.02)
        for t in (-1, 1):
            px, pz = x + s * (w / 2 - 0.09), t * (d / 2 - 0.09)
            cilindro("poste", 0.06, 3.2, (px, pz, y - 3.25), m["aco"], 20)
            cilindro("anel", 0.085, 0.07, (px, pz, y - 0.3), m["ouro"], 20, bevel=0.015)
            cilindro("anel", 0.085, 0.05, (px, pz, 0.12), m["ouro"], 20, bevel=0.012)
    # the apron the answer's plate hangs on, cut at 45°
    k = 0.12
    a, b = w / 2 - 0.12, 0.5
    fora = [(-a + k, 0), (a, 0), (a, b - k), (a - k, b), (-a, b), (-a, k)]
    placa = contorno_plano("avental", fora, 0.05, (x, d / 2 + 0.05, y - 0.62), m["navy"], rx=math.pi / 2)
    corpo = juntos("plataforma", antes)
    origem(corpo, (x, 0, y))
    folhas = []
    for s in (-1, 1):
        antes = set(bpy.data.objects)
        L = w / 2 - 0.105
        caixa("folha", L - 0.006, d - 0.21, 0.05, (x + s * (L / 2 + 0.003), 0, y - 0.05), m["klein2"], bevel=0.008)
        # its lattice: strips at 45°, clipped to the leaf by staying short
        caixa("filete", L - 0.14, 0.03, 0.012, (x + s * L / 2, 0, y - 0.004), m["papel"], bevel=0.004)
        caixa("filete", 0.03, d - 0.42, 0.012, (x + s * L / 2, 0, y - 0.004), m["papel"], bevel=0.004)
        caixa("reforco", L - 0.1, 0.06, 0.05, (x + s * L / 2, 0.45, y - 0.1), m["aco"], bevel=0.01)
        caixa("reforco", L - 0.1, 0.06, 0.05, (x + s * L / 2, -0.45, y - 0.1), m["aco"], bevel=0.01)
        f = juntos("folha_e" if s < 0 else "folha_d", antes)
        origem(f, (x + s * L, 0, y - 0.03))
        folhas.append(f)
    return corpo, folhas


def construir():
    m = ms()
    # ------------------------------------------------ the floor round the pool, and the pool
    em("palco")
    PX, PZ = 5.75, 1.42
    for nome, w, d, x, z in (("piso_f", 20, 5.0, 0, PZ + 2.5), ("piso_t", 20, 5.6, 0, -PZ - 2.8), ("piso_e", 10 - PX, PZ * 2, -(PX + (10 - PX) / 2), 0), ("piso_d", 10 - PX, PZ * 2, PX + (10 - PX) / 2, 0)):
        malha(nome, [(x - w / 2, z + d / 2, 0), (x + w / 2, z + d / 2, 0), (x + w / 2, z - d / 2, 0), (x - w / 2, z - d / 2, 0)], [(0, 1, 2, 3)], m["piso"], liso=False)
    # the pool's rim: a padded kerb with a line of light
    for s in (-1, 1):
        caixa("borda", PX * 2 + 0.5, 0.26, 0.2, (0, s * (PZ + 0.05), 0), m["papel"], bevel=0.06, segs=4)
        caixa("borda", 0.26, PZ * 2 + 0.1, 0.2, (s * (PX + 0.12), 0, 0), m["papel"], bevel=0.06, segs=4)
    caixa("luz_borda", PX * 2 + 0.3, 0.02, 0.035, (0, PZ + 0.185, 0.05), m["ledk"])
    for z in (-PZ, PZ):
        malha("tanque", [(-PX, z, 0.1), (PX, z, 0.1), (PX, z, -0.9), (-PX, z, -0.9)], [(0, 1, 2, 3) if z < 0 else (3, 2, 1, 0)], m["klein"], liso=False)
    for x in (-PX, PX):
        malha("tanque", [(x, -PZ, 0.1), (x, PZ, 0.1), (x, PZ, -0.9), (x, -PZ, -0.9)], [(0, 1, 2, 3) if x > 0 else (3, 2, 1, 0)], m["klein"], liso=False)
    cores = [mat("espuma_a", "#2f62f5", "tecido"), mat("espuma_b", "#e9eefc", "tecido"), mat("espuma_c", "#8fb0ff", "tecido"), mat("espuma_d", "#ffcf5c", "tecido")]
    montes = [Monte(0.035, 2) for _ in cores]
    for camada, n in ((-0.16, 420), (0.0, 480)):
        i = 0
        cols, lins = 40, 11
        for a in range(cols):
            for b in range(lins):
                x = -PX + (a + 0.5 + rnd.uniform(-0.35, 0.35)) * PX * 2 / cols
                z = -PZ + (b + 0.5 + rnd.uniform(-0.35, 0.35)) * PZ * 2 / lins
                x, z = max(-PX + 0.15, min(PX - 0.15, x)), max(-PZ + 0.15, min(PZ - 0.15, z))
                k = rnd.uniform(0.2, 0.27)
                q = rnd.choices((0, 1, 2, 3), (5, 3, 3, 1))[0]
                montes[q].soma(k, k, k, (x, z, camada + rnd.uniform(-0.05, 0.07)), tuple(rnd.uniform(0, 3) for _ in range(3)))
    for i, q in enumerate(montes):
        q.objeto("espuma", cores[i])
    # the host's place, at the left: a round riser and the lectern
    hx, hz = -7.15, 0.9
    cilindro("tablado", 0.95, 0.3, (hx, hz, 0), m["navy2"], 48, bevel=0.04, segs=3)
    cilindro("luz_tablado", 0.965, 0.03, (hx, hz, 0.12), m["ledo"], 48)
    cilindro("tapete_ap", 0.84, 0.02, (hx, hz, 0.295), m["klein"], 48, bevel=0.01)
    marca("apresentador", (hx - 0.05, hz - 0.12, 0.315), 0.42)
    # the letters of the name of the game, at the right
    letra("letra", "?", 1.75, 0.34, (7.0, 0.7, 0.0), m["ouro"], rot=-0.35, chanfro=0.03, fonte=FONTE)
    letra("letra", "?", 1.15, 0.26, (8.05, 1.5, 0.0), m["papel"], rot=-0.6, rz=-0.14, chanfro=0.025, fonte=FONTE)
    letra("letra", "?", 0.85, 0.2, (6.3, 1.9, 0.0), m["klein2"], rot=-0.1, rz=0.12, chanfro=0.02, fonte=FONTE)

    # ------------------------------------------------ the bleachers
    em("fundo")
    Z0, PASSO = -1.95, 0.86
    for f in range(4):
        h = 0.95 + f * 0.42
        z = Z0 - f * PASSO
        w = 11.0
        caixa("degrau", w, PASSO + 0.02, 0.09, (0, z - PASSO / 2, h - 0.09), m["carpete"], bevel=0.015)
        caixa("frente", w, 0.05, 0.42 if f else 0.95, (0, z - 0.03, h - 0.09 - (0.33 if f else 0.86)), m["navy2"])
        caixa("luz_degrau", w - 0.1, 0.03, 0.025, (0, z + 0.004, h - 0.075), m["led"])
        if f:
            caixa("banco", w - 0.4, 0.34, 0.09, (0, z - 0.52, h + 0.2), m["estofado"], bevel=0.035, segs=4)
            for i in range(9):
                caixa("pe_banco", 0.07, 0.24, 0.2, (-w / 2 + 0.6 + i * (w - 1.2) / 8, z - 0.52, h), m["navy"], bevel=0.01)
        n = 18
        for i in range(n):
            x = (i - (n - 1) / 2) * 0.585 + (0.29 if f % 2 else 0) * (1 if i < n - 1 else 0)
            if f % 2 and i == n - 1:
                continue
            marca("lugar", (x, z - 0.42, h), 0.0, fila=f)
    for s in (-1, 1):
        for i in range(8):
            x = s * (0.4 + i * 0.7)
        malha("lateral", [(s * 5.52, Z0, 0), (s * 5.52, Z0, 0.98), (s * 5.52, Z0 - 4 * PASSO, 2.5), (s * 5.52, Z0 - 4 * PASSO, 0)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], m["navy2"], liso=False)
        tubo("corrimao", [(s * 5.5, Z0, 0.9), (s * 5.5, Z0, 1.6), (s * 5.5, Z0 - 4 * PASSO, 3.1)], 0.03, m["ouro"], 10)
    # the apron under the first row: slats
    for i in range(37):
        caixa("ripa", 0.12, 0.05, 0.78, (-5.4 + i * 0.3, Z0 + 0.03, 0.04), m["klein"], bevel=0.015)

    # ------------------------------------------------ the wall: the screen in its frame, fins of light, the truss
    ZF = -6.1
    malha("parede", [(-11, ZF - 0.6, 0), (11, ZF - 0.6, 0), (11, ZF - 0.6, 8.6), (-11, ZF - 0.6, 8.6)], [(0, 1, 2, 3)], m["navy"], liso=False)
    for s in (-1, 1):
        malha("parede_lado", [(s * 10, 5, 0), (s * 10, ZF - 0.6, 0), (s * 10, ZF - 0.6, 8.6), (s * 10, 5, 8.6)], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], m["navy"], liso=False)
        # fins fanning out from the screen, each lit from behind
        for i in range(6):
            x = s * (4.55 + i * 0.92)
            h = 6.9 - i * 0.55
            caixa("aleta", 0.62, 0.16, h, (x, ZF + 0.1 + i * 0.16, 0), m["klein"] if i % 3 else m["papel"], bevel=0.03, rot=-s * 0.12 * i)
            caixa("luz_aleta", 0.05, 0.06, h - 0.2, (x + s * 0.37, ZF - 0.02 + i * 0.16, 0.1), m["ledo"] if i % 3 == 0 else m["ledk"])
    SW, SH, SY = 7.6, 3.05, 3.05
    caixa("moldura_tela", SW + 0.5, 0.3, SH + 0.5, (0, ZF - 0.1, SY - 0.25), m["papel"], bevel=0.08, segs=4)
    caixa("moldura_tela2", SW + 0.16, 0.12, SH + 0.16, (0, ZF + 0.03, SY - 0.08), m["navy"], bevel=0.03)
    marca("tela", (0, ZF + 0.1, SY + SH / 2), 0.0, w=SW, h=SH)
    # bulbs round the frame
    n = 0
    for i in range(27):
        x = -SW / 2 - 0.12 + i * (SW + 0.24) / 26
        for y in (SY - 0.165, SY + SH + 0.165):
            esfera("lampada", 0.045, (x, ZF + 0.07, y), m["ledo"], segs=10)
    for i in range(1, 11):
        y = SY - 0.165 + i * (SH + 0.33) / 11
        for x in (-SW / 2 - 0.165, SW / 2 + 0.165):
            esfera("lampada", 0.045, (x, ZF + 0.07, y), m["ledo"], segs=10)
    trelica("trelica", (-9.5, 1.2, 6.9), (9.5, 1.2, 6.9), m["aco"])
    trelica("trelica", (-9.5, -4.2, 7.1), (9.5, -4.2, 7.1), m["aco"])
    for i in range(9):
        for z, y in ((1.2, 6.9), (-4.2, 7.1)):
            x = -8 + i * 2
            cilindro("canhao", 0.12, 0.34, (x, z + 0.05, y - 0.5), m["preto"], 16, bevel=0.02, rx=0.5)

    # ------------------------------------------------ the platforms: one baked, the others its copies
    em("soltos")
    plataforma(XS[1], m)
    antes = set(bpy.data.objects)
    caixa("pulpito_corpo", 0.62, 0.34, 0.62, (hx + 0.32, hz + 0.42, 0.31), m["papel"], bevel=0.05, segs=4, rot=0.42)
    caixa("pulpito_tampo", 0.8, 0.46, 0.06, (hx + 0.32, hz + 0.42, 0.93), m["navy"], bevel=0.02, rot=0.42, rx=0.16)
    letra("pulpito_letra", "?", 0.36, 0.05, (hx + 0.41, hz + 0.605, 0.44), m["ouro"], rot=0.42, chanfro=0.008, fonte=FONTE)
    p = juntos("pulpito", antes)
    em("copias")
    for i in (0, 2, 3):
        for o in ("plataforma", "folha_e", "folha_d"):
            c = bpy.data.objects.new("copia", bpy.data.objects[o].data)
            bpy.data.collections["copias"].objects.link(c)
            c.location = bpy.data.objects[o].location.copy()
            c.location.x += XS[i] - XS[1]
    for i, x in enumerate(XS):
        marca("plataforma", (x, 0, ALTO), 0.0, i=i, w=LARG, d=FUNDO)
    marca("espuma", (0, 0, 0.02), 0.0)


def luzes():
    # the platforms' own spots, warm, hard; the bleachers' wash; the wall in blue from below
    for x in XS:
        spot((x * 1.1, 4.2, 6.6), (x, 0, 1.1), 620, "#fff0d6", 34, 0.7, 0.06)
        spot((x * 0.8, -4.0, 6.9), (x, -0.2, 1.1), 260, "#9db8ff", 40, 0.8, 0.1)
    for x in (-3.6, 0, 3.6):
        painel((x, 1.0, 6.6), (x, -3.6, 1.6), 260, "#e8eeff", 2.4, 0.8)
    for s in (-1, 1):
        for i in range(3):
            spot((s * (4.8 + i * 1.8), -4.6, 0.3), (s * (4.8 + i * 1.8), -6.0, 5.5), 190, ("#ffb347", "#3b6bff", "#6f5bff")[i], 70, 0.9, 0.15)
        spot((s * 7, 4.5, 6.4), (s * 7.1, 0.9, 0.5), 420, "#ffe9c4", 44, 0.7, 0.08)
        painel((s * 9.6, 0, 4), (0, -1, 0.5), 120, "#5f86ff", 3, 3)
    painel((0, 7, 6), (0, 0, 0.6), 190, "#dfe7ff", 10, 1.2)
    # the screen's own light on the bleachers
    painel((0, -5.7, 4.5), (0, 0, 1.0), 130, "#9ab6ff", 7, 2.8)
