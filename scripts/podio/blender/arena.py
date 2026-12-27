# The podium's square, at night: a walled court with niches between fluted pilasters, the portal the teams come out of
# (a lit passage behind its doors), velvet drapes and banners, stands on both sides of the carpet and at the wings,
# urns of flowers, strings of bulbs under the sky (left open, for the fireworks). Origin: the podium's centre, on the
# floor; +z toward the camera. The podium itself comes apart (podio.py: one per size of team).
import bpy, math, random
from mathutils import Vector
import base
import rapido
from base import P, caixa, cilindro, esfera, tubo, malha, mat, em, marca
import pecas as p

FUNDO = -7.8      # the back wall's face
LADO = 12.6       # the side walls'
FRENTE = 7.0
MURO = 4.5
PORTAL_L, PORTAL_A = 2.7, 3.05
RALOS = ("piso", "fora")
MARGEM = 0.0008

def parede_fundo():
    g = p.m()
    muro = caixa("muro", LADO * 2 + 0.8, 0.7, MURO, (0, FUNDO - 0.35, 0), g["cal"])
    muro.data.materials.append(g["nicho"])
    # the bays between the pilasters: a niche each, arched
    vaos = [(-10.9, 2.0), (-8.2, 2.0), (-5.5, 2.0), (5.5, 2.0), (8.2, 2.0), (10.9, 2.0)]
    p.cortar(muro, [p.prisma_arco("nicho", 1.5, 2.9, 0.42, (x, FUNDO + 0.0, 0.75)) for x, _ in vaos], g["nicho"])
    porta = caixa("vao", PORTAL_L, 2, PORTAL_A + 0.001, (0, FUNDO - 0.4, -0.0005), g["cal2"])
    p.cortar(muro, [porta], g["cal2"])
    for x, _ in vaos:
        p.moldura_arco("arquivolta", 1.5, 2.9, 0.2, 0.12, (x, FUNDO, 0.75), g["cal2"])
        caixa("peitoril", 2.0, 0.24, 0.1, (x, FUNDO + 0.08, 0.66), g["cal2"], bevel=0.025)
        caixa("almofada_muro", 1.5, 0.05, 0.36, (x, FUNDO + 0.02, 0.2), g["cal2"], bevel=0.02)
    for x in (-12.25, -9.55, -6.85, -4.15, 4.15, 6.85, 9.55, 12.25):
        p.pilastra(x, FUNDO, MURO - 0.05)
    p.cornija(-LADO, LADO, FUNDO, MURO - 0.05)
    for a, b in ((-LADO, -2.6), (2.6, LADO)):
        p.balaustrada(a, b, FUNDO - 0.1, MURO + 0.42)
    for i, x in enumerate((-12.25, -9.55, -6.85, -4.15, 4.15, 6.85, 9.55, 12.25)):
        caixa("pedestal", 0.42, 0.42, 0.62, (x, FUNDO - 0.1, MURO + 0.4), g["cal2"], bevel=0.02)
        p.urna(x, FUNDO - 0.1, MURO + 1.02, 0.7, True, 20 + i)
    # in the niches: cups on pedestals, and statues' light under them
    for i, (x, _) in enumerate(vaos):
        if i in (1, 4):
            p.torno("pedestal_nicho", [(0.24, 0), (0.24, 0.08), (0.2, 0.11), (0.16, 0.14), (0.16, 0.74), (0.2, 0.78), (0.24, 0.82), (0.24, 0.9)], (x, FUNDO - 0.14, 0.76), g["cal"], 32)
            p.taca(x, FUNDO - 0.14, 1.66, 1.5)
        else:
            p.estandarte(x, FUNDO, 3.5, 1.0, 2.6, "estandarte-creme.png", semente=i, folga=-0.16)

def portal():
    g = p.m()
    for s in (-1, 1):
        p.coluna(s * (PORTAL_L / 2 + 0.42), FUNDO + 0.42, PORTAL_A + 0.42)
        p.coluna(s * (PORTAL_L / 2 + 1.12), FUNDO + 0.42, PORTAL_A + 0.42)
        caixa("ombreira", 0.24, 0.16, PORTAL_A, (s * (PORTAL_L / 2 + 0.12), FUNDO + 0.06, 0), g["cal2"], bevel=0.02)
        caixa("ombreira", 0.12, 0.22, PORTAL_A, (s * (PORTAL_L / 2 + 0.06), FUNDO + 0.09, 0), g["fio_ouro"], bevel=0.02)
        caixa("estilobata", 1.5, 1.0, 0.08, (s * (PORTAL_L / 2 + 0.77), FUNDO + 0.42, 0), g["pedra"], bevel=0.02)
    # the entablature over the columns and a rounded pediment with the crest
    y = PORTAL_A + 0.42
    L = PORTAL_L + 3.1
    for dy, d, h, k in ((0, 0.72, 0.16, "cal2"), (0.16, 0.66, 0.34, "nicho"), (0.5, 0.86, 0.1, "cal2"), (0.6, 0.98, 0.1, "cal")):
        caixa("entablamento", L + (d - 0.7), d, h, (0, FUNDO + d / 2, y + dy), g[k], bevel=0.025)
    p.texto("portal_nome", "PÓDIO", 0.2, 0.05, (0, FUNDO + 0.69, y + 0.33), g["ouro"], chanfro=0.004)
    for s in (-1, 1):
        for k in range(4):
            caixa("portal_losango", 0.1, 0.03, 0.1, (s * (0.95 + k * 0.42), FUNDO + 0.67, y + 0.28), g["ouro"], bevel=0.015, rz=math.pi / 4)
    y += 0.7
    n = 24
    r = 1.45
    frente, tras = FUNDO + 0.7, FUNDO - 0.1
    pts = [(math.cos(i / n * math.pi) * r * 1.35, math.sin(i / n * math.pi) * r * 0.86) for i in range(n + 1)]
    vs = [(x, frente, y + h) for x, h in pts] + [(x, tras, y + h) for x, h in pts]
    fs = [tuple(range(n + 1)), tuple(reversed(range(n + 1, 2 * n + 2)))] + [(i, i + n + 1, i + n + 2, i + 1) for i in range(n)]
    malha("frontao", vs, fs, g["nicho"], liso=False)
    # its moulded rim, along the curve
    for e, prof, k in ((0.16, 0.2, "cal2"), (0.06, 0.26, "fio_ouro")):
        tubo("frontao_borda", [(x * (1.0 + 0.02), frente - 0.02 + prof * 0.2, y + h * 1.02 + 0.02) for x, h in pts], e / 2, g[k], 12)
    p.torno("brasao", [(0.5, 0), (0.6, 0), (0.62, 0.03), (0.6, 0.07), (0.54, 0.08), (0.52, 0.05), (0.5, 0.05)], (0, frente, y + 0.62), g["ouro"], 56, rx=math.pi / 2)
    p.torno("brasao_esmalte", [(0.0, 0), (0.53, 0), (0.53, 0.048), (0.0, 0.056)], (0, frente, y + 0.62), g["klein_fundo"], 56, rx=math.pi / 2)
    p.texto("brasao_sigma", "∑", 0.56, 0.07, (0, frente + 0.075, y + 0.62), g["ouro"], chanfro=0.012)
    p.louros(0, frente + 0.03, y + 0.62, 0.78, g["ouro"], folhas=11)
    # velvet either side, on a brass rail
    for s in (-1, 1):
        pass
    # the passage behind: walls, runner, lamps, an arch at its end
    fora = FUNDO - 0.7
    F = 6.5
    for s in (-1, 1):
        caixa("corredor", 0.1, F, 3.3, (s * (PORTAL_L / 2 + 0.25), fora - F / 2, 0), g["cal"])
        for k in range(3):
            z = fora - 1.0 - k * 2.0
            caixa("corredor_pilar", 0.12, 0.3, 3.2, (s * (PORTAL_L / 2 + 0.16), z, 0), g["cal2"], bevel=0.02)
            caixa("arandela", 0.1, 0.16, 0.05, (s * (PORTAL_L / 2 + 0.06), z, 1.85), g["ouro"], bevel=0.01)
            esfera("arandela_luz", 0.1, (s * (PORTAL_L / 2 + 0.04), z, 2.0), g["lampada"], escala=(0.8, 1.2, 1), segs=14)
    caixa("corredor_teto", PORTAL_L + 0.6, F, 0.1, (0, fora - F / 2, 3.2), g["cal2"])
    caixa("corredor_fundo", PORTAL_L + 0.6, 0.1, 3.3, (0, fora - F, 0), g["nicho"])
    p.moldura_arco("corredor_arco", 1.6, 2.5, 0.18, 0.1, (0, fora - F + 0.05, 0), g["cal2"])
    p.texto("corredor_sigma", "∑", 0.9, 0.05, (0, fora - F + 0.09, 1.35), g["lampada"])

def portas():
    """The two leaves, shut (the page swings each on its hinge): panels framed in gold, long handles."""
    g = p.m()
    for s, nome in ((-1, "porta_e"), (1, "porta_d")):
        antes = set(bpy.data.objects)
        w = PORTAL_L / 2 - 0.01
        cx = s * w / 2 + s * 0.005
        caixa("folha", w, 0.09, PORTAL_A - 0.02, (cx, FUNDO - 0.1, 0.01), g["klein_fundo"], bevel=0.012)
        for y0, h in ((0.16, 0.8), (1.08, 1.12), (2.32, 0.58)):
            caixa("folha_quadro", w - 0.2, 0.03, h, (cx, FUNDO - 0.05, y0), g["fio_ouro"], bevel=0.012)
            caixa("folha_campo", w - 0.27, 0.045, h - 0.07, (cx, FUNDO - 0.05, y0 + 0.035), g["klein"], bevel=0.02)
        caixa("folha_losango", 0.26, 0.03, 0.26, (cx, FUNDO - 0.02, 1.5), g["fio_ouro"], bevel=0.02, rz=math.pi / 4)
        caixa("puxador", 0.05, 0.08, 0.7, (s * 0.12, FUNDO + 0.0, 1.0), g["fio_ouro"], bevel=0.02)
        base.para_animados(nome, antes)
        marca("pivo_" + nome, (s * PORTAL_L / 2, FUNDO - 0.1, 0), 0, grupo=nome, tipo="pivo")

def lados():
    g = p.m()
    for s in (-1, 1):
        L = FRENTE - FUNDO
        zc = (FRENTE + FUNDO) / 2
        x = s * LADO
        rot = -s * math.pi / 2
        muro = caixa("muro_lado", 0.7, L, MURO, (x + s * 0.35, zc, 0), g["cal"])
        n = 5
        p.cortar(muro, [p.prisma_arco("nicho", 1.5, 2.9, 0.42, (x, FUNDO + 0.9 + (i + 0.5) * (L - 1.6) / n, 0.75), rot) for i in range(n)], g["nicho"])
        for i in range(n + 1):
            z = FUNDO + 0.9 + i * (L - 1.6) / n
            p.pilastra(x, z, MURO - 0.05, rot)
            if i < n:
                zz = z + (L - 1.6) / n / 2
                p.moldura_arco("arquivolta_lado", 1.5, 2.9, 0.2, 0.12, (x, zz, 0.75), g["cal2"], rot)
                if i % 2 == 0:
                    p.estandarte(x, zz, 3.5, 1.0, 2.6, "estandarte-creme.png", rot, 40 + i, folga=-0.16)
        p.cornija(-L / 2, L / 2, 0, 0) if False else None
        for dx, d, h, k, dy in ((0, 0.2, 0.12, "cal2", 0), (0, 0.42, 0.1, "cal", 0.24), (0, 0.5, 0.09, "cal2", 0.34)):
            caixa("cornija_lado", d, L, h, (x - s * (d / 2 - 0.05), zc, MURO - 0.05 + dy), g[k], bevel=0.025)
        caixa("cornija_lado", 0.22, L, 0.14, (x - s * 0.07, zc, MURO + 0.06), g["cal"])

def piso():
    g = p.m()
    caixa("piso", LADO * 2, FRENTE - FUNDO + 0.7, 0.05, (0, (FRENTE + FUNDO) / 2 - 0.3, -0.05), g["assoalho"])
    # inlaid rings of dark wood and brass round the podium
    def anel(nome, r0, r1, y, k, n=128):
        vs, fs = [], []
        for i in range(n):
            a = i / n * math.tau
            vs += [(math.cos(a) * r0, 0.6 + math.sin(a) * r0 * 0.66, y), (math.cos(a) * r1, 0.6 + math.sin(a) * r1 * 0.66, y)]
        for i in range(n):
            j = (i + 1) % n
            fs.append((2 * i, 2 * j, 2 * j + 1, 2 * i + 1))
        o = malha(nome, vs, fs, g[k], liso=False)
        if o.data.polygons[0].normal.z < 0: o.data.flip_normals()
    anel("marchetaria", 7.0, 7.5, 0.003, "madeira_esc")
    anel("marchetaria", 7.08, 7.12, 0.005, "fio_ouro")
    anel("marchetaria", 7.38, 7.42, 0.005, "fio_ouro")
    # the runner from the gate, bordered
    for w, k, y in ((1.9, "fio_ouro", 0.008), (1.8, "klein", 0.011), (1.52, "creme", 0.013), (1.44, "damasco", 0.015)):
        caixa("passadeira", w, 7.6, 0.01, (0, FUNDO + 2.7, y - 0.01), g[k], bevel=0.003, segs=1)
    for i in range(7):
        caixa("passadeira_losango", 0.3, 0.3, 0.006, (0, FUNDO + 0.5 + i * 0.85, 0.013), g["fio_ouro"], rot=math.pi / 4)

def plateias():
    # behind the podium, either side of the carpet: in every shot of whoever is on it
    for s, nome in ((-1, "fundo_e"), (1, "fundo_d")):
        p.arquibancada(s * 4.55, -3.75, 0, 4, 6, nome, vao=0.88)
    # the wings, turned to the podium
    for s, nome in ((-1, "ala_e"), (1, "ala_d")):
        p.arquibancada(s * 8.95, 0.55, -s * 1.22, 3, 6, nome, cor="klein")

def adornos():
    g = p.m()
    # the carpet's rope, in two runs each side
    for s in (-1, 1):
        p.cordao([(s * 1.22, -6.6), (s * 1.22, -5.35), (s * 1.22, -4.1), (s * 1.22, -2.85)])
    for i, (x, z) in enumerate(((-2.1, -6.9), (2.1, -6.9))):
        p.urna(x, z, 0, 1.05, True, 3 + i)
    for i, (x, z) in enumerate(((-7.85, -2.85), (7.85, -2.85), (-7.6, 4.8), (7.6, 4.8))):
        caixa("pedestal_urna", 0.52, 0.52, 0.5, (x, z, 0), g["cal2"], bevel=0.03)
        caixa("pedestal_urna", 0.6, 0.6, 0.08, (x, z, 0.5), g["cal"], bevel=0.025)
        p.urna(x, z, 0.58, 1.1, True, 9 + i)
    # the lighting rig: two towers behind the wall, a truss across with its heads, the big screen hung under it
    em("metais_obj")
    for s in (-1, 1):
        p.trelica((s * 7.4, FUNDO - 1.1, 0), (s * 7.4, FUNDO - 1.1, 8.3), 0.4, 0.5)
    p.trelica((-7.8, FUNDO - 1.1, 8.1), (7.8, FUNDO - 1.1, 8.1), 0.34, 0.45)
    for i, x in enumerate((-6.4, -4.9, -3.4, 3.4, 4.9, 6.4)):
        p.refletor(x, FUNDO - 0.95, 7.9, 0, 0.7)
        marca(f"refletor_{i}", (x, FUNDO - 0.95, 7.5), 0, tipo="refletor")
    em("moveis")
    caixa("telao_moldura", 4.9, 0.2, 2.5, (0, FUNDO - 0.55, 5.25), g["preto"], bevel=0.05)
    caixa("telao_filete", 4.66, 0.04, 2.26, (0, FUNDO - 0.44, 5.37), g["fio_ouro"], bevel=0.02)
    em("telas")
    o = pano_plano("telao", 4.5, 2.1, (0, FUNDO - 0.4, 6.5))

def pano_plano(nome, w, h, pos):
    me = bpy.data.meshes.new(nome)
    me.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(name="uv")
    for li, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[li].uv = c
    o = base.objeto(nome, me)
    base.pintar(o, mat("tela", "#0a1e5e", "liso"))
    o.location = P(*pos)
    return o

def luzinhas():
    """Strings of bulbs from the wall to posts at the front, over the crowd: a warm roof of light under the sky."""
    g = p.m()
    rnd = random.Random(7)
    linhas = []
    for s in (-1, 1):
        for x0, x1 in ((6.85, 9.0), (9.55, 11.6), (12.2, 12.4)):
            linhas.append(((s * x0, FUNDO + 0.1, MURO + 1.0), (s * x1, FRENTE, 4.9)))
        linhas.append(((s * 12.4, -2.0, MURO + 0.5), (s * 6.85, FUNDO + 0.1, MURO + 0.9)))
        linhas.append(((s * 12.4, 3.0, MURO + 0.5), (s * 4.15, FUNDO + 0.1, MURO + 0.9)))
    verts, faces = [], []
    ico = bmesh_ico()
    for a, b in linhas:
        A, B = Vector(a), Vector(b)
        L = (B - A).length
        cai = 0.09 * L
        f = lambda t: tuple(A.lerp(B, t) - Vector((0, 0, cai * 4 * t * (1 - t))))
        em("fios")
        tubo("fio", [f(i / 24) for i in range(25)], 0.01, g["preto"], 5)
        n = int(L / 0.42)
        for i in range(1, n):
            q = f(i / n)
            b0 = len(verts)
            verts += [(q[0] + v[0] * 0.052, q[1] + v[1] * 0.052, q[2] - 0.075 + v[2] * 0.066) for v in ico[0]]
            faces += [tuple(b0 + k for k in fc) for fc in ico[1]]
    em("fios")
    malha("bulbos", verts, faces, g["lampada"], liso=True)

def bmesh_ico():
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)
    bm.verts.ensure_lookup_table()
    r = ([tuple(v.co) for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces])
    bm.free()
    return r

def construir():
    em("estrutura")
    piso(); parede_fundo(); lados()
    em("moveis")
    portal(); portas()
    em("moveis")
    plateias(); adornos(); luzinhas()

def _spot(nome, onde, alvo, energia, cor, ang, macio=0.5, raio=0.25):
    l = bpy.data.lights.new(nome, "SPOT")
    l.energy, l.color, l.spot_size, l.spot_blend, l.shadow_soft_size = energia, cor, ang, macio, raio
    o = bpy.data.objects.new(nome, l)
    o.location = P(*onde)
    o.rotation_euler = (P(*alvo) - P(*onde)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o

def _ponto(nome, onde, energia, cor, raio=0.12):
    l = bpy.data.lights.new(nome, "POINT")
    l.energy, l.color, l.shadow_soft_size = energia, cor, raio
    o = bpy.data.objects.new(nome, l)
    o.location = P(*onde)
    bpy.context.scene.collection.objects.link(o)
    return o

def luzes():
    """The lights by state: `acesa` (the show's: warm keys on the podium, the wall washed from below, the bulbs over the
    crowd), `penumbra` (the suspense: the night's blue, the bulbs low), `portao` (the passage's light alone, spilling
    out over the carpet: the page adds it in the team's colour). {state: ([lights], sky's colour, sky's strength)}"""
    w = bpy.data.worlds.new("noite")
    bpy.context.scene.world = w
    w.use_nodes = True
    quente, ambar, frio = (1.0, 0.84, 0.62), (1.0, 0.68, 0.36), (0.35, 0.5, 1.0)
    A = [
        _spot("chave", (3.6, 7.5, 8.5), (0, 0, 0.3), 5200, quente, 1.0, 0.7, 0.35),
        _spot("chave2", (-5.2, 7.0, 7.5), (0, -0.5, 0.4), 2600, (1.0, 0.9, 0.78), 1.1, 0.8, 0.4),
        _spot("contra_e", (-6.4, FUNDO - 0.9, 7.6), (-0.5, 0, 0.5), 1900, frio, 0.8, 0.6),
        _spot("contra_d", (6.4, FUNDO - 0.9, 7.6), (0.5, 0, 0.5), 1900, frio, 0.8, 0.6),
        _spot("portal", (0, -1.0, 6.5), (0, FUNDO, 2.4), 900, quente, 1.0, 0.8),
    ]
    for s in (-1, 1):
        A.append(_spot("plateia", (s * 3.0, 3.0, 7.5), (s * 5.0, -5.2, 1.0), 1500, quente, 1.0, 0.9, 0.5))
        A.append(_spot("ala", (s * 3.0, 4.0, 7.0), (s * 9.8, 0.4, 0.9), 1300, quente, 1.0, 0.9, 0.5))
    # the uplights at the pilasters' feet
    for x in (-9.55, -6.85, -4.15, 4.15, 6.85, 9.55):
        A.append(_spot("lavagem", (x, FUNDO + 0.75, 0.1), (x, FUNDO - 0.02, 3.4), 150, ambar, 1.5, 1.0, 0.1))
    for x in (-10.9, -8.2, -5.5, 5.5, 8.2, 10.9):
        A.append(_ponto("nicho", (x, FUNDO - 0.05, 3.2), 16, ambar, 0.06))
    bulbos = []
    for s in (-1, 1):
        for x, z in ((8, -4.5), (10.5, -2), (9.5, 2.5), (11, 5)):
            bulbos.append(_ponto("bulbos", (s * x, z, 4.3), 55, ambar, 0.5))
    C = []
    for k in range(3):
        for s in (-1, 1):
            C.append(_ponto("corredor", (s * 1.1, FUNDO - 1.7 - k * 2.0, 2.0), 42, quente, 0.12))
    B = [_ponto("lua", (-9, 3, 9), 420, frio, 1.5)]
    a = bpy.data.lights.new("vao", "AREA")
    a.energy, a.color, a.shape, a.size, a.size_y = 900, (1, 1, 1), "RECTANGLE", 2.4, 2.6
    o = bpy.data.objects.new("vao", a)
    o.location = P(0, FUNDO - 1.6, 1.5)
    o.rotation_euler = (P(0, 1, 0) - P(0, 0, 0.12)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    return {
        "acesa": (A + bulbos + C, (0.10, 0.17, 0.42), 0.9),
        "penumbra": (bulbos + C + B, (0.10, 0.17, 0.42), 0.5),
        "portao": ([o], (0, 0, 0), 0.0),
    }
