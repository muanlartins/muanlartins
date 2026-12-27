from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes, tubo

ADERECO = dict(slot="face", nome="Barba trançada", cores=['#a34b2b', '#cf7742', '#c79a52'], ponto="maxilar")


def modelar(m):
    partes = []
    # A beard wrapping the jaw, broad at the cheeks, narrowing into a bound tuft.
    perfil = [(-1.05,.08,.09,-.61),(-.88,.27,.24,-.62),(-.60,.42,.33,-.61),
              (-.35,.59,.42,-.58),(-.16,.68,.43,-.57),(.01,.60,.38,-.58)]
    partes.append(secoes(m,"Barba",[[(rx*cos(a),y+ry*sin(a),z) for a in angulos(20)]
                                    for z,rx,ry,y in perfil]))
    for s in [-1,1]:
        partes.append(tubo(m,"Costeleta",[(s*.80,-.16,.36),(s*.78,-.37,.20),
                                           (s*.63,-.55,-.02),(s*.33,-.66,-.22)],
                           [.12,.18,.22,.25]))
        partes.append(tubo(m,"Bigode",[(0,-.92,.09),(s*.20,-.99,.06),
                                      (s*.42,-.94,-.01),(s*.61,-.83,-.16)],
                           [.10,.15,.13,.028],1))
    for s in [-1,1]:
        partes.append(tubo(m,"Mecha da trança",[(s*.38,-.89,-.19),(s*.21,-.99,-.36),
                                                 (-s*.05,-.97,-.54),(-s*.16,-.87,-.69)],
                           [.105,.14,.11,.045],1))
    partes.append(oval(m,"Anel",(0,-.62,-.75),(.35,.30,.088),2))
    return [m.colocar(p) for p in partes]
