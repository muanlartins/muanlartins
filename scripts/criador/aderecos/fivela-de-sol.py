from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, tubo

ADERECO = dict(slot="cintura", ponto="cintura", nome="Fivela solar",
               cores=["#9e5d29", "#f0c056", "#bf653c"])


def modelar(m):
    partes = [oval(m,"Base",(0,.046,.23),(.114,.102,.076)),
              oval(m,"Joia",(0,-.071,.23),(.054,.026,.052),2,10,5)]
    contorno = []
    for i, a in enumerate(angulos(16)):
        r = .122 if i%2==0 else .085
        contorno.append((r*cos(a),-.052,.23+r*.76*sin(a)))
    partes.append(tubo(m,"Raios",contorno,[.022]*16,1,8,fechado=True))
    for s in (-1,1):
        partes.append(oval(m,"Rebite",(.139*s,-.002,.23),(.027,.048,.03),1,10,5))
    return [m.colocar(p) for p in partes]
