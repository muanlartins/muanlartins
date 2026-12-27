"""Shared by the creator's Blender scripts (scripts/criador/): the mannequin's chains and coordinates along them.

Every vertex of the body belongs to a chain, and has a coordinate along it, `t`:
  0 cabeça   (head and face: never hidden)
  1 pescoço  t 0 at the head's base, 1 at the neck's base
  2 tronco   t 0 at the neck's base, 1 at the crotch (a shirt covers ~0–0.8, trousers ~0.6–1)
  3 braço    t 0 at the shoulder joint, 0.5 near the elbow, 1 at the wrist, past 1 the hand
  4 perna    t 0 at the hip joint, 0.5 near the knee, 1 at the ankle, past 1 the foot
A garment says which stretch of each chain it covers (its `cobre`), and the body's skin under it is not drawn there.
"""
import bpy
from mathutils import Vector

CABECA, PESCOCO, TRONCO, BRACO, PERNA = range(5)
NOMES = ["cabeca", "pescoco", "tronco", "braco", "perna"]


def ossos(arm):
    b = lambda n: (arm.matrix_world @ arm.data.bones[n].head_local)
    o = {n: b(n) for n in ("J_Bip_C_Hips", "J_Bip_C_Neck", "J_Bip_C_Head", "J_Bip_C_UpperChest")}
    for L in "LR":
        for n in ("Shoulder", "UpperArm", "LowerArm", "Hand", "Middle3_end", "UpperLeg", "LowerLeg", "Foot", "ToeBase", "ToeBase_end"):
            o[f"{L}_{n}"] = b(f"J_Bip_{L}_{n}")
    return o


def cadeia_do_osso(nome):
    """The chain a deform bone's weight puts a vertex in, and its side (None for the middle)."""
    if any(k in nome for k in ("Head", "FaceEye", "Hair")):
        return CABECA, None
    if "Neck" in nome:
        return PESCOCO, None
    lado = "L" if "_L_" in nome else "R" if "_R_" in nome else None
    if any(k in nome for k in ("UpperArm", "LowerArm", "Hand", "Thumb", "Index", "Middle", "Ring", "Little")):
        return BRACO, lado
    if any(k in nome for k in ("UpperLeg", "LowerLeg", "Foot", "ToeBase")):
        return PERNA, lado
    return TRONCO, None   # hips, spine, chests, shoulders, bust, skirt


def _ao_longo(p, pontos):
    """Where p falls along a polyline (0 at its first point, 1 at its second-last; the last segment runs past 1)."""
    comp = [(pontos[i + 1] - pontos[i]).length for i in range(len(pontos) - 1)]
    total = sum(comp[:-1])
    melhor, tm = None, 0.0
    acum = 0.0
    for i, (a, b) in enumerate(zip(pontos, pontos[1:])):
        ab = b - a
        f = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared))
        d = (a + ab * f - p).length
        if i == 0 and (p - a).dot(ab) < 0:
            f = (p - a).dot(ab) / ab.length_squared  # before the first point: negative
        t = (acum + f * comp[i]) / total
        if melhor is None or d < melhor:
            melhor, tm = d, t
        acum += comp[i]
    return tm


def coordenada(p, cadeia, lado, o):
    """`t` of a point p of a chain (see the module's docstring)."""
    if cadeia == CABECA:
        return 0.0
    if cadeia == PESCOCO:
        return (o["J_Bip_C_Head"].z - p.z) / (o["J_Bip_C_Head"].z - o["J_Bip_C_Neck"].z)
    if cadeia == TRONCO:
        topo = o["J_Bip_C_Neck"].z
        virilha = o["L_UpperLeg"].z - 0.06
        return (topo - p.z) / (topo - virilha)
    L = lado or ("L" if p.x > 0 else "R")
    if cadeia == BRACO:
        return _ao_longo(p, [o[f"{L}_UpperArm"], o[f"{L}_LowerArm"], o[f"{L}_Hand"], o[f"{L}_Middle3_end"]])
    return _ao_longo(p, [o[f"{L}_UpperLeg"], o[f"{L}_LowerLeg"], o[f"{L}_Foot"], o[f"{L}_ToeBase_end"]])


def cadeia_do_vertice(obj, v):
    """The chain of a vertex by its heaviest bone, its side, and the bone's name."""
    grupos = obj.vertex_groups
    melhor = max(v.groups, key=lambda g: g.weight, default=None)
    if melhor is None:
        return TRONCO, None, ""
    nome = grupos[melhor.group].name
    c, lado = cadeia_do_osso(nome)
    return c, lado, nome
