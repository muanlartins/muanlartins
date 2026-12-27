"""The Klein Toon Chibi mannequin: base.glb, the body every character of the creator is built on.

    blender -b f.blend --python scripts/criador/base.py -- <pasta do kit>

`f.blend` is VRoid's CC0 female base (OpenGameArt, "VRoid Studio CC0 models", CC0 in the VRM's own meta) prepared by
`preparar.py`: clothes and hair off, facing -Y, A pose (arms 42° down) as rest, expressions named Fcl_*. This script:

- makes the body neutral (the bust flattened, the hips and thighs narrowed) and keeps the differences as shape keys,
  the body's sliders, made to read at the stand's 130 px (2026-12-10): `corpo_feminino` (the base as it was, the hips a
  little past it and the waist narrower), `corpo_forte` (a V: wide shoulders and chest, thick arms and neck, the upper
  arms out), `corpo_cheinho` (a round belly and seat, the trunk filled out, thick thighs and arms); split vertices
  move together (`soldar`) and the change is smoothed over the mesh, so no seam opens; the hands stay on their bones;
- adds the face's sliders as shape keys: `rosto_olhos` (bigger eyes), `rosto_nariz` (a bigger nose), `rosto_queixo`
  (a narrower, pointier chin), `rosto_bochecha` (rounder cheeks); the runtime also uses them negative; and the face
  layers' shapes (`olho_puxado`, `iris_pequena`, `sobrancelha_brava`, `boca_larga`…), which the catalogue's face
  options mix (`FORMAS_ROSTO`);
- finds where the nose, cheeks, eyes, mouth and forehead are on the face's skin texture (base.json's `uv`), for the
  noses and marks kit.js draws on it;
- gives every body vertex its chain and coordinate (comum.py) as the attributes `_REGIAO` and `_AO_LONGO`, so a
  garment hides the skin it covers;
- clears the nose and the closed mouth painted on the face's skin, which the creator draws per character (kit.js),
  writing the clean face texture beside the GLB;
- exports base.glb (skeleton, body, face, no animations: those are acoes.glb) and base.json (the bones' rest
  positions the runtime and the parts' scripts need).
"""
import bpy, bmesh, sys, os, json, math
import numpy as np
from mathutils import Vector, kdtree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comum
from comum import CABECA, PESCOCO, TRONCO, BRACO, PERNA

saida = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
os.makedirs(saida, exist_ok=True)
arm = bpy.data.objects["boneco"]
body = bpy.data.objects["Body"]
face = bpy.data.objects["Face"]
for o in list(bpy.data.objects):
    if o.type == "EMPTY":
        bpy.data.objects.remove(o)
O = comum.ossos(arm)
me = body.data
N = len(me.vertices)
co0 = np.array([v.co[:] for v in me.vertices])


def pesos(obj, filtro):
    """Each vertex's summed weight in the groups whose name passes `filtro`."""
    idx = {g.index for g in obj.vertex_groups if filtro(g.name)}
    w = np.zeros(len(obj.data.vertices))
    for v in obj.data.vertices:
        w[v.index] = sum(g.weight for g in v.groups if g.group in idx)
    return w


# --- chains ---------------------------------------------------------------------------------------------------------
cad = np.zeros(N, int); tt = np.zeros(N); lados = [None] * N
for v in me.vertices:
    c, lado, _ = comum.cadeia_do_vertice(body, v)
    cad[v.index] = c; lados[v.index] = lado
    tt[v.index] = comum.coordenada(v.co, c, lado, O)
print("cadeias", {comum.NOMES[c]: int((cad == c).sum()) for c in range(5)})

# --- the neutral body ------------------------------------------------------------------------------------------------
vizinhos = [[] for _ in range(N)]
for e in me.edges:
    a, b = e.vertices
    vizinhos[a].append(b); vizinhos[b].append(a)


def suavizar(co, mascara, vezes=6, forca=0.5):
    co = co.copy()
    for _ in range(vezes):
        media = np.array([co[nb].mean(0) if nb else co[i] for i, nb in enumerate(vizinhos)])
        co += (media - co) * (mascara[:, None] * forca)
    return co


neutro = co0.copy()
# The bust: flattened onto the chest under it (front is -Y). Each column (x) takes the front of the ribcage just under
# the bust as its plane.
wb = pesos(body, lambda n: "Bust" in n)
zb = O["J_Bip_C_UpperChest"].z
faixa = (cad == TRONCO) & (wb < 0.02) & (co0[:, 2] > zb - 0.13) & (co0[:, 2] < zb - 0.07) & (co0[:, 1] < 0)
ref = co0[faixa]
for i in np.where(wb > 0.001)[0]:
    x = co0[i, 0]
    perto = ref[np.abs(ref[:, 0] - x) < 0.02]
    if len(perto) == 0:
        continue
    plano = perto[:, 1].min() - 0.004
    if co0[i, 1] < plano:
        neutro[i, 1] = co0[i, 1] + (plano - co0[i, 1]) * min(1.0, wb[i] * 1.6)
m_busto = np.clip(wb * 3, 0, 1)
neutro = suavizar(neutro, m_busto, 8, 0.45)
# Hips and thighs: narrower around the hips' widest height, fading up the waist and down the thigh.
zq = O["L_UpperLeg"].z
for i in range(N):
    if cad[i] in (TRONCO, PERNA):
        z = co0[i, 2]
        f = math.exp(-((z - (zq - 0.02)) / 0.11) ** 2)
        if cad[i] == PERNA and tt[i] > 0.55:
            f *= max(0.0, 1 - (tt[i] - 0.55) / 0.2)
        if f > 0.01:
            s = 1 - 0.085 * f
            if cad[i] == PERNA:   # a thigh narrows round its own axis and moves in a little
                cx = O["L_UpperLeg"].x if co0[i, 0] > 0 else O["R_UpperLeg"].x
                neutro[i, 0] = cx * (1 - 0.04 * f) + (neutro[i, 0] - cx) * s
                neutro[i, 1] = co0[i, 1] * (1 - 0.03 * f)
            else:
                neutro[i, 0] = neutro[i, 0] * s
# --- forte: shoulders, arms, chest, neck ------------------------------------------------------------------------------


def eixo(L, a, b):
    return O[f"{L}_{a}"], O[f"{L}_{b}"]


def engrossar(co, i, a, b, k):
    p = Vector(co[i]); ab = b - a
    f = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared))
    c = a + ab * f
    return np.array((c + (p - c) * (1 + k))[:])


forte = neutro.copy()
cheinho = neutro.copy()
abdomen = neutro.copy()
quadril = neutro.copy()
pernas = neutro.copy()
zc = O["J_Bip_C_Hips"].z
# Each body has to read at the stand's 130 px (Luan, 2026-12-10: "eles precisam ter contraste"): forte a V from the
# front, thick arms and neck, the chest out in profile; cheinho round, a belly and seat in profile, the waist wider
# than the chest, thick thighs.
for i in range(N):
    c, t, p = cad[i], tt[i], neutro[i]
    L = lados[i] or ("L" if p[0] > 0 else "R")
    if c == BRACO and t < 1.0:
        sup = t < 0.5
        seg = eixo(L, "UpperArm", "LowerArm") if sup else eixo(L, "LowerArm", "Hand")
        fade = 1.0 if t < 0.85 else max(0.0, (1.0 - t) / 0.15)
        forte[i] = engrossar(neutro, i, *seg, (0.8 if sup else 0.55) * fade)
        # the upper arm out with the wider shoulders, back on its bone by the elbow: the hand stays where the
        # bones say (the props held measure their grip from them)
        solta = 1 - max(0.0, min(1.0, (t - 0.1) / 0.35))
        forte[i][0] += math.copysign(0.04, p[0]) * solta
        cheinho[i] = engrossar(neutro, i, *seg, (0.45 if sup else 0.3) * fade)
        cheinho[i][0] += math.copysign(0.012, p[0]) * solta
    elif c == PERNA and t < 1.0:
        sup = t < 0.5
        seg = eixo(L, "UpperLeg", "LowerLeg") if sup else eixo(L, "LowerLeg", "Foot")
        fade = 1.0 if t < 0.85 else max(0.0, (1.0 - t) / 0.15)
        # Keep the medial thighs clear when the legs stand close together.
        perna = engrossar(neutro, i, *seg, (0.72 if sup else 0.55) * fade)
        sentido = 1 if L == "L" else -1
        delta = perna - p
        delta[0] *= 1 if delta[0] * sentido > 0 else 0.22
        pernas[i] = p + delta
        forte[i] = engrossar(neutro, i, *seg, (0.1 if sup else 0.2) * fade)
        cheinho[i] = engrossar(neutro, i, *seg, (0.32 if sup else 0.22) * fade)
    elif c == PESCOCO:
        cx = np.array([0, O["J_Bip_C_Neck"].y, p[2]])
        zn, zh = O["J_Bip_C_Neck"].z, O["J_Bip_C_Head"].z
        topo = max(0.0, min(1.0, (p[2] - zn) / max(0.01, zh - zn)))   # under the jaw it would poke through the face
        forte[i] = cx + (p - cx) * (1 + 0.3 * (1 - topo))
        cheinho[i] = cx + (p - cx) * (1 + 0.2 * (1 - topo))
    elif c == TRONCO:
        z = p[2]
        centro = math.exp(-(p[0] / 0.12) ** 2)
        # forte: from the waist's width at the navel to wide at the chest and shoulders (a V), the chest forward and
        # the upper back rounder
        v = max(0.0, min(1.0, (z - (zc + 0.08)) / max(0.05, (zb + 0.04) - (zc + 0.08))))
        v = v * v * (3 - 2 * v)
        q = forte[i]
        q[0] = p[0] * (1 + 0.1 + 0.42 * v)
        # the chest out round the pecs' height only, so the collar stays where a scarf or a collar sits
        peitoral = math.exp(-((z - (zb - 0.01)) / 0.06) ** 2)
        if p[1] < O["J_Bip_C_UpperChest"].y:
            q[1] = p[1] - 0.04 * peitoral * centro
        else:
            q[1] = p[1] + 0.016 * peitoral * centro
        # cheinho: a round belly in front of the navel, the waist and hips filled out, the seat behind
        barriga = math.exp(-((z - (zc + 0.1)) / 0.14) ** 2)
        frente = min(1.0, max(0.0, -p[1]) / 0.06)
        assento = math.exp(-((z - (zq - 0.03)) / 0.09) ** 2)
        acima = min(1.0, max(0.0, (z - (zq - 0.04)) / 0.08))   # not the hips below the belly
        r = cheinho[i]
        r[0] = p[0] * (1 + (0.2 + 0.32 * barriga) * acima)
        r[1] = (p[1] - 0.11 * barriga * frente * math.exp(-(p[0] / 0.15) ** 2)
                + (0.02 * barriga + 0.035 * assento) * (p[1] > 0) * math.exp(-(p[0] / 0.13) ** 2))
        # An independently rounded abdominal wall, widest at the navel and dropping in front.
        volume = math.exp(-((z - (zc + 0.135)) / 0.148) ** 2)
        abd = abdomen[i]
        # The base narrows above the high hips. Fill the waist and flanks to
        # put the widest ring at the navel instead of flaring down to the trousers.
        flanco = math.exp(-((z - (zc + 0.145)) / 0.105) ** 2)
        abd[0] += p[0] * (0.58 * volume + 1.05 * flanco)
        abd[1] += max(0.0, p[1]) * 0.38 * flanco
        abd[1] -= 0.165 * volume * frente * math.exp(-(p[0] / 0.16) ** 2)
        abd[2] -= 0.035 * volume * frente
    if c in (TRONCO, PERNA):
        volume = math.exp(-((p[2] - zq) / 0.11) ** 2)
        quadril[i, 0] += 0.40 * p[0] * volume
        quadril[i, 1] += max(0.0, p[1]) * 0.50 * volume
# feminino: the base as it was, the hips a little past it and the waist narrower
feminino = co0 + 0.5 * (co0 - neutro) * (1 - m_busto)[:, None]
for i in range(N):
    if cad[i] == TRONCO:
        f = math.exp(-((co0[i, 2] - (zc + 0.09)) / 0.07) ** 2)
        feminino[i, 0] *= 1 - 0.07 * f


# vertices split by a UV seam or a chain's edge sit on the same point: they move together, or the seam opens
_, grupo = np.unique(np.round(co0 / 1e-5).astype(np.int64), axis=0, return_inverse=True)
grupo = grupo.reshape(-1)
por_grupo = np.bincount(grupo).astype(float)


def soldar(d):
    soma = np.zeros((len(por_grupo), 3))
    np.add.at(soma, grupo, d)
    return (soma / por_grupo[:, None])[grupo]


def sem_degrau(alvo, vezes=5):
    """The change from the neutral body smoothed over the whole mesh, so no step shows where two chains meet."""
    d = soldar(alvo - neutro)
    for _ in range(vezes):
        d = soldar(suavizar(d, np.ones(N), 1, 0.5))
    return neutro + d


forte = sem_degrau(forte)
cheinho = sem_degrau(cheinho)
feminino = sem_degrau(feminino, 2)

# the shape keys: Basis is the neutral body
if me.shape_keys:
    body.shape_key_clear()
body.shape_key_add(name="Basis")
for v, c in zip(me.vertices, neutro):
    v.co = c
kb = me.shape_keys.key_blocks["Basis"]
kb.data.foreach_set("co", neutro.reshape(-1))
alvos_corpo = {"corpo_feminino": feminino, "corpo_forte": forte, "corpo_cheinho": cheinho,
               "corpo_barriga": sem_degrau(abdomen), "corpo_quadril": sem_degrau(quadril),
               "corpo_pernas": sem_degrau(pernas)}
for nome, alvo in alvos_corpo.items():
    k = body.shape_key_add(name=nome, from_mix=False)
    k.data.foreach_set("co", np.asarray(alvo, dtype=np.float64).reshape(-1))
me.update()

# chains as attributes (the glTF exporter writes attributes whose name starts with "_")
for nome, valores in (("_REGIAO", cad.astype(float)), ("_AO_LONGO", tt)):
    if nome in me.attributes:
        me.attributes.remove(me.attributes[nome])
    at = me.attributes.new(nome, "FLOAT", "POINT")
    at.data.foreach_set("value", valores.astype(np.float32))

# --- the face's sliders ------------------------------------------------------------------------------------------------
fm = face.data
FN = len(fm.vertices)
fco = np.array([v.co[:] for v in fm.vertices])
pele_i = [i for i, m in enumerate(fm.materials) if m.name.endswith("Face_00_SKIN")][0]
boca_i = [i for i, m in enumerate(fm.materials) if "FaceMouth" in m.name][0]
mat_v = np.full(FN, -1)
for p in fm.polygons:
    for vi in p.vertices:
        mat_v[vi] = p.material_index
olhoL = arm.matrix_world @ arm.data.bones["J_Adj_L_FaceEye"].head_local
olhoR = arm.matrix_world @ arm.data.bones["J_Adj_R_FaceEye"].head_local
pele = fco[mat_v == pele_i]
# the nose's tip: the frontmost skin point on the middle line between the eyes and the mouth
boca_z = fco[mat_v == boca_i][:, 2].mean()
meio = pele[(np.abs(pele[:, 0]) < 0.004) & (pele[:, 2] < olhoL.z - 0.01) & (pele[:, 2] > boca_z + 0.005)]
nariz = meio[np.argmin(meio[:, 1])]
print("olhos", olhoL[:], "nariz", nariz, "boca z", boca_z)
ks = {}
# the eyes' centre in front: the eye bone sits deep in the skull, so take the eye white's own middle
for lado, ob in (("L", olhoL), ("R", olhoR)):
    branco = fco[(mat_v >= 0) & np.array([("EyeWhite" in fm.materials[m].name) if m >= 0 else False for m in mat_v])]
    branco = branco[(branco[:, 0] > 0) == (ob.x > 0)]
    ks[lado] = branco.mean(0)


def falloff(d, r):
    x = np.clip(1 - d / r, 0, 1)
    return x * x * (3 - 2 * x)


olhos = fco.copy()
for lado in "LR":
    c = ks[lado]
    d = np.linalg.norm((fco - c) * [1, 0.6, 1], axis=1)
    w = falloff(d, 0.034)
    olhos += (fco - c) * (0.16 * w)[:, None] * [1, 0.3, 1]
nz = fco.copy()
d = np.linalg.norm(fco - nariz, axis=1)
w = falloff(d, 0.016)
nz += (fco - (nariz + [0, 0.01, 0])) * (0.45 * w)[:, None]
queixo = fco.copy()
for i in range(FN):
    p = fco[i]
    if p[2] < boca_z + 0.005:
        f = min(1.0, (boca_z + 0.005 - p[2]) / 0.03)
        queixo[i, 0] = p[0] * (1 - 0.14 * f)
        queixo[i, 2] = p[2] - 0.006 * f * math.exp(-(p[0] / 0.02) ** 2)
boch = fco.copy()
for lado in (1, -1):
    c = np.array([0.035 * lado, nariz[1] + 0.02, (boca_z + nariz[2]) / 2])
    d = np.linalg.norm(fco - c, axis=1)
    w = falloff(d, 0.03)
    boch[:, 0] += 0.005 * lado * w
    boch[:, 1] -= 0.003 * w
# --- the face layers' shapes: each a rigid change of one feature (eyes, irises, brows, mouth), mixed by the catalogue's
# face options (catalogo.json's `rosto`, kit.js) --------------------------------------------------------------------------
nomes_mat = [m.name for m in fm.materials]
def de_mat(*chaves):
    ids = [i for i, n in enumerate(nomes_mat) if any(c in n for c in chaves)]
    return np.isin(mat_v, ids)
OLHO = de_mat("EyeWhite", "EyeIris", "EyeHighlight", "EyeExtra", "FaceEyeline", "FaceEyelash")
IRIS = de_mat("EyeIris", "EyeHighlight")
BROW = de_mat("FaceBrow")
BOCA = de_mat("FaceMouth")
LADO = np.where(fco[:, 0] > 0, 1.0, -1.0)


def olhos_rodados(graus):
    """Each eye turned about its centre, the outer corner up (positive) or down."""
    c = fco.copy()
    for lado, sx in (("L", 1), ("R", -1)):
        sel = OLHO & ((fco[:, 0] > 0) == (sx > 0))
        ce = ks[lado]
        t = math.radians(graus) * sx
        d = fco[sel] - ce
        c[sel, 0] = ce[0] + d[:, 0] * math.cos(t) - d[:, 2] * math.sin(t)
        c[sel, 2] = ce[2] + d[:, 0] * math.sin(t) + d[:, 2] * math.cos(t)
    return c


def cantos_erguidos(graus):
    """Tilt the eye opening and its lining together. A vertical shear preserves iris depth and lid contact."""
    c = fco.copy()
    pele = mat_v == pele_i
    for lado, sinal in (("L", 1), ("R", -1)):
        centro = ks[lado]
        delta = fco - centro
        partes = OLHO & (LADO == sinal)
        # Full weight at the socket, fading onto the bridge, temple and cheek.
        raios = np.maximum(np.max(np.abs(delta[partes]), axis=0), .001)
        distancia = np.sqrt(np.sum((delta / (raios * [1.25, 1.6, 1.35]))**2, axis=1))
        peso = np.where(pele & (LADO == sinal), falloff(np.maximum(distancia - 1, 0), .7), 0)
        peso[partes] = 1
        c[:, 2] += sinal * math.tan(math.radians(graus)) * delta[:, 0] * peso
    return c


def escalado(sel_de, centro_de, sx=1.0, sz=1.0):
    c = fco.copy()
    for lado in (1, -1):
        sel = sel_de & (LADO == lado) if centro_de != "meio" else sel_de
        if not sel.any():
            continue
        ce = fco[sel].mean(0)
        c[sel, 0] = ce[0] + (fco[sel, 0] - ce[0]) * sx
        c[sel, 2] = ce[2] + (fco[sel, 2] - ce[2]) * sz
        if centro_de == "meio":
            break
    return c


def sobrancelhas(f):
    """The brows moved per vertex by f(s, z_local) -> dz, s from -1 (inner end) to 1 (outer end)."""
    c = fco.copy()
    for lado in (1, -1):
        sel = np.where(BROW & (LADO == lado))[0]
        if not len(sel):
            continue
        x = fco[sel, 0]; z = fco[sel, 2]
        cx = (x.min() + x.max()) / 2; hw = (x.max() - x.min()) / 2
        s = (x - cx) / hw * lado
        # the brow's own middle line where each vertex is (it arches): the mean height of its neighbours across
        meio = np.array([z[np.abs(x - xi) < hw * 0.12].mean() for xi in x])
        c[sel, 2] = f(s, z - meio, meio)
    return c


# the mouth's drawn line is on the skin's texture (FaceMouth is only the inside, behind it): a mouth shape moves the skin
# around it, its middle rigidly and fading out over an ellipse, the inside along, so the line widens or narrows and still
# follows the expressions' mouth shapes (scaling FaceMouth alone changed nothing that shows)
BOCA_MEIA = np.abs(fco[BOCA, 0]).max()


def boca_escalada(sx, sz):
    c = fco.copy()
    dn = np.sqrt((fco[:, 0] / (BOCA_MEIA * 1.6)) ** 2 + ((fco[:, 2] - boca_z) / (BOCA_MEIA * 0.8)) ** 2)
    w = np.where(dn < 0.5, 1.0, falloff(dn - 0.5, 0.6))
    w[OLHO | BROW] = 0
    c[:, 0] = fco[:, 0] * (1 + (sx - 1) * w)
    c[:, 2] = boca_z + (fco[:, 2] - boca_z) * (1 + (sz - 1) * w)
    return c


FORMAS_ROSTO = {
    "olho_puxado": cantos_erguidos(6),
    "olho_caido": olhos_rodados(-7),
    "olho_fino": escalado(OLHO, "olho", 1.03, 0.8),
    "iris_pequena": escalado(IRIS, "olho", 0.8, 0.8),
    "iris_grande": escalado(IRIS, "olho", 1.14, 1.12),
    "sobrancelha_arco": sobrancelhas(lambda s, dz, m: m + dz + 0.0032 * (1 - s * s)),
    "sobrancelha_grossa": sobrancelhas(lambda s, dz, m: m + dz * 1.7),
    "sobrancelha_fina": sobrancelhas(lambda s, dz, m: m + dz * 0.55),
    "sobrancelha_brava": sobrancelhas(lambda s, dz, m: m + dz - 0.0034 * (1 - s) / 2 + 0.0012 * (1 + s) / 2),
    "sobrancelha_preocupada": sobrancelhas(lambda s, dz, m: m + dz + 0.0034 * (1 - s) / 2 - 0.001 * (1 + s) / 2),
    "sobrancelha_alta": sobrancelhas(lambda s, dz, m: m + dz + 0.003),
    "boca_larga": boca_escalada(1.45, 1.05),
    "boca_pequena": boca_escalada(0.68, 0.85),
}
CHAVES_ROSTO = ["rosto_olhos", "rosto_nariz", "rosto_queixo", "rosto_bochecha", *FORMAS_ROSTO]
for nome, alvo in (("rosto_olhos", olhos), ("rosto_nariz", nz), ("rosto_queixo", queixo), ("rosto_bochecha", boch),
                   *FORMAS_ROSTO.items()):
    k = face.shape_key_add(name=nome, from_mix=False)
    k.data.foreach_set("co", alvo.reshape(-1))
fm.update()

# --- where things are on the face's skin texture (glTF's UV: v from the top), for what kit.js draws on it -------------------
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform
fm.calc_loop_triangles()
uvl0 = fm.uv_layers.active.data
tris = [t for t in fm.loop_triangles if t.material_index == pele_i]
bvh_pele = BVHTree.FromPolygons([tuple(fco[i]) for i in range(FN)], [tuple(t.vertices) for t in tris], all_triangles=True)


def uv_em(p):
    q, _, ti, _ = bvh_pele.find_nearest(Vector(p))
    t = tris[ti]
    a, b, c = (Vector(fco[i]) for i in t.vertices)
    ua, ub, uc = (Vector((*uvl0[li].uv, 0)) for li in t.loops)
    u = barycentric_transform(q, a, b, c, ua, ub, uc)
    return [round(u.x, 5), round(1 - u.y, 5)]


ancoras_3d = {
    "nariz": nariz,
    "narizBase": nariz + np.array([0, 0.004, -0.006]),
    "boca": np.array([0, nariz[1] + 0.004, boca_z]),
    "testa": np.array([0, nariz[1], ks["L"][2] + 0.04]),
}
for lado, sx in (("L", 1), ("R", -1)):
    ancoras_3d["bochecha" + lado] = np.array([0.034 * sx, nariz[1] + 0.022, (boca_z + nariz[2]) / 2 + 0.004])
    ancoras_3d["olhoBaixo" + lado] = ks[lado] + np.array([0, -0.004, -0.017])
    ancoras_3d["olho" + lado] = ks[lado] + np.array([0, -0.004, 0])
UV = {k: uv_em(v) for k, v in ancoras_3d.items()}
# UV units per centimetre of the (original) face, from the cheeks' distance and the nose-to-mouth one
_cm = [np.linalg.norm(np.subtract(UV[a], UV[b])) / (np.linalg.norm(ancoras_3d[a] - ancoras_3d[b]) * 100)
       for a, b in (("bochechaL", "bochechaR"), ("nariz", "boca"), ("olhoL", "olhoR"))]
UV["cm"] = round(float(np.mean(_cm)), 5)
print("uv", UV)

# --- the face's skin texture without its nose and mouth -----------------------------------------------------------------
img = None
for nd in fm.materials[pele_i].node_tree.nodes:
    if nd.type == "TEX_IMAGE" and nd.image:
        img = nd.image
w_, h_ = img.size
A = np.array(img.pixels[:], dtype=np.float32).reshape(h_, w_, 4)
# where the nose and the mouth are in the UV: the UVs of the skin faces nearest them
uvl = fm.uv_layers.active.data
uv_de = {}
for p in fm.polygons:
    if p.material_index != pele_i:
        continue
    for li in p.loop_indices:
        uv_de.setdefault(fm.loops[li].vertex_index, uvl[li].uv[:])


def uv_perto(ponto, r):
    us = [uv_de[i] for i in uv_de if np.linalg.norm(fco[i] - ponto) < r]
    return np.array(us)


limpar = np.zeros((h_, w_), bool)
for ponto, r in ((nariz, 0.012), (np.array([0, nariz[1] + 0.004, boca_z]), 0.014)):
    us = uv_perto(ponto, r)
    if len(us) == 0:
        continue
    u0, v0 = us.min(0); u1, v1 = us.max(0)
    x0, x1 = int(u0 * w_), int(u1 * w_) + 1
    y0, y1 = int(v0 * h_), int(v1 * h_) + 1   # Blender's pixels start at the bottom, as UV v
    limpar[max(0, y0):y1, max(0, x0):x1] = True
C = A[:, :, :3]
lum = C.mean(2)
F = C.copy()
ok = ~limpar
for _ in range(400):
    soma = np.zeros_like(F); n = np.zeros(F.shape[:2], np.float32)
    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        soma += np.roll(F, (dr, dc), (0, 1)); n += 1
    F[limpar] = soma[limpar] / n[limpar][:, None]
A[limpar, :3] = F[limpar]
img.pixels.foreach_set(A.reshape(-1))
img.pack()
img.filepath_raw = os.path.join(saida, "rosto-pele.png"); img.file_format = "PNG"; img.save()

# the body's skin at 1024 (it's a soft painted gradient: the stand never sees more)
for nd in me.materials[0].node_tree.nodes:
    if nd.type == "TEX_IMAGE" and nd.image and nd.image.size[0] > 1024:
        nd.image.scale(1024, 1024)

# --- the chibi head, baked in -------------------------------------------------------------------------------------------
# The head and everything under its bone, scaled about the bone's root by CHIBI (vertices by their head weight, so the
# neck blends): the mannequin *is* chibi, and its hair and hats are made on the real head. The runtime applies the same final head scale to every recipe.
CHIBI = 1.7
pivo = np.array(arm.data.bones["J_Bip_C_Head"].head_local[:])
descendentes = {b.name for b in arm.data.bones["J_Bip_C_Head"].children_recursive} | {"J_Bip_C_Head"}
for ob in (body, face):
    wh = np.clip(pesos(ob, lambda n: n in descendentes), 0, 1)
    for kb in ob.data.shape_keys.key_blocks:
        c = np.array([v.co[:] for v in kb.data])
        c += (c - pivo) * ((CHIBI - 1) * wh)[:, None]
        kb.data.foreach_set("co", c.reshape(-1))
    ob.data.vertices.foreach_set("co", np.array([v.co[:] for v in ob.data.shape_keys.key_blocks["Basis"].data]).reshape(-1))
    ob.data.update()
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
for nome in descendentes:
    eb = arm.data.edit_bones[nome]
    for attr in ("head", "tail"):
        if nome == "J_Bip_C_Head" and attr == "head":
            continue
        q = np.array(getattr(eb, attr)[:])
        setattr(eb, attr, Vector((pivo + (q - pivo) * CHIBI).tolist()))
bpy.ops.object.mode_set(mode="OBJECT")
escala = lambda q: (pivo + (np.asarray(q) - pivo) * CHIBI)
ks = {k: escala(v) for k, v in ks.items()}
nariz = escala(nariz)
boca_z = float(escala([0, 0, boca_z])[2]) if False else float(pivo[2] + (boca_z - pivo[2]) * CHIBI)
O = comum.ossos(arm)

# the parts' scripts (pecas.py, cabelos.py) start from this file: the neutral body, its keys and chains
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.dirname(saida), "base.blend"))

# --- export -------------------------------------------------------------------------------------------------------------
bpy.ops.object.select_all(action="DESELECT")
for o in (arm, body, face):
    o.select_set(True)
bpy.context.view_layer.objects.active = arm
arm.animation_data_clear()
bpy.ops.export_scene.gltf(
    filepath=os.path.join(saida, "base.glb"), export_format="GLB", use_selection=True,
    export_morph=True, export_morph_normal=False, export_attributes=True, export_skins=True,
    export_animations=False, export_image_format="WEBP", export_image_quality=88, export_yup=True,
    export_apply=False)
gl = lambda v: [round(v[0], 5), round(v[2], 5), round(-v[1], 5)]   # Blender Z-up to glTF Y-up
info = {
    "ossos": {k: gl(v) for k, v in O.items()},
    "olhos": {k: gl(v) for k, v in ks.items()}, "nariz": gl(nariz), "boca_y": round(float(boca_z), 5),
    "altura": round(float(max(v.co.z for v in me.vertices) - min(v.co.z for v in me.vertices)), 4), "chibi": CHIBI,
    "chaves_corpo": list(alvos_corpo),
    "chaves_rosto": CHAVES_ROSTO, "uv": UV,
}
json.dump(info, open(os.path.join(saida, "base.json"), "w"), indent=1)
print("ok", saida)
