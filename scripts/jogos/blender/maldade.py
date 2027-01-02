# The Pista da maldade's set (Luan against every viewer): a night game show. One stretch of 16 m, which the page repeats
# (`modulo_piscina`, `modulo_fundo`): the long pool of foam, the dark slatted wall, and high on it the balcony the viewers watch from, out of the
# runner's way. And in a row apart, the pieces the page builds the track with: the padded blocks and the viewers' traps.
# Measures are the rules' (public/stream/jogos/maldade/regras.js): a cell is a metre, the runner goes along z = 0.
import math, os, random
from base import P, caixa, cilindro, esfera, tubo, malha, mat, em, marca, contorno_plano
import bpy
from pecas import Monte, letra, painel, spot, trelica, juntos, origem

GRUPOS = {"piscina": 2560, "fundo": 3072, "pecas": 2560}  # one more at 4096 runs past the memory ceiling
SOLTOS = ("piscina", "fundo", "pecas")
CAMERAS = [("larga", (0, 14.5, 3.9), (0, 0, 3.3), 36), ("camarote", (1.5, 1.5, 6.9), (0, -5, 6.1), 32),
           ("pecas1", (-9, 37, 2.6), (-9, 30, 0.9), 30), ("pecas2", (3, 37, 2.6), (3, 30, 0.9), 30), ("pecas3", (15, 37.5, 3), (15, 30, 1.2), 30)]
MUNDO = ((0.05, 0.09, 0.30), 0.14)
AR = (0.026, 0.040, 0.125)
EXPOR = {"piscina": 1.3, "fundo": 0.95, "pecas": 1.5}  # the wall well under the track, which has to read over it
MARGEM = {"pecas": 0.005}
SANGRA = 14
PESO = [("parede", 0.5), ("ripa", 0.6), ("teto", 0.1), ("espuma", 0.8), ("trelica", 0.25), ("tanque", 0.3), ("acolchoado", 1.3), ("lamina", 1.5), ("cabeca", 1.5)]
FONTE = os.path.expanduser("~/.local/share/muanlartins/podio/SG-Bold.ttf")
L = 16.0
ZP = 30.0  # the pieces' row
rnd = random.Random(11)


def ms():
    return dict(
        navy=mat("navy", "#0b1a4d", "metal"), navy2=mat("navy2", "#132a78", "metal"), klein=mat("klein", "#0b3bc4", "couro", escala=5), klein2=mat("klein2", "#2a5cf0", "couro", escala=6),
        papel=mat("papel", "#eef1fb", "cal"), ouro=mat("ouro", "#ffc94d", "metal"), aco=mat("aco", "#7582b4", "metal"), aco2=mat("aco2", "#cdd6f2", "metal"), preto=mat("preto", "#0a1130", "couro", escala=9),
        coral=mat("coral", "#ff5a4a", "couro", escala=7), coral2=mat("coral2", "#c93226", "couro", escala=7), madeira=mat("madeira", "#c98a4b", "madeira", cor2="#9a6231"),
        carpete=mat("carpete", "#1a2f86", "tecido"), led=mat("led", "#cfe0ff", "emissao", forca=4.0), ledk=mat("ledk", "#4f7dff", "emissao", forca=4.0), ledo=mat("ledo", "#ffd07a", "emissao", forca=4.5))


def fechar(nome, antes):
    """The stretch as one piece, and a copy on each side for its light to go on past the seams."""
    o = juntos(f"modulo_{nome}", antes)
    origem(o, (0, 0, 0))
    em("copias")
    for s in (-1, 1):
        c = bpy.data.objects.new("copia", o.data)
        bpy.data.collections["copias"].objects.link(c)
        c.location.x = s * L


def modulo(m):
    antes = set(bpy.data.objects)
    # ------------------------------------------------ the pool
    ZF, ZT, Y = 2.1, -2.3, -0.75
    cores = [mat("espuma_a", "#2f62f5", "tecido"), mat("espuma_b", "#c9d5fb", "tecido"), mat("espuma_c", "#6f93fb", "tecido"), mat("espuma_d", "#ffcf5c", "tecido")]
    montes = [Monte(0.04, 2) for _ in cores]
    cols, lins = 46, 12
    for camada in (-0.2, 0.0):
        for a in range(cols):
            for b in range(lins):
                x = -L / 2 + (a + 0.5 + rnd.uniform(-0.3, 0.3)) * L / cols
                z = ZT + (b + 0.5 + rnd.uniform(-0.3, 0.3)) * (ZF - ZT) / lins
                k = rnd.uniform(0.27, 0.35)
                x = max(-L / 2 + 0.2, min(L / 2 - 0.2, x))
                q = rnd.choices((0, 1, 2, 3), (6, 2, 4, 0.7))[0]
                montes[q].soma(k, k, k, (x, z, Y + camada + rnd.uniform(-0.05, 0.07)), tuple(rnd.uniform(0, 3) for _ in range(3)))
    for i, q in enumerate(montes):
        q.objeto("espuma", cores[i])
    malha("tanque", [(-L / 2, ZF + .1, Y - .3), (L / 2, ZF + .1, Y - .3), (L / 2, ZT - .1, Y - .3), (-L / 2, ZT - .1, Y - .3)], [(0, 1, 2, 3)], m["klein"], liso=False)
    for z in (ZF + 0.12, ZT - 0.12):
        for i in range(8):
            caixa("borda", 1.98, 0.3, 0.34, (-7 + i * 2, z, Y - 0.1), m["papel"] if i % 2 else m["klein2"], bevel=0.08, segs=4)
    caixa("luz_borda", L, 0.03, 0.04, (0, ZT + 0.05, Y + 0.02), m["ledk"])
    fechar("piscina", antes)
    em("fundo")
    antes = set(bpy.data.objects)
    # ------------------------------------------------ the wall behind: quiet, for the runner to read over it
    W = -5.2
    malha("parede", [(-L / 2, W, -1.3), (L / 2, W, -1.3), (L / 2, W, 5.4), (-L / 2, W, 5.4)], [(0, 1, 2, 3)], m["navy"], liso=False)
    malha("piso", [(-L / 2, ZT - .2, Y - .1), (L / 2, ZT - .2, Y - .1), (L / 2, W, Y - .1), (-L / 2, W, Y - .1)], [(0, 1, 2, 3)], m["navy2"], liso=False)
    for i in range(32):
        caixa("ripa", 0.26, 0.1, 5.5, (-L / 2 + 0.25 + i * 0.5, W + 0.05, -0.85), m["navy2"], bevel=0.03)
    for i in range(4):  # the pillars that hold the balcony, each with its line of light
        x = -6 + i * 4
        caixa("pilar", 0.5, 0.5, 6.1, (x, W + 0.5, -0.85), m["klein"], bevel=0.07, segs=3)
        caixa("luz_pilar", 0.05, 0.03, 4.6, (x, W + 0.765, -0.2), m["ledk"])
        caixa("cinta", 0.62, 0.62, 0.16, (x, W + 0.5, 4.55), m["ouro"], bevel=0.03)
    # ------------------------------------------------ the balcony: two steps, a padded rail, bulbs under it
    for f, (z, y) in enumerate(((-4.35, 5.45), (-5.45, 6.08))):
        caixa("tablado", L, 1.12, 0.16, (0, z, y - 0.16), m["carpete"])
        caixa("frente", L, 0.06, 0.55, (0, z + 0.57, y - 0.56), m["navy2"])
        caixa("luz_degrau", L, 0.03, 0.03, (0, z + 0.605, y - 0.07), m["led"])
        for i in range(7):
            marca("lugar", (-6.3 + i * 2.1 + (0.9 if f else 0), z - 0.05, y), 0.0, fila=f)
    caixa("barriga", L, 0.14, 0.62, (0, -3.72, 4.72), m["klein"], bevel=0.0)
    for i in range(16):
        caixa("gomo", 0.94, 0.16, 0.5, (-7.5 + i, -3.66, 4.78), m["klein2"] if i % 2 else m["papel"], bevel=0.07, segs=4)
        esfera("lampada", 0.06, (-7.5 + i, -3.6, 4.66), m["ledo"], segs=10)
    tubo("corrimao", [(-L / 2, -3.72, 5.6), (L / 2, -3.72, 5.6)], 0.035, m["ouro"], 12)
    for i in range(16):
        cilindro("balaustre", 0.022, 0.26, (-7.5 + i, -3.72, 5.34), m["ouro"], 10)
    malha("parede_alta", [(-L / 2, -6.1, 5.6), (L / 2, -6.1, 5.6), (L / 2, -6.1, 10.5), (-L / 2, -6.1, 10.5)], [(0, 1, 2, 3)], m["navy"], liso=False)
    for i in range(8):
        caixa("aleta", 1.3, 0.14, 3.6, (-7 + i * 2, -5.98, 6.6), m["klein"] if i % 2 else m["navy2"], bevel=0.05)
        caixa("luz_aleta", 0.05, 0.05, 3.2, (-6 + i * 2, -5.98, 6.8), m["ledo"] if i % 4 == 1 else m["ledk"])
    # the beam the hammers hang from
    trelica("trelica", (-L / 2, 0, 7.55), (L / 2, 0, 7.55), m["aco"], passo=0.5)
    fechar("fundo", antes)


def peca(nome, x, fn, eixo=(0, 0, 0)):
    """One loose piece modelled round (x, ZP), its origin at `eixo` from there: what the page moves it by."""
    antes = set(bpy.data.objects)
    fn(x)
    o = juntos(nome, antes)
    origem(o, (x + eixo[0], ZP + eixo[1], eixo[2]))


def pecas(m):
    D = 1.5
    def bloco(n):
        def f(x):  # its top's left end is the origin
            c = x + n / 2
            caixa("corpo", n - 0.03, D - 0.1, 0.86, (c, ZP, -1.0), m["klein"], bevel=0.05, segs=3)
            caixa("acolchoado", n - 0.01, D, 0.17, (c, ZP, -0.17), m["papel"], bevel=0.07, segs=4)
            caixa("fio", n - 0.06, 0.02, 0.03, (c, ZP + D / 2 - 0.045, -0.225), m["ledo"])
            for i in range(n):
                k, a, b = 0.1, 0.38, 0.5
                contorno_plano("placa", [(-a + k, 0), (a, 0), (a, b - k), (a - k, b), (-a, b), (-a, k)], 0.03, (x + i + 0.5, ZP + D / 2 - 0.05, -0.83), m["klein2"], rx=math.pi / 2)
        return f
    for n, x in ((1, -18), (2, -16), (3, -13), (4, -9)):
        peca(f"bloco{n}", x, bloco(n))
    def saia(x):
        caixa("saia", 0.9, D - 0.35, 1.1, (x, ZP, -1.1), m["navy2"], bevel=0.04)
        caixa("cinta", 0.94, D - 0.31, 0.1, (x, ZP, -0.35), m["aco"], bevel=0.03)
    peca("saia", -3.6, saia)
    def falso(x):  # from above almost a block; from the front, a cracked biscuit on two little brackets
        rng = random.Random(3)
        cortes = [-0.495, -0.17, 0.12, 0.495]
        for i in range(3):
            a, b = cortes[i], cortes[i + 1]
            caixa("acolchoado", b - a - 0.018, D - 0.02, 0.15, (x + (a + b) / 2, ZP, -0.158), mat("biscoito", "#f3dfae", "cal"), bevel=0.03, segs=2, rz=rng.uniform(-0.02, 0.02))
            caixa("corpo", b - a - 0.06, D - 0.3, 0.2, (x + (a + b) / 2, ZP, -0.36), m["madeira"], bevel=0.03, rz=rng.uniform(-0.05, 0.05))
        tubo("racha", [(x - 0.3, ZP + D / 2, -0.03), (x - 0.22, ZP + D / 2, -0.09), (x - 0.27, ZP + D / 2, -0.15)], 0.009, m["preto"], 6)
        tubo("racha", [(x + 0.32, ZP + D / 2, -0.02), (x + 0.25, ZP + D / 2, -0.08), (x + 0.33, ZP + D / 2, -0.14)], 0.009, m["preto"], 6)
    peca("falso", -2, falso)
    def espinho_base(x):
        caixa("grade", 0.82, 1.1, 0.06, (x, ZP, 0), m["aco"], bevel=0.02)
        caixa("grade2", 0.7, 0.98, 0.03, (x, ZP, 0.045), m["preto"], bevel=0.01)
    peca("espinho_base", -0.4, espinho_base)
    def espinhos(x):
        for i in range(4):
            for k in range(4):
                cilindro("lamina", 0.085, 0.42, (x - 0.27 + i * 0.18, ZP - 0.36 + k * 0.24, 0), m["coral"] if (i + k) % 2 else m["aco2"], 14, r2=0.006)
    peca("espinhos", 1, espinhos)
    def mola_base(x):
        caixa("pe", 0.8, 1.0, 0.07, (x, ZP, 0), m["navy"], bevel=0.02)
    peca("mola_base", 2.3, mola_base)
    def mola(x):  # 1 m tall in the model: the page squeezes it
        for z in (-0.27, 0.27):
            tubo("espiral", [(x + 0.2 * math.cos(t / 14 * math.tau), ZP + z + 0.14 * math.sin(t / 14 * math.tau), t / 70) for t in range(71)], 0.028, m["aco2"], 8)
    peca("mola", 3.6, mola)
    def mola_tampo(x):
        caixa("tampo", 0.84, 1.06, 0.09, (x, ZP, 0), m["coral"], bevel=0.035, segs=4)
        for s in (-1, 1):  # an arrow up, on the edge that faces us
            caixa("seta", 0.16, 0.02, 0.035, (x + s * 0.05, ZP + 0.53, 0.045), m["papel"], rz=s * 0.7, base=False)
    peca("mola_tampo", 5, mola_tampo)
    def martelo(x):  # hangs from its origin; the head's middle 1.9 m under it
        cilindro("eixo", 0.11, 0.34, (x, ZP, 0), m["aco"], 24, bevel=0.02, rx=math.pi / 2, base=False)
        cilindro("cabo", 0.05, 1.65, (x, ZP, -1.68), m["madeira"], 16)
        for y in (-0.5, -1.4):
            cilindro("anel", 0.07, 0.06, (x, ZP, y), m["ouro"], 16, bevel=0.01)
        cilindro("cabeca", 0.3, 0.7, (x, ZP, -1.9), m["coral"], 32, bevel=0.06, segs=4, rz=math.pi / 2, base=False)
        for s in (-1, 1):
            cilindro("cabeca_aro", 0.325, 0.09, (x + s * 0.24, ZP, -1.9), m["ouro"], 32, bevel=0.02, rz=math.pi / 2, base=False)
    peca("martelo", 7, martelo)
    def haste(x):  # 1 m, stretched up to the beam
        caixa("haste", 0.1, 0.1, 1.0, (x, ZP, 0), m["aco"])
    peca("haste", 8.4, haste)
    def suporte(x):
        caixa("suporte", 0.36, 0.5, 0.22, (x, ZP, 0), m["navy2"], bevel=0.04)
        caixa("suporte_luz", 0.2, 0.02, 0.05, (x, ZP + 0.26, 0.09), m["ledo"])
    peca("suporte", 9.3, suporte)
    def serra(x):
        cilindro("lamina", 0.385, 0.05, (x, ZP, 0), m["aco2"], 48, rx=math.pi / 2, base=False)
        for i in range(16):
            a = i / 16 * math.tau
            contorno_plano("lamina", [(0.37 * math.cos(a), 0.37 * math.sin(a)), (0.48 * math.cos(a + 0.06), 0.48 * math.sin(a + 0.06)), (0.37 * math.cos(a + 0.36), 0.37 * math.sin(a + 0.36))], 0.04, (x, ZP - 0.02, 0), m["aco2"], rx=math.pi / 2)
        for r, e, q in ((0.25, 0.08, "coral"), (0.17, 0.11, "papel"), (0.07, 0.16, "ouro")):
            cilindro("miolo", r, e, (x, ZP, 0), m[q], 32, bevel=0.01, rx=math.pi / 2, base=False)
        for i in range(4):
            a = i / 4 * math.tau + 0.4
            cilindro("furo", 0.025, 0.1, (x + 0.21 * math.cos(a), ZP, 0.21 * math.sin(a)), m["preto"], 10, rx=math.pi / 2, base=False)
    peca("serra", 11, serra)
    def trilho(x):  # the saw's rail, its middle the origin, behind the blade
        caixa("trilho", 0.16, 0.07, 2.9, (x, ZP - 0.14, -1.45), m["navy2"], bevel=0.02)
        caixa("trilho_vao", 0.05, 0.02, 2.7, (x, ZP - 0.1, -1.35), m["ledo"])
        for y in (-1.45, 1.35):
            caixa("batente", 0.3, 0.14, 0.1, (x, ZP - 0.13, y), m["ouro"], bevel=0.02)
    peca("trilho", 12.5, trilho, (0, 0, 0))
    def canhao(x):  # shoots towards +x; the mouth 0.42 over the floor
        caixa("carro", 0.62, 0.8, 0.16, (x - 0.02, ZP, 0), m["navy2"], bevel=0.04)
        for z in (-0.34, 0.34):
            cilindro("roda", 0.19, 0.1, (x - 0.1, ZP + z, 0.2), m["madeira"], 24, bevel=0.02, rx=math.pi / 2, base=False)
            cilindro("roda_eixo", 0.06, 0.14, (x - 0.1, ZP + z, 0.2), m["ouro"], 16, rx=math.pi / 2, base=False)
        cilindro("cano", 0.27, 0.66, (x + 0.06, ZP, 0.42), m["preto"], 32, bevel=0.03, r2=0.22, rz=math.pi / 2, base=False)
        esfera("culatra", 0.27, (x - 0.27, ZP, 0.42), m["preto"], segs=20)
        for dx, r in ((-0.1, 0.275), (0.2, 0.25), (0.38, 0.26)):
            cilindro("anel", r, 0.06, (x + dx, ZP, 0.42), m["ouro"], 32, bevel=0.012, rz=math.pi / 2, base=False)
        cilindro("boca", 0.16, 0.02, (x + 0.405, ZP, 0.42), m["coral2"], 24, rz=math.pi / 2, base=False)
    peca("canhao", 14, canhao)
    peca("bala", 15.3, lambda x: (esfera("bala", 0.2, (x, ZP, 0), m["coral"], segs=20), cilindro("bala_faixa", 0.204, 0.06, (x, ZP, 0), m["papel"], 28, base=False)))
    def bandeira(x):
        cilindro("mastro", 0.035, 2.1, (x, ZP, 0), m["ouro"], 14)
        cilindro("mastro_pe", 0.16, 0.08, (x, ZP, 0), m["navy"], 24, bevel=0.02)
        esfera("mastro_bola", 0.07, (x, ZP, 2.13), m["ouro"])
        contorno_plano("pano", [(0, 0), (0.75, 0.0), (0.58, 0.27), (0.75, 0.54), (0, 0.54)], 0.03, (x + 0.03, ZP + 0.015, 1.5), m["klein2"], rx=math.pi / 2)
    peca("bandeira", 16.6, bandeira)
    def portal(x):
        for s in (-1, 1):
            caixa("coluna", 0.34, 0.34, 2.9, (x, ZP + s * 0.95, 0), m["papel"], bevel=0.05, segs=3)
            caixa("coluna_luz", 0.02, 0.06, 2.4, (x - 0.175, ZP + s * 0.95, 0.2), m["ledo"])
        caixa("verga", 0.4, 2.5, 0.5, (x, ZP, 2.9), m["ouro"], bevel=0.07, segs=3)
        for i in range(2):
            for k in range(8):
                caixa("xadrez", 0.1, 0.235, 0.16, (x - 0.155, ZP - 0.83 + k * 0.237, 2.56 + i * 0.165), m["papel"] if (i + k) % 2 else m["preto"])
    peca("portal", 19, portal)


def construir():
    m = ms()
    em("piscina")
    modulo(m)
    em("pecas")
    pecas(m)


def luzes():
    for k in (-1, 0, 1):
        o = k * L
        for x in (-6, -2, 2, 6):
            spot((o + x, -2.6, 9.4), (o + x, -4.8, 5.5), 760, "#fff0d6", 52, 0.9, 0.15)
            spot((o + x, -4.0, -0.6), (o + x, -5.1, 4.5), 46, "#4f7dff", 80, 1.0, 0.1)
        for x in (-4, 4):
            painel((o + x, 1.5, 9.0), (o + x, 0, -0.7), 520, "#dfe7ff", 7.5, 2.0)
            painel((o + x, 6.0, 4.5), (o + x, -4, 2.5), 90, "#7f9dff", 7.5, 2.0)
    for x in range(-18, 22, 4):
        painel((x, ZP + 1.2, 5.5), (x, ZP, 0), 125, "#fff3dd", 4, 2)
        painel((x, ZP + 6, 2.6), (x, ZP, 0.3), 170, "#dfe7ff", 4, 2)
        painel((x, ZP - 4, 3), (x, ZP, 0.6), 120, "#7f9dff", 4, 1.5)
