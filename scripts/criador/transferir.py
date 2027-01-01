"""Moves made by others, on our mannequin: a humanoid's clips retargeted to the Klein Toon Chibi's skeleton.

    blender -b ~/.local/share/muanlartins/criador/base.blend --python scripts/criador/transferir.py -- \
        <saida.glb> [nome …]

Reads `movimentos.json` (beside this file): each clip of the kit's `movimentos.glb` is a clip of a source (an
animator's library or a motion capture, CC0 or free to use, in `~/.local/share/muanlartins/criador/fontes/`), with
how to take it (a stretch, a speed). Names given on the command line make only those (to try one); the kit's file is
always made whole.

How a bone is moved (no add-on, no hand keys): every mapped bone takes the source bone's turn in the world from the
source's rest, applied on top of our bone laid like the source's rest. "Laid like" is the trick that lets any rest
work: our A pose is first turned, bone by bone, so each bone points where the source's points in its own rest (the
shortest turn, so the twist stays ours), and the source's motion is then the same rotation for both. The hips also
take the source's travel, scaled by the two hips' heights. Fingers follow too. The spine and the head keep our
posture (only the limbs are laid like the source's rest, which is where a T and an A pose differ).

A chibi's head is 1.7× a body's: an animator's head a little down reads as staring at the floor. `ENDIREITAR` takes
off the clip's mean bend of the neck (the head's pitch against the chest's), so it looks where the chest does while
it still nods, breathes and turns as the source does; a standing clip can also straighten the chest against the
world (`"endireitar": {"J_Bip_C_UpperChest": 0.5}`: an idle's slouch), and a clip standing or walking looks ahead
(`"olhar": "frente"`: the head's mean pitch against the world instead, the horizon level). And whatever the clip,
the face never points more than 12° below the horizon (`OLHAR_MIN`, softly): a chibi looking down is its hair. Bones the source lacks (the eyes, hair,
clothes' springs) keep our rest.

Then, like `movimentos.py`, the armature's NLA tracks go out at 24 fps and `acoes.py` keeps only what the runtime
binds. The how and why for whoever adds a move is `ANIMACOES.md`.
"""
import bpy, json, math, os, sys
from mathutils import Matrix, Quaternion, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
ARGS = sys.argv[sys.argv.index("--") + 1:]
# another list than the kit's (`--lista`: the live's games keep theirs in scripts/jogos/movimentos.json)
OUTRA = ARGS.pop(ARGS.index("--lista") + 1) if "--lista" in ARGS else None
if OUTRA:
    ARGS.remove("--lista")
SAIDA = ARGS[0]
SO = set(ARGS[1:])
FPS = 24
FONTES = os.path.expanduser("~/.local/share/muanlartins/criador/fontes")
LISTA = json.load(open(os.path.join(AQUI, "movimentos.json")))
if OUTRA:
    LISTA = {**LISTA, "clipes": json.load(open(OUTRA))["clipes"]}

# Unreal's mannequin (Quaternius's libraries, Mixamo-like rigs after renaming) → VRoid's J_Bip_*.
MAPA_UE = {
    "pelvis": "J_Bip_C_Hips", "spine_01": "J_Bip_C_Spine", "spine_02": "J_Bip_C_Chest",
    "spine_03": "J_Bip_C_UpperChest", "neck_01": "J_Bip_C_Neck", "Head": "J_Bip_C_Head",
}
for s, S in (("l", "L"), ("r", "R")):
    MAPA_UE.update({
        f"clavicle_{s}": f"J_Bip_{S}_Shoulder", f"upperarm_{s}": f"J_Bip_{S}_UpperArm",
        f"lowerarm_{s}": f"J_Bip_{S}_LowerArm", f"hand_{s}": f"J_Bip_{S}_Hand",
        f"thigh_{s}": f"J_Bip_{S}_UpperLeg", f"calf_{s}": f"J_Bip_{S}_LowerLeg", f"foot_{s}": f"J_Bip_{S}_Foot",
        f"ball_{s}": f"J_Bip_{S}_ToeBase",
    })
    for ue, vr in (("thumb", "Thumb"), ("index", "Index"), ("middle", "Middle"), ("ring", "Ring"), ("pinky", "Little")):
        for i in (1, 2, 3):
            MAPA_UE[f"{ue}_0{i}_{s}"] = f"J_Bip_{S}_{vr}{i}"
# The CMU motion capture's skeleton, as its BVH files name it (cgspeed's conversion).
MAPA_CMU = {
    "Hips": "J_Bip_C_Hips", "LowerBack": "J_Bip_C_Spine", "Spine": "J_Bip_C_Chest", "Spine1": "J_Bip_C_UpperChest",
    "Neck1": "J_Bip_C_Neck", "Head": "J_Bip_C_Head",
}
for lado, S in (("Left", "L"), ("Right", "R")):
    MAPA_CMU.update({
        f"{lado}Shoulder": f"J_Bip_{S}_Shoulder", f"{lado}Arm": f"J_Bip_{S}_UpperArm",
        f"{lado}ForeArm": f"J_Bip_{S}_LowerArm", f"{lado}Hand": f"J_Bip_{S}_Hand",
        f"{lado}UpLeg": f"J_Bip_{S}_UpperLeg", f"{lado}Leg": f"J_Bip_{S}_LowerLeg", f"{lado}Foot": f"J_Bip_{S}_Foot",
        f"{lado}ToeBase": f"J_Bip_{S}_ToeBase",
    })
MAPAS = {"ue": MAPA_UE, "cmu": MAPA_CMU}
# Which joint a bone points at (its direction in both rests). A bone not here keeps its rest's lie (the head).
# Only the limbs: the spine and the head keep our posture and take only the source's motion (the source's rest spine
# leans another way, and laid like it our chibi hunched over).
PONTA = {}
for S in "LR":
    PONTA.update({f"J_Bip_{S}_Shoulder": f"J_Bip_{S}_UpperArm", f"J_Bip_{S}_UpperArm": f"J_Bip_{S}_LowerArm",
                  f"J_Bip_{S}_LowerArm": f"J_Bip_{S}_Hand", f"J_Bip_{S}_Hand": f"J_Bip_{S}_Middle1",
                  f"J_Bip_{S}_UpperLeg": f"J_Bip_{S}_LowerLeg", f"J_Bip_{S}_LowerLeg": f"J_Bip_{S}_Foot",
                  f"J_Bip_{S}_Foot": f"J_Bip_{S}_ToeBase"})
    for d in ("Thumb", "Index", "Middle", "Ring", "Little"):
        PONTA[f"J_Bip_{S}_{d}1"] = f"J_Bip_{S}_{d}2"
        PONTA[f"J_Bip_{S}_{d}2"] = f"J_Bip_{S}_{d}3"
QUADRIL = "J_Bip_C_Hips"
# the head and the neck against the chest (how far the neck bends down, on average), the chest against the world
ENDIREITAR = {"J_Bip_C_Head": 1.0, "J_Bip_C_Neck": 0.5, "J_Bip_C_UpperChest": 0.0}
PEITO = "J_Bip_C_UpperChest"
# and the face never points more than this below the horizon (past it, 85% of the rest is taken off): on the live a
# chibi looking down is the top of its head
CABECA = "J_Bip_C_Head"
OLHAR_MIN = math.radians(-12)
CIMA = Vector((0, 0, 1))

cena = bpy.context.scene
cena.render.fps = FPS
alvo = bpy.data.objects["boneco"]
TB = alvo.data.bones


def rot(m):
    return m.to_quaternion().normalized()


def importar(arquivo):
    """A source's armature (and its actions), imported once."""
    antes = set(bpy.data.objects)
    acoes_antes = set(bpy.data.actions)
    if arquivo.endswith(".bvh"):
        # a capture's take: y up, facing +z as a glTF; its seconds laid on our frames
        bpy.ops.import_anim.bvh(filepath=arquivo, axis_forward="-Z", axis_up="Y", use_fps_scale=True, rotate_mode="QUATERNION")
    else:
        bpy.ops.import_scene.gltf(filepath=arquivo)
    novos = [o for o in bpy.data.objects if o not in antes]
    arm = next(o for o in novos if o.type == "ARMATURE")
    for o in novos:
        if o.type == "MESH":
            o.hide_render = True
    acoes = {a.name: a for a in bpy.data.actions if a not in acoes_antes}
    return arm, acoes


def cadeia(bones):
    """Bones parents first."""
    feito, ordem = set(), []

    def ir(b):
        if b.name in feito:
            return
        if b.parent:
            ir(b.parent)
        feito.add(b.name)
        ordem.append(b)

    for b in bones:
        ir(b)
    return ordem


class Fonte:
    def __init__(self, arquivo, mapa):
        self.arm, self.acoes = importar(arquivo)
        self.mapa = {s: t for s, t in MAPAS[mapa].items() if s in self.arm.data.bones and t in TB}
        self.de = {t: s for s, t in self.mapa.items()}
        mw = self.arm.matrix_world
        SB = self.arm.data.bones
        # the source's rest, in the world
        self.rest = {s: rot(mw @ SB[s].matrix_local) for s in self.mapa}
        pelvis = next(s for s, t in self.mapa.items() if t == QUADRIL)
        self.pelvis = pelvis
        self.pelvis_rest = mw @ SB[pelvis].head_local
        self.giro = Quaternion()
        self.bvh = arquivo.endswith(".bvh")
        if self.bvh:
            # a capture's rest has its hips at the origin: their height is what the legs measure under them (its
            # sole a little under the toes' joint)
            pes = min((mw @ b.tail_local).z for b in SB)
            self.pelvis_rest = Vector((0, 0, (self.pelvis_rest.z - pes) * 1.02))
        self.escala = TB[QUADRIL].head_local.z / self.pelvis_rest.z
        # our bones laid like the source's rest: each turned the shortest way from our direction to theirs
        self.deitado = {}
        for t, s in self.de.items():
            nosso = rot(TB[t].matrix_local)
            p = PONTA.get(t)
            if p and p in self.de:
                d_nosso = (TB[p].head_local - TB[t].head_local).normalized()
                d_deles = ((mw @ SB[self.de[p]].head_local) - (mw @ SB[s].head_local)).normalized()
                nosso = d_nosso.rotation_difference(d_deles) @ nosso
            self.deitado[t] = nosso

    def amostra(self, acao, quadro):
        """The source's mapped bones in the world (rotations) and the pelvis's place, at a frame (fractional)."""
        ad = self.arm.animation_data or self.arm.animation_data_create()
        if ad.action != acao:
            ad.action = acao
            if hasattr(ad, "action_slot") and ad.action_slot is None and len(acao.slots):
                ad.action_slot = acao.slots[0]
        f = math.floor(quadro)
        cena.frame_set(f, subframe=quadro - f)
        mw = self.arm.matrix_world
        P = self.arm.pose.bones
        r = {s: self.giro @ rot(mw @ P[s].matrix) for s in self.mapa}
        return r, self.giro @ (mw @ P[self.pelvis].head) - self.origem

    origem = Vector((0, 0, 0))

    def aprumar(self, acao, a, b, piso=0.0, prumo=True):
        """A capture's take starts anywhere on the studio's floor, facing anywhere: turned so the stretch's mean
        front is ours, and brought to the origin (`piso` lifts or lowers it, in our metres; `prumo` False
        leaves the lean, for a boxer's guard or somebody on the floor)."""
        self.giro, self.origem = Quaternion(), Vector((0, 0, 0))
        soma, meio = Vector((0, 0, 0)), Vector((0, 0, 0))
        for i in range(9):
            g, p = self.amostra(acao, a + (b - a) * i / 8)
            f = frente(g[self.pelvis] @ self.rest[self.pelvis].inverted())
            soma += Vector((f.x, f.y, 0)).normalized()
            meio += p / 9
        self.giro = Quaternion(CIMA, math.atan2(-1, 0) - math.atan2(soma.y, soma.x))
        # and plumb: an actor's markers often put the hips behind the feet (the whole body leaning back)
        P = self.arm.pose.bones
        desvio, altura = 0.0, 0.0
        for i in range(9):
            _, p = self.amostra(acao, a + (b - a) * i / 8)
            mw = self.arm.matrix_world
            pes = [self.giro @ (mw @ P[n].head) for n in ("LeftFoot", "RightFoot", "LeftToeBase", "RightToeBase")]
            desvio += p.y - sum(x.y for x in pes) / 4
            altura += p.z - sum(x.z for x in pes) / 4
        if prumo:
            self.giro = Quaternion(Vector((1, 0, 0)), math.atan2(desvio, altura)) @ self.giro
            print("  prumo", round(math.degrees(math.atan2(desvio, altura)), 1))
        meio = self.giro @ meio
        self.origem = Vector((meio.x, meio.y, -piso / self.escala))


def frente(q):
    """Where a turn takes the body's front (−Y)."""
    return q @ Vector((0, -1, 0))


def inclinacao(q):
    f = frente(q)
    return math.atan2(f.z, math.hypot(f.x, f.y))


def levantar(q, ang, rest):
    """A bone's world turn q raised by `ang` about the side axis of where it faces (positive: the front goes up); its
    front is where the turn from its rest (`rest`) takes the body's front."""
    f = frente(q @ rest.inverted())
    h = Vector((f.x, f.y, 0))
    if h.length < 1e-6:
        return q
    eixo = h.normalized().cross(CIMA)
    r = Quaternion(eixo, ang)
    if (r @ f).z < f.z:
        r = Quaternion(eixo, -ang)
    return r @ q


def mundo_de(fonte, giros, t):
    s = fonte.de[t]
    return giros[s] @ fonte.rest[s].inverted() @ fonte.deitado[t]


def posar(fonte, giros, pelvis, tirar_ida=None, endireitar=None):
    """Our bones in the world from the source's: T = S(t) · S(rest)⁻¹ · laid. Then each local from its parent's."""
    mundo = {}
    PB = alvo.pose.bones
    for b in cadeia(TB):
        pb = PB[b.name]
        if b.name in fonte.de:
            s = fonte.de[b.name]
            T = giros[s] @ fonte.rest[s].inverted() @ fonte.deitado[b.name]
            if endireitar and b.name in endireitar:
                T = levantar(T, endireitar[b.name], fonte.deitado[b.name])
            if b.name == CABECA:
                p = inclinacao(T @ fonte.deitado[b.name].inverted())
                if p < OLHAR_MIN:
                    T = levantar(T, (OLHAR_MIN - p) * 0.85, fonte.deitado[b.name])
        else:
            # unmapped: our rest relative to the parent as it is now
            pai = mundo.get(b.parent.name) if b.parent else Quaternion()
            rel = rot(b.parent.matrix_local).inverted() @ rot(b.matrix_local) if b.parent else rot(b.matrix_local)
            T = pai @ rel
        mundo[b.name] = T
        if b.parent:
            rel = rot(b.parent.matrix_local).inverted() @ rot(b.matrix_local)
            base = mundo[b.parent.name] @ rel
        else:
            base = rot(b.matrix_local)
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (base.inverted() @ T).normalized()
    # the hips' travel, scaled to our legs, in the hips' rest frame
    ida = (pelvis - fonte.pelvis_rest) * fonte.escala
    if tirar_ida is not None:
        ida = ida - tirar_ida
    PB[QUADRIL].location = rot(TB[QUADRIL].matrix_local).inverted() @ ida


def gravar(nome, quadros):
    """Pose every frame and key every bone, as a clip of its own (an NLA track named after it)."""
    alvo.animation_data_create()
    act = bpy.data.actions.new(nome)
    act.use_fake_user = True
    anterior = {}
    PB = alvo.pose.bones
    for f, fazer in quadros:
        alvo.animation_data.action = None
        fazer()
        q = {pb.name: pb.rotation_quaternion.copy() for pb in PB}
        loc = PB[QUADRIL].location.copy()
        alvo.animation_data.action = act
        for pb in PB:
            r = q[pb.name]
            if pb.name in anterior and anterior[pb.name].dot(r) < 0:
                r = -r
            anterior[pb.name] = r
            pb.rotation_quaternion = r
            pb.keyframe_insert("rotation_quaternion", frame=f)
        PB[QUADRIL].location = loc
        PB[QUADRIL].keyframe_insert("location", frame=f)
    alvo.animation_data.action = None
    trilha = alvo.animation_data.nla_tracks.new()
    trilha.name = nome
    trilha.strips.new(nome, 0, act)
    print("clipe", nome, len(quadros), "quadros", round((len(quadros) - 1) / FPS, 3), "s")


# the bones a `tronco` clip moves (the spine up: the chest, the arms and fingers, the neck and the head); the hips and
# the legs stay the base clip's
TRONCO_UE = "spine_01"


def do_tronco(fonte):
    """The source's mapped bones under `TRONCO_UE` (itself included)."""
    SB = fonte.arm.data.bones
    raiz = SB.get(TRONCO_UE)
    if raiz is None:
        return set()
    return {s for s in fonte.mapa if s == TRONCO_UE or SB[s].parent_recursive and raiz in SB[s].parent_recursive}


def fazer_clipe(fonte, nome, spec, fontes=None):
    if spec.get("tronco"):
        return fazer_misturado(fonte, nome, spec, fontes)
    acao = next(iter(fonte.acoes.values())) if fonte.bvh else fonte.acoes[spec["clipe"]]
    ini, fim = acao.frame_range
    fps_fonte = FPS  # the importer laid the source's seconds on our frames (scene fps set before importing)
    a = ini + spec.get("de", 0) * fps_fonte
    b = fim if spec.get("ate") is None else ini + spec["ate"] * fps_fonte
    vel = spec.get("velocidade", 1.0)
    n = max(1, round((b - a) / vel))
    if fonte.bvh:
        fonte.aprumar(acao, a, b, spec.get("piso", 0), spec.get("prumo", True))
    # a loop out of a capture (`laco`: seconds): its end melts into what came before its start, so it wraps
    laco = spec.get("laco", 0) * fps_fonte
    if laco:
        cru = fonte.amostra

        def amostra(ac, q):
            r, pv = cru(ac, q)
            k = (q - (b - laco)) / laco
            if k <= 0:
                return r, pv
            k = min(1, k)
            k = k * k * (3 - 2 * k)
            r0, p0_ = cru(ac, q - (b - a))
            return {s: r[s].slerp(r0[s] if r[s].dot(r0[s]) >= 0 else -r0[s], k) for s in r}, pv.lerp(p0_, k)
        fonte.amostra = amostra
    # in place: the travel along the floor taken out (a walk the scene moves itself), the height kept
    tirar = None
    if spec.get("no_lugar"):
        _, p0 = fonte.amostra(acao, a)
        _, p1 = fonte.amostra(acao, b)

    # the clip's mean pitch of each bone to straighten, off its rest's (`ENDIREITAR`)
    pesos = {**ENDIREITAR, **spec.get("endireitar", {})}
    pesos = {t: k for t, k in pesos.items() if k and t in fonte.de}
    medias = {t: 0.0 for t in pesos}
    no_mundo = spec.get("olhar") == "frente"
    for i in range(n + 1):
        giros, _ = fonte.amostra(acao, a + (b - a) * i / n)
        peito = inclinacao(mundo_de(fonte, giros, PEITO) @ fonte.deitado[PEITO].inverted()) if PEITO in fonte.de else 0
        for t in pesos:
            m = inclinacao(mundo_de(fonte, giros, t) @ fonte.deitado[t].inverted())
            medias[t] += (m if t == PEITO or no_mundo else m - peito) / (n + 1)
    ajuste_peito = -medias.get(PEITO, 0) * pesos.get(PEITO, 0)
    ajuste = {t: (ajuste_peito if t != PEITO and not no_mundo else 0) - medias[t] * pesos[t] for t in pesos}
    print("  endireitar", nome, {t[6:]: round(math.degrees(v), 1) for t, v in ajuste.items()})

    # `amplo`: the legs' (and a little the arms') swing bigger than the take's, each off its own mean: a short-legged
    # body covers ground without its steps turning into a blur
    amplo, meio = spec.get("amplo"), {}
    if amplo:
        todos = [fonte.amostra(acao, a + (b - a) * i / n)[0] for i in range(n)]
        for t, w in {**{f"J_Bip_{x}_{o}": 1 for x in "LR" for o in ("UpperLeg", "LowerLeg")}, **{f"J_Bip_{x}_{o}": 0.4 for x in "LR" for o in ("UpperArm", "LowerArm")}}.items():
            if t in fonte.de:
                o = fonte.de[t]
                m, ref = Quaternion((0, 0, 0, 0)), todos[0][o]
                for g in todos:
                    m += g[o] if g[o].dot(ref) >= 0 else -g[o]
                meio[o] = (m.normalized(), 1 + (amplo - 1) * w)

    def abrir(giros):
        giros = dict(giros)
        for o, (m, k) in meio.items():
            d = giros[o] @ m.inverted()
            if d.w < 0:
                d.negate()
            giros[o] = Quaternion(d.axis, d.angle * k) @ m
        return giros

    quadros = []
    for i in range(n + 1):
        q = a + (b - a) * i / n

        def fazer(q=q, i=i):
            giros, pelvis = fonte.amostra(acao, q)
            if amplo:
                giros = abrir(giros)
            ida = None
            if spec.get("no_lugar"):
                deriva = (p1 - p0) * (i / n)
                ida = Vector((deriva.x, deriva.y, 0)) * fonte.escala
            posar(fonte, giros, pelvis, ida, ajuste)
        quadros.append((i, fazer))
    gravar(nome, quadros)


def fazer_misturado(fonte, nome, spec, fontes):
    """A clip whose legs and hips are one clip's (`clipe`, a seated idle, looped by its own length) and whose trunk,
    arms and head are another's (`tronco`: { fonte, clipe, de, ate, velocidade }), carried on the base's hips: the
    trunk's bones keep their turn relative to their own clip's pelvis, so a standing gesture (eating, reaching down)
    sits on a seated body. Its length is the trunk's stretch."""
    t = spec["tronco"]
    alto = fontes[t.get("fonte", spec["fonte"])]
    base_acao = fonte.acoes[spec["clipe"]]
    b0, b1 = base_acao.frame_range
    acao = alto.acoes[t["clipe"]]
    ini, fim = acao.frame_range
    a = ini + t.get("de", 0) * FPS
    b = fim if t.get("ate") is None else ini + t["ate"] * FPS
    vel = t.get("velocidade", 1.0)
    n = max(1, round((b - a) / vel))
    cima = do_tronco(alto)
    pel_b, pel_a = fonte.pelvis, alto.pelvis
    # straighten the head as a seated clip does (the base's own rule, measured on the mix)
    pesos = {k: w for k, w in {**ENDIREITAR, **spec.get("endireitar", {})}.items() if w and k in fonte.de}

    def giros_em(i):
        gb, pelvis = fonte.amostra(base_acao, b0 + ((i * vel) % max(1, b1 - b0)))
        ga, _ = alto.amostra(acao, a + (b - a) * i / n)
        sobre = gb[pel_b] @ ga[pel_a].inverted()
        g = dict(gb)
        for s_ in cima:
            if s_ in ga and s_ in g:
                g[s_] = sobre @ ga[s_]
        return g, pelvis

    medias = {k: 0.0 for k in pesos}
    for i in range(n + 1):
        g, _ = giros_em(i)
        peito = inclinacao(mundo_de(fonte, g, PEITO) @ fonte.deitado[PEITO].inverted()) if PEITO in fonte.de else 0
        for k in pesos:
            m = inclinacao(mundo_de(fonte, g, k) @ fonte.deitado[k].inverted())
            medias[k] += (m if k == PEITO else m - peito) / (n + 1)
    ajuste_peito = -medias.get(PEITO, 0) * pesos.get(PEITO, 0)
    ajuste = {k: (ajuste_peito if k != PEITO else 0) - medias[k] * pesos[k] for k in pesos}
    print("  endireitar", nome, {k[6:]: round(math.degrees(v), 1) for k, v in ajuste.items()})
    quadros = []
    for i in range(n + 1):
        def fazer(i=i):
            g, pelvis = giros_em(i)
            posar(fonte, g, pelvis, None, ajuste)
        quadros.append((i, fazer))
    gravar(nome, quadros)


fontes = {}
nomes = [n for n in LISTA["clipes"] if not SO or n in SO]
for nome in nomes:
    spec = LISTA["clipes"][nome]
    for chave in {spec["fonte"], (spec.get("tronco") or {}).get("fonte", spec["fonte"])}:
        f = LISTA["fontes"][chave]
        if chave not in fontes and "arquivo" in f:
            fontes[chave] = Fonte(os.path.join(FONTES, f["arquivo"]), f["mapa"])
    f = LISTA["fontes"][spec["fonte"]]
    if "pasta" in f:
        # a capture's library: a file a take, each with its own actor's skeleton
        fonte = Fonte(os.path.join(FONTES, f["pasta"], spec["clipe"] + ".bvh"), f["mapa"])
        fazer_clipe(fonte, nome, spec, fontes)
        bpy.data.objects.remove(fonte.arm)
    else:
        fazer_clipe(fontes[spec["fonte"]], nome, spec, fontes)

for o in cena.objects:
    o.select_set(o == alvo)
bpy.context.view_layer.objects.active = alvo
BRUTO = SAIDA + ".bruto.glb"
bpy.ops.export_scene.gltf(filepath=BRUTO, export_format="GLB", use_selection=True, export_animation_mode="NLA_TRACKS",
                          export_yup=True, export_skins=False, export_morph=False, export_materials="NONE",
                          export_frame_step=1, export_force_sampling=True, export_optimize_animation_size=False,
                          export_anim_single_armature=True, export_extras=False)
sys.path.insert(0, AQUI)
import acoes
sys.argv = ["acoes.py", BRUTO, SAIDA, *nomes]
acoes.main({nome: spec["acao"] for nome, spec in LISTA["clipes"].items() if "acao" in spec})
os.remove(BRUTO)
