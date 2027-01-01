# What every island is made of (mundo/README.md): the ground and the rock under it, stepping stones, the grass's places,
# the clouds, and the end of a build: one object per group, the occlusion baked in its colours, one GLB.
from pecas import *

# ---------------------------------------------------------------- the ground and the rock under it
def terreno(borda, relevo, fundo=17.0):
    aneis, fatias = 64, 180
    vs, fs = [(0, 0, 0)], []
    for j in range(1, aneis + 1):
        for i in range(fatias):
            a = TAU * i / fatias
            r = borda(a) * (j / aneis) ** 0.85
            x, z, _ = polar(r, a)
            vs.append((x, z, relevo(x, z)))
    for i in range(fatias): fs.append((0, 1 + i, 1 + (i + 1) % fatias))
    for j in range(aneis - 1):
        for i in range(fatias):
            a, b = 1 + j * fatias + i, 1 + j * fatias + (i + 1) % fatias
            fs.append((a, a + fatias, b + fatias, b))
    # the grass rolls over the edge and tucks under, in soft drips
    for q, desce in ((1.012, 0.25), (1.02, 0.55), (1.0, 0.8), (0.94, 0.7)):
        for i in range(fatias):
            a = TAU * i / fatias
            x, z, _ = polar(borda(a) * q, a)
            pingo = 1 + 0.3 * math.sin(a * 31 + 2 * math.sin(a * 7)) * (desce > 0.4)
            vs.append((x, z, relevo(*polar(borda(a), a)[:2]) - desce * pingo))
    for j in range(aneis - 1, aneis + 3):
        for i in range(fatias):
            a, b = 1 + j * fatias + i, 1 + j * fatias + (i + 1) % fatias
            fs.append((a, a + fatias, b + fatias, b))
    o = malha("terreno", vs, fs, M("grama"))
    o["pintura"] = "grama"; o["aberto"] = 1
    # the rock: strata that narrow to a point, chubby lumps
    vs, fs = [], []
    n, m = 120, 34
    for j in range(m + 1):
        t = j / m
        for i in range(n):
            a = TAU * i / n
            r = borda(a) * (0.985 - 0.12 * t) * (1 - t ** 1.7) ** 0.62 if t < 1 else 0.0
            p = Vector((math.sin(a) * 1.6, math.cos(a) * 1.6, t * 4.2))
            r *= 1 + 0.17 * noise.noise(p) * min(1, t * 6) + 0.05 * math.sin(t * 34 + 2 * noise.noise(p * 0.7))
            y = relevo(*polar(borda(a) * 0.985, a)[:2]) - 0.35 - fundo * t - 1.6 * noise.noise(p * 1.3) * t
            x, z, _ = polar(max(r, 0.02), a)
            vs.append((x, z, y))
    for j in range(m):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            fs.append((a, a + n, b + n, b))
    vs.append((0, 0, -1.2)) # closed under the grass, for whoever looks from below
    fs += [(len(vs) - 1, (i + 1) % n, i) for i in range(n)]
    o = malha("rocha", vs, fs, M("rocha"))
    o["pintura"] = "rocha"; o["aberto"] = 1
def _grama(v, cor, mw):
    n = np.array([noise.noise(Vector(p) * 0.16) * 0.5 + noise.noise(Vector(p) * 0.5) * 0.25 for p in v])
    k = np.clip(0.5 + n, 0, 1)[:, None]
    return np.array([0.55, 0.85, 0.46]) * (1 - k) + np.array([0.72, 0.93, 0.5]) * k
def _rocha(v, cor, mw):
    n = np.array([noise.noise(Vector(p) * 0.12) for p in v])
    faixa = (np.clip(np.sin(v[:, 2] * 1.9 + 3.2 * n) * 3, -1, 1) * 0.5 + 0.5)[:, None] # painted strata
    k = np.clip((-v[:, 2] - 1) / 15, 0, 1)[:, None]
    return (np.array([0.80, 0.66, 0.70]) * (1 - k) + np.array([0.60, 0.50, 0.72]) * k) * (0.91 + 0.13 * faixa)
def _rocha2(v, cor, mw):
    t = ((v[:, 2] - v[:, 2].min()) / np.ptp(v[:, 2]))[:, None]
    return np.array([0.60, 0.50, 0.72]) * (1 - t) + np.array([0.82, 0.68, 0.72]) * t
PINTURAS.update(grama=_grama, rocha=_rocha, rocha2=_rocha2)

def caminho(relevo, a, r0, r1, largura=1.5, semente=0, curva_=0.0):
    """Stepping stones from the square out."""
    Q = random.Random(semente)
    r = r0
    while r < r1:
        x, z, _ = polar(r, a + curva_ * ((r - r0) / (r1 - r0)) ** 2)
        for s in (-0.5, 0.5):
            px, pz = x + math.cos(a) * s * largura * 0.62, z - math.sin(a) * s * largura * 0.62
            cil(0.36 + Q.random() * 0.06, 0.13, (px + Q.uniform(-.06, .06), pz + Q.uniform(-.06, .06), relevo(px, pz) - 0.04), Q.choice(["creme", "creme2", "branco"]), bevel=0.05, verts=18)
        r += 0.88

def ponte(L, y0, y1, h=None, larg=2.7):
    """Stone over the gap between two islands: along +z from the origin, `L` long, from height `y0` to `y1`."""
    h = 0.95 * min(1.25, L / 13) if h is None else h
    alt = lambda t: h * math.sin(math.pi * t) + y0 * (1 - t) + y1 * t
    n, m = round(L * 2), round(L * 1.55); lado = larg / 2 - 0.03
    for i in range(n):
        t = (i + 0.5) / n
        inc = math.atan2(alt(t + .01) - alt(t - .01), 0.02 * L)
        cx(larg, L / n - 0.03, 0.2, (0, t * L, alt(t) - 0.2), ("creme", "creme2", "branco")[i * 7 % 3], 0.04, rx=-inc, segs=2)
    for s in (-1, 1):
        pts = [(t * L, alt(t) - 0.12) for t in [i / 20 for i in range(21)]] + [(t * L, alt(t) - 0.42 - 2.0 * (2 * t - 1) ** 4) for t in [1 - i / 20 for i in range(21)]]
        o = contorno_plano("arco", pts, 0.3, (0, 0, 0), M("creme2|tijolo")); suave(o, False)
        o.matrix_basis = Matrix.Translation(P(s * lado - 0.15, 0, 0)) @ Matrix(((0, 0, 1, 0), (-1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
        for i in range(1, m):
            t = i / m
            torno(curva([(0.1, 0), (0.06, 0.08), (0.1, 0.26), (0.05, 0.44), (0.09, 0.52)], 3), (s * lado, t * L, alt(t) - 0.02), "branco", 10)
        fio([(s * lado, t * L, alt(t) + 0.54) for t in [i / 20 for i in range(21)]], 0.095, "branco", 8)
        for t in (0.0, 1.0): # it rests on the rock at each end
            cx(0.62, 2.0, 2.6, (s * (lado - 0.02), t * L + (1.0 if t else -1.0) * 0.72, alt(t) - 2.72), "creme2|tijolo", 0.05, segs=2)
            cx(0.46, 0.46, 1.15, (s * lado, t * L, alt(t) - 0.3), "creme", 0.06, segs=2); cx(0.58, 0.58, 0.12, (s * lado, t * L, alt(t) + 0.82), "branco", 0.04, segs=2)
            cx(0.24, 0.24, 0.34, (s * lado, t * L, alt(t) + 0.93), "lampada", 0.06, segs=2); cx(0.34, 0.34, 0.08, (s * lado, t * L, alt(t) + 1.26), "navy", 0.03, segs=2)
    for t in (0.0, 1.0): marca("luz", (0, t * L, alt(t) + 1.0), tipo="luz", cor="#ffcb7a", raio=5.0)

# ---------------------------------------------------------------- the grass: only where each tuft stands
def tom_da_grama(x, z, y):
    """How far the ground's colour is from the cool green to the warm one, as _grama paints it."""
    v = P(x, z, y)
    return max(0.0, min(1.0, 0.5 + noise.noise(v * 0.16) * 0.5 + noise.noise(v * 0.5) * 0.25))

def gramado(arquivo, area, livre, relevo, densidade=17, semente=5):
    """Tufts scattered evenly over `area` ((x0, z0), (x1, z1)) where livre(x, z), as x, y, z in centimetres and the
    ground's tone in thousandths, 16 bits each. In no order, so the page may draw only the first ones."""
    Q = random.Random(semente)
    (x0, z0), (x1, z1) = area
    passo = 1 / math.sqrt(densidade)
    pts = []
    for i in range(int((x1 - x0) / passo)):
        for j in range(int((z1 - z0) / passo)):
            x, z = x0 + (i + Q.random()) * passo, z0 + (j + Q.random()) * passo
            if livre(x, z):
                y = relevo(x, z)
                pts.append((x * 100, y * 100, z * 100, tom_da_grama(x, z, y) * 1000))
    Q.shuffle(pts)
    np.array(pts, np.float32).round().astype("<i2").tofile(arquivo)
    print("grass", len(pts), flush=True)

def nuvem(x, z, y, k, semente):
    Q = random.Random(semente)
    n = Q.randint(6, 9)
    bs = []
    for i in range(n):
        t = i / (n - 1) * 2 - 1
        bs.append((t * 3.4 * k, Q.uniform(-0.6, 0.6) * k, (Q.uniform(0.1, 0.5) + (1 - t * t) * 0.8) * k, (0.75 + (1 - t * t) * 0.85 + Q.random() * 0.25) * k))
    grupo(lambda: fofo(bs, "nuvem", 0.22 * k, 4), (x, z, y), Q.uniform(-0.3, 0.3))

# ---------------------------------------------------------------- the end of a build
def terminar(saida, rapido=False):
    recolher()
    J = montar()
    _assar(J, rapido)
    for o in J.values():
        o.data.color_attributes.active_color = o.data.color_attributes["Col"]
        o.data.color_attributes.render_color_index = 0
    bpy.ops.object.select_all(action="SELECT")
    os.makedirs(os.path.dirname(saida), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=saida, export_format="GLB", use_selection=True, export_yup=True, export_texcoords=True, export_extras=True, export_normals=True,
                              export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_materials="EXPORT")
    print("done", os.path.getsize(saida) // 1024, "KB", flush=True)

def _assar(J, rapido):
    """How much sky each vertex sees, into the colour's alpha."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "CUDA"; pr.get_devices()
    for d in pr.devices: d.use = True
    sc.cycles.device = "GPU"
    sc.cycles.samples = 16 if rapido else 96
    sc.world = bpy.data.worlds.new("w"); sc.world.light_settings.distance = 3.2; sc.render.bake.margin = 0
    sc.render.bake.target = "VERTEX_COLORS"
    for g in ("solido",):
        o = J.get(g)
        if not o: continue
        ao = o.data.color_attributes.new("AO", "FLOAT_COLOR", "POINT")
        o.data.color_attributes.active_color = ao
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type="AO")
        n = len(o.data.vertices)
        a, c = [0.0] * (n * 4), [0.0] * (n * 4)
        o.data.color_attributes["AO"].data.foreach_get("color", a)
        o.data.color_attributes["Col"].data.foreach_get("color", c)
        c[3::4] = a[0::4]
        o.data.color_attributes["Col"].data.foreach_set("color", c)
        o.data.color_attributes.remove(o.data.color_attributes["AO"])
