# The Pista da maldade's set (Luan against every viewer): a night game show. One stretch of 16 m, which the page repeats
# (`modulo_piscina`, `modulo_fundo`): the long pool of foam, the dark slatted wall, and high on it the balcony the viewers watch from, out of the
# runner's way. And in a row apart, the pieces the page builds the track with: the padded blocks and the viewers' traps.
# Measures are the rules' (public/stream/jogos/maldade/regras.js): a cell is a metre, the runner goes along z = 0.
import math, os, random
from base import P, almofada, caixa, cilindro, esfera, tubo, malha, mat, em, marca, contorno_plano
import base, bpy
from pecas import Monte, letra, luz, painel, spot, trelica, juntos, origem

GRUPOS = {"piscina": 2560, "fundo_a": 3072, "fundo_b": 3072, "pecas": 3072}  # one at 4096 runs past the memory ceiling
SOLTOS = tuple(GRUPOS)
CAMERAS = [("larga", (0, 14.5, 4.5), (0, 0, 3.15), 36), ("larga_b", (16, 14.5, 4.5), (16, 0, 3.15), 36), ("camarote", (1.5, 1.5, 7.2), (0, -5, 6.2), 32),
           ("pecas1", (-9, 37, 2.6), (-9, 30, 0.2), 30), ("pecas2", (3, 37, 2.6), (3, 30, 0.9), 30), ("pecas3", (15, 37.5, 3), (15, 30, 1.2), 30)]
MUNDO = ((0.05, 0.08, 0.26), 0.12)
AR = (0.022, 0.030, 0.090)
EXPOR = {"piscina": 1.3, "fundo_a": 1.0, "fundo_b": 1.0, "pecas": 1.45}  # the backstage well under the track, which has to read over it
MARGEM = {"pecas": 0.004}
SANGRA = 12
PESO = [("parede", 0.35), ("ripa", 0.5), ("teto", 0.1), ("espuma", 0.8), ("trelica", 0.2), ("tanque", 0.3), ("gomo", 1.2), ("acolchoado", 1.3), ("lamina", 1.5), ("cabeca", 1.5), ("cortina", 0.7), ("piso", 0.5)]
FONTE = os.path.expanduser("~/.local/share/muanlartins/podio/SG-Bold.ttf")
L = 16.0
ZP = 30.0  # the pieces' row
rnd = random.Random(11)


def rico(m, relevo=0.25, escala=40.0, sujo=0.45, gasto=None, raio=0.05, trama=False):
    """A plain material made of something: a fine relief the light bake reads, dirt gathered in its corners, and its
    edges worn to `gasto` (a colour)."""
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    cor = base._sock(b, "Base Color")
    no = lambda t: nt.nodes.new(t)
    def entrada():
        if cor.links:
            return cor.links[0].from_socket
        r = no("ShaderNodeRGB")
        r.outputs[0].default_value = cor.default_value
        return r.outputs[0]
    def mistura(fator, a, c, tipo="MIX"):
        x = no("ShaderNodeMix")
        x.data_type, x.blend_type = "RGBA", tipo
        nt.links.new(fator, x.inputs[0])
        for nome, v in (("A", a), ("B", c)):
            e = base._sock(x, nome, "RGBA")
            if isinstance(v, tuple):
                e.default_value = v
            else:
                nt.links.new(v, e)
        return base._sock(x, "Result", "RGBA", saida=True)
    def faixa(v, de, ate, a=0.0, c=1.0):
        r = no("ShaderNodeMapRange")
        nt.links.new(v, r.inputs[0])
        for i, q in enumerate((de, ate, a, c), 1):
            r.inputs[i].default_value = q
        return r.outputs[0]
    pos = no("ShaderNodeNewGeometry").outputs["Position"]
    # big soft stains, so no surface is one flat colour
    n = no("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = 1.7, 6.0
    nt.links.new(pos, n.inputs["Vector"])
    c = mistura(faixa(n.outputs["Fac"], 0.42, 0.72, 0.0, 0.34), entrada(), (0.45, 0.45, 0.62, 1), "MULTIPLY")
    if sujo:
        ao = no("ShaderNodeAmbientOcclusion")
        ao.samples, ao.inputs["Distance"].default_value = 12, 0.22
        c = mistura(faixa(ao.outputs["AO"], 0.25, 0.9, sujo, 0.0), c, (0.10, 0.10, 0.22, 1), "MULTIPLY")
    if gasto:
        bv = no("ShaderNodeBevel")
        bv.samples, bv.inputs["Radius"].default_value = 6, raio
        d = no("ShaderNodeVectorMath")
        d.operation = "DOT_PRODUCT"
        nt.links.new(bv.outputs[0], d.inputs[0])
        nt.links.new(no("ShaderNodeNewGeometry").outputs["Normal"], d.inputs[1])
        ris = no("ShaderNodeTexNoise")
        ris.inputs["Scale"].default_value, ris.inputs["Detail"].default_value = 14.0, 8.0
        nt.links.new(pos, ris.inputs["Vector"])
        k = no("ShaderNodeMath")
        k.operation = "MULTIPLY"
        nt.links.new(faixa(d.outputs["Value"], 0.995, 0.93), k.inputs[0])
        nt.links.new(faixa(ris.outputs["Fac"], 0.44, 0.58), k.inputs[1])
        c = mistura(k.outputs[0], c, base._rgb(gasto))
    nt.links.new(c, cor)
    if relevo:
        if trama:  # cloth: two crossed waves
            hs = []
            for eixo in ("X", "Z"):
                w = no("ShaderNodeTexWave")
                w.bands_direction = eixo
                w.inputs["Scale"].default_value, w.inputs["Distortion"].default_value = escala, 0.6
                nt.links.new(pos, w.inputs["Vector"])
                hs.append(w.outputs["Fac"])
            s = no("ShaderNodeMath")
            nt.links.new(hs[0], s.inputs[0])
            nt.links.new(hs[1], s.inputs[1])
            h = s.outputs[0]
        else:
            t = no("ShaderNodeTexNoise")
            t.inputs["Scale"].default_value, t.inputs["Detail"].default_value = escala, 5.0
            nt.links.new(pos, t.inputs["Vector"])
            h = t.outputs["Fac"]
        bp = no("ShaderNodeBump")
        bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = relevo, 0.02
        nt.links.new(h, bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], base._sock(b, "Normal"))
    return m


def ms():
    v = lambda nome, cor, gasto=None, **o: rico(mat(nome, cor, "couro", escala=o.pop("mancha", 6)), **({"relevo": 0.35, "escala": 55.0, "gasto": gasto} | o))
    tab = lambda nome, a, b, **o: rico(mat(nome, a, "madeira", cor2=b, **o), relevo=0.4, escala=22.0, gasto="#e0b27a", sujo=0.6)
    met = lambda nome, cor, gasto=None: rico(mat(nome, cor, "metal"), relevo=0.15, escala=30.0, gasto=gasto, sujo=0.6, raio=0.03)
    return dict(
        navy=v("navy", "#0d1c50", "#3a5cc4"), navy2=v("navy2", "#16307f", "#5b7de0"), klein=v("klein", "#0b3bc4", "#6c92ff"), klein2=v("klein2", "#2a5cf0", "#a5bdff"),
        papel=v("papel", "#f1efe6", None, sujo=0.3, mancha=3), ouro=met("ouro", "#ffc04a", "#fff0c2"), aco=met("aco", "#6f7ba8", "#dfe6ff"), aco2=met("aco2", "#cdd6f2", "#ffffff"), preto=v("preto", "#0d1330", "#56649c"),
        coral=v("coral", "#ff5a4a", "#ffb3a0"), coral2=v("coral2", "#b92c26", "#ff8a70"), madeira=tab("madeira", "#c98a4b", "#8f5a2d"), escura=tab("escura", "#6d4630", "#42291d"), azulada=tab("azulada", "#3d5196", "#24336b"),
        carpete=rico(mat("carpete", "#7a1f3a", "tecido"), 0.5, 26.0, 0.4, trama=True), vinho=rico(mat("vinho", "#8a1f40", "tecido"), 0.25, 30.0, 0.6, trama=True), noite=rico(mat("noite", "#1b2c78", "tecido"), 0.25, 30.0, 0.6, trama=True),
        amarelo=v("amarelo", "#ffc42e", "#fff0c2"), parede=rico(mat("parede", "#111f55", "cal"), 0.5, 8.0, 0.5), piso=rico(mat("piso", "#24346f", "tabuas", cor2="#1b2858", comprido=2.0, largura=0.3, junta="#0a1236"), 0.2, 20.0, 0.5),
        led=mat("led", "#cfe0ff", "emissao", forca=4.0), ledk=mat("ledk", "#4f7dff", "emissao", forca=4.0), ledo=mat("ledo", "#ffc46a", "emissao", forca=4.5))


def fechar(nome, antes, lado=0.0):
    """The stretch as one piece, and its copies on each side for the light to go on past the seams."""
    o = juntos(f"modulo_{nome}", antes)
    origem(o, (lado, 0, 0))
    em("copias")
    for s in ((-1, 1) if nome == "piscina" else (-2, 2)):
        c = bpy.data.objects.new("copia", o.data)
        bpy.data.collections["copias"].objects.link(c)
        c.location.x = lado + s * L
    if nome == "piscina":
        c = bpy.data.objects.new("copia", o.data)
        bpy.data.collections["copias"].objects.link(c)
        c.location.x = 2 * L


def piscina(m):
    antes = set(bpy.data.objects)
    ZF, ZT, Y = 2.1, -2.3, -0.75
    cores = [rico(mat(f"espuma_{k}", c, "tecido"), 0.9, 48.0, 0.75) for k, c in (("a", "#2f5ff0"), ("b", "#dfe4f6"), ("c", "#ff6a55"), ("d", "#ffc54a"), ("e", "#6a8ff8"))]
    montes = [Monte(0.045, 2) for _ in cores]
    cols, lins = 44, 12
    for camada in (-0.22, 0.0):
        for a in range(cols):
            for b in range(lins):
                x = -L / 2 + (a + 0.5 + rnd.uniform(-0.3, 0.3)) * L / cols
                z = ZT + (b + 0.5 + rnd.uniform(-0.3, 0.3)) * (ZF - ZT) / lins
                k = rnd.uniform(0.27, 0.37)
                x = max(-L / 2 + 0.2, min(L / 2 - 0.2, x))
                q = rnd.choices(range(5), (6, 1.6, 0.9, 1.1, 4))[0]
                montes[q].soma(k, k, k, (x, z, Y + camada + rnd.uniform(-0.06, 0.09)), tuple(rnd.uniform(0, 3) for _ in range(3)))
    for i, q in enumerate(montes):
        q.objeto("espuma", cores[i])
    malha("tanque", [(-L / 2, ZF + .1, Y - .3), (L / 2, ZF + .1, Y - .3), (L / 2, ZT - .1, Y - .3), (-L / 2, ZT - .1, Y - .3)], [(0, 1, 2, 3)], m["klein"], liso=False)
    for z in (ZF + 0.12, ZT - 0.12):
        for i in range(16):
            caixa("gomo_borda", 0.985, 0.34, 0.36, (-7.5 + i, z, Y - 0.1), m["papel"] if i % 2 else m["coral"], bevel=0.11, segs=5)
    caixa("luz_borda", L, 0.03, 0.04, (0, ZT + 0.07, Y + 0.0), m["ledo"])
    fechar("piscina", antes)


def cortina(x, w, y, h, z, material, ondas=7, fundo=0.13, abre=0.0):
    """Velvet hanging in folds; `abre` gathers it towards one side at two thirds of the way down, as with a cord."""
    nx, ny = ondas * 10, 16
    vs, fs = [], []
    for j in range(ny + 1):
        k = j / ny
        aperto = math.exp(-((k - 0.62) / 0.2) ** 2) * abs(abre)
        for i in range(nx + 1):
            u = i / nx
            uu = (1 - (1 - u) * (1 - aperto)) if abre > 0 else u * (1 - aperto)
            onda = math.sin(u * ondas * math.tau + 0.7 * math.sin(k * 3 + u * 5))
            vs.append((x - w / 2 + uu * w, z + fundo * onda * (0.55 + 0.45 * k) + 0.02 * math.sin(u * 61), y + h * (1 - k)))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            fs.append((a + nx + 1, a + nx + 2, a + 1, a))
    return malha("cortina", vs, fs, material)


def caixote(x, z, y, k, m, giro=0.0):
    c, s = math.cos(giro), math.sin(giro)
    onde = lambda dx, dz: (x + dx * c + dz * s, z - dx * s + dz * c)
    caixa("caixote", k * 0.94, k * 0.94, k * 0.96, (x, z, y + 0.01), m["escura"], rot=giro)
    for i in range(4):
        px, pz = onde((i - 1.5) * k / 4, k * 0.475)
        caixa("caixote_tabua", k / 4 - 0.015, 0.03, k * 0.94, (px, pz, y + 0.02), m["madeira"], bevel=0.008, rot=giro)
    px, pz = onde(0, k * 0.5)
    for yy in (0.0, k * 0.86):
        caixa("caixote_trava", k, 0.04, k * 0.13, (px, pz, y + yy + 0.005), m["madeira"], bevel=0.01, rot=giro)
    caixa("caixote_x", k * 1.1, 0.035, k * 0.11, (px, pz, y + k * 0.49), m["madeira"], bevel=0.01, rot=giro, rz=0.72, base=False)


def arandela(x, z, y, m):
    cilindro("arandela_pe", 0.1, 0.05, (x, z, y), m["ouro"], 20, bevel=0.01, rx=math.pi / 2, base=False)
    tubo("arandela_braco", [(x, z, y), (x, z + 0.16, y - 0.04), (x, z + 0.2, y + 0.06)], 0.018, m["ouro"], 8)
    cilindro("arandela_copa", 0.07, 0.12, (x, z + 0.2, y + 0.05), m["ouro"], 20, r2=0.13)
    esfera("lampada", 0.09, (x, z + 0.2, y + 0.19), m["ledo"], segs=14)


def trofeu(x, z, y, m):
    caixa("pedestal", 0.9, 0.7, 0.75, (x, z, y), m["navy2"], bevel=0.05, segs=3)
    caixa("pedestal", 1.0, 0.8, 0.1, (x, z, y + 0.75), m["ouro"], bevel=0.03)
    for r, r2, h, dy in ((0.28, 0.2, 0.12, 0.85), (0.06, 0.07, 0.34, 0.97), (0.12, 0.4, 0.32, 1.29), (0.4, 0.46, 0.5, 1.6)):
        cilindro("trofeu", r, h, (x, z, y + dy), m["ouro"], 36, r2=r2)
    cilindro("trofeu_boca", 0.49, 0.06, (x, z, y + 2.08), m["ouro"], 36, bevel=0.02)
    for s in (-1, 1):
        tubo("trofeu_alca", [(x + s * (0.42 + 0.26 * math.sin(k / 10 * math.pi)), z, y + 2.0 - k * 0.062) for k in range(11)], 0.04, m["ouro"], 10)


def barril(x, z, y, r, h, m, deitado=False):
    """Staves bulging in the middle, held by three hoops."""
    perfil = [(0, 0.84), (0.25, 0.96), (0.5, 1.0), (0.75, 0.96), (1, 0.84)]
    n = 14
    vs, fs = [], []
    for k, f in perfil:
        for i in range(n * 2):
            a = (i // 2 + (0.03 if i % 2 == 0 else 0.97)) / n * math.tau
            vs.append((x + r * f * math.cos(a), z + r * f * math.sin(a), y + h * k))
    N = n * 2
    for j in range(len(perfil) - 1):
        for i in range(N):
            a, b = j * N + i, j * N + (i + 1) % N
            fs.append((a + N, b + N, b, a))
    fs.append(tuple((len(perfil) - 1) * N + i for i in reversed(range(N))))
    malha("barril", vs, fs, m["madeira"], liso=False)
    for k, f in ((0.1, 0.91), (0.5, 1.005), (0.9, 0.91)):
        cilindro("barril_aro", r * f + 0.012, h * 0.07, (x, z, y + h * (k - 0.035)), m["aco"], 32)


def engrenagem(x, z, y, r, m, material, dentes=12):
    cilindro("engrenagem", r, 0.12, (x, z, y), m[material], 40, bevel=0.015, rx=math.pi / 2, base=False)
    cilindro("engrenagem_miolo", r * 0.62, 0.15, (x, z, y), m["navy"], 32, bevel=0.01, rx=math.pi / 2, base=False)
    cilindro("engrenagem_eixo", r * 0.2, 0.22, (x, z, y), m["ouro"], 20, bevel=0.01, rx=math.pi / 2, base=False)
    for i in range(dentes):
        a = i / dentes * math.tau
        caixa("dente", r * 0.28, 0.12, r * 0.28, (x + (r + 0.03) * math.cos(a), z, y + (r + 0.03) * math.sin(a)), m[material], bevel=0.015, rz=-a, base=False)
    for i in range(5):
        a = i / 5 * math.tau
        caixa("raio", r * 0.9, 0.17, r * 0.12, (x + r * 0.42 * math.cos(a), z, y + r * 0.42 * math.sin(a)), m[material], bevel=0.01, rz=-a, base=False)


def fundo(nome, m, lado):
    """The backstage under the balcony, four bays of it, and the balcony over them. Two different stretches, by turns."""
    antes = set(bpy.data.objects)
    X = lado
    W, CH = -6.4, -0.85
    malha("parede", [(X - L / 2, W, -1.3), (X + L / 2, W, -1.3), (X + L / 2, W, 5.4), (X - L / 2, W, 5.4)], [(0, 1, 2, 3)], m["parede"], liso=False)
    malha("piso", [(X - L / 2, -2.5, CH), (X + L / 2, -2.5, CH), (X + L / 2, W, CH), (X - L / 2, W, CH)], [(0, 1, 2, 3)], m["piso"], liso=False)
    for i in range(4):  # the pillars: timber in a steel shoe, each with a lamp
        x = X - 6 + i * 4
        caixa("pilar", 0.46, 0.46, 6.0, (x, -4.6, CH), m["azulada"], bevel=0.05, segs=3)
        for y in (CH, 1.6, 4.3):
            caixa("pilar_cinta", 0.54, 0.54, 0.2, (x, -4.6, y), m["aco"], bevel=0.03)
            for s in (-1, 1):
                esfera("rebite", 0.032, (x + s * 0.17, -4.32, y + 0.1), m["ouro"], segs=8)
        for s in (-1, 1):
            caixa("mao_francesa", 1.15, 0.16, 0.16, (x + s * 0.5, -4.6, 4.72), m["azulada"], bevel=0.02, rz=-s * 0.8, base=False)
        arandela(x, -4.35, 2.95, m)
    baias = ("cortina", "caixotes", "canos") if nome == "fundo_a" else ("engrenagens", "cortina2", "aderecos2")
    for i, b in enumerate(baias):
        x = X - 4 + i * 4  # the bays' middles, between two pillars; the fourth lies over the seam and stays bare
        if b == "cortina":
            cortina(x - 0.85, 1.75, CH + 0.05, 5.5, -5.6, m["vinho"], 5, 0.12, -0.55)
            cortina(x + 0.85, 1.75, CH + 0.05, 5.5, -5.6, m["vinho"], 5, 0.12, 0.55)
            trofeu(x, -5.95, CH, m)
        elif b == "caixotes":
            caixote(x - 0.95, -5.4, CH, 1.25, m, 0.12)
            caixote(x + 0.5, -5.6, CH, 1.45, m, -0.1)
            caixote(x - 0.5, -5.6, CH + 1.45, 1.05, m, 0.25)
            caixote(x + 1.35, -4.9, CH, 0.7, m, 0.4)
            tubo("corda", [(x - 1.5, -5.9, 5.0), (x - 1.45, -5.9, 3.0), (x - 1.2, -5.9, 2.4), (x - 1.0, -5.9, 3.0), (x - 1.05, -5.9, 5.0)], 0.035, m["madeira"], 8)
        elif b == "canos":
            for k, (dx, q) in enumerate(((-1.45, "aco"), (-1.1, "coral2"), (-0.8, "aco"), (1.35, "aco"))):
                tubo("cano", [(x + dx, -6.1, CH), (x + dx, -6.1, 1.0 + k * 0.5), (x + dx + 0.28, -6.1, 1.3 + k * 0.5), (x + dx + 0.28, -6.1, 5.2)], 0.09, m[q], 14)
                for y in (0.2, 3.6 + k * 0.2):
                    cilindro("flange", 0.14, 0.09, (x + dx + (0.28 if y > 2 else 0), -6.1, y), m["ouro"], 20, bevel=0.015)
            for dx, y, r in ((0.35, 2.3, 0.42), (0.75, 1.1, 0.3)):
                cilindro("relogio", r, 0.16, (x + dx, -6.0, y), m["ouro"], 32, bevel=0.03, rx=math.pi / 2, base=False)
                cilindro("relogio_fundo", r * 0.84, 0.17, (x + dx, -5.99, y), m["papel"], 32, rx=math.pi / 2, base=False)
                caixa("ponteiro", r * 0.7, 0.19, 0.04, (x + dx + 0.06, -5.98, y + 0.07), m["coral"], rz=-0.7, base=False)
        elif b == "engrenagens":
            engrenagem(x - 0.75, -6.05, 1.35, 0.95, m, "coral2", 14)
            engrenagem(x + 0.72, -6.05, 2.45, 0.72, m, "aco", 11)
            engrenagem(x + 0.8, -6.05, 0.75, 0.6, m, "ouro", 10)
        elif b == "cortina2":
            cortina(x, 3.4, CH + 0.05, 5.5, -5.9, m["noite"], 10, 0.14)
            caixa("cartaz", 1.5, 0.08, 2.0, (x, -5.6, 1.1), m["papel"], bevel=0.02, rz=0.05)
            letra("letra", "?", 1.3, 0.1, (x, -5.55, 1.4), m["coral"], rz=0.05, chanfro=0.01, fonte=FONTE)
        elif b == "aderecos2":  # a giant mallet resting, a wheel of fortune
            cilindro("roleta", 1.3, 0.14, (x - 0.1, -5.9, 1.5), m["ouro"], 48, bevel=0.03, rx=math.pi / 2, base=False)
            for k in range(12):
                a0, a1 = k / 12 * math.tau, (k + 1) / 12 * math.tau
                pts = [(0, 0)] + [(1.17 * math.cos(a0 + (a1 - a0) * q / 4), 1.17 * math.sin(a0 + (a1 - a0) * q / 4)) for q in range(5)]
                contorno_plano("fatia", pts, 0.05, (x - 0.1, -5.8, 1.5), m[("coral", "papel", "klein2")[k % 3]], rx=math.pi / 2)
            cilindro("roleta_eixo", 0.2, 0.3, (x - 0.1, -5.8, 1.5), m["ouro"], 24, bevel=0.03, rx=math.pi / 2, base=False)
            caixa("roleta_pe", 0.3, 0.4, 2.2, (x - 0.1, -6.1, CH), m["escura"], bevel=0.03)
    # the halves that meet over the seams: barrels at the left, a ladder and a coil of rope at the right
    if nome == "fundo_a":
        barril(X - 7.1, -5.6, CH, 0.44, 1.15, m)
        barril(X - 6.85, -4.95, CH, 0.3, 0.8, m)
        barril(X - 7.3, -5.6, CH + 1.15, 0.34, 0.9, m)
    else:
        caixote(X - 7.0, -5.5, CH, 1.1, m, 0.15)
        caixote(X - 7.15, -5.5, CH + 1.1, 0.8, m, -0.2)
    for s in (-1, 1):
        tubo("escada", [(X + 7.05 + s * 0.28, -5.2, CH), (X + 7.05 + s * 0.24, -6.2, 3.9)], 0.05, m["madeira"], 10)
    for k in range(9):
        f = (k + 0.6) / 9.4
        tubo("degrau_escada", [(X + 6.78, -5.2 - f, CH + f * 4.75), (X + 7.32, -5.2 - f, CH + f * 4.75)], 0.035, m["madeira"], 8)
    # ------------------------------------------------ the balcony: one wide floor to walk on, a padded front, bulbs
    YB = 5.45
    caixa("piso_camarote", L, 2.5, 0.16, (X, -4.85, YB - 0.16), m["carpete"])
    caixa("barriga", L, 0.14, 0.72, (X, -3.72, 4.66), m["escura"])
    for i in range(16):
        x = X - 7.5 + i
        caixa("gomo", 0.97, 0.24, 0.56, (x, -3.64, 4.76), m["papel"] if i % 2 else m["coral"], bevel=0.11, segs=5)
        esfera("botao", 0.045, (x, -3.515, 5.04), m["ouro"], segs=10)
        cilindro("bocal", 0.05, 0.06, (x + 0.5, -3.62, 4.64), m["ouro"], 14)
        esfera("lampada", 0.07, (x + 0.5, -3.62, 4.61), m["ledo"], segs=12)
        cilindro("balaustre", 0.024, 0.26, (x, -3.68, 5.34), m["ouro"], 10)
        marca("lampada_" + nome[-1], (x + 0.5 - X, -3.55, 4.61))
    tubo("corrimao", [(X - L / 2, -3.68, 5.62), (X + L / 2, -3.68, 5.62)], 0.04, m["ouro"], 12)
    # behind them, velvet in swags under a gold cornice, so the faces read against something warm and dark
    malha("parede_alta", [(X - L / 2, -6.35, 5.4), (X + L / 2, -6.35, 5.4), (X + L / 2, -6.35, 10.5), (X - L / 2, -6.35, 10.5)], [(0, 1, 2, 3)], m["parede"], liso=False)
    for i in range(4):
        x = X - 6 + i * 4
        cortina(x, 3.5, YB, 3.6, -6.12, m["vinho"], 9, 0.1)
        caixa("coluna", 0.42, 0.3, 4.4, (x + 2 if i < 3 else X - 7.999 + 0.2, -6.0, YB), m["azulada"], bevel=0.05, segs=3)
        if i == 3:
            caixa("coluna", 0.2, 0.3, 4.4, (X + 7.9, -6.0, YB), m["azulada"], bevel=0.03, segs=3)
        for k in range(3):  # the swags
            pts = [(x - 1.75 + (k + q / 8) * 1.166, -5.9 + 0.1 * math.sin(q / 8 * math.pi), 8.95 - 0.34 * math.sin(q / 8 * math.pi)) for q in range(9)]
            tubo("bambolina", pts, 0.13, m["coral2"], 12)
            esfera("borla", 0.1, (x - 1.75 + k * 1.166, -5.85, 8.9), m["ouro"], segs=12)
    caixa("cornija", L, 0.3, 0.2, (X, -6.0, 9.05), m["ouro"])
    trelica("trelica", (X - L / 2, 0, 7.55), (X + L / 2, 0, 7.55), m["aco"], passo=0.5)
    fechar(nome, antes, X)


def peca(nome, x, fn, eixo=(0, 0, 0)):
    """One loose piece modelled round (x, ZP), its origin at `eixo` from there: what the page moves it by."""
    antes = set(bpy.data.objects)
    fn(x)
    o = juntos(nome, antes)
    origem(o, (x + eixo[0], ZP + eixo[1], eixo[2]))


def pecas(m):
    D = 1.5
    def bloco(n):
        def f(x):  # its top's left end is the origin: a timber frame, padded panels, a quilted top with its piping
            c = x + n / 2
            caixa("corpo", n - 0.06, D - 0.14, 0.84, (c, ZP, -0.99), m["navy"], bevel=0.03)
            for y in (-0.99, -0.29):
                caixa("longarina", n - 0.02, D - 0.06, 0.13, (c, ZP, y), m["madeira"], bevel=0.02)
            for i in range(n):
                k = x + i + 0.5
                almofada("acolchoado", 0.985, D, 0.18, (k, ZP, -0.18), m["papel"], fofura=0.12)
                caixa("gomo", 0.72, 0.12, 0.46, (k, ZP + D / 2 - 0.08, -0.8), m["klein2"], bevel=0.05, segs=4)
                esfera("botao", 0.035, (k, ZP + D / 2 - 0.015, -0.57), m["ouro"], segs=10)
            for i in range(n + 1):
                q = x + min(max(i, 0.055), n - 0.055)
                caixa("montante", 0.1, D - 0.05, 0.74, (q, ZP, -0.9), m["madeira"], bevel=0.015)
                for y in (-0.925, -0.225):
                    cilindro("parafuso", 0.028, 0.02, (q, ZP + D / 2 - 0.025, y), m["aco2"], 10, rx=math.pi / 2, base=False)
            tubo("vivo", [(x + 0.03, ZP + D / 2 - 0.005, -0.165), (x + n - 0.03, ZP + D / 2 - 0.005, -0.165)], 0.02, m["ouro"], 8)
            for s in (0, 1):  # the edge he can fall from says so
                for i in range(5):
                    caixa("zebra", 0.012, 0.15, 0.13, (x + 0.004 + s * (n - 0.008), ZP - 0.6 + i * 0.3, -0.985), m["amarelo"])
        return f
    for n, x in ((1, -18), (2, -16), (3, -13), (4, -9)):
        peca(f"bloco{n}", x, bloco(n))
    def saia(x):
        for z in (-0.5, 0.5):
            cilindro("estaca", 0.13, 1.1, (x, ZP + z, -1.1), m["escura"], 18, bevel=0.01)
            cilindro("estaca_aro", 0.145, 0.08, (x, ZP + z, -0.16), m["aco"], 18, bevel=0.01)
        caixa("travessa", 1.0, 0.09, 0.14, (x, ZP + 0.5, -0.42), m["escura"], bevel=0.02)
    peca("saia", -3.6, saia)
    def falso(x):  # from above almost a block; from the front, a cracked biscuit on two little brackets
        rng = random.Random(3)
        cortes = [-0.495, -0.17, 0.12, 0.495]
        for i in range(3):
            a, b = cortes[i], cortes[i + 1]
            caixa("acolchoado", b - a - 0.018, D - 0.02, 0.15, (x + (a + b) / 2, ZP, -0.158), rico(mat("biscoito", "#ecd9a8", "cal"), 0.5, 30.0, 0.7, "#fff6dc"), bevel=0.03, segs=2, rz=rng.uniform(-0.02, 0.02))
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
    def tomate(x):
        esfera("tomate", 0.17, (x, ZP, 0), m["coral2"], escala=(1, 1, 0.86), segs=24)
        for i in range(5):
            a = i / 5 * math.tau
            contorno_plano("folha", [(0, -0.018), (0.07, -0.03), (0.13, 0), (0.07, 0.03), (0, 0.018)], 0.012, (x, ZP, 0.14), rico(mat("folha", "#3f9a4a", "couro"), 0.4, 40.0), rot=a, curvar=3.0)
        cilindro("cabinho", 0.014, 0.07, (x, ZP, 0.14), m["escura"], 8)
    peca("tomate", 15.9, tomate)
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
    piscina(m)
    em("fundo_a")
    fundo("fundo_a", m, 0.0)
    em("fundo_b")
    fundo("fundo_b", m, L)
    em("pecas")
    pecas(m)


def luzes():
    for k in (-1, 0, 1, 2):
        o = k * L
        for x in (-6, -2, 2, 6):
            spot((o + x, -2.4, 9.6), (o + x, -5.2, 6.0), 620, "#ffe2b8", 56, 0.9, 0.2)
            luz("POINT", (o + x, -4.0, 3.2), None, 42, "#ffb25a", shadow_soft_size=0.12)
        for x, cor in ((-4, "#ff8a5c"), (0, "#7f8dff"), (4, "#ff9a4a"), (8, "#6f7dff")):
            spot((o + x, -3.4, 4.4), (o + x, -6.2, 0.9), 120, cor, 80, 0.9, 0.2)
        for x in (-4, 4):
            painel((o + x, 1.5, 9.0), (o + x, 0, -0.7), 560, "#fff0da", 7.5, 2.0)
            painel((o + x, 6.0, 4.5), (o + x, -4, 2.5), 46, "#8fa6ff", 7.5, 2.0)
    for x in range(-18, 22, 4):
        painel((x + 1.5, ZP + 1.0, 5.5), (x, ZP, 0), 78, "#fff0d6", 3, 1.2)
        painel((x - 1, ZP + 6, 2.8), (x, ZP, 0.3), 150, "#e6ebff", 4, 2)
        painel((x, ZP - 4, 3), (x, ZP, 0.6), 130, "#7f9dff", 4, 1.5)
