from math import cos, sin
from mathutils import Vector
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo

ADERECO = dict(slot="costas", ponto="costas", nome="Cauda de dragão celeste",
               cores=["#218962", "#ee5363", "#ffdc54"])


def modelar(m):
    # Sweep away from the elbows before curling back towards the shoulder.
    curva = [(0,-.12,-.45), (0,.21,-.57), (.115,.47,-.864), (.384,.636,-1.039),
             (.69,.687,-1.07), (.94,.66,-.952), (1.08,.593,-.733), (1.09,.526,-.49),
             (1.021,.446,-.309), (.99,.349,-.124), (.988,.27,.077), (1.04,.197,.343)]
    raio = [.133,.189,.218,.215,.195,.174,.156,.137,.112,.092,.061,.002]
    partes = [tubo(m, "Cauda", curva, raio, lados=16)]
    for s in (-1, 1):
        # Trace each ring on the curved surface instead of a flat decal.
        trilha = []
        for i in range(1,len(curva)-1):
            tangente = (Vector(curva[i+1])-Vector(curva[i-1])).normalized()
            lateral = tangente.cross(Vector((0,1,0))).normalized()
            frente = s*lateral.cross(tangente)
            centro, r = Vector(curva[i]), raio[i]
            if i in (3, 5, 7):
                def ponto(a):
                    return centro + r*(.57*cos(a)*tangente + sin(.58*sin(a))*lateral
                                       + (cos(.58*sin(a))+.012)*frente)
                anel = [ponto(a) for a in angulos(16)]
                partes.append(tubo(m, "Anel", anel, [.021]*16, 2, lados=6, fechado=True))
                trilha.append(anel[8])
                partes.append(tubo(m, "Friso", trilha, [.016]*len(trilha), 2, lados=6))
                trilha = [anel[0]]
            else:
                trilha.append(centro+r*frente)
        partes.append(tubo(m, "Friso", trilha, [.016]*len(trilha), 2, lados=6))
    for i, perfil in [(4, [(.48,-1.04), (.53,-1.43), (.875,-1.39), (.865,-1.015)]),
                      (9, [(.98,-.30), (1.244,-.144), (1.05,.269), (.98,.045)])]:
        y = curva[i][1]
        partes.append(secoes(m, "Barbatana", [[(x,y+d-(.435*(z+.124) if i==9 else 0),z) for x,z in perfil] for d in (-.04,.04)], suave=False))
        partes.append(tubo(m,"Debrum",[(x,y-(.435*(z+.124) if i==9 else 0),z) for x,z in perfil], [.049]*4, 1, lados=8, fechado=True))
    return [m.colocar(p) for p in partes]
