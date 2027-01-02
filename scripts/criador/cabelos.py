"""The creator's hair, drawn as anime hair is: a cap over the scalp, under the hairline, and pointed locks
(fringe, sides, back, a ponytail, a bun) that start inside it, follow the head's surface and fall with gravity.

    blender -b ~/.local/share/muanlartins/criador/base.blend --python scripts/criador/cabelos.py -- <pasta do kit> [id …]

Everything is placed by rays from the head's centre onto the mannequin's own head (the chibi one), so it sits on
the scalp at any of the head slider's sizes. Writes <kit>/pecas/<id>.glb and their catalogue entries (slot
"cabelo"). Two materials: "T1" the hair, "T2" its inside and shadowed strands (a darker shade of the same colour,
which the runtime derives when the recipe gives one colour).
"""
import bpy, bmesh, sys, os, json, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comum

args = sys.argv[sys.argv.index("--") + 1:]
KIT = os.path.abspath(args[0])
SO = set(args[1:])
arm = bpy.data.objects["boneco"]
BODY, FACE = bpy.data.objects["Body"], bpy.data.objects["Face"]
O = comum.ossos(arm)
PIVO = O["J_Bip_C_Head"]

# --- the head ---------------------------------------------------------------------------------------------------------
dg = bpy.context.evaluated_depsgraph_get()


def bvh_de(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bm.transform(ob.matrix_world)
    return BVHTree.FromBMesh(bm), bm


BVH_FACE, _bf = bvh_de(FACE)
cab = [v.co.copy() for v in BODY.data.vertices if any(BODY.vertex_groups[g.group].name == "J_Bip_C_Head" and g.weight > 0.5 for g in v.groups)]
bmb = bmesh.new(); bmb.from_mesh(BODY.data)
bmesh.ops.delete(bmb, geom=[f for f in bmb.faces if f.calc_center_median().z < PIVO.z - 0.01], context="FACES")
BVH_CORPO = BVHTree.FromBMesh(bmb)
zs = [p.z for p in cab] + [v.co.z for v in FACE.data.vertices]
TOPO = max(zs)
xs = [p.x for p in cab]; ys = [p.y for p in cab]
CENTRO = Vector((0, (min(ys) + max(ys)) / 2, PIVO.z + (TOPO - PIVO.z) * 0.48))
# every size below is written for a head of radius 0.09 m and scaled by U to the mannequin's (chibi) head
U = (TOPO - CENTRO.z) / 0.09
print("cabeça: centro", CENTRO[:], "topo", TOPO, "U", U)


def superficie(d):
    """Where the ray from the head's centre in direction d leaves the head (face or scalp), and the normal there."""
    d = d.normalized()
    melhor = None
    for bvh in (BVH_FACE, BVH_CORPO):
        # cast from outside inwards: the first hit is the outer surface
        ini = CENTRO + d * 0.6
        hit = bvh.ray_cast(ini, -d, 0.6)
        if hit[0] is not None and (melhor is None or (hit[0] - CENTRO).length > (melhor[0] - CENTRO).length):
            melhor = hit
    if melhor is None:
        return CENTRO + d * 0.1, d
    return melhor[0], melhor[1]


def direcao(azim, elev):
    """azim 0 = front (-Y), +90 = the character's left (+X); elev 0 = straight up, 90 = horizontal."""
    a, e = math.radians(azim), math.radians(elev)
    return Vector((math.sin(e) * math.sin(a), -math.sin(e) * math.cos(a), math.cos(e)))


def fora(p, margem):
    """p pushed out of the head to at least `margem` from its surface, along the ray from the head's centre (the
    head is star-shaped from it; a nearest-point test is fooled by the scalp's open rim behind the face)."""
    d = p - CENTRO
    q, n = superficie(d)
    alvo = (q - CENTRO).length + margem * max(0.35, n.dot(d.normalized()))
    if d.length < alvo:
        p = CENTRO + d.normalized() * alvo
    return p


def colar(p, margem):
    """p put at `margem` from the head's surface along the ray from its centre, while it's over the head (above the
    jaw); lower down (long hair past the chin) only kept out of it."""
    if p.z < PIVO.z + 0.02:
        return fora(p, margem)
    d = p - CENTRO
    q, n = superficie(d)
    return CENTRO + d.normalized() * ((q - CENTRO).length + margem * max(0.35, n.dot(d.normalized())))


# --- building blocks ----------------------------------------------------------------------------------------------------
class Malha:
    def __init__(self):
        self.v, self.f, self.mat = [], [], []

    def add(self, verts, faces, mat=0):
        o = len(self.v)
        self.v += [tuple(p) for p in verts]
        self.f += [tuple(i + o for i in f) for f in faces]
        self.mat += [mat] * len(faces)


def calota(m, linha, folga=0.007, n_az=48, n_el=18):
    """The cap: a grid of rays over the head down to the hairline, `linha(azim)` the elevation where it ends."""
    folga *= U
    grade = []
    for j in range(n_el + 1):
        linha_v = []
        for i in range(n_az):
            az = i * 360 / n_az - 180
            e = linha(az) * (j / n_el) ** 0.9
            p, n = superficie(direcao(az, max(e, 0.5)))
            linha_v.append(p + n * folga)
        grade.append(linha_v)
    verts = [p for row in grade for p in row]
    faces = []
    for j in range(n_el):
        for i in range(n_az):
            a = j * n_az + i; b = j * n_az + (i + 1) % n_az
            faces.append((a, b, b + n_az, a + n_az))
    # the top: close the first ring
    topo = len(verts); verts.append(grade[0][0] * 0 + sum(grade[0], Vector()) / n_az)
    for i in range(n_az):
        faces.append((topo, (i + 1) % n_az, i))
    m.add(verts, faces, 0)


def mecha(m, az, el, comprimento, largura, espessura=0.008, rumo=None, rigidez=0.6, curva=0.0, ponta=1.6,
          passos=14, aneis=8, margem=0.0095, mat=0, afasta=0.0, torce=0.0, abraca=True, cordao=False):
    """A pointed lock from a root at (az, el) on the head: `rumo` its first direction (default: down the scalp
    away from the crown), stiffness against gravity, `curva` a sideways curl (rad over its length), `afasta` how much
    it stands off the head at its end (volume), the lens-shaped section `largura` × `espessura`, tapering to a point."""
    comprimento, largura, espessura, margem, afasta = (x * U for x in (comprimento, largura, espessura, margem, afasta))
    raiz, n = superficie(direcao(az, el))
    raiz = raiz + n * (margem * 0.4)
    radial = (raiz - CENTRO).normalized()
    if rumo is None:
        # down the head's surface: gravity projected on the tangent plane, or outwards near the top
        g = Vector((0, 0, -1))
        rumo = (g - radial * g.dot(radial))
        if rumo.length < 1e-3: rumo = direcao(az, 90)
    rumo = rumo.normalized()
    passo = comprimento / passos
    pts = [raiz]
    d = rumo
    lado0 = d.cross(radial).normalized()
    for k in range(passos):
        t = (k + 1) / passos
        g = Vector((0, 0, -1))
        d = (d * rigidez + g * (1 - rigidez) * (0.35 + 0.65 * t)).normalized()
        if curva:
            d = (Matrix.Rotation(curva / passos, 3, radial) @ d).normalized()
        p = pts[-1] + d * passo
        # hugging the head (a fringe sliding down the forehead), or only kept out of it (a spike)
        p = colar(p, margem + afasta * t) if abraca else fora(p, margem + afasta * t)
        d = (p - pts[-1]).normalized()
        pts.append(p)
    # loft
    verts, faces = [], []
    sec = 6
    for k, p in enumerate(pts):
        t = k / passos
        tg = (pts[min(k + 1, passos)] - pts[max(k - 1, 0)]).normalized()
        out = (p - CENTRO); out = (out - tg * out.dot(tg)).normalized()
        lado = tg.cross(out).normalized()
        if torce: lado = (Matrix.Rotation(torce * t, 3, tg) @ lado)
        w = largura * (1 - t ** ponta) ** 0.8 * (0.75 + 0.25 * math.sin(math.pi * min(1, t * 2.2)))
        h = espessura * (1 - t ** ponta) ** 0.6
        if cordao:
            afina = max(.08, min(1, (1-t)*12))
            w = largura * afina * (1 + .13 * math.cos(k * 2.4))
            h = espessura * afina
        w = max(w, 0.0004); h = max(h, 0.0003)
        for s in range(sec):
            a = 2 * math.pi * s / sec
            # a lens: sharp at its two edges, full in the middle
            c, si = math.cos(a), math.sin(a)
            verts.append(p + lado * (w * c) + out * (h * si * (1 - 0.35 * abs(c))))
    for k in range(passos):
        for s in range(sec):
            a = k * sec + s; b = k * sec + (s + 1) % sec
            faces.append((a, b, b + sec, a + sec))
    m.add(verts, faces, mat)
    return pts


def coque(m, centro, raio, mat=0, lobos=7):
    """A bun: a squashed ball with a few lobes, so its outline reads as gathered hair."""
    raio *= U
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=raio)
    for v in bm.verts:
        a = math.atan2(v.co.y, v.co.x)
        v.co *= 1 + 0.08 * math.cos(lobos * a) * (1 - abs(v.co.z) / raio)
        v.co.z *= 0.85
        v.co += centro
    m.add([v.co for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], mat)
    bm.free()


def nuvem(m, raio_extra, linha, mat=0, bolhas=9, amp=0.012):
    """Big curly volume (black power, cachos): the cap pushed far out, its surface in round bumps."""
    n_az, n_el = 56, 22
    raio_extra *= U; amp *= U
    grade = []
    for j in range(n_el + 1):
        row = []
        for i in range(n_az):
            az = i * 360 / n_az - 180
            e = linha(az) * (j / n_el) ** 0.85
            p, n = superficie(direcao(az, max(e, 0.5)))
            d = (p - CENTRO).normalized()
            bump = amp * (0.5 + 0.5 * math.cos(bolhas * math.radians(az)) * math.cos(bolhas * 0.8 * math.radians(e)))
            borda = 1 - (j / n_el) ** 6   # thinner at its edge so it meets the face
            row.append(p + d * (raio_extra * borda + bump * borda))
        grade.append(row)
    verts = [p for row in grade for p in row]
    faces = []
    for j in range(n_el):
        for i in range(n_az):
            a = j * n_az + i; b = j * n_az + (i + 1) % n_az
            faces.append((a, b, b + n_az, a + n_az))
    topo = len(verts); verts.append(sum(grade[0], Vector()) / n_az)
    for i in range(n_az):
        faces.append((topo, (i + 1) % n_az, i))
    m.add(verts, faces, mat)


# --- hairlines (elevation from the top where the hair ends, by azimuth) ----------------------------------------------------
def linha_padrao(frente=76, lado=100, costas=128):
    def f(az):
        a = abs(az)
        if a <= 90:
            k = a / 90; return frente + (lado - frente) * (k * k * (3 - 2 * k))
        k = (a - 90) / 90; return lado + (costas - lado) * (k * k * (3 - 2 * k))
    return f


# --- the styles ------------------------------------------------------------------------------------------------------------
def franja(m, n=7, comp=0.1, larg=0.024, abre=70, el=50, rigidez=0.5, lado=0.0, esp=0.008):
    for i in range(n):
        f = (i / (n - 1) - 0.5) * 2 if n > 1 else 0
        az = f * abre / 2 + lado * 20
        rumo = (direcao(az * 0.6 + lado * 40, 115) + Vector((lado * 0.4, 0, 0))).normalized()
        mecha(m, az * 0.85, el, comp * (1 - 0.18 * abs(f)) * (1.15 if lado and f * lado > 0 else 1), larg, esp,
              rumo=rumo, rigidez=rigidez, curva=-f * 0.25, afasta=0.002)


def costeletas(m, comp=0.06, larg=0.02, el=82):
    """Locks in front of the ears, over the cap's edge at the temples."""
    for s_ in (1, -1):
        for k, az in enumerate((62, 78)):
            mecha(m, az * s_, el - 8 * k, comp * (1 - 0.15 * k), larg, 0.008, rigidez=0.2, afasta=0.002)


def contorno(m, az0, az1, n, comp, larg, el=60, rigidez=0.25, esp=0.009, afasta=0.004, curva=0.0):
    for i in range(n):
        az = az0 + (az1 - az0) * (i + 0.5) / n
        mecha(m, az, el, comp, larg, esp, rigidez=rigidez, afasta=afasta, curva=curva * (1 if az > 0 else -1))


def curto(m):
    calota(m, linha_padrao(74, 98, 124))
    franja(m, n=7, comp=0.085, larg=0.026)
    contorno(m, 96, 180, 6, 0.07, 0.03, el=70, rigidez=0.3)
    contorno(m, -180, -96, 6, 0.07, 0.03, el=70, rigidez=0.3)


def lateral(m):
    calota(m, linha_padrao(74, 98, 124))
    franja(m, n=6, comp=0.11, larg=0.028, lado=1.0, abre=60)
    costeletas(m, 0.06)
    contorno(m, 96, 180, 6, 0.075, 0.03, el=72, rigidez=0.3)
    contorno(m, -180, -96, 6, 0.075, 0.03, el=72, rigidez=0.3)


def espetado(m):
    calota(m, linha_padrao(74, 98, 122))
    # short spikes swept up and back, in two rows
    for fila, (el0, n, comp) in enumerate(((22, 9, 0.045), (48, 12, 0.04))):
        for i in range(n):
            az = -150 + i * 300 / (n - 1) + fila * 10
            p, _ = superficie(direcao(az, el0))
            rumo = ((p - CENTRO).normalized() + Vector((0, 0.7, 0.25))).normalized()
            mecha(m, az, el0, comp, 0.03, 0.011, rumo=rumo, rigidez=0.95, afasta=0.004, abraca=False)
    franja(m, n=5, comp=0.07, larg=0.026, abre=55)


def mechas_desfiadas(m, redemoinho=False):
    """Layer a broken fringe and swept temple locks over the crown, with points below the nape."""
    nuvem(m, .014, linha_padrao(68, 102, 129), bolhas=5, amp=.002)
    # Follow a smooth skull envelope at the temples; tracing the skin here would copy the ear cartilage into the hair.
    rx = superficie(direcao(90, 74))[0].x - CENTRO.x
    ry = abs(superficie(direcao(0, 77))[0].y - CENTRO.y)
    nuca = superficie(direcao(180, 77))[0].y - CENTRO.y
    rz = TOPO - CENTRO.z

    def camada(az, inicio, fim, giro, levanta, largura, abertura):
        pontos, normais = [], []
        passos, lados = 12, 8
        for j in range(passos+1):
            t = j/passos
            e = inicio + (fim-inicio)*t - levanta*t**3
            n = direcao(az + giro*t, e)
            envelope = Vector((rx*n.x, (nuca if n.y>0 else ry)*n.y, rz*n.z))
            margem = U*(.004 + .014*math.sin(math.pi*t) + abertura*t**2)
            pontos.append(CENTRO + envelope + n*margem)
            normais.append(n)
        vertices, faces = [], []
        for j, (p, n) in enumerate(zip(pontos, normais)):
            t = j/passos
            rumo = (pontos[min(j+1,passos)] - pontos[max(j-1,0)]).normalized()
            lateral = rumo.cross(n).normalized()
            frente = lateral.cross(rumo).normalized()
            afina = max(.012, (1-t**1.5)**.88)
            for k in range(lados):
                ang = k*2*math.pi/lados
                vertices.append(p + U*afina*(lateral*largura*math.cos(ang) + frente*.012*math.sin(ang)))
                if j:
                    a = (j-1)*lados+k
                    b = (j-1)*lados+(k+1)%lados
                    faces.append((a,b,b+lados,a+lados))
        m.add(vertices, faces)

    for i, az in enumerate(range(-160,192,32)):
        camada(az, 19+6*math.sin(i), 60+13*math.cos(i*1.7), 29, 29, .030, .034)
    for i, az in enumerate(range(47,327,23)):
        sinal = 1 if az<180 else -1
        camada(az, 44+9*math.sin(i), 98+14*math.cos(i*2), sinal*28, 15, .032, .037)
    for i, az in enumerate(range(77,298,22)):
        sinal = 1 if az<180 else -1
        camada(az, 76+8*math.cos(i), 126+14*math.sin(i*1.8), sinal*16, 5, .024, .033)
    # Short, cooler underlocks close the nape behind the ears and give the upper layer a readable edge.
    for i, az in enumerate(range(105,260,15)):
        mecha(m, az, 95, .075 + .011*math.sin(i*1.6), .026, .009,
              rigidez=.48, afasta=.005, curva=.12, ponta=1.32, mat=1)
    # Longer flyaways break the dome at the crown, temples and nape.
    for az, el, ponta_az, ponta_el, comp, larg in [
        (-29,23,-60,42,.056,.026), (12,20,61,36,.054,.024),
        (-73,52,-108,74,.062,.030), (69,47,105,65,.064,.030),
        (-105,70,-135,91,.050,.027), (111,73,139,87,.050,.028),
        (159,81,169,112,.048,.023), (-154,82,-172,106,.051,.024),
    ]:
        if redemoinho and el < 60:
            continue
        mecha(m, az, el, comp, larg, .011, rumo=direcao(ponta_az,ponta_el),
              rigidez=.976, abraca=False, curva=.12, ponta=1.25)
    if redemoinho:
        tufo(m, (0,-8,64), (-39,-18,106), (-18,-4,145), 21, 26)
        tufo(m, (10,3,67), (35,-10,95), (25,-9,122), 24, 26)
        for lado in (-1,1):
            tufo(m, (lado*45,-46,51), (lado*82,-55,56), (lado*112,-32,15), 26, 31)
            mecha_curta(m, (lado*9, 35), (lado*16, 88), .022, .015, desvio=lado*13)
    # An uneven part above the brow; leave space on each side for the eyes to read.
    for az, rumo, comp in [(-58,-65,.090),(-40,-55,.088),(-21,-38,.092),
                           (-6,-25,.108),(12,20,.082),(32,51,.090),(54,72,.099)]:
        mecha(m, az, 45, comp, .027, .010, rumo=direcao(rumo,116),
              rigidez=.61, curva=.13, afasta=.004, ponta=1.25)
    costeletas(m, .066, .021)


def pontas_altas(m):
    calota(m, linha_padrao(69, 96, 120))
    for el, n, altura in ((19, 7, .112), (43, 11, .094), (65, 12, .081)):
        for i in range(n):
            az = i * 360 / n + el
            rumo = direcao(az, 12 + el * .32)
            mecha(m, az, el, altura * (1 + .14 * math.cos(az)), .031, .017,
                  rumo=rumo, rigidez=.997, abraca=False, ponta=1.25,
                  mat=int(el == 43 and i % 3 == 0))
    costeletas(m, .046)


def penteado_para_tras(m):
    calota(m, linha_padrao(61, 94, 123))
    for el, n in ((28, 11), (58, 14)):
        for i in range(n):
            az = 360*i/n + el*.4
            rumo = direcao(az, 51) + Vector((0,.94,.12))
            mecha(m, az, el, .065+.009*math.sin(i), .032, .012, rumo=rumo,
                  rigidez=.97, abraca=False, ponta=1.4, mat=int(i%4==2))
    contorno(m, 92, 268, 10, .088, .026, el=82, rigidez=.45, afasta=.008)
    costeletas(m, .085)


def lambido(m):
    """Combed flat to the back with gel: a high forehead, thick strands from the hairline over the crown, the sides
    pulled back over the ears, a full nape. The second colour is the darker streaks (grey hair's)."""
    def linha(az):
        a = abs(az)
        if a < 48: return 66 + 3 * math.cos(math.radians(az * 3.7))   # the temples recede a little
        if a < 72: return 63 + (a - 48) / 24 * 30
        if a < 100: return 93 + (a - 72) / 28 * 3
        return 96 + 30 * math.sin(math.radians(min(90, (a - 100) * 1.5)))

    calota(m, linha, folga=.008)
    # over the top, from the hairline to the crown's far side
    for i in range(15):
        az = (i - 7) * 7.5
        mecha(m, az, linha(az) + 1, .215 - abs(i - 7) * .004, .0165, .0115, rumo=Vector((az / 420, 1, .55)),
              rigidez=.93, ponta=5, passos=18, margem=.008, afasta=.004, mat=int(i % 4 == 1))
    # the sides, back over the ears
    for s in (-1, 1):
        for i in range(6):
            mecha(m, s * (57 + i * 3), 62 + i * 6, .15, .0135, .007, rumo=Vector((s * .1, 1, -.10 - i * .03)),
                  rigidez=.95, ponta=4, passos=16, margem=.007, mat=int(i % 3 == 2))
    for i in range(13):
        az = 108 + i * 12
        mecha(m, az, 78, .075 + .006 * math.sin(i * 2), .021, .008, rigidez=.45, ponta=3, margem=.007, mat=int(i % 4 == 1))


def franja_de_heroi(m):
    calota(m, linha_padrao(66, 98, 128))
    for az, comp, rumo in [(-45,.095,-45),(-22,.089,-38),(2,.12,-34),
                           (25,.084,40),(43,.10,49)]:
        mecha(m, az, 47, comp, .037, .012, rumo=direcao(rumo,121), rigidez=.53, ponta=1.30)
    costeletas(m, .11, .028)
    contorno(m, 90, 270, 12, .08, .031, el=75)


def ondas_longas(m, comprimento=.194, cachos=False, risca=False):
    calota(m, linha_padrao(76, 105, 128), folga=.008)
    if risca:
        for sinal in (-1, 1):
            for i in range(4):
                mecha(m, sinal*(8+i*10), 46, .10+i*.01, .027, rumo=direcao(sinal*67,105),
                      rigidez=.72, mat=int(i==2))
    else:
        franja(m, n=8, comp=.084, larg=.028)
    for i in range(18):
        az = 49 + i * 262 / 17
        raiz, normal = superficie(direcao(az, 60))
        radial = direcao(az, 90)
        lado = Vector((-radial.y, radial.x, 0))
        vertices, faces = [], []
        passos, lados = 22, 8
        for j in range(passos+1):
            t = j/passos
            fase = t*math.pi*(6.5 if cachos else 3.5) + i*.57
            centro = raiz + U*(normal*.005 + Vector((0,0,-t*(comprimento+.018*math.cos(i))))
                               + radial*(.029*math.sin(t*math.pi*.80)+.007*math.sin(fase)*t)
                               + lado*((.022 if cachos else .014)*math.sin(fase)*min(1,4*t)))
            centro = fora(centro, U*.008)
            raio = U*(.020+.004*math.sin(math.pi*t))*max(.025, 1-t**4)
            for k in range(lados):
                ang = k*2*math.pi/lados
                vertices.append(centro + raio*(lado*math.cos(ang)+.72*radial*math.sin(ang)))
                if j:
                    fim=j*lados+k
                    prox=j*lados+(k+1)%lados
                    faces.append((fim-lados,prox-lados,prox,fim))
        m.add(vertices, faces, int(i%5==1))
    costeletas(m, .11)


def medio(m):
    calota(m, linha_padrao(74, 98, 128))
    franja(m, n=7, comp=0.1, larg=0.026)
    costeletas(m, 0.11, 0.026)
    contorno(m, 40, 180, 9, 0.15, 0.034, el=66, rigidez=0.18, afasta=0.006, curva=0.25)
    contorno(m, -180, -40, 9, 0.15, 0.034, el=66, rigidez=0.18, afasta=0.006, curva=0.25)


def longo(m):
    calota(m, linha_padrao(74, 98, 128))
    franja(m, n=7, comp=0.1, larg=0.026)
    costeletas(m, 0.2, 0.028)
    contorno(m, 40, 180, 10, 0.32, 0.036, el=64, rigidez=0.12, afasta=0.008)
    contorno(m, -180, -40, 10, 0.32, 0.036, el=64, rigidez=0.12, afasta=0.008)


def trancas_com_contas(m):
    calota(m, linha_padrao(65, 98, 128))
    for i, az in enumerate(range(48, 319, 12)):
        longo = .205 + .08 * (1 + math.sin(i * 2.31)) / 2
        pontos = mecha(m, az, 65, longo, .012, .011,
                       rigidez=.20, afasta=.009, curva=.5 * math.sin(i), torce=1.95, cordao=True)
        # Contas em alturas diferentes deixam a queda da frente assimétrica.
        if i in (0, 1, 4, 14, 20, 22):
            for k in ([7, 10] if i in (0, 20) else [8]):
                coque(m, pontos[k], .0095, mat=1, lobos=1)


def rabo(m):
    calota(m, linha_padrao(72, 100, 132), folga=0.005)
    franja(m, n=5, comp=0.09, larg=0.026, abre=60)
    costeletas(m, 0.07)
    base, n = superficie(direcao(180, 70))
    # the tail: a bundle of fat locks from the tie, out and back, then falling
    for i in range(6):
        a = i / 6 * 2 * math.pi
        rumo = Vector((0.12 * math.cos(a), 0.85, 0.15 + 0.1 * math.sin(a))).normalized()
        mecha(m, 180 + 6 * math.cos(a), 70 + 5 * math.sin(a), 0.2, 0.05, 0.02, rumo=rumo, rigidez=0.55, afasta=0.014,
              abraca=False, ponta=1.3)
    coque(m, base + n * 0.012 * U, 0.017)


def coque_alto(m):
    calota(m, linha_padrao(72, 100, 130), folga=0.005)
    franja(m, n=5, comp=0.085, larg=0.026, abre=56)
    costeletas(m, 0.07)
    p, n = superficie(direcao(180, 25))
    coque(m, p + n * 0.032 * U, 0.042)


def coque_com_risca(m):
    """Coque alto com mechas recolhidas, risca à esquerda e duas pontas soltas."""
    calota(m, linha_padrao(69, 106, 135), folga=.008)
    p, n = superficie(direcao(180, 23))
    coque(m, p + n * .032 * U, .055, lobos=9)
    for lado in (-1, 1):
        for j, (az, el) in enumerate(((85, 104), (69, 99), (50, 89), (37, 84), (21, 81))):
            mecha_curta(m,(-15 + lado*4, 10+j*7), (lado*az-7,el),.023,
                        .014+.002*j, desvio=lado*(12-j*4))
        mecha_curta(m, (-14, 37), (lado*16-9, 87), .008, .016, desvio=-lado*4)
        for j, az in enumerate((61, 69)):
            mecha(m,lado*az,72,.105-j*.018,.014-j*.005,.007,
                  rumo=Vector((lado*.18,-.08,-1)),rigidez=.38,curva=.34*lado,
                  margem=.014,afasta=.006)
        for j in range(5):
            mecha_curta(m, (lado*(87+j*18), 104+j*4), (lado*(148+7*j), 27),
                        .022,.008,desvio=lado*12,mat=int(j in (1,4)))


def black(m):
    nuvem(m, 0.045, linha_padrao(76, 102, 126), bolhas=8, amp=0.014)


def cachos(m):
    nuvem(m, 0.026, linha_padrao(76, 100, 130), bolhas=11, amp=0.01)
    for i in range(9):
        az = (i / 8 - 0.5) * 80
        mecha(m, az * 0.4, 30, 0.05, 0.022, 0.012, rumo=direcao(az, 100), rigidez=0.5, curva=1.2 * (1 if i % 2 else -1), afasta=0.004)


def raspado(m):
    calota(m, linha_padrao(72, 98, 124), folga=0.0025, n_el=14)


def temporas(m):
    """Short horseshoe fringe with a bare crown and thinner wisps above the ears."""
    vertices, faces = [], []
    for j in range(9):
        for i in range(41):
            a = 65 + i * 5.75
            k = math.sin(math.pi*i/40)
            topo = 89 - 29*k + 1.3*math.cos(i*1.8)
            base = 99 + 32*k**1.6
            p, n = superficie(direcao(a, topo + (base-topo)*j/8))
            vertices.append(p+n*(.003+.002*math.sin(math.pi*j/8))*U)
            if j and i:
                f = len(vertices)-1
                faces.append((f-42, f-41, f, f-1))
    m.add(vertices, faces)
    for lado in (-1,1):
        for i in range(11):
            az = 71 + 10*i
            el = 90 - 23*math.sin(math.radians(az-67))
            mecha_curta(m, (lado*az,el), (lado*(az+15),el+12), .005,.001,mat=int(i%4==0))


def entradas(m):
    # A receding hairline with a bare crown, swept locks at the temples and a knot at the nape.
    p, n = superficie(direcao(180, 96))
    coque(m, p + n * .028 * U, .060)
    for lado in [-1, 1]:
        for i in range(8):
            az = lado * (86 + 12 * i)
            mecha(m, az, 77, .126, .042, .010, rumo=direcao(az + lado * 24, 120),
                  rigidez=.36, afasta=.003)


def marias_chiquinhas(m, desencontradas=False):
    calota(m, linha_padrao(72, 101, 125), folga=0.005)
    franja(m, n=7, comp=0.095, larg=0.025)
    costeletas(m, 0.075)
    for lado in [-1, 1]:
        az = lado * (98 if desencontradas else 119)
        polar = (44 if lado < 0 else 77) if desencontradas else 48
        p, n = superficie(direcao(az, polar))
        coque(m, p + n * 0.022 * U, 0.035)
        for i in range(5):
            mecha(m, az + i * 3 - 6, polar, 0.17 if desencontradas else 0.30, 0.042, 0.018,
                  rumo=Vector((lado * (0.92 if desencontradas else 0.38), 0.10, -1)), rigidez=0.73, afasta=0.021,
                  abraca=False, ponta=1.45)


def curto_com_risca(m):
    # A low part and a swept fringe, with shorter, close-fitting sides.
    calota(m, linha_padrao(70, 96, 118), folga=.005)
    franja(m, n=6, comp=.112, larg=.025, lado=-.8, el=44, abre=76, rigidez=.52, esp=.010)
    for s in (-1, 1):
        for i in range(9):
            az = s * (65 + i*13)
            mecha(m, az, 63+i%2*4, .082+.016*math.sin(i*.65), .025, .008,
                  rumo=Vector((s*.21,.51,-.83)), rigidez=.56, curva=s*.20,
                  afasta=.001, mat=int(i in (2,6)))
    costeletas(m,.043,larg=.013)


def repartido_liso(m):
    calota(m, lambda az: linha_padrao(68, 110, 140)(az)+4*math.cos(math.radians(az*3)), folga=.009)
    for s in (-1,1):
        for i in range(4):
            az = s*(49+i*11)
            mecha(m,az,48+i*4,.061,.017,.006,
                  rumo=Vector((s*.72,.10,-.70)), rigidez=.22, afasta=.001)


def franja_em_camadas(m):
    calota(m, linha_padrao(76,101,125))
    franja(m,n=7,comp=.102,larg=.028,el=50,abre=94,rigidez=.38)
    for s in (-1,1):
        for i in range(6):
            mecha(m,s*(64+i*17),72+i%2*8,.13,.034,.012,
                  rumo=Vector((s*.35,.30,-.85)),rigidez=.46,mat=i%2)


def nuca_em_leque(m):
    calota(m, linha_padrao(72,100,119))
    for s in (-1,1):
        for i in range(3):
            mecha(m,s*(29+i*12),53+i*7,.15+i*.012,.033,.011,
                  rumo=Vector((s*.2,-.22,-1)),rigidez=.47)
        for i in range(7):
            mecha(m,s*(112+i*10),55+i%2*10,.10+i%3*.015,.029,.011,
                  rumo=Vector((s*.43,1.0,.68)),rigidez=.86,abraca=False)


def chanel_diagonal(m):
    calota(m, linha_padrao(64,109,139), folga=.007)
    # The fringe starts near the part and sweeps across the forehead.
    for az,comp in [(-38,.10),(-17,.135),(6,.14),(24,.13),(41,.12)]:
        mecha(m,az,44,comp,.040,.011,rumo=Vector((.81,-.15,-.81)),rigidez=.69,afasta=.003)
    for lado in (-1,1):
        for i in range(10):
            mecha(m,lado*(56+i*13),72+(i%2)*5,.13+.028*math.cos(i*.55),.037,.011,
                  rumo=Vector((lado*.09,-.06,-1)),rigidez=.38,afasta=.003)


def topete_em_chama(m):
    calota(m, linha_padrao(61, 93, 123), folga=.006)
    # The nape follows the scalp. Overlapping ridges sweep up into the crest.
    for camada in range(2):
        for i in range(11):
            az = 79 + i*20 + camada*8
            traseira = (1 - math.cos(math.radians(az))) / 2
            raiz = 80 + 42*traseira - camada*14
            elevacao = 54 + camada*13 + 7*math.sin(i*1.8)
            verts, faces = [], []
            for j in range(13):
                t = j/12
                centro = az + 22*t + 9*math.sin(math.pi*t)
                el = raiz - elevacao*t
                meia = (13 + 4*math.sin(math.pi*t)) * (1 - .98*t**2)
                for k in range(7):
                    u = (k-3)/3
                    raio = direcao(centro + meia*u, el - 1.5*u)
                    pele, normal = superficie(raio)
                    volume = .0065 + camada*.004 + .008*(1-u*u)*math.sin(math.pi*t)
                    verts.append(pele + normal*volume*U + raio*.008*U*t*t)
                    if j and k:
                        q = len(verts)-1
                        faces.append((q-8, q-1, q, q-7))
            m.add(verts, faces, 1-camada)
    for fila, (el, quantidade) in enumerate([(56, 9), (31, 7), (13, 5)]):
        for i in range(quantidade):
            az = -90 + 180*i/(quantidade-1) + fila*3
            rumo = Vector((.35*math.sin(math.radians(az))+.22, 1.12, .72-.08*fila))
            mecha(m, az, el, .090+.012*math.sin(i*1.7), .036, .015,
                  rumo=rumo, rigidez=.95, curva=.28, afasta=.004, abraca=False)
    costeletas(m,.062)


def pontas_radiais(m):
    calota(m, linha_padrao(72, 94, 119), folga=0.007)
    # Long lateral silhouette with staggered tiers and a short crown.
    for fila, (el, n, comprimento) in enumerate(
        [(31, 10, 0.073), (54, 13, 0.086), (76, 11, 0.065)]
    ):
        for i in range(n):
            az = i * 360 / n + fila * 13 + 7 * math.sin(2.1 * i)
            a = math.radians(az)
            rumo = Vector(
                (
                    math.sin(a) * 1.2,
                    -math.cos(a) * 0.73,
                    0.52 - 0.25 * fila + 0.22 * math.cos(i),
                )
            )
            mecha(
                m,
                az,
                el,
                comprimento * (0.85 + 0.22 * math.sin(i * 1.65)),
                0.039,
                0.015,
                rumo=rumo,
                rigidez=0.99,
                abraca=False,
                afasta=0.003,
                torce=0.39 * math.sin(i),
                passos=9,
            )
    franja(m, n=6, comp=0.075, larg=0.027, abre=68, el=65, lado=0.14)
    costeletas(m, 0.067, 0.021)


def topete_varrido(m):
    calota(m, linha_padrao(72, 90, 117), folga=0.009)
    for fila, (el, n, comp) in enumerate(
        [(69, 12, 0.100), (42, 11, 0.125), (19, 8, 0.105)]
    ):
        for i in range(n):
            az = i * 360 / n + fila * 16
            a = math.radians(az)
            rumo = Vector((0.33 + 0.52 * math.sin(a), 0.57 - 0.36 * math.cos(a), 0.94))
            mecha(
                m,
                az,
                el,
                comp * (1 + 0.17 * math.cos(2 * i)),
                0.042,
                0.016,
                rumo=rumo,
                rigidez=0.988,
                abraca=False,
                curva=0.19,
                torce=0.40,
                passos=10,
                mat=int(fila == 0 and i % 4 == 0),
            )
    contorno(m, 95, 265, 8, 0.059, 0.025, el=82, rigidez=0.35)


def franja_sobre_um_olho(m):
    calota(m, linha_padrao(69, 98, 119), folga=0.007)
    for i in range(9):
        mecha(
            m,
            -48 + i * 10,
            40 + i % 2 * 5,
            0.108 + 0.030 * math.cos(i * 0.36),
            0.034,
            0.011,
            rumo=Vector((0.77, -0.06, -0.86)),
            rigidez=0.96,
            afasta=0.003,
            curva=0.09,
        )
    # Broad overlapping locks travel from the part down across the left iris.
    for i in range(7):
        vertices, faces = [], []
        for j in range(15):
            t = j / 14
            az = -29 + 7 * i + (41 + 2 * i) * t
            el = 27 + 4 * i + (80 - 4 * i) * t
            largura = (13.5 + 3 * math.sin(t * math.pi)) * max(0.018, 1 - t**2)
            for k in range(7):
                f = (k - 3) / 3
                q, n = superficie(direcao(az + f * largura, el))
                vertices.append(q + n * U * (0.009 + 0.011 * (1 - f * f) + 0.004 * t))
                if j and k:
                    a = j * 7 + k
                    faces.append((a - 8, a - 7, a, a - 1))
        m.add(vertices, faces)
    costeletas(m, 0.075, 0.022)
    contorno(m, 82, 275, 13, 0.068, 0.028, el=88, rigidez=0.53)


def mecha_curta(m, raiz, ponta, largura, volume, desvio=0, mat=0):
    """Curve a tapered lock across the scalp. Angles control the part, lift and tips independently."""
    pontos = []
    passos, lados = 11, 6
    for i in range(passos + 1):
        t = i / passos
        arco = math.sin(math.pi * t)
        az = raiz[0] + (ponta[0] - raiz[0]) * t + desvio * arco
        el = raiz[1] + (ponta[1] - raiz[1]) * t
        normal = direcao(az, el)
        pele, _ = superficie(normal)
        altura = .003 + volume * arco + .007 * t
        pontos.append((pele + normal * altura * U, normal))

    vertices, faces = [], []
    for i, (p, normal) in enumerate(pontos):
        t = i / passos
        eixo = pontos[min(i + 1, passos)][0] - pontos[max(i - 1, 0)][0]
        lateral = eixo.cross(normal).normalized()
        cima = lateral.cross(eixo).normalized()
        afina = max(.02, (1 - t ** 2.4) ** .85)
        for k in range(lados):
            a = k * math.tau / lados
            secao = largura * math.cos(a) * lateral + .008 * math.sin(a) * cima
            vertices.append(p + U * afina * secao)
            if i:
                u = (i - 1) * lados + k
                v = (i - 1) * lados + (k + 1) % lados
                faces.append((u, v, v + lados, u + lados))
    m.add(vertices, faces, mat)


def penteado_em_v(m):
    base = linha_padrao(56, 95, 130)

    def linha(az):
        return base(az) + 20 * max(0, 1 - abs(az) / 28)

    calota(m, linha, folga=.005, n_az=48, n_el=14)

    def onda(guia, largura, volume, ponta, mat=0):
        # Cubic through scalp directions. Sweep the entire section around the head so
        # its edges tuck under the cap even at the temples and the point of the V.
        a, b, c, d = (direcao(*p) for p in guia)
        verts, faces = [], []
        passos, lados = (13, 8) if volume >= .015 else (10, 6)
        for i in range(passos + 1):
            t = i / passos
            u = 1 - t
            normal = (u**3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t**3 * d).normalized()
            rumo = u * u * (b - a) + 2 * u * t * (c - b) + t * t * (d - c)
            lado = rumo.cross(normal).normalized()
            arco = math.sin(math.pi * t)
            raio = (.22 + .87 * arco**.80) * (1 - t**3) + .005
            altura = .001 * u + volume * arco + ponta * t
            for j in range(lados):
                ang = math.tau * j / lados
                v = (normal + lado * (largura / .09 * raio * math.cos(ang))).normalized()
                p, _ = superficie(v)
                verts.append(p + v * U * (altura + .011 * raio * math.sin(ang)))
                if i:
                    x = (i - 1) * lados + j
                    y = (i - 1) * lados + (j + 1) % lados
                    faces.append((x, y, y + lados, x + lados))
        faces.extend([tuple(reversed(range(lados))), tuple(range(passos * lados, len(verts)))])
        m.add(verts, faces, mat)

    mecha_curta(m, (-5, 56), (1, 82), .014, .010, desvio=10, mat=1)

    # Fill below the crest so the cut also reads from behind.
    onda([(0, 44), (25, 20), (168, 31), (177, 79)], .039, .036, .012)
    onda([(0, 16), (177, 37), (179, 70), (180, 106)], .041, .025, .010)
    for s in (-1, 1):
        onda([(s * 58, 31), (s * 133, 46), (s * 154, 74), (s * 167, 106)], .028, .014, .014)

    # The crest sweeps back off centre, above two shorter wings.
    onda([(1, 75), (-34, 45), (-65, 17), (155, 38)], .025, .025, .040)
    onda([(-8, 64), (-44, 44), (-110, 26), (177, 41)], .020, .025, .037, 1)
    onda([(-21, 57), (-61, 41), (-149, 39), (-153, 52)], .025, .019, .029)
    onda([(14, 62), (18, 34), (111, 28), (131, 42)], .024, .018, .030)
    onda([(23, 58), (50, 45), (108, 32), (123, 46)], .017, .016, .030, 1)
    for s in (-1, 1):
        for guia, largura, volume, ponta, mat in [
            ([(35, 60), (59, 40), (127, 60), (149, 65)], .024, .014, .027, 0),
            ([(47, 70), (72, 51), (123, 79), (143, 75)], .015, .009, .020, 1),
            ([(54, 79), (75, 65), (123, 80), (155, 95)], .024, .012, .017, 0),
            ([(63, 89), (87, 79), (130, 81), (152, 115)], .017, .008, .012, 0),
            ([(69, 76), (61, 85), (60, 97), (65, 108)], .012, .004, .006, 0),
            ([(107, 82), (117, 107), (133, 112), (143, 126)], .022, .006, .008, 0),
            ([(125, 76), (138, 98), (152, 122), (167, 132)], .022, .008, .009, 0),
            ([(160, 66), (169, 96), (164, 119), (178, 136)], .028, .007, .009, 0),
        ]:
            onda([(s * az, el) for az,el in guia], largura, volume, ponta, mat)


def corte_baixo(m, frente, altura, volume):
    # Expose the ears. Keep the nape continuous beneath the shorter upper layer.
    def linha(az):
        if abs(az) < 90:
            return frente + (101 - frente) * (abs(az) / 90) ** 1.6
        return 101 + 26 * math.sin(math.radians(abs(az) - 90))

    calota(m, linha, folga=.006)
    for i in range(10):
        az = 116 + 14 * i
        el = 107 + 23 * math.sin(math.radians(az - 90))
        mecha_curta(m, (az - 6, 74), (az, el), .018, .004, desvio=2, mat=1)
    for i in range(15):
        az = 68 + i * 16
        el = altura + 18 * math.cos(math.radians(az - 180)) + 3 * math.sin(i * 1.7)
        mecha_curta(m, (az - 6, 10), (az, el), .024, volume, desvio=6)
    for lado in (-1, 1):
        mecha_curta(m, (lado * 52, 45), (lado * 57, 109), .015, .002, mat=1)


def franja_reta_curta(m):
    corte_baixo(m, 80, 87, .004)
    for i, fim in enumerate((82, 83, 85, 88, 84, 86, 83, 84, 82)):
        az = (i - 4) * 12
        mecha_curta(m, (az - 8, 29), (az, fim), .016, .009, desvio=5)
    for i in range(7):
        az = i * 17 - 51
        mecha_curta(m, (az - 21, 6), (az + 4, 47 + 6 * math.sin(i * 2)), .021, .012, desvio=7)


def cortina_curta(m):
    corte_baixo(m, 67, 100, .014)
    for lado in (-1, 1):
        for i, (az, fim) in enumerate(((72, 100), (60, 97), (45, 94), (30, 94))):
            inicio = 4 + 5 * i
            mecha_curta(m, (lado * 3 - 4, inicio + 16), (lado * az - 4, fim + lado * 2),
                        .022, .019 - i * .001, desvio=lado * (8 - i * 4))
        mecha_curta(m, (-4, 37), (lado * 21 - 4, 91 - lado * 3), .011, .012, desvio=-lado * 6)


def franja_ondulada(m):
    corte_baixo(m, 82, 98, .015)
    for i, fim in enumerate((97, 96, 90, 84, 93, 95, 87, 95, 98)):
        az = (i - 4) * 12
        mecha_curta(m, (az - 6, 25), (az + 4, fim), .021, .014,
                    desvio=-9 if i in (1, 2, 5, 6) else 3)
    for az, fim in ((-45, 95), (-19, 94), (8, 92), (28, 87), (43, 97)):
        mecha_curta(m, (az - 13, 48), (az, fim), .011, .017, desvio=7)
    for i in range(7):
        az = i * 17 - 51
        mecha_curta(m, (az + 12, 5), (az, 50 + 5 * math.sin(i * 3)), .022, .017, desvio=-9)




def chiquinhas_longas(m):
    """High bunches with a curved outer edge and a split, swept fringe."""
    calota(m, linha_padrao(70, 104, 134), folga=.008)
    for a, comprimento, rumo in [(-36, .127, -54), (-25, .119, -48), (-14, .106, -40),
                                  (-7, .130, 16), (6, .115, 37), (18, .102, 52),
                                  (29, .126, 54), (39, .126, 60)]:
        mecha(m, a, 42, comprimento, .025, .010, rumo=direcao(rumo, 115),
              rigidez=.68, margem=.007, afasta=.002, ponta=1.4)
    for lado in (-1, 1):
        for i in range(6):
            mecha(m, lado*(105+i*14), 85, .118-.006*(i%2), .026, .008, rigidez=.2)
        mecha(m, lado*54, 57, .155, .019, .012, rigidez=.4, afasta=.004)
        mecha(m, lado*63, 58, .14, .015, .009, rigidez=.45, afasta=.002, mat=1)
        raiz, normal = superficie(direcao(116*lado, 53))
        raiz += normal * (.004*U)
        # Lift off the scalp before falling along the back. Sweep each section
        # perpendicular to the tangent, including around the tight upper bend.
        for dx, dy, largura, comprimento, cor in [
            (0, 0, .046, .68, 0), (.039, .005, .026, .59, 1),
            (-.029, .01, .03, .611, 1), (.012, -.021, .026, .644, 0),
        ]:
            def ponto(t):
                curva = math.sin(t*math.pi)
                x = .123*(1-math.exp(-8*t)) + .012*math.sin(3*math.pi*t) - .057*t**5 + dx*curva + dx*t**6*.91
                y = .085*(1-math.exp(-5*t)) - .031*t**3 + dy*curva
                z = .042*(1-math.exp(-13*t)) - comprimento*t**1.65
                return raiz + U*Vector((lado*x, y, z))
            v, faces = [], []
            n, passos = 10, 32
            for j in range(passos+1):
                t = j/passos
                centro = ponto(t)
                tangente = (ponto(t+.001)-ponto(max(0,t-.001))).normalized()
                eixo = tangente.cross(Vector((0,1,0))).normalized()
                frente = tangente.cross(eixo)
                raio = U*largura*(.46+.54*min(1, 5*t))*max(.008, 1-t**5)
                for i in range(n):
                    a = i*math.tau/n
                    v.append(centro + raio*(math.cos(a)*eixo+.85*math.sin(a)*frente))
                    if j:
                        k, l = j*n+i, j*n+(i+1)%n
                        faces.append((k-n,l-n,l,k))
            faces.extend([tuple(reversed(range(n))), tuple(range(passos*n, (passos+1)*n))])
            m.add(v, faces, cor)


def tufo(m, raiz, meio, ponta, largura, fundo, mat=0):
    """A broad curved spike in head space. The root hides in the cap or the next tier."""
    a, b, c = map(Vector, (raiz, meio, ponta))
    vertices, faces = [], []
    passos, lados = 10, 10
    for i in range(passos + 1):
        t = i / passos
        p = a * (1-t)**2 + b * (2*t*(1-t)) + c * t**2
        eixo = ((b-a)*(1-t) + (c-b)*t).normalized()
        lateral = eixo.cross(Vector((0, -1, 0))).normalized()
        normal = lateral.cross(eixo)
        raio = max(.012, (1-t**1.5)**1.23)
        for j in range(lados):
            ang = j * math.tau / lados
            secao = largura * math.cos(ang) * lateral + fundo * math.sin(ang) * normal
            vertices.append(CENTRO + (p + raio * secao) * (.001 * U))
            if i:
                u = (i-1)*lados + j
                v = (i-1)*lados + (j+1)%lados
                faces.append((u, v, v+lados, u+lados))
    faces.extend([tuple(reversed(range(lados))), tuple(range(passos*lados, len(vertices)))])
    m.add(vertices, faces, mat)


def leque_assimetrico(m):
    calota(m, linha_padrao(69, 91, 125), folga=.008)
    # The long fan opens to one side. Shorter, stepped spikes continue around the nape.
    for raiz, meio, ponta, largura, fundo in [
        ((-6, 8, 52), (13, 11, 118), (-42, 19, 190), 44, 46),
        ((-30, -8, 55), (-65, -9, 134), (-164, 6, 132), 50, 49),
        ((-53, 0, 31), (-120, 1, 75), (-188, 14, 20), 37, 54),
        ((-51, 12, 7), (-91, 19, 10), (-149, 39, -29), 29, 53),
        ((34, 2, 48), (76, 10, 89), (164, 28, 76), 32, 47),
        ((52, 2, 29), (123, 11, 53), (181, 31, 25), 32, 52),
        ((62, 10, 12), (119, 21, 21), (151, 38, -19), 26, 48),
    ]:
        tufo(m, raiz, meio, ponta, largura, fundo)
    for s in (-1, 1):
        mecha_curta(m, (s*72, 48), (s*60, 107), .014, .005)
        tufo(m, (25*s, 55, 27), (75*s, 104, 53), (114*s, 130, 58), 38, 43)
        tufo(m, (27*s, 56, 0), (74*s, 105, 8), (111*s, 124, -21), 32, 41, 1)
        tufo(m, (20*s, 51, -23), (53*s, 86, -29), (69*s, 107, -61), 26, 33, 1)
    tufo(m, (0, 48, 42), (-5, 118, 62), (-18, 154, 86), 46, 35)
    for inicio, fim, largura, curva in [
        ((-13, 31), (-48, 97), .024, -8), ((7, 31), (-23, 101), .029, -6),
        ((5, 28), (6, 99), .021, 10), ((22, 39), (32, 95), .021, 8),
        ((34, 40), (49, 100), .017, 7)
    ]:
        mecha_curta(m, inicio, fim, largura, .015, curva)


def chama_em_v(m):
    def linha(az):
        t = min(1, abs(az)/90)
        return 54 + 44*t**2 + 31*max(0, 1-abs(az)/26) + 26*max(0, (abs(az)-90)/90)

    calota(m, linha, folga=.005, n_az=64)
    tufo(m, (0, -8, 54), (9, 19, 135), (-24, 57, 184), 50, 51)
    for s in (-1, 1):
        tufo(m, (32*s, 14, 43), (74*s, 30, 94), (66*s, 69, 157+12*s), 36, 51)
        tufo(m, (59*s, 9, 28), (98*s, 24, 69), (102*s, 58, 119), 29, 47)
        tufo(m, (64*s, 13, 13), (98*s, 28, 29), (117*s, 53, 73), 22, 44)
        tufo(m, (51*s, 42, -4), (97*s, 63, 2), (108*s, 89, 37), 23, 32, 1)
        tufo(m, (26*s, 64, 18), (58*s, 109, 68), (52*s, 128, 124), 37, 37)
        tufo(m, (23*s, 64, -16), (51*s, 95, -13), (75*s, 124, 29), 29, 32, 1)
        mecha_curta(m, (s*73, 23), (s*58, 100), .013, .004)
        mecha_curta(m, (s*21, 14), (s*3, 79), .018, .002, s*3)
    tufo(m, (0, 69, 5), (4, 115, 11), (0, 143, 74), 35, 28, 1)


def franja_arredondada(m):
    def linha(az):
        a = abs(az)
        if a < 67:
            return 86 + 5*math.cos(math.radians(a*2.5))
        return 82 + 52*math.sin(math.radians((a-67)*.8))

    calota(m, linha_padrao(74, 96, 133), folga=.005)
    calota(m, linha, folga=.015, n_az=72)
    # A smooth cap underneath keeps the bangs blunt between the narrow front locks.
    for i in range(-6, 7):
        az = 10*i
        mecha_curta(m, (az-7, 32), (az, linha(az)+1), .014, .017, desvio=4)
    for s in (-1, 1):
        mecha_curta(m, (s*57, 48), (s*57, 102), .014, .013, desvio=s*4)


def pontas_com_antena(m):
    calota(m, linha_padrao(73, 97, 134), folga=.007)
    # Three tiers sweep out over the headband. The crown bends at the tip.
    for s in (-1, 1):
        for x, y, z, dx, dy, dz, w, r in [
            (33, 0, 50, 94, 20, 96, 31, 46),
            (53, 5, 43, 127, 12, 59, 33, 52),
            (57, 21, 18, 119, 46, 12, 25, 39),
            (48, 35, 0, 109, 69, -26, 23, 34),
            (16, 51, 19, 52, 116, 53, 33, 34),
            (20, 61, -8, 26, 113, -46, 31, 32),
        ]:
            tufo(m, (s*x, y, z), (s*(x+dx)*.53, (y+dy)*.5, (z+dz)*.5-13),
                 (s*dx, dy, dz+4*s), w, r)
    tufo(m, (0, 0, 66), (4, 6, 106), (-44, 9, 108), 37, 45)
    tufo(m, (0, 0, 76), (-6, 0, 145), (35, 6, 160), 10, 13)
    tufo(m, (0, 13, 78), (13, 17, 134), (43, 13, 141), 7, 9, 1)
    for s in (-1, 1):
        tufo(m, (s*46, -43, 49), (s*97, -66, 55), (s*121, -43, 87), 25, 36)
        tufo(m, (s*22, -43, 63), (s*47, -80, 97), (s*88, -55, 107), 20, 30)
        tufo(m, (s*12, -32, 67), (s*12, -65, 103), (s*44, -66, 113), 20, 32)
    for x, dx, z, w in [(-54,-66,46,15),(-41,-32,23,17),(-28,-4,15,18),
                        (-2,12,27,15),(15,26,21,16),(31,40,36,14),(50,72,42,19)]:
        tufo(m, (x,-58,58), (x-12,-117+abs(x)*.33,90), (dx,-128+abs(dx)*.39,z), w, 21)
    for s in (-1,1):
        tufo(m,(s*26,51,35),(s*42,94,40),(s*69,119,0),33,36,1)
    tufo(m,(0,43,58),(9,102,61),(-16,127,16),32,28)
    contorno(m, 100, 260, 11, .072, .026, el=94, rigidez=.36)
    costeletas(m, .054, .014)


def arrepiado_para_tras(m):
    calota(m, linha_padrao(75, 99, 132), folga=.006)
    for i in range(-5,6):
        mecha_curta(m, (13*i, 35), (13*i-6, 81+abs(i)*3), .016, .013, desvio=6)
    for x, dx, z in [(-63,-119,64),(-51,-88,91),(-29,-61,128),(-16,-19,143),
                     (5,18,133),(22,57,152),(44,94,102),(58,116,78)]:
        tufo(m, (x, -72+abs(x)*.54, 29), (x*.92-17, -85+abs(x)*.6, z*.64),
             (dx, 24+abs(x)*.45, z), 26, 34)
    for s in (-1, 1):
        for j in range(4):
            tufo(m, (s*(64-j*12), 17*j, 14), (s*(95-j*11), 36+17*j, 40),
                 (s*(95-j*22), 75+j*11, 38+14*j), 24, 32)
        for j in range(3):
            tufo(m, (s*61, 0, 27-j*20), (s*96, 34, 33-j*21),
                 (s*(121-j*8), 74, 13-j*23), 17, 33, int(j == 2))
    contorno(m, 92, 268, 12, .09, .031, el=64, rigidez=.42)
    costeletas(m, .05, .012)


def chiquinhas_de_seda(m):
    calota(m, linha_padrao(76, 100, 139), folga=.006)
    for i in range(-5, 6):
        mecha_curta(m, (i*8-6, 31), (i*9, 87-abs(i)+2*(i%2)), .017, .018, desvio=4)
    costeletas(m, .082, .019)
    for s in (-1, 1):
        coque(m, CENTRO + Vector((s*.078, .022, .033))*U, .033)
        for j in (-1, 0, 1):
            tufo(m, (s*(77+j*9), 23, 32), (s*(119+j*22), 78, -143),
                 (s*(135+j*14), 77+j*14, -218+21*j), 24, 25, int(j == -1))


def cachos_repartidos(m):
    """Loose spirals over a wavy cap, swept away from an off-centre part."""
    linha = linha_padrao(70, 100, 135)
    nuvem(m, .019, linha, bolhas=9, amp=.008)

    def enrolar(az, el, raio, giro, fase, mat):
        d = direcao(az, el)
        p, _ = superficie(d)
        u = direcao(az+90, 90)
        v = d.cross(u)
        centros = []
        passos, lados = 13, 7
        for i in range(passos+1):
            t = i/passos
            a = fase + giro*math.tau*t
            r = raio*(1-.44*t)
            arco = u*(r*math.cos(a)) + v*(r*math.sin(a)+.012-.027*t)
            altura = .012 + .016*math.sin(t*2.45)
            centros.append(p + U*(arco + d*altura))
        vertices, faces = [], []
        for i, centro in enumerate(centros):
            eixo = (centros[min(passos, i+1)] - centros[max(0, i-1)]).normalized()
            lateral = eixo.cross(d).normalized()
            normal = eixo.cross(lateral)
            esp = raio*U*(.76-.71*(i/passos)**4)
            for j in range(lados):
                a = math.tau*j/lados
                vertices.append(centro + esp*(lateral*math.cos(a)+normal*math.sin(a)))
                if i:
                    a, b = (i-1)*lados+j, (i-1)*lados+(j+1)%lados
                    faces.append((a,b,b+lados,a+lados))
        faces.extend([tuple(reversed(range(lados))), tuple(range(passos*lados,len(vertices)))])
        m.add(vertices, faces, mat)

    for fila, (elev, n) in enumerate(((18, 6), (43, 12), (68, 16), (92, 17), (116, 16))):
        for i in range(n):
            az = (i + .45 + .36*(fila%2))*360/n - 180
            if elev > linha(az)-6 or (abs(az)<43 and elev>48):
                continue
            enrolar(az, elev+3*math.sin(i*4), .019+.002*math.sin(i*11),
                    1 if az>0 else -1, i*1.74, int((fila+i)%5==0))
    for lado in (-1, 1):
        for i, (az, el, raio) in enumerate(((13,68,.019), (33,74,.019), (49,81,.018), (62,91,.016))):
            enrolar(az*lado-5, el+lado*2, raio, lado, 1.7+lado*.6+i*.56, 0)


ESTILOS = {
    "cachos-repartidos": dict(nome="Cachos repartidos", f=cachos_repartidos),
    "cabelo-pontas-com-antena": dict(nome="Pontas com antena", f=pontas_com_antena),
    "cabelo-arrepiado-para-tras": dict(nome="Arrepiado para trás", f=arrepiado_para_tras),
    "cabelo-redemoinho": dict(nome="Redemoinho", f=lambda m: mechas_desfiadas(m, redemoinho=True)),
    "chiquinhas-de-seda": dict(nome="Chiquinhas de seda", f=chiquinhas_de_seda),
    "cabelo-franja-arredondada": dict(nome="Franja arredondada", f=franja_arredondada),
    "cabelo-leque-assimetrico": dict(nome="Leque assimétrico", f=leque_assimetrico),
    "cabelo-chama-em-v": dict(nome="Chama com entradas em V", f=chama_em_v),
    "chiquinhas-longas": dict(nome="Marias-chiquinhas longas", f=chiquinhas_longas, padrao=False),
    "cabelo-franja-reta-curta": dict(nome="Franja reta curta", f=franja_reta_curta),
    "cabelo-cortina-curta": dict(nome="Cortina curta", f=cortina_curta),
    "cabelo-franja-ondulada": dict(nome="Franja ondulada", f=franja_ondulada),
    "cabelo-pontas-radiais": dict(nome="Pontas radiais", f=pontas_radiais),
    "cabelo-topete-varrido": dict(nome="Topete varrido", f=topete_varrido),
    "cabelo-franja-sobre-um-olho": dict(
        nome="Franja sobre um olho", f=franja_sobre_um_olho
    ),
    "cabelo-curto-com-risca": dict(nome="Curto com risca lateral", f=curto_com_risca),
    "cabelo-chanel-diagonal": dict(nome="Chanel com franja diagonal", f=chanel_diagonal),
    "cabelo-topete-em-chama": dict(nome="Topete em chama", f=topete_em_chama),
    "cabelo-repartido-liso": dict(nome="Repartido liso", f=repartido_liso),
    "cabelo-franja-em-camadas": dict(nome="Franja em camadas", f=franja_em_camadas),
    "cabelo-nuca-em-leque": dict(nome="Nuca em leque", f=nuca_em_leque),
    "cabelo-mechas-desfiadas": dict(nome="Mechas desfiadas", f=mechas_desfiadas),
    "cabelo-penteado-em-v": dict(nome="Penteado em V", f=penteado_em_v),
    "cabelo-lambido": dict(nome="Lambido pra trás", f=lambido),
    "cabelo-para-tras": dict(nome="Mechas para trás", f=penteado_para_tras),
    "cabelo-franja-partida": dict(nome="Franja partida", f=franja_de_heroi),
    "cabelo-pontas-altas": dict(nome="Pontas altas", f=pontas_altas),
    "ondas-ate-a-cintura": dict(nome="Ondas até a cintura com risca", f=lambda m: ondas_longas(m,.37,risca=True)),
    "cachos-em-cascata": dict(nome="Cachos em cascata", f=lambda m: ondas_longas(m,.33,cachos=True,risca=True)),
    "cabelo-ondas-longas": dict(nome="Ondas longas", f=ondas_longas),
    "cabelo-trancas-contas": dict(nome="Tranças com contas", f=trancas_com_contas, padrao=False),
    "cabelo-de-temporas": dict(nome="Curtinho nas têmporas", f=temporas, padrao=False),
    "cabelo-entradas": dict(nome="Entradas e coque baixo", f=entradas, padrao=False),
    "chiquinhas-desencontradas": dict(nome="Chiquinhas desencontradas", f=lambda m: marias_chiquinhas(m, True), padrao=False),
    "cabelo-duplo": dict(nome="Marias-chiquinhas", f=marias_chiquinhas, padrao=False),
    "cabelo-curto": dict(nome="Curto", f=curto, padrao=True),
    "cabelo-lateral": dict(nome="Franja de lado", f=lateral, padrao=True),
    "cabelo-espetado": dict(nome="Espetado", f=espetado, padrao=True, estilo="masculino"),
    "cabelo-medio": dict(nome="Chanel", f=medio, padrao=True),
    "cabelo-longo": dict(nome="Longo", f=longo, padrao=True, estilo="feminino"),
    "cabelo-rabo": dict(nome="Rabo de cavalo", f=rabo, padrao=True, estilo="feminino"),
    "coque-com-risca": dict(nome="Coque com risca", f=coque_com_risca),
    "cabelo-coque": dict(nome="Coque", f=coque_alto, padrao=True, estilo="feminino"),
    "cabelo-black": dict(nome="Black power", f=black, padrao=True),
    "cabelo-cachos": dict(nome="Cachos", f=cachos, padrao=True),
    "cabelo-raspado": dict(nome="Raspado", f=raspado, padrao=True, estilo="masculino"),
}


# --- weights and export --------------------------------------------------------------------------------------------------------
def objeto(id_, m):
    me = bpy.data.meshes.new(id_)
    me.from_pydata([tuple(v) for v in m.v], [], m.f)
    me.update()
    for p, k in zip(me.polygons, m.mat): p.material_index = k
    ob = bpy.data.objects.new(id_, me)
    bpy.context.collection.objects.link(ob)
    ob.parent = arm
    for nome, c in (("T1", (0.2, 0.15, 0.12, 1)), ("T2", (0.12, 0.09, 0.07, 1))):
        mt = bpy.data.materials.new(nome); mt.diffuse_color = c; me.materials.append(mt)
    for p in me.polygons: p.use_smooth = True
    # weights: the head; under it, blending into the neck and the upper chest, so long hair follows the body
    gh = ob.vertex_groups.new(name="J_Bip_C_Head")
    gn = ob.vertex_groups.new(name="J_Bip_C_Neck")
    gc = ob.vertex_groups.new(name="J_Bip_C_UpperChest")
    for v in me.vertices:
        z = v.co.z
        abaixo = PIVO.z - z
        wh = 1.0 if abaixo < 0.02 else max(0.0, 1 - (abaixo - 0.02) / 0.12)
        wc = 0.0 if abaixo < 0.06 else min(1.0, (abaixo - 0.06) / 0.14)
        wn = max(0.0, 1 - wh - wc)
        for g, w in ((gh, wh), (gn, wn), (gc, wc)):
            if w > 0: g.add([v.index], w, "REPLACE")
    mod = ob.modifiers.new("arm", "ARMATURE"); mod.object = arm
    # no shape keys: hair doesn't follow the body's sliders; normals out from the head
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    return ob


def exportar(ob, id_):
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True); ob.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(filepath=os.path.join(KIT, "pecas", f"{id_}.glb"), export_format="GLB", use_selection=True,
                              export_morph=False, export_skins=True, export_animations=False, export_yup=True)


BODY.hide_set(True); FACE.hide_set(True)
cat_path = os.path.join(KIT, "catalogo.json")
cat = json.load(open(cat_path)) if os.path.exists(cat_path) else {"pecas": [], "rosto": {}}
for id_, e in ESTILOS.items():
    if SO and id_ not in SO: continue
    m = Malha()
    e["f"](m)
    ob = objeto(id_, m)
    exportar(ob, id_)
    entrada = {"id": id_, "slot": "cabelo", "nome": e["nome"], "arquivo": f"pecas/{id_}.glb", "cores": ["#3b2a20", "#2a1d16"],
               "padrao": e.get("padrao", False)}
    if "estilo" in e: entrada["estilo"] = e["estilo"]
    cat["pecas"] = [p for p in cat["pecas"] if p["id"] != id_] + [entrada]
    print("cabelo", id_, len(m.v), "vértices")
    bpy.data.objects.remove(ob)
json.dump(cat, open(cat_path, "w"), ensure_ascii=False, indent=1)
print("ok")
