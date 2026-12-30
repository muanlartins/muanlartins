# The Sala de Análise (public/stream/analise.html): a sports round-table at night. A round stage with the tactics table
# at its front, the panel's desk curving behind it, the patient's chair and its light box at the right end, the video
# wall over everyone, the viewers' seats on both wings and the stadium lit outside the glass. Blue on the left, orange
# on the right, as the pitch's halves. Origin: the stage's centre, on the floor; +z toward the camera; metres.
import bpy, bmesh, math, random
from mathutils import Vector
import base, rapido
from base import P, caixa, cilindro, esfera, tubo, malha, mat, em, marca, almofada
import pecas as p

PALCO_Y = 0.18
MESA = (0.0, 1.35)           # the table's centre (x, z)
MESA_L, MESA_P, MESA_Y = 3.5, 2.9, 0.74 + PALCO_Y
ARCO = (0.0, 1.5)            # the desk's centre
R_BANCADA = 3.35
TELAO = dict(c=(0.0, 3.2), r=9.4, larg=7.6, baixo=1.95, alto=4.275)
RALOS = ("piso", "fora")
METAIS = ("aco", "cromo")

def m():
    return {
        "piso": mat("piso", "#1a2c6e", "tabuas", cor2="#1d327c", comprido=1.3, largura=1.3, junta="#0f1c4c", desloca=0),
        "palco": mat("palco", "#2747ad", "cal", escala=2.0),
        "palco2": mat("palco2", "#1d3893", "cal", escala=2.0),
        "parede": mat("parede", "#1b2f7c", "cal", escala=1.5),
        "parede2": mat("parede2", "#24409c", "tecido", escala=30),
        "ripa": mat("ripa", "#b8733f", "madeira", cor2="#9a5a2e", escala=1.2, veio="z"),
        "ripa_fundo": mat("ripa_fundo", "#2a1a1a", "liso"),
        "tampo": mat("tampo", "#c58550", "madeira", cor2="#b0713f", escala=1.1),
        "laca": mat("laca", "#e9edf8", "cal", escala=4.0),
        "klein": mat("klein", "#1f46bd", "tecido"),
        "laranja": mat("laranja", "#e8772a", "tecido"),
        "estofado": mat("estofado", "#f1ece0", "cal", escala=6),
        "preto": mat("preto", "#191c2c", "metal"),
        "vidro_mesa": mat("vidro_mesa", "#060b20", "liso"),
        "aco": mat("aco", "#59627a", "metal"),
        "cromo": mat("cromo", "#dfe5ee", "metal"),
        "led": mat("led", "#a9c2ff", "emissao", forca=5.0),
        "led_azul": mat("led_azul", "#2f6bff", "emissao", forca=3.2),
        "led_laranja": mat("led_laranja", "#ff7a14", "emissao", forca=2.2),
        "led_quente": mat("led_quente", "#ffd9a0", "emissao", forca=5.0),
        "gramado": mat("gramado", "#2f9a4a", "tabuas", cor2="#278a40", comprido=40, largura=2.4, junta="#278a40", desloca=0),
        "concreto": mat("concreto", "#33468c", "cal", escala=0.6),
        "torcida": torcida(),
        "papel": mat("papel", "#f7f4ea", "liso"),
        "folha": mat("folha", "#3d9455", "folha"),
        "barro": mat("barro", "#c56a3c", "terracota"),
    }

def torcida():
    """The far stands' people: a cell each, its shirt a colour of its own."""
    if "torcida" in base.MATS: return base.MATS["torcida"]
    mt = mat("torcida", "#5a6fb0", "liso")
    nt = mt.node_tree
    v = nt.nodes.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = 3.6
    tc = nt.nodes.new("ShaderNodeTexCoord"); nt.links.new(tc.outputs["Object"], v.inputs["Vector"])
    s = nt.nodes.new("ShaderNodeSeparateColor"); nt.links.new(v.outputs["Color"], s.inputs[0])
    r = nt.nodes.new("ShaderNodeValToRGB"); r.color_ramp.interpolation = "CONSTANT"
    e = r.color_ramp.elements
    e[0].position, e[0].color = 0, base._rgb("#1b2f7c")
    e[1].position, e[1].color = 0.3, base._rgb("#2f6bff")
    for pos, c in ((0.5, "#ff8a1f"), (0.66, "#b9c4e6"), (0.78, "#142463"), (0.9, "#ffd166")):
        k = e.new(pos); k.color = base._rgb(c)
    nt.links.new(s.outputs[0], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    return mt

# ------------------------------------------------------------- shapes
def arco(c, r, a):
    """A point `r` from c at angle a (radians; 0 behind, toward -z; positive to the right)."""
    return c[0] + math.sin(a) * r, c[1] - math.cos(a) * r

def faixa(nome, c, r0, r1, a0, a1, y0, y1, material, n=48, bevel=0.0):
    """A box bent along an arc: from r0 to r1, a0 to a1, y0 to y1."""
    bm = bmesh.new()
    cheio = abs(a1 - a0 - math.tau) < 1e-4
    N = n if cheio else n + 1
    an = []
    for i in range(N):
        a = a0 + (a1 - a0) * i / n
        an.append([bm.verts.new(P(*arco(c, r, a), y)) for r, y in ((r0, y0), (r1, y0), (r1, y1), (r0, y1))])
    for i in range(n):
        A, B = an[i], an[(i + 1) % N]
        for k in range(4):
            bm.faces.new((A[k], A[(k + 1) % 4], B[(k + 1) % 4], B[k]))
    if not cheio:
        bm.faces.new(an[0]); bm.faces.new(list(reversed(an[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel:
        bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.7], offset=bevel, segments=2, profile=0.5, affect="EDGES", clamp_overlap=True)
    return rapido._pronto(nome, bm, material, (0, 0, 0), 0, 0, 0, liso=True, vivo=math.radians(45))

def chanfrado(L, D, corte):
    x, z = L / 2, D / 2
    return [(-x + corte, z), (x - corte, z), (x, z - corte), (x, -z + corte), (x - corte, -z), (-x + corte, -z), (-x, -z + corte), (-x, z - corte)]

def prisma(nome, pts, c, y0, y1, material, bevel=0.0, k0=1.0):
    """An upright prism over pts (x, z about c); k0 scales its foot (a tapered body)."""
    bm = bmesh.new()
    b = [bm.verts.new(P(c[0] + x * k0, c[1] + z * k0, y0)) for x, z in pts]
    t = [bm.verts.new(P(c[0] + x, c[1] + z, y1)) for x, z in pts]
    n = len(pts)
    bm.faces.new(b); bm.faces.new(t)
    for i in range(n): bm.faces.new((b[i], b[(i + 1) % n], t[(i + 1) % n], t[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=3, profile=0.5, affect="EDGES", clamp_overlap=True)
    return rapido._pronto(nome, bm, material, (0, 0, 0), 0, 0, 0, liso=True, vivo=math.radians(35))

def painel(nome, w, h, pos, rot=0.0):
    """A flat screen the page paints (its UV map upright), facing `rot`."""
    me = bpy.data.meshes.new(nome)
    me.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(name="uv")
    for li, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[li].uv = q
    o = base.objeto(nome, me); base.pintar(o, mat("tela", "#0a1e5e", "liso"))
    base._transformar(o, pos, rot)
    return o

# ------------------------------------------------------------- the set
def piso():
    g = m()
    caixa("piso", 21, 17, 0.05, (0, 0.6, -0.05), g["piso"])
    c = (0, 0)
    faixa("palco", c, 0.0001, 5.1, 0, math.tau, 0, PALCO_Y, g["palco"], 96, 0.0)
    faixa("palco_borda", c, 5.08, 5.22, 0, math.tau, 0, PALCO_Y + 0.004, g["preto"], 96)
    # the stage's edge lit, half in each team's colour
    faixa("palco_led", c, 5.2, 5.24, math.pi, math.tau, 0.06, 0.12, g["led_azul"], 60)
    faixa("palco_led", c, 5.2, 5.24, 0, math.pi, 0.06, 0.12, g["led_laranja"], 60)
    # painted rings and ticks, a dial's
    for r0, r1, k in ((4.62, 4.68, "laca"), (4.2, 4.56, "palco2")):
        faixa("anel", c, r0, r1, 0, math.tau, PALCO_Y - 0.01, PALCO_Y + 0.004, g[k], 96)
    for i in range(48):
        a = i / 48 * math.tau
        l = 0.26 if i % 4 == 0 else 0.13
        x, z = arco(c, 4.38, a)
        caixa("tique", 0.03, l, 0.008, (x, z, PALCO_Y), g["laca"], rot=-a)

def mesa():
    g = m()
    pts = chanfrado(MESA_L, MESA_P, 0.5)
    y = MESA_Y
    prisma("mesa_pe", chanfrado(MESA_L - 0.9, MESA_P - 0.9, 0.38), MESA, PALCO_Y, y - 0.2, g["palco2"], 0.03, 0.86)
    prisma("mesa_base", chanfrado(MESA_L - 0.55, MESA_P - 0.55, 0.4), MESA, PALCO_Y, PALCO_Y + 0.08, g["preto"], 0.02)
    prisma("mesa_corpo", pts, MESA, y - 0.2, y - 0.012, g["laca"], 0.03)
    prisma("mesa_aro", chanfrado(MESA_L - 0.14, MESA_P - 0.14, 0.47), MESA, y - 0.03, y, g["preto"], 0.008)
    prisma("mesa_vidro", chanfrado(MESA_L - 0.26, MESA_P - 0.26, 0.44), MESA, y - 0.03, y + 0.004, g["vidro_mesa"])
    # a line of light under the top, blue half and orange half
    for s, k in ((-1, "led_azul"), (1, "led_laranja")):
        met = [(0, MESA_P / 2), (s * (MESA_L / 2 - 0.5), MESA_P / 2), (s * MESA_L / 2, MESA_P / 2 - 0.5), (s * MESA_L / 2, -MESA_P / 2 + 0.5), (s * (MESA_L / 2 - 0.5), -MESA_P / 2), (0, -MESA_P / 2)]
        tubo("mesa_led", [(MESA[0] + x * 0.965, MESA[1] + z * 0.96, y - 0.215) for x, z in met], 0.02, g[k], 8)
    p.texto("mesa_nome", "SALA DE ANÁLISE", 0.105, 0.02, (MESA[0], MESA[1] + MESA_P / 2 + 0.006, y - 0.108), g["klein"], chanfro=0.002)
    marca("mesa", (MESA[0], MESA[1], y + 0.004), tipo="mesa", largura=MESA_L - 0.26, fundo=MESA_P - 0.26)

A = math.radians
LUGARES = {"comentarista_1": A(-51), "apresentador": A(-17), "comentarista_2": A(17), "paciente": A(55)}
R_GENTE = R_BANCADA + 0.72

def bancada():
    g = m()
    a0, a1 = A(-69), A(34)
    y = PALCO_Y + 0.76
    # the front: fluted wood between lacquer bands, a warm line under the top
    faixa("bancada_corpo", ARCO, R_BANCADA - 0.02, R_BANCADA + 0.05, a0, a1, PALCO_Y, y - 0.05, g["ripa_fundo"], 64)
    n = 92
    for i in range(n):
        a = a0 + (a1 - a0) * (i + 0.5) / n
        x, z = arco(ARCO, R_BANCADA - 0.045, a)
        caixa("bancada_ripa", 0.042, 0.05, y - PALCO_Y - 0.2, (x, z, PALCO_Y + 0.1), g["ripa"], bevel=0.012, segs=2, rot=-a)
    faixa("bancada_rodape", ARCO, R_BANCADA - 0.09, R_BANCADA + 0.06, a0, a1, PALCO_Y, PALCO_Y + 0.1, g["laca"], 64, 0.012)
    faixa("bancada_led", ARCO, R_BANCADA - 0.075, R_BANCADA - 0.05, a0, a1, y - 0.085, y - 0.06, g["led_quente"], 64)
    faixa("bancada_tampo", ARCO, R_BANCADA - 0.13, R_BANCADA + 0.5, a0 - 0.012, a1 + 0.012, y - 0.05, y, g["laca"], 64, 0.018)
    faixa("bancada_couro", ARCO, R_BANCADA + 0.02, R_BANCADA + 0.4, a0 + 0.03, a1 - 0.03, y - 0.01, y + 0.006, g["klein"], 64)
    for a in (a0 + 0.02, a1 - 0.02):
        x, z = arco(ARCO, R_BANCADA + 0.22, a)
        caixa("bancada_lado", 0.06, 0.5, y - PALCO_Y - 0.05, (x, z, PALCO_Y), g["laca"], bevel=0.015, rot=-a)
    # what's on it
    for i, (nome, a) in enumerate(LUGARES.items()):
        if nome == "paciente": continue
        x, z = arco(ARCO, R_BANCADA + 0.1, a + 0.115)
        caneca(x, z, y + 0.006, ("klein", "laranja", "laca")[i])
        x, z = arco(ARCO, R_BANCADA + 0.14, a - 0.12)
        microfone(x, z, y + 0.006, -a)
        x, z = arco(ARCO, R_BANCADA + 0.2, a)
        for k in range(3):
            caixa("folha_papel", 0.21, 0.28, 0.004, (x + k * 0.006, z, y + 0.006 + k * 0.004), g["papel"], rot=-a + (k - 1) * 0.12)
    # stools: seat, back, column, foot
    for nome, a in LUGARES.items():
        x, z = arco(ARCO, R_GENTE, a)
        if nome != "paciente":
            banqueta(x, z, -a)
        marca(nome, (x, z, PALCO_Y), -a, tipo="lugar", papel=nome, giro=-a, piso=PALCO_Y, assento=PALCO_Y + 0.5)

def caneca(x, z, y, k):
    g = m()
    p.torno("caneca", [(0.0, 0.0), (0.045, 0.0), (0.05, 0.01), (0.05, 0.1), (0.046, 0.105), (0.042, 0.1), (0.042, 0.02), (0.0, 0.02)], (x, z, y), g[k], 24)
    tubo("caneca_asa", [(x + 0.048 + 0.03 * math.sin(t / 8 * math.pi), z, y + 0.022 + 0.06 * t / 8) for t in range(9)], 0.008, g[k], 8)

def microfone(x, z, y, rot):
    g = m()
    s, c = math.sin(rot), math.cos(rot)
    cilindro("mic_base", 0.055, 0.018, (x, z, y), g["preto"], 24, bevel=0.005)
    pts = [(x, z, y + 0.01), (x, z, y + 0.12), (x - s * 0.03, z - c * 0.03, y + 0.2), (x - s * 0.09, z - c * 0.09, y + 0.25)]
    tubo("mic_haste", pts, 0.007, g["preto"], 8)
    esfera("mic_bola", 0.036, pts[-1], g["preto"], segs=14)

def banqueta(x, z, rot):
    g = m()
    y = PALCO_Y + 0.4
    s, c = math.sin(rot), math.cos(rot)
    cilindro("banq_base", 0.24, 0.03, (x, z, PALCO_Y), g["cromo"], 32, bevel=0.01)
    cilindro("banq_haste", 0.035, y - PALCO_Y, (x, z, PALCO_Y), g["cromo"], 16)
    almofada("banq_assento", 0.52, 0.48, 0.12, (x, z, y), g["klein"], rot=rot, fofura=0.25)
    almofada("banq_encosto", 0.5, 0.1, 0.52, (x - s * 0.27, z - c * 0.27, y + 0.14), g["klein"], rot=rot, fofura=0.1)

def paciente():
    """The patient's chair (a clinic's: cream leather on a chrome foot) and the light box on its stand beside it."""
    g = m()
    a = LUGARES["paciente"]
    x, z = arco(ARCO, R_GENTE, a)
    rot = -a
    s, c = math.sin(rot), math.cos(rot)
    at = lambda lx, lz, y: (x + lx * c + lz * s, z - lx * s + lz * c, y)
    y = PALCO_Y + 0.38
    cilindro("pac_base", 0.36, 0.04, (x, z, PALCO_Y), g["cromo"], 40, bevel=0.012)
    cilindro("pac_haste", 0.06, 0.32, (x, z, PALCO_Y + 0.02), g["cromo"], 20)
    caixa("pac_quadro", 0.62, 0.62, 0.07, at(0, 0.02, y - 0.06), g["preto"], bevel=0.025, rot=rot)
    almofada("pac_assento", 0.62, 0.62, 0.14, at(0, 0.03, y), g["estofado"], rot=rot, fofura=0.25)
    for k in range(3):
        almofada("pac_encosto", 0.58, 0.13, 0.25, at(0, -0.32 - k * 0.035, y + 0.14 + k * 0.235), g["estofado"], rot=rot, rx=-0.12, fofura=0.15)
    almofada("pac_cabeceira", 0.4, 0.13, 0.17, at(0, -0.44, y + 0.86), g["laranja"], rot=rot, rx=-0.12, fofura=0.2)
    for l in (-1, 1):
        tubo("pac_braco", [at(l * 0.33, -0.22, y - 0.02), at(l * 0.39, -0.2, y + 0.22), at(l * 0.39, 0.18, y + 0.24), at(l * 0.39, 0.24, y + 0.2)], 0.018, g["cromo"], 10)
        almofada("pac_apoio", 0.09, 0.4, 0.06, at(l * 0.39, 0.0, y + 0.235), g["estofado"], rot=rot, fofura=0.2)
    # the light box
    bx, bz, br = 4.55, -1.95, A(-34)
    s2, c2 = math.sin(br), math.cos(br)
    bt = lambda lx, lz, yy: (bx + lx * c2 + lz * s2, bz - lx * s2 + lz * c2, yy)
    L, H, Y = 1.72, 1.28, PALCO_Y + 1.12
    caixa("rx_caixa", L + 0.16, 0.13, H + 0.16, bt(0, -0.08, Y - 0.08), g["laca"], bevel=0.035, rot=br)
    caixa("rx_aro", L + 0.05, 0.03, H + 0.05, bt(0, -0.02, Y - 0.025), g["preto"], bevel=0.01, rot=br)
    painel("negatoscopio", L, H, bt(0, 0.002, Y + H / 2), br)
    for l in (-1, 1):
        tubo("rx_pe", [bt(l * 0.62, -0.1, PALCO_Y + 0.05), bt(l * 0.62, -0.1, Y)], 0.028, g["cromo"], 12)
        caixa("rx_sapata", 0.09, 0.56, 0.05, bt(l * 0.62, -0.1, PALCO_Y), g["preto"], bevel=0.018, rot=br)
    for k in range(3):
        caixa("rx_grampo", 0.12, 0.04, 0.05, bt((k - 1) * 0.52, 0.0, Y + H + 0.0), g["cromo"], bevel=0.01, rot=br)
    marca("negatoscopio", bt(0, 0, Y + H / 2), br, tipo="negatoscopio", largura=L, altura=H, giro=br)

def telao():
    g = m()
    T = TELAO
    meio = math.asin(T["larg"] / 2 / T["r"])
    b, t = T["baixo"], T["baixo"] + T["alto"]
    c, r = T["c"], T["r"]
    faixa("telao_corpo", c, r + 0.03, r + 0.3, -meio - 0.02, meio + 0.02, b - 0.16, t + 0.16, g["preto"], 64, 0.03)
    for y0, y1 in ((b - 0.13, b - 0.015), (t + 0.015, t + 0.13)):
        faixa("telao_aro", c, r - 0.05, r + 0.06, -meio - 0.017, meio + 0.017, y0, y1, g["laca"], 64, 0.02)
    for s, k in ((-1, "led_azul"), (1, "led_laranja")):
        e, f = sorted((s * (meio + 0.004), s * (meio + 0.016)))
        faixa("telao_aro", c, r - 0.05, r + 0.06, e, f, b - 0.13, t + 0.13, g["laca"], 2)
        e, f = sorted((s * (meio + 0.026), s * (meio + 0.032)))
        faixa("telao_led", c, r - 0.02, r + 0.02, e, f, b - 0.1, t + 0.1, g[k], 2)
    # the screen itself
    n = 48
    vs, fs, uvs = [], [], []
    for i in range(n + 1):
        x, z = arco(c, r, -meio + 2 * meio * i / n)
        vs += [tuple(P(x, z, b)), tuple(P(x, z, t))]
    for i in range(n): fs.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    em("telas")
    me = bpy.data.meshes.new("telao"); me.from_pydata(vs, [], fs)
    uv = me.uv_layers.new(name="uv")
    for q in me.polygons:
        for li in q.loop_indices:
            k = me.loops[li].vertex_index
            uv.data[li].uv = ((k // 2) / n, k % 2)
    o = base.objeto("telao", me); base.pintar(o, mat("tela", "#0a1e5e", "liso"))
    for q in me.polygons: q.use_smooth = True
    em("moveis")
    x, z = arco(c, r, 0)
    marca("telao", (x, z, (b + t) / 2), tipo="telao", largura=T["larg"], altura=T["alto"])

def ripado(x0, z0, x1, z1, y0, y1, passo=0.12):
    """A slatted wall between two points, warm wood over a dark back, facing the stage."""
    g = m()
    d = Vector((x1 - x0, z1 - z0)); L = d.length; d.normalize()
    rot = math.atan2(-d.y, d.x)
    if Vector((math.sin(rot), math.cos(rot))).dot(Vector((-(x0 + x1) / 2, 2 - (z0 + z1) / 2))) < 0: rot += math.pi
    nx, nz = math.sin(rot), math.cos(rot)
    mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
    caixa("ripado_fundo", L, 0.12, y1 - y0, (mx - nx * 0.06, mz - nz * 0.06, y0), g["ripa_fundo"], rot=rot)
    n = int(L / passo)
    for i in range(n):
        t = (i + 0.5) / n * L
        caixa("ripado", 0.066, 0.07, y1 - y0, (x0 + d.x * t + nx * 0.03, z0 + d.y * t + nz * 0.03, y0), g["ripa"], bevel=0.012, segs=2, rot=rot)

def paredes():
    g = m()
    Z = -7.0
    ALTO = 6.7
    caixa("parede_fundo", 12.6, 0.3, ALTO, (0, Z - 0.15, 0), g["parede"])
    # acoustic panels behind the wall's edges, in the identity's 45° cut
    for s in (-1, 1):
        ripado(s * 4.35, Z + 0.72, s * 5.7, Z + 0.72, 0, ALTO)
        caixa("quina", 0.16, 0.9, ALTO, (s * 5.8, Z + 0.42, 0), g["laca"], bevel=0.03)
        k = "led_azul" if s < 0 else "led_laranja"
        caixa("quina_led", 0.05, 0.05, ALTO - 0.6, (s * 5.8, Z + 0.9, 0.3), g[k])
    caixa("sob_telao", 7.9, 0.5, 1.7, (0, Z + 0.7, 0), g["parede2"], bevel=0.03)
    for i in range(13):
        caixa("sob_telao_painel", 0.52, 0.05, 1.3, ((i - 6) * 0.6, Z + 0.97, 0.22), g["parede2"], bevel=0.022)
    # the wings: glass from a sill up, mullions, a slatted return at the front
    for s in (-1, 1):
        x0, z0, x1, z1 = s * 5.95, Z + 0.55, s * 9.3, -1.6
        d = Vector((x1 - x0, z1 - z0)); L = d.length; d.normalize()
        rot = math.atan2(-d.y, d.x)
        mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
        caixa("peitoril", L, 0.34, 0.62, (mx, mz, 0), g["parede2"], bevel=0.03, rot=rot)
        caixa("peitoril_tampo", L, 0.46, 0.06, (mx, mz, 0.62), g["tampo"], bevel=0.02, rot=rot)
        caixa("verga", L, 0.34, 0.9, (mx, mz, ALTO - 0.9), g["parede2"], bevel=0.03, rot=rot)
        for i in range(5):
            t = i / 4 * L
            caixa("montante", 0.1, 0.2, ALTO - 1.5, (x0 + d.x * t, z0 + d.y * t, 0.66), g["laca"], bevel=0.025, rot=rot)
        caixa("travessa", L, 0.12, 0.07, (mx, mz, 4.3), g["laca"], bevel=0.02, rot=rot)
        ripado(x1, z1, s * 9.6, 3.4, 0, ALTO)
        caixa("parede_lado", 0.3, 6.2, ALTO, (s * 9.95, 5.4, 0), g["parede"])
        planta(s * 6.7, -4.95 , 0, 1.25, 5 + s)

def planta(x, z, y, k, semente):
    g = m()
    rnd = random.Random(semente)
    p.torno("vaso", [(0, 0), (0.17 * k, 0), (0.24 * k, 0.4 * k), (0.26 * k, 0.42 * k), (0.26 * k, 0.47 * k), (0.22 * k, 0.47 * k), (0.21 * k, 0.42 * k), (0, 0.42 * k)], (x, z, y), g["barro"], 28)
    for i in range(20):
        a = i * 2.39996; ab = rnd.uniform(0.22, 0.72); H = rnd.uniform(0.75, 1.35) * k
        w = 0.085 * k
        pts = []
        for t in range(9):
            u = t / 8
            r = ab * k * u ** 1.6
            h = 0.42 * k + H * (u - 0.34 * u ** 3 * ab * 1.6)
            l = w * math.sin(min(1, u * 1.02 + 0.06) * math.pi) ** 0.7 + 0.004
            for sg in (-1, 1):
                pts.append((x + math.cos(a) * r - math.sin(a) * l * sg, z + math.sin(a) * r + math.cos(a) * l * sg, y + h + abs(0) ))
        o = malha("planta", pts, [(2 * t, 2 * t + 1, 2 * t + 3, 2 * t + 2) for t in range(8)], g["folha"], liso=True)
        rapido.engrossar(o, 0.006)

def plateia():
    """The viewers' wings: two stepped rows of cinema seats, turned to the stage, a light along each step."""
    g = m()
    for s, nome in ((-1, "esq"), (1, "dir")):
        cx, cz, rot = s * 6.35, 0.15, -s * A(50)
        sn, c = math.sin(rot), math.cos(rot)
        at = lambda lx, lz, y: (cx + lx * c + lz * sn, cz - lx * sn + lz * c, y)
        por, vao, passo = 4, 0.86, 1.05
        W = por * vao + 0.4
        for f in range(2):
            y = 0.24 + f * 0.5
            zc = -f * passo
            caixa("tablado", W, passo, y, at(0, zc - 0.1, 0), g["palco2"], bevel=0.02, rot=rot)
            caixa("tablado_tampo", W + 0.04, passo + 0.04, 0.04, at(0, zc - 0.08, y), g["tampo"], bevel=0.012, rot=rot)
            caixa("tablado_led", W - 0.1, 0.02, 0.035, at(0, zc + passo / 2 - 0.09, y - 0.07), g["led_azul" if s < 0 else "led_laranja"], rot=rot)
            for i in range(por):
                lx = (i - (por - 1) / 2) * vao
                yy = y + 0.04
                almofada("pol_assento", 0.66, 0.56, 0.16, at(lx, zc - 0.12, yy + 0.24), g["klein" if s < 0 else "laranja"], rot=rot, fofura=0.25)
                almofada("pol_encosto", 0.66, 0.15, 0.66, at(lx, zc - 0.44, yy + 0.32), g["klein" if s < 0 else "laranja"], rot=rot, rx=-0.1, fofura=0.12)
                caixa("pol_base", 0.5, 0.42, 0.24, at(lx, zc - 0.14, yy), g["preto"], bevel=0.02, rot=rot)
                x, z, _ = at(lx, zc - 0.1, 0)
                marca(f"plateia_{nome}_{f}_{i}", (x, z, yy + 0.4), rot, tipo="plateia", lado=nome, fila=f, giro=rot, assento=yy + 0.4)
        for l in (-1, 1):
            caixa("tablado_lado", 0.08, passo * 2 + 0.1, 1.0, at(l * (W / 2 + 0.04), -passo / 2 - 0.1, 0), g["laca"], bevel=0.03, rot=rot)

def teto():
    g = m()
    em("metais_obj")
    # a halo over the table, and the lighting truss
    em("moveis")
    faixa("halo", (MESA[0], MESA[1] - 0.6), 2.3, 2.46, 0, math.tau, 5.75, 5.9, g["laca"], 80, 0.02)
    faixa("halo_led", (MESA[0], MESA[1] - 0.6), 2.32, 2.44, 0, math.tau, 5.735, 5.752, g["led"], 80)
    for i in range(4):
        x, z = arco((MESA[0], MESA[1] - 0.6), 2.38, i * math.pi / 2 + math.pi / 4)
        tubo("halo_cabo", [(x, z, 5.88), (x, z, 7.6)], 0.012, g["preto"], 6)
    for z in (-3.6, 1.6):
        p.trelica((-8.6, z, 6.75), (8.6, z, 6.75), 0.34, 0.5)
    for x in (-7, -5.4, -3.6, 3.6, 5.4, 7):
        p.refletor(x, -3.45, 6.55, 0, 0.8)
    for x in (-6.2, -3.8, 3.8, 6.2):
        p.refletor(x, 1.75, 6.55, 0, 0.9)

def estadio():
    """Outside the glass: the pitch's far side, the stands around it and the floodlights, at the depth they'd be."""
    g = m()
    em("estrutura")
    caixa("fora_gramado", 90, 40, 0.05, (0, -30, -3.6), g["gramado"])
    c = (0, -14)
    for k in range(3):
        r = 32 + k * 5.2
        y = -3.0 + k * 3.7
        faixa("fora_muro", c, r - 0.3, r + 0.4, A(-100), A(100), y - 1.2, y + 0.55, g["concreto"], 72)
        # the slope of people
        n = 72; vs, fs = [], []
        for i in range(n + 1):
            a = A(-100) + A(200) * i / n
            for rr, yy in ((r, y + 0.3), (r + 4.9, y + 3.0)):
                x, z = arco(c, rr, a); vs.append((x, z, yy))
        for i in range(n): fs.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
        o = malha("fora_gente", vs, fs, g["torcida"], liso=False)
    faixa("fora_cobertura", c, 44.5, 50, A(-100), A(100), 11.4, 12.0, g["concreto"], 72)
    faixa("fora_cobertura_led", c, 44.4, 44.6, A(-100), A(100), 11.2, 11.5, g["led"], 72)
    for a in (-62, -46, -30, 30, 46, 62):
        x, z = arco(c, 47, A(a))
        for i in range(5):
            for j in range(3):
                xx, zz = arco(c, 47, A(a) + (i - 2) * 0.024)
                esfera("fora_holofote", 0.46, (xx, zz, 14.6 + j * 1.1), g["led"], segs=8)
        caixa("fora_mastro", 0.5, 0.5, 3.0, (x, z, 11.8), g["concreto"])

def construir():
    em("estrutura")
    piso(); paredes(); estadio()
    em("moveis")
    mesa(); bancada(); paciente(); telao(); plateia(); teto()
    # flat screens belong to the page
    for o in list(bpy.data.collections["moveis"].objects):
        if o.name.startswith("negatoscopio") and o.type == "MESH":
            bpy.data.collections["moveis"].objects.unlink(o); bpy.data.collections["telas"].objects.link(o)

def _luz(tipo, nome, onde, alvo, energia, cor, **k):
    l = bpy.data.lights.new(nome, tipo); l.energy, l.color = energia, cor
    for a, b in k.items(): setattr(l, a, b)
    o = bpy.data.objects.new(nome, l); o.location = P(*onde)
    if alvo: o.rotation_euler = (P(*alvo) - P(*onde)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o

def luzes():
    """{state: ([lights], sky's colour, strength, whether what glows glows)}: `acesa` the show's, `penumbra` the
    analysis's (the room goes down, the screens and lines stay), `portao` the table's own light alone (the page adds it)."""
    w = bpy.data.worlds.new("noite"); bpy.context.scene.world = w; w.use_nodes = True
    neutro, azul, lar, quente = (1.0, 0.95, 0.88), (0.25, 0.45, 1.0), (1.0, 0.5, 0.18), (1.0, 0.74, 0.45)
    S = lambda n, o, a, e, c, ang, r=0.4: _luz("SPOT", n, o, a, e, c, spot_size=ang, spot_blend=0.8, shadow_soft_size=r)
    Q = lambda n, o, a, e, c, x, y: _luz("AREA", n, o, a, e, c, shape="RECTANGLE", size=x, size_y=y)
    A_ = [
        Q("chave", (-1.5, 7.5, 6.4), (0, -1.0, 0.8), 760, neutro, 4, 2),
        Q("enche", (3.5, 7.5, 5.0), (0.5, -1.0, 0.8), 260, (0.8, 0.88, 1.0), 4, 2),
        S("mesa", (0, 1.0, 6.3), (0, 1.3, 0.9), 420, neutro, 1.0),
        S("azul", (-7.0, -3.0, 6.3), (-2.0, -0.6, 0.6), 1100, azul, 1.1), S("laranja", (7.0, -3.0, 6.3), (2.2, -0.6, 0.6), 900, lar, 1.1),
        S("plateia_e", (-3.4, 3.4, 6.4), (-6.6, -0.2, 0.9), 520, neutro, 1.0), S("plateia_d", (3.4, 3.4, 6.4), (6.6, -0.2, 0.9), 520, neutro, 1.0),
        S("rx", (3.0, 1.5, 6.2), (4.4, -1.9, 1.7), 220, neutro, 0.6),
    ]
    for s in (-1, 1):
        for x in (4.7, 5.35):
            A_.append(S("lava", (s * x, -5.75, 0.15), (s * x, -6.26, 5.0), 130, quente, 1.4, 0.1))
        for z in (-0.6, 1.0, 2.6):
            A_.append(S("lava", (s * 9.0, z, 0.15), (s * 9.5, z, 5.0), 110, quente, 1.4, 0.1))
    F = lambda n, e: _luz("AREA", n, (0, -26, 22), (0, -34, -3), e, (0.86, 0.92, 1.0), shape="RECTANGLE", size=50, size_y=14)
    fora, fora_f = [F("fora", 9000)], [F("fora_f", 3600)]
    tela = [Q("tela", (0, -5.9, 4.1), (0, 0, 2.2), 230, (0.62, 0.78, 1.0), 7.2, 4.0), Q("tela_rx", (4.5, -1.8, 1.95), (3.2, 0.2, 1.6), 22, (0.8, 0.92, 1.0), 1.6, 1.2)]
    fraca = [S("azul_f", (-7.0, -3.0, 6.3), (-2.0, -0.6, 0.6), 330, azul, 1.1), S("laranja_f", (7.0, -3.0, 6.3), (2.2, -0.6, 0.6), 270, lar, 1.1)]
    mesa_l = [Q("holo", (MESA[0], MESA[1], MESA_Y + 0.12), (MESA[0], MESA[1] - 0.001, 6), 150, (1, 1, 1), 3.0, 2.4)]
    return {
        "acesa": (A_ + fora + tela, (0.05, 0.09, 0.25), 0.7, True),
        "penumbra": (fora_f + tela + fraca, (0.03, 0.05, 0.16), 0.5, True),
        "portao": (mesa_l, (0, 0, 0), 0.0, False),
    }
