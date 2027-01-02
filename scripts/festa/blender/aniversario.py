# The birthday set (festa/aniversario.js, 2026-12-31, Luan: "consideravelmente melhorar a festa de aniversário… uma mesa
# de bolo mais bem feita… um evento digno"): what's put up on the dance floor when someone's birthday is on, built like
# the rooms (construir.py aniversario) but as pieces the page brings in one by one. In its own coordinates: the table's
# middle at the origin, its front (the guests, the camera) toward +z; the page turns it to face the yard.
#
# Each piece is one object of the "animados" collection (its origin on its mark), all baked into one texture:
#   mesa       the long table: cloth in box pleats under swags, trays, towers and jars of sweets, soda and cups
#   bolo, bolo_cortado   the four-tier cake, whole and with its first slices gone (the layers show)
#   fatia      a slice on its plate, for the guests' hands
#   painel, arco_esq, arco_dir   the round panel (the page writes the name on it) between two arched ones
#   letra_0…7  PARABÉNS in gold over the panel
#   pipoca     the popcorn cart; presente_0…3 the gifts the chat brings; chapeu the party hat; puff a gift's stand
# The balloons are the page's (glossy, each inflating on its own): their places are in the "baloes" mark.
import json, math, os, random
import bpy
from mathutils import Vector
from base import P, caixa, mat, em, marca, malha, para_animados, aplicar, objeto, pintar, _ligar
import moveis_cozinha as mc

FONTE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "brand", "fonts"))
MARGEM = 0.0012
L, FUNDO, H = 3.5, 0.95, 0.66  # the table
TAU = math.tau

def _m():
    m = mc._m()
    m.update({
        "rosa": mat("rosa_festa", "#f2a0b5", "liso"),
        "terra": mat("terracota_festa", "#d9714a", "liso"),
        "creme": mat("creme_festa", "#fbf1dd", "liso"),
        "azulc": mat("azul_claro_festa", "#9db4ff", "liso"),
        "amarelo": mat("amarelo_festa", "#ffc93d", "liso"),
        "verde": mat("verde_festa", "#6fbf73", "liso"),
        "verm": mat("vermelho_festa", "#d23b3b", "liso"),
        "massa": mat("massa_bolo", "#e9b56b", "tecido", cor2="#dda257"),
        "recheio": mat("recheio_bolo", "#5b2f1c", "liso"),
        "morango": mat("morango", "#d8263a", "liso"),
        "folha": mat("folha_morango", "#4f9a3f", "liso"),
        "pet": mat("garrafa_verde", "#2f7a45", "liso"),
        "guarana": mat("guarana", "#c9772a", "liso"),
        "milho": mat("pipoca", "#fff3cf", "tecido", cor2="#ffe39a"),
        "tecido_klein": mat("tecido_klein", "#2647b3", "tecido"),
        "painel": mat("painel_klein", "#1f45b8", "cal"),
    })
    return m

SO = [x for x in os.environ.get("PECAS", "").split(",") if x]  # only these pieces (a quick look at one)

def peca(nome, construir, x=0.0, z=0.0, y=0.0, **extras):
    """One object of the set the page moves: built at the origin, then put at (x, z), its pivot on the floor there
    (or at y)."""
    if SO and not any(nome.startswith(q) for q in SO):
        return
    import time
    t0 = time.time()
    antes = set(bpy.data.objects)
    construir()
    despejar()
    print("peca", nome, round(time.time() - t0, 1), "s", flush=True)
    novos = set(bpy.data.objects) - antes
    for o in novos:
        o.location = o.location + P(x, z, y)
    para_animados(nome, antes)
    marca(f"m_{nome}", (x, z, y), 0.0, tipo="peca", grupo=nome, pivo=y, **extras)

# The small pieces (sweets, sprinkles, popcorn: thousands) are gathered here by material and made into one mesh each at
# the end of their piece: an object apiece took minutes.
LOTE = {}

def juntar(material, verts, faces, liso=True):
    v, f, s = LOTE.setdefault((material.name, liso), ([], [], material))
    n = len(v)
    v.extend(verts)
    f.extend([[n + i for i in face] for face in faces])

def despejar():
    import bmesh
    for (nome, liso), (v, f, material) in LOTE.items():
        o = malha("lote", v, f, material, liso)
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.to_mesh(o.data)
        bm.free()
        if liso:
            o.data.set_sharp_from_angle(angle=math.radians(66))
    LOTE.clear()

def torno(nome, perfil, material, a0=0.0, a1=TAU, n=48, pos=(0, 0, 0), liso=True, ondas=None):
    """A profile [(r, y)…] turned round the vertical from a0 to a1; `ondas(a, k, r, y)` moves the k-th ring's point."""
    inteiro = abs(a1 - a0 - TAU) < 1e-6
    m = n if inteiro else n + 1
    verts, faces = [], []
    for i in range(m):
        a = a0 + (a1 - a0) * i / n
        for k, (r, y) in enumerate(perfil):
            if ondas:
                r, y = ondas(a, k, r, y)
            verts.append((pos[0] + math.sin(a) * r, pos[1] + math.cos(a) * r, pos[2] + y))
    p = len(perfil)
    for i in range(n):
        j = (i + 1) % m
        for k in range(p - 1):
            q = [i * p + k, j * p + k, j * p + k + 1, i * p + k + 1]
            if perfil[k][0] < 1e-6:
                q = [q[0], q[2], q[3]]
            elif perfil[k + 1][0] < 1e-6:
                q = q[:3]
            faces.append(q)
    juntar(material, verts, faces, liso)

def esfera(nome, r, pos, material, escala=(1, 1, 1), segs=8):
    m = max(3, segs // 2)
    verts, faces = [], []
    for k in range(m + 1):
        b = k / m * math.pi
        for i in range(segs):
            a = i / segs * TAU
            verts.append((pos[0] + math.sin(a) * math.sin(b) * r * escala[0], pos[1] + math.cos(a) * math.sin(b) * r * escala[1], pos[2] - math.cos(b) * r * escala[2]))
    for k in range(m):
        for i in range(segs):
            j = (i + 1) % segs
            q = [k * segs + i, k * segs + j, (k + 1) * segs + j, (k + 1) * segs + i]
            faces.append([q[0], q[2], q[3]] if k == 0 else q[:3] if k == m - 1 else q)
    juntar(material, verts, faces)

def cilindro(nome, r, h, pos, material, verts=16, r2=None, rx=0.0, base=True):
    r2 = r if r2 is None else r2
    y0 = 0.0 if base else -h / 2
    vs = []
    for rr, y in ((r, y0), (r2, y0 + h)):
        for i in range(verts):
            a = i / verts * TAU
            x, z = math.sin(a) * rr, math.cos(a) * rr
            vs.append((pos[0] + x, pos[1] + z, pos[2] + y) if not rx else (pos[0] + x, pos[1] + y, pos[2] + z))
    n = verts
    faces = [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)] + [list(range(n)), list(range(n, 2 * n))]
    juntar(material, vs, faces)

def tubo(nome, pontos, raio, material, verts=8):
    """A tube along page points [(x, z, y)…], closed when it ends where it starts."""
    ps = [Vector(p) for p in pontos]
    ps = [p for i, p in enumerate(ps) if i == 0 or (p - ps[i - 1]).length > 1e-6]
    fechado = (ps[0] - ps[-1]).length < 1e-5
    if fechado:
        ps.pop()
    n = len(ps)
    lado = None
    vs, fs = [], []
    for i, p in enumerate(ps):
        a = ps[(i - 1) % n] if fechado or i else p
        b = ps[(i + 1) % n] if fechado or i < n - 1 else p
        d = (b - a).normalized()
        if lado is None:
            lado = d.orthogonal().normalized()
        lado = lado - d * lado.dot(d)
        lado = lado.normalized() if lado.length > 1e-4 else d.orthogonal().normalized()
        outro = d.cross(lado)
        for k in range(verts):
            g = k / verts * TAU
            vs.append(tuple(p + (lado * math.cos(g) + outro * math.sin(g)) * raio))
    for i in range(n if fechado else n - 1):
        j = (i + 1) % n
        for k in range(verts):
            q = (k + 1) % verts
            fs.append([i * verts + k, i * verts + q, j * verts + q, j * verts + k])
    if not fechado:
        fs += [list(range(verts)), list(range((n - 1) * verts, n * verts))]
    juntar(material, vs, fs)

def letra(nome, txt, altura, prof, material, y=0.0, z=0.0, x=0.0, chanfro=0.014, engorda=0.006):
    cu = bpy.data.curves.new(nome, "FONT")
    arqs = [f for f in sorted(os.listdir(FONTE)) if f.lower().endswith((".ttf", ".otf"))]
    if arqs:
        cu.font = bpy.data.fonts.load(os.path.join(FONTE, next((f for f in arqs if "Grotesk" in f), arqs[0])), check_existing=True)
    cu.body, cu.align_x, cu.size, cu.extrude, cu.bevel_depth, cu.bevel_resolution = txt, "CENTER", altura / 0.7, prof / 2, chanfro, 3
    cu.offset = engorda
    ob = bpy.data.objects.new(nome + "_c", cu)
    _ligar(ob)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob)
    for v in me.vertices:
        a, b, c = v.co
        v.co = (a + x, -c - z, b + y)  # upright, facing the page's +z (Blender's -y)
    o = pintar(objeto(nome, me), material)
    return o

# ---------------------------------------------------------------- the cake
ANDARES = [(0.33, 0.17), (0.25, 0.16), (0.175, 0.15), (0.11, 0.13)]
CORTE = (-0.62, 0.42)  # the angles gone from the bottom tier in the cut cake (0 is the front)

def morango(x, z, y, m, k=1.0):
    torno("morango", [(0.0, 0.0), (0.012 * k, 0.004 * k), (0.02 * k, 0.018 * k), (0.018 * k, 0.03 * k), (0.0, 0.034 * k)], m["morango"], n=10, pos=(x, z, y))
    torno("morango_folha", [(0.0, 0.037 * k), (0.017 * k, 0.034 * k)], m["folha"], n=5, pos=(x, z, y))

def bolo(cortado=False, corte=None, andares=4):
    """Whole, or with a wedge gone from the bottom tier (`corte`: its angles; CORTE), or only its first `andares`
    tiers, the next one up cut too (lembrancas.py: the cake as it's served)."""
    m = _m()
    CORTE = corte or globals()["CORTE"]
    cortes = {0: CORTE} if cortado else {}
    if andares < 4:
        cortes[1] = (CORTE[0] * 1.15, CORTE[1] * 1.15)
    cores = [m["glace_klein"], m["glace"], m["rosa"], m["glace"]]
    torno("prato_bolo", [(0.0, 0.0), (0.16, 0.0), (0.14, 0.02), (0.06, 0.035), (0.06, 0.075), (0.38, 0.085), (0.42, 0.1), (0.41, 0.106), (0.0, 0.1)], m["ouro"], n=56)
    y = 0.102
    velas = []
    for k, (r, h) in enumerate(ANDARES[:andares]):
        c = cores[k]
        corte_k = cortes.get(k)
        b = 0.018
        a0, a1 = (corte_k[1], corte_k[0] + TAU) if corte_k else (0.0, TAU)
        perfil = [(r, 0.0), (r, h - b), (r - b * 0.3, h - b * 0.3), (r - b, h), (0.0, h)]
        torno(f"andar_{k}", perfil, c, a0, a1, n=60, pos=(0, 0, y))
        if corte_k:
            # the two cut faces: sponge and filling in layers under the icing
            for a in (a0, a1):
                s = 1 if a == a0 else -1
                camadas = [(0.0, 0.045, "massa"), (0.045, 0.06, "recheio"), (0.06, 0.1, "massa"), (0.1, 0.115, "recheio"), (0.115, h - 0.012, "massa"), (h - 0.012, h, None)]
                for y0, y1, nome in camadas:
                    rr = r - (0.012 if nome else 0.0)
                    vs = [(0, 0, y + y0), (math.sin(a) * rr, math.cos(a) * rr, y + y0), (math.sin(a) * rr, math.cos(a) * rr, y + y1), (0, 0, y + y1)]
                    malha("corte_bolo", vs, [[0, 1, 2, 3] if s > 0 else [3, 2, 1, 0]], m[nome] if nome else c, liso=False, espessura=0.002)
            for i in range(9):
                a = random.uniform(*corte_k)
                rr = random.uniform(0.6, 1.08) * r
                esfera("migalha", random.uniform(0.004, 0.009), (math.sin(a) * rr, math.cos(a) * rr, y + 0.01), m["massa"], segs=6)
        # chocolate running down the tier's edge
        if k in (1, 3):
            fase = [random.uniform(0.25, 1.0) for _ in range(26)]
            def escorre(a, q, rr, yy, fase=fase, h=h):
                if q < 2:
                    i = a / TAU * 26
                    f = fase[int(i) % 26]
                    t = abs((i % 1) - 0.5) * 2
                    gota = f * max(0.0, 1 - t * t * 1.6)
                    return rr, (h - 0.02) - gota * h * 0.55 - (0.004 if q == 0 else 0)
                return rr, yy
            torno("cobertura", [(r + 0.001, 0), (r + 0.009, 0), (r + 0.008, h - 0.01), (r - 0.01, h + 0.008), (0.0, h + 0.008)], m["chocolate"], a0, a1, n=156, pos=(0, 0, y), ondas=escorre)
        # the piped shells round its foot, pearls or strawberries on its edge
        n = int(r * 80)
        for i in range(n):
            a = i / n * TAU
            if corte_k and (corte_k[0] < (a if a < math.pi else a - TAU) < corte_k[1]):
                continue
            esfera("concha", 0.015, (math.sin(a) * (r + 0.006), math.cos(a) * (r + 0.006), y + 0.012), m["glace"] if c is not m["glace"] else m["azulc"], escala=(1, 1, 0.9), segs=8)
        if k in (0, 2):
            prox = ANDARES[k + 1][0]
            meio = (r + prox) / 2
            q = int(meio * TAU / 0.075)
            for i in range(q):
                a = i / q * TAU
                if corte_k and (corte_k[0] - 0.08 < (a if a < math.pi else a - TAU) < corte_k[1] + 0.08):
                    continue
                px, pz = math.sin(a) * meio, math.cos(a) * meio
                torno("rosca_creme", [(0.024, 0), (0.026, 0.008), (0.018, 0.018), (0.008, 0.026), (0, 0.03)], m["glace"], n=10, pos=(px, pz, y + h))
                if i % 2 == 0:
                    morango(px, pz, y + h + 0.018, m)
        # sprinkles pressed into the plain tiers
        if k in (0, 2):
            for i in range(int(r * 260)):
                a = random.uniform(0, TAU)
                if corte_k and (corte_k[0] < (a if a < math.pi else a - TAU) < corte_k[1]):
                    continue
                yy = y + 0.035 + random.random() ** 2 * (h - 0.08)
                esfera("granulado", 0.006, (math.sin(a) * (r + 0.001), math.cos(a) * (r + 0.001), yy), random.choice([m["amarelo"], m["rosa"] if k == 0 else m["azulc"], m["glace"], m["verde"]]), segs=5)
        y += h
    if andares < 4:
        return [], y
    # six candles round the top, a gold star on a pick between them
    cor = ["verm", "amarelo", "glace_klein", "verde", "terra", "azulc"]
    for i in range(6):
        a = i / 6 * TAU + TAU / 12
        x, z = math.sin(a) * 0.074, math.cos(a) * 0.074
        cilindro("vela", 0.0085, 0.095, (x, z, y + 0.006), m[cor[i]], verts=12)
        for q in range(3):
            torno("vela_listra", [(0.0092, 0), (0.0092, 0.008)], m["glace"], n=12, pos=(x, z, y + 0.022 + q * 0.026))
        cilindro("pavio", 0.0018, 0.014, (x, z, y + 0.1), m["preto"], verts=6)
        velas.append([round(x, 4), round(z, 4), round(y + 0.118, 4)])
    est = []
    for i in range(10):
        a = i / 10 * TAU
        rr = 0.062 if i % 2 == 0 else 0.027
        est.append((math.sin(a) * rr, math.cos(a) * rr))
    cy = y + 0.2
    verts = [(px, 0.012, cy + py) for px, py in est] + [(px, -0.012, cy + py) for px, py in est] + [(0, 0.024, cy), (0, -0.024, cy)]
    faces = [[i, (i + 1) % 10, 20] for i in range(10)] + [[10 + (i + 1) % 10, 10 + i, 21] for i in range(10)] + [[i, 10 + i, 10 + (i + 1) % 10, (i + 1) % 10] for i in range(10)]
    malha("estrela", verts, faces, m["ouro"], liso=False)
    cilindro("estrela_palito", 0.0035, 0.15, (0, 0, y), m["ouro"], verts=8)
    return velas, y

def fatia():
    """A slice of the bottom tier on a little plate, its point toward +z."""
    m = _m()
    torno("pratinho", [(0, 0), (0.07, 0), (0.115, 0.012), (0.118, 0.016), (0.07, 0.008), (0, 0.006)], m["porcelana"], n=28)
    torno("pratinho_filete", [(0.112, 0.0155), (0.119, 0.0175)], m["fita"], n=28)
    ang, r, h = 0.3, 0.17, 0.095
    cz = -0.085
    for y0, y1, nome in ((0, 0.028, "massa"), (0.028, 0.037, "recheio"), (0.037, 0.062, "massa"), (0.062, 0.071, "recheio"), (0.071, h, "massa")):
        vs = [(0, cz + r, 0.008 + y0), (math.sin(ang) * r, cz + r - math.cos(ang) * r, 0.008 + y0), (-math.sin(ang) * r, cz + r - math.cos(ang) * r, 0.008 + y0)]
        vs += [(x, z, 0.008 + y1) for x, z, _ in vs]
        malha("fatia_camada", vs, [[0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5], [3, 4, 5], [2, 1, 0]], m[nome], liso=False)
    topo = [(0, cz + r, 0.008 + h), (math.sin(ang) * r, cz + r - math.cos(ang) * r, 0.008 + h), (-math.sin(ang) * r, cz + r - math.cos(ang) * r, 0.008 + h)]
    malha("fatia_topo", topo + [(x, z, y + 0.012) for x, z, y in topo], [[0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5], [3, 4, 5]], m["glace_klein"], liso=False)
    caixa("fatia_costas", 0.1, 0.012, h + 0.012, (0, cz + r - math.cos(ang) * r - 0.004, 0.008), m["glace_klein"], bevel=0.004, segs=2)
    torno("fatia_creme", [(0.024, 0), (0.026, 0.01), (0.016, 0.022), (0, 0.032)], m["glace"], n=12, pos=(0, cz + 0.05, 0.02 + h))
    morango(0, cz + 0.05, 0.042 + h, m)

# ---------------------------------------------------------------- the table
def toalha(m):
    """The cloth to the floor, waved like hung fabric; the swags of Klein over it, each fold between two bows."""
    ax, az = L / 2, FUNDO / 2
    caixa("tampo", L, FUNDO, 0.03, (0, 0, H - 0.03), m["toalha"], bevel=0.012, segs=2)
    # its outline, walked round, rounded at the corners
    r = 0.05
    pts = []
    for cx, cz, g0 in ((ax - r, az - r, 0), (ax - r, -az + r, 1), (-ax + r, -az + r, 2), (-ax + r, az - r, 3)):
        for i in range(5):
            g = (g0 + i / 4) * math.pi / 2
            pts.append((cx + math.cos(math.pi / 2 - g) * r, cz + math.sin(math.pi / 2 - g) * r))
    denso, s = [], 0.0
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        d = math.dist(a, b)
        n = max(1, int(d / 0.018))
        for k in range(n):
            t = k / n
            nx, nz = (b[1] - a[1]) / (d or 1), -(b[0] - a[0]) / (d or 1)
            denso.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, -nx, -nz, s + d * t))
        s += d
    linhas = [(H - 0.004, 0.0), (H - 0.05, 0.25), (H * 0.6, 0.7), (H * 0.3, 0.95), (0.012, 1.1)]
    verts, faces = [], []
    for x, z, nx, nz, u in denso:
        # outward, whatever the walk's sense
        if nx * x / ax + nz * z / az < 0:
            nx, nz = -nx, -nz
        w = math.sin(u * TAU / 0.15) + 0.35 * math.sin(u * TAU / 0.41 + 1)
        for y, k in linhas:
            f = 0.006 + k * (0.018 + 0.016 * w)
            verts.append((x + nx * f, z + nz * f, y))
    q, n = len(linhas), len(denso)
    for i in range(n):
        j = (i + 1) % n
        for k in range(q - 1):
            faces.append([i * q + k, i * q + k + 1, j * q + k + 1, j * q + k])
    malha("toalha", verts, faces, m["toalha"], liso=True, espessura=0.004)
    # swags along the front and the ends
    def festao(x0, z0, x1, z1, nx, nz, queda=0.17):
        N, M = 18, 7
        vs, fs = [], []
        for i in range(N + 1):
            t = i / N
            c = 4 * t * (1 - t)
            for k in range(M + 1):
                v = k / M
                y = H - 0.012 - v * 0.05 - c * queda * (0.25 + 0.75 * v)
                f = 0.05 + (0.02 + 0.03 * c) * math.sin(v * math.pi) + 0.008 * math.sin(v * math.pi * 6) * c
                vs.append((x0 + (x1 - x0) * t + nx * f, z0 + (z1 - z0) * t + nz * f, y))
        for i in range(N):
            for k in range(M):
                a = i * (M + 1) + k
                fs.append([a, a + 1, a + M + 2, a + M + 1])
        malha("festao", vs, fs, m["tecido_klein"], liso=True, espessura=0.006)
        borda = [(vs[i * (M + 1) + M][0] + nx * 0.008, vs[i * (M + 1) + M][1] + nz * 0.008, vs[i * (M + 1) + M][2]) for i in range(N + 1)]
        tubo("festao_debrum", borda, 0.007, m["ouro"], verts=6)
    n = 5
    for i in range(n):
        festao(-ax + i * L / n, az, -ax + (i + 1) * L / n, az, 0, 1)
    for s in (-1, 1):
        festao(s * ax, -az, s * ax, az, s, 0)
    def laco(x, z, nx, nz):
        g = math.atan2(nx, nz)
        c, se = math.cos(g), math.sin(g)
        def p(a, b, y):
            return (x + a * c + b * se, z - a * se + b * c, y)
        for s in (-1, 1):
            tubo("laco", [p(0, 0.085, H - 0.03), p(s * 0.045, 0.1, H + 0.0), p(s * 0.075, 0.095, H - 0.025), p(s * 0.045, 0.09, H - 0.055), p(0, 0.085, H - 0.03)], 0.011, m["ouro"], verts=6)
            tubo("laco_ponta", [p(0, 0.085, H - 0.03), p(s * 0.022, 0.09, H - 0.1), p(s * 0.045, 0.085, H - 0.19)], 0.009, m["ouro"], verts=6)
        esfera("laco_no", 0.02, p(0, 0.092, H - 0.03), m["ouro"], segs=10)
    for i in range(n + 1):
        laco(-ax + i * L / n, az, 0, 1)

def torre(x, z, andares, m, y=H):
    """A cake-stand tower: gold plates on a stem, sweets round each. andares: [(r, dy, sweet)…]."""
    cilindro("torre_haste", 0.009, sum(a[1] for a in andares) + 0.05, (x, z, y), m["ouro"], verts=10)
    torno("torre_pe", [(0, 0), (0.07, 0), (0.06, 0.012), (0.015, 0.03), (0, 0.03)], m["ouro"], n=24, pos=(x, z, y))
    yy = y
    for r, dy, doce in andares:
        yy += dy
        torno("torre_prato", [(0, 0), (r - 0.01, 0), (r, 0.012), (r - 0.004, 0.014), (r - 0.014, 0.006), (0, 0.006)], m["ouro"], n=32, pos=(x, z, yy))
        rr = r - 0.032
        n = int(rr * TAU / 0.058)
        for i in range(n):
            a = i / n * TAU
            docinho(x + math.sin(a) * rr, z + math.cos(a) * rr, yy + 0.007, doce, m)
    esfera("torre_bola", 0.016, (x, z, yy + 0.075), m["ouro"], segs=10)

def docinho(x, z, y, qual, m):
    if qual == "cupcake":
        torno("cupcake", [(0, 0), (0.018, 0), (0.026, 0.026), (0, 0.026)], m["fita"], n=14, pos=(x, z, y))
        cor = random.choice(["glace", "rosa", "azulc"])
        torno("cupcake_creme", [(0.028, 0.026), (0.03, 0.034), (0.022, 0.042), (0.021, 0.047), (0.012, 0.056), (0, 0.066)], m[cor], n=14, pos=(x, z, y))
        esfera("cereja", 0.0085, (x, z, y + 0.069), m["morango"], segs=8)
        return
    torno("forminha", [(0, 0), (0.017, 0), (0.024, 0.014), (0.0225, 0.014), (0, 0.004)], m["forminha"], n=16, pos=(x, z, y), ondas=lambda a, k, r, yy: (r * (1 + (0.05 * math.sin(a * 8) if k in (2, 3) else 0)), yy))
    if qual == "macaron":
        cor = m[random.choice(["rosa", "azulc", "amarelo", "verde"])]
        for d in (0.004, 0.02):
            torno("macaron", [(0, 0), (0.018, 0), (0.021, 0.005), (0.018, 0.011), (0, 0.012)], cor, n=14, pos=(x, z, y + d))
        cilindro("macaron_creme", 0.017, 0.005, (x, z, y + 0.0155), m["glace"], verts=14)
        return
    c = {"brigadeiro": "chocolate", "beijinho": "coco", "cajuzinho": "guarana"}[qual]
    esfera("doce", 0.0185, (x, z, y + 0.021), m[c], segs=10)
    if qual == "brigadeiro":
        for i in range(9):
            a, b = random.uniform(0, TAU), random.uniform(0.2, 1.4)
            esfera("doce_granulado", 0.0035, (x + math.sin(a) * math.cos(b) * 0.0185, z + math.cos(a) * math.cos(b) * 0.0185, y + 0.021 + math.sin(b) * 0.0185), m["recheio"], segs=4)
    elif qual == "beijinho":
        cilindro("cravo", 0.0025, 0.01, (x, z, y + 0.037), m["recheio"], verts=5)

def bandeja(x, z, w, d, qual, m, y=H, alto=0.0, giro=0.0):
    if alto:
        for sx in (-1, 1):
            for sz in (-1, 1):
                cilindro("bandeja_pe", 0.008, alto, (x + sx * (w / 2 - 0.03), z + sz * (d / 2 - 0.03), y), m["ouro"], verts=8)
    caixa("bandeja", w, d, 0.01, (x, z, y + alto), m["ouro"], bevel=0.004, segs=2)
    for sx in (-1, 1):
        caixa("bandeja_borda", 0.008, d, 0.02, (x + sx * w / 2, z, y + alto), m["ouro"], bevel=0.003, segs=1)
    for sz in (-1, 1):
        caixa("bandeja_borda", w, 0.008, 0.02, (x, z + sz * d / 2, y + alto), m["ouro"], bevel=0.003, segs=1)
    nx, nz = int((w - 0.02) / 0.054), int((d - 0.02) / 0.054)
    for i in range(nx):
        for j in range(nz):
            q = qual if isinstance(qual, str) else qual[(i + j) % len(qual)]
            docinho(x + (i - (nx - 1) / 2) * 0.054, z + (j - (nz - 1) / 2) * 0.054, y + alto + 0.01, q, m)

def garrafa(x, z, m, y=H):
    torno("garrafa", [(0, 0), (0.042, 0), (0.046, 0.01), (0.046, 0.14), (0.043, 0.17), (0.016, 0.225), (0.015, 0.245)], m["pet"], n=20, pos=(x, z, y))
    torno("garrafa_rotulo", [(0.0475, 0.06), (0.0475, 0.125)], m["verm"], n=20, pos=(x, z, y))
    torno("garrafa_faixa", [(0.048, 0.084), (0.048, 0.1)], m["glace"], n=20, pos=(x, z, y))
    cilindro("garrafa_tampa", 0.018, 0.018, (x, z, y + 0.243), m["verm"], verts=14)

def copo(x, z, m, cheio=True, y=H):
    torno("copo", [(0, 0), (0.02, 0), (0.028, 0.07), (0.0265, 0.07), (0.019, 0.004), (0, 0.004)], m["glace"], n=16, pos=(x, z, y))
    torno("copo_faixa", [(0.0235, 0.025), (0.0262, 0.048)], m["fita"], n=16, pos=(x, z, y))
    if cheio:
        cilindro("copo_suco", 0.0255, 0.003, (x, z, y + 0.058), m["guarana"], verts=16)
        tubo("canudo", [(x, z, y + 0.03), (x + 0.012, z - 0.004, y + 0.09), (x + 0.03, z - 0.006, y + 0.1)], 0.003, m["verm"], verts=5)

def mesa():
    m = _m()
    toalha(m)
    # left to right, the tall at the back: the sweets' towers, trays in front, soda and cups at the ends
    for s in (-1, 1):
        torre(s * 0.66, -0.14, [(0.19, 0.05, "cupcake"), (0.14, 0.13, "macaron"), (0.09, 0.11, "brigadeiro" if s < 0 else "beijinho")], m)
        bandeja(s * 0.78, 0.26, 0.4, 0.24, ["brigadeiro", "beijinho"] if s < 0 else ["beijinho", "cajuzinho"], m)
        bandeja(s * 1.22, 0.24, 0.34, 0.24, "brigadeiro" if s > 0 else "macaron", m)
        bandeja(s * 1.18, -0.2, 0.34, 0.28, "cupcake", m, alto=0.11)
    for i, (x, z) in enumerate(((-1.6, -0.3), (-1.5, -0.2), (-1.62, -0.14))):
        garrafa(x, z, m)
    for i in range(6):
        copo(-1.6 + (i % 2) * 0.075 + (i // 2) * 0.012, 0.04 + (i // 2) * 0.085, m)
    # a jar of coloured sweets, the party's popcorn boxes, a stack of little plates
    torno("baleiro", [(0, 0), (0.07, 0), (0.085, 0.02), (0.085, 0.13), (0.055, 0.17), (0.055, 0.18), (0, 0.18)], m["azulc"], n=26, pos=(1.55, -0.3, H))
    torno("baleiro_tampa", [(0.06, 0.18), (0.062, 0.19), (0.03, 0.205), (0, 0.207)], m["ouro"], n=26, pos=(1.55, -0.3, H))
    esfera("baleiro_puxador", 0.014, (1.55, -0.3, H + 0.217), m["ouro"], segs=10)
    for i in range(70):
        a, yy = random.uniform(0, TAU), random.uniform(0.02, 0.125)
        esfera("bala", 0.012, (1.55 + math.sin(a) * 0.082, -0.3 + math.cos(a) * 0.082, H + yy), m[random.choice(["verm", "amarelo", "verde", "rosa", "fita"])], segs=7)
    for i, (x, z) in enumerate(((1.5, 0.02), (1.62, 0.08), (1.52, 0.17), (1.63, 0.24))):
        caixinha_pipoca(x, z, H, m)
    for i in range(6):
        torno("pilha_prato", [(0, 0), (0.06, 0), (0.09, 0.008), (0.092, 0.012), (0, 0.008)], m["porcelana"], n=24, pos=(-0.42, 0.33, H + i * 0.008))
    for i in range(3):
        caixa("garfo", 0.012, 0.13, 0.004, (0.38 + i * 0.022, 0.34, H), m["ouro"], bevel=0.0015, segs=1)

def caixinha_pipoca(x, z, y, m, k=1.0):
    w, h = 0.07 * k, 0.095 * k
    for i in range(12):
        a0, a1 = i / 12, (i + 1) / 12
        def p(a, r, yy):
            # a square's outline by its angle share
            l, t = int(a * 4) % 4, a * 4 % 1
            c = [(-1, 1), (1, 1), (1, -1), (-1, -1)]
            ax, az = c[l]
            bx, bz = c[(l + 1) % 4]
            return (x + (ax + (bx - ax) * t) * r, z + (az + (bz - az) * t) * r, yy)
        malha("pipoca_caixa", [p(a0, w * 0.38, y), p(a1 - 1e-6, w * 0.38, y), p(a1 - 1e-6, w * 0.52, y + h), p(a0, w * 0.52, y + h)], [[0, 1, 2, 3]], m["verm"] if i % 2 else m["glace"], liso=False, espessura=0.002)
    pipocas(x, z, y + h - 0.01 * k, w * 0.5, 16, m, 0.013 * k)

def pipocas(x, z, y, r, n, m, k=0.013, monte=0.035):
    for i in range(n):
        a, rr = random.uniform(0, TAU), math.sqrt(random.random()) * r
        for q in range(2):
            esfera("pipoca_grao", k * random.uniform(0.7, 1.05), (x + math.sin(a) * rr + random.uniform(-k, k) * 0.7, z + math.cos(a) * rr + random.uniform(-k, k) * 0.7, y + (1 - rr / r) * monte + random.uniform(0, k)), m["milho"], segs=6)

# ---------------------------------------------------------------- the panels and the letters
RP, YP = 1.02, 1.36  # the round panel's radius and middle
def painel():
    m = _m()
    cilindro("painel_disco", RP, 0.05, (0, 0, YP), m["painel"], verts=96, rx=math.pi / 2, base=False)
    tubo("painel_aro", [(math.cos(a) * RP, 0.012, YP + math.sin(a) * RP) for a in (i / 96 * TAU for i in range(97))], 0.028, m["ouro"], verts=8)
    tubo("painel_aro_fino", [(math.cos(a) * (RP - 0.09), 0.027, YP + math.sin(a) * (RP - 0.09)) for a in (i / 96 * TAU for i in range(97))], 0.006, m["ouro"], verts=6)
    for s in (-1, 1):
        tubo("painel_pe", [(s * 0.6, -0.05, 0.0), (s * 0.6, -0.05, YP - 0.6)], 0.02, m["ouro"], verts=8)
        caixa("painel_base", 0.12, 0.5, 0.03, (s * 0.6, -0.05, 0), m["ouro"], bevel=0.008)

def arco(w, h, cor, listra):
    m = _m()
    n = 40
    r = w / 2
    pts = [(-r, 0.0), (r, 0.0)] + [(math.cos(i / n * math.pi) * r, h - r + math.sin(i / n * math.pi) * r) for i in range(n + 1)]
    k = len(pts)
    vs = [(x, 0.02, y) for x, y in pts] + [(x, -0.02, y) for x, y in pts]
    malha("arco", vs, [list(range(k)), list(range(k, 2 * k))[::-1]] + [[i, k + i, k + (i + 1) % k, (i + 1) % k] for i in range(k)], m[cor], liso=False)
    tubo("arco_debrum", [(x, 0.02, y) for x, y in pts[1:]] + [(-r, 0.02, 0)], 0.014, m["ouro"], verts=8)
    # smaller arches drawn inside it
    for q, c in enumerate(listra):
        rr = r - 0.12 - q * 0.11
        hh = h - 0.12 - q * 0.11
        tubo("arco_listra", [(rr, 0.022, 0.0)] + [(math.cos(i / n * math.pi) * rr, 0.022, hh - rr + math.sin(i / n * math.pi) * rr) for i in range(n + 1)] + [(-rr, 0.022, 0.0)], 0.028, m[c], verts=6)

PALAVRA = "PARABÉNS"

# ---------------------------------------------------------------- the popcorn cart
def carrinho():
    m = _m()
    caixa("carro_corpo", 0.62, 0.42, 0.34, (0, 0, 0.26), m["verm"], bevel=0.02)
    for s in (-1, 1):
        caixa("carro_friso", 0.6, 0.012, 0.015, (0, s * 0.212, 0.3), m["ouro"])
        caixa("carro_friso", 0.6, 0.012, 0.015, (0, s * 0.212, 0.55), m["ouro"])
    letra("carro_nome", "PIPOCA", 0.1, 0.012, m["amarelo"], y=0.39, z=0.215, chanfro=0.002, engorda=0.001)
    caixa("carro_tampo", 0.68, 0.48, 0.03, (0, 0, 0.6), m["ouro"], bevel=0.01)
    # the glass box: its brass frame (the panes would be see-through: only the frame), the corn heaped inside
    for sx in (-1, 1):
        for sz in (-1, 1):
            caixa("carro_coluna", 0.022, 0.022, 0.42, (sx * 0.29, sz * 0.19, 0.63), m["ouro"], bevel=0.004, segs=1)
    pipocas(0, 0, 0.635, 0.17, 260, m, 0.021, monte=0.15)
    for i in range(90):
        esfera("pipoca_solta", random.uniform(0.015, 0.022), (random.uniform(-0.27, 0.27), random.uniform(-0.17, 0.17), 0.64 + random.uniform(0, 0.02)), m["milho"], segs=6)
    cilindro("panela", 0.075, 0.07, (0, 0, 0.93), m["ouro"], verts=24, r2=0.085)
    tubo("panela_haste", [(0, 0, 1.0), (0, 0, 1.06)], 0.008, m["ouro"], verts=6)
    # the striped canopy, its scalloped edge
    n = 10
    for i in range(n):
        x0 = -0.4 + i * 0.08
        c = m["verm"] if i % 2 else m["glace"]
        malha("toldo", [(x0, 0.3, 1.06), (x0 + 0.08, 0.3, 1.06), ((x0 + 0.08) * 0.8, 0, 1.24), (x0 * 0.8, 0, 1.24)], [[0, 1, 2, 3]], c, liso=False, espessura=0.008)
        malha("toldo", [(x0, -0.3, 1.06), (x0 + 0.08, -0.3, 1.06), ((x0 + 0.08) * 0.8, 0, 1.24), (x0 * 0.8, 0, 1.24)], [[3, 2, 1, 0]], c, liso=False, espessura=0.008)
        for s in (-1, 1):
            q = 8
            vs = [(x0, s * 0.302, 1.062), (x0 + 0.08, s * 0.302, 1.062)] + [(x0 + 0.04 + math.cos(-k / q * math.pi) * 0.04, s * 0.302, 1.03 + math.sin(-k / q * math.pi) * 0.035) for k in range(q + 1)]
            malha("toldo_franja", vs, [list(range(len(vs)))], c, liso=False, espessura=0.006)
    for s in (-1, 1):
        malha("toldo_lado", [(s * 0.4, 0.3, 1.06), (s * 0.4, -0.3, 1.06), (s * 0.32, 0, 1.24)], [[0, 1, 2]], m["verm"], liso=False, espessura=0.008)
    esfera("toldo_bola", 0.03, (0, 0, 1.26), m["ouro"], segs=12)
    # two big spoked wheels, a foot, the handle
    for s in (-1, 1):
        z = s * 0.25
        cx, cy, R = -0.12, 0.2, 0.2
        tubo("roda", [(cx + math.cos(a) * R, z, cy + math.sin(a) * R) for a in (i / 32 * TAU for i in range(33))], 0.016, m["preto"], verts=8)
        tubo("roda_aro", [(cx + math.cos(a) * (R - 0.022), z, cy + math.sin(a) * (R - 0.022)) for a in (i / 32 * TAU for i in range(33))], 0.01, m["ouro"], verts=6)
        for i in range(8):
            a = i / 8 * TAU
            tubo("raio", [(cx, z, cy), (cx + math.cos(a) * (R - 0.02), z, cy + math.sin(a) * (R - 0.02))], 0.006, m["ouro"], verts=5)
        esfera("cubo", 0.026, (cx, z, cy), m["ouro"], segs=10)
        tubo("carro_pe", [(0.24, s * 0.16, 0.26), (0.24, s * 0.16, 0.0)], 0.014, m["ouro"], verts=6)
        tubo("carro_braco", [(0.3, s * 0.17, 0.5), (0.45, s * 0.17, 0.56), (0.52, s * 0.17, 0.6)], 0.012, m["ouro"], verts=6)
    tubo("carro_punho", [(0.52, -0.19, 0.6), (0.52, 0.19, 0.6)], 0.018, m["jacaranda"], verts=8)

# ---------------------------------------------------------------- gifts, the hat, the stand
def presente(w, d, h, papel, fita, bolinhas=None):
    m = _m()
    caixa("pres", w, d, h * 0.8, (0, 0, 0), m[papel], bevel=0.006, segs=2)
    caixa("pres_tampa", w + 0.016, d + 0.016, h * 0.24, (0, 0, h * 0.77), m[papel], bevel=0.006, segs=2)
    f = 0.036
    caixa("pres_fita", f, d + 0.022, h + 0.013, (0, 0, 0), m[fita], bevel=0.003, segs=1)
    caixa("pres_fita", w + 0.022, f, h + 0.013, (0, 0, 0), m[fita], bevel=0.003, segs=1)
    y = h + 0.015
    for k in range(6):
        a = k / 6 * TAU
        c, s = math.cos(a), math.sin(a)
        R = min(w, d) * 0.32
        tubo("pres_laco", [(0, 0, y), (c * R * 0.5, s * R * 0.5, y + R * 0.75), (c * R, s * R, y + R * 0.55), (c * R * 0.75, s * R * 0.75, y + R * 0.1), (0, 0, y)], 0.011, m[fita], verts=6)
    esfera("pres_no", 0.02, (0, 0, y + 0.012), m[fita], segs=10)
    if bolinhas:
        for s in (-1, 1):
            for i in range(3):
                for j in range(2):
                    for sx in (-1, 1):
                        cx = sx * w * (0.2 + 0.13 * j)
                        cilindro("pres_bola", 0.013, 0.004, (cx, s * (d / 2 + 0.0015), h * (0.15 + 0.24 * i)), m[bolinhas], verts=12, rx=math.pi / 2, base=False)

def chapeu():
    """The cardboard party hat, 0.2 m tall, its rim at the origin: the page's sets tint its white stripes."""
    m = _m()
    N = 12
    for i in range(N):
        a0, a1 = i / N * TAU, (i + 1) / N * TAU
        k = 5
        vs, fs = [], []
        for q in range(k + 1):
            t = q / k
            r = 0.085 * (1 - t) + 0.004
            for a in (a0, (a0 + a1) / 2, a1):
                aa = a + t * 1.1
                vs.append((math.sin(aa) * r, math.cos(aa) * r, t * 0.2))
        for q in range(k):
            for c in range(2):
                b = q * 3 + c
                fs.append([b, b + 1, b + 4, b + 3])
        malha("chapeu_faixa", vs, fs, m["glace"] if i % 2 else m[["fita", "amarelo", "terra"][(i // 2) % 3]], liso=True, espessura=0.003)
    for i in range(26):
        a = i / 26 * TAU
        esfera("chapeu_borda", 0.012, (math.sin(a) * 0.087, math.cos(a) * 0.087, 0.004), m["amarelo"], segs=7)
    for i in range(26):
        a, b = random.uniform(0, TAU), random.uniform(-1.4, 1.5)
        esfera("chapeu_pompom", 0.014, (math.sin(a) * math.cos(b) * 0.018, math.cos(a) * math.cos(b) * 0.018, 0.21 + math.sin(b) * 0.018), m["amarelo"], segs=6)

def tapete():
    """The gifts' corner: a round mat with a gold edge."""
    m = _m()
    cilindro("tapete_presentes", 0.85, 0.014, (0, 0, 0.042), m["creme"], verts=64)
    torno("tapete_faixa", [(0.7, 0.0565), (0.76, 0.0565)], m["fita"], n=64, pos=(0, 0, 0))
    tubo("tapete_debrum", [(math.sin(a) * 0.85, math.cos(a) * 0.85, 0.05) for a in (i / 64 * TAU for i in range(65))], 0.012, m["ouro"], verts=6)

# ---------------------------------------------------------------- the balloons' places
def baloes():
    """An organic garland: up the left arch, over the round panel and down to the table's right, thick at the ends;
    a second, shorter, at the foot of the right arch. [x, y, z, r, colour, order 0…1]"""
    rnd = random.Random(26)
    out = []
    def cabe(x, y, z, r):
        return all((x - a[0]) ** 2 + (y - a[1]) ** 2 + (z - a[2]) ** 2 > ((r + a[3]) * 0.8) ** 2 for a in out)
    # x, y along the arch, the bundle's thickness there
    caminho = [(-2.55, 0.12, 0.34), (-2.6, 0.7, 0.32), (-2.45, 1.35, 0.27), (-2.0, 1.98, 0.25), (-1.35, 2.35, 0.2), (-0.98, 2.42, 0.14)]
    caminho2 = [(2.6, 0.12, 0.36), (2.62, 0.6, 0.3), (2.5, 1.1, 0.24), (2.32, 1.55, 0.16), (2.1, 1.86, 0.09)]
    for cam, n in ((caminho, 900), (caminho2, 560)):
        for i in range(n):
            t = rnd.random()
            f = t * (len(cam) - 1)
            k = min(int(f), len(cam) - 2)
            u = f - k
            g = [cam[k][q] + (cam[k + 1][q] - cam[k][q]) * u for q in range(3)]
            a = rnd.uniform(0, TAU)
            rr = math.sqrt(rnd.random()) * g[2]
            r = rnd.choice([0.05, 0.065, 0.08, 0.1, 0.125, 0.15, 0.17]) * (0.75 if i > n * 0.45 else 1.0)
            x, y, z = g[0] + math.cos(a) * rr, g[1] + math.sin(a) * rr * 0.8, 0.12 + rnd.uniform(-0.12, 0.2) * (g[2] / 0.3)
            if y < r + 0.02 or not cabe(x, y, z, r):
                continue
            out.append([round(x, 3), round(y, 3), round(z, 3), r, rnd.choice([0, 0, 1, 1, 2, 3, 4, 4]), round(t, 3)])
    print("baloes", len(out), flush=True)
    return out

def construir():
    random.seed(31)
    em("estrutura")
    caixa("descarte", 0.01, 0.01, 0.01, (0, 0, -5), mat("descarte", "#ffffff", "liso"))
    em("moveis")
    caixa("descarte2", 0.01, 0.01, 0.01, (0, 0, -5.1), mat("descarte", "#ffffff", "liso"))
    # laid out apart, so nothing shades another's bake wrongly: the page puts each where `x`, `z`, `y` say
    peca("mesa", mesa)
    dados = {}
    def b1():
        dados["velas"], dados["topo"] = bolo()
    peca("bolo", b1, 0, 0.0, H, px=0.0, pz=-0.02)
    m_bolo = bpy.data.objects.get("m_bolo")
    if m_bolo:
        m_bolo["velas"] = json.dumps(dados["velas"])
        m_bolo["topo"] = dados["topo"]
    peca("bolo_cortado", lambda: bolo(True), 6.0, 3.0, H)
    peca("fatia", fatia, 6.0, 4.5, H)
    peca("painel", painel, 0, -0.95, raio=RP, meio=YP)
    peca("arco_esq", lambda: arco(1.15, 2.0, "creme", ("terra", "amarelo", "rosa")), -1.62, -1.05)
    peca("arco_dir", lambda: arco(1.15, 1.72, "azulc", ("fita", "glace", "rosa")), 1.62, -1.05)
    m = _m()
    for i, c in enumerate(PALAVRA):
        a = (i - (len(PALAVRA) - 1) / 2) * 0.235
        R = RP + 0.13
        def l(c=c):
            letra("letra_festa", c, 0.23, 0.05, m["ouro"], z=0, chanfro=0.008, engorda=-0.002)
        x, y = math.sin(a) * R, YP + math.cos(a) * R
        # upright here; the page turns each by its angle on the arc
        peca(f"letra_{i}", l, (i - 3.5) * 0.5, 6.0, 0.6, px=x, pz=-0.86, py=y, pg=-a)
    peca("pipoca", carrinho, 2.75, 0.85, giro=-0.45)
    peca("tapete", tapete, -2.75, 0.85)
    for i, a in enumerate(((0.34, 0.3, 0.26, "fita", "amarelo", None), (0.26, 0.26, 0.34, "rosa", "glace", None), (0.42, 0.3, 0.18, "creme", "verm", "terra"), (0.24, 0.24, 0.22, "amarelo", "fita", None))):
        peca(f"presente_{i}", lambda a=a: presente(*a), 6.0 + i * 0.9, -2.0)
    peca("chapeu", chapeu, 6.0, 6.0, 0.5)
    marca("baloes", (0, -0.86, 0), 0.0, tipo="baloes", lista=json.dumps(baloes()))
    em("so_assar")
    caixa("chao_fora", 60, 60, 0.02, (0, 0, -0.03), mat("piso_festa", "#4a5170", "liso"))

def luzes():
    import sys
    sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "jogos", "blender")))
    from pecas import painel as luz_painel, luz
    sc = bpy.context.scene
    w = bpy.data.worlds.new("ceu")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.72, 0.78, 0.98, 1)
    bg.inputs["Strength"].default_value = 1.1
    # a warm key from the front left, high; the garlands of bulbs a soft warm sheet overhead
    luz("SUN", (-4, 6, 7), (0, 0, 0.6), 3.4, "#ffe0b8", angle=math.radians(6))
    luz_painel((0, 1.5, 3.4), (0, 0, 0.6), 160, "#ffd9a0", w=6, h=3)
