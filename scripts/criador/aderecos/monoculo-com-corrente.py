from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, tubo

ADERECO = dict(slot="oculos", ponto="rosto", nome="Monóculo com corrente",
               cores=["#eabc5d", "#7c552e"])


def modelar(m):
    aro = []
    for a in angulos(40):
        x = 1.64 + 1.27*cos(a)
        aro.append((x,-1.17+.113*x*x,1.12*sin(a)))
    partes = [tubo(m,"Aro",aro,[.089]*40,0,9,fechado=True),
              oval(m,"Fecho",(2.62,-.40,-.738),(.147,.14,.15),1,10,5)]
    pontos = [(2.62,-.41,-.73),(2.77,-.4,-1.38),(2.84,-.24,-1.89),(2.89,-.1,-2.3),
              (2.99,.17,-2.53),(3.11,.57,-2.47),(3.25,1.12,-1.85),(3.12,1.68,-.43)]
    partes.append(tubo(m,"Cordão",pontos,[.048]*len(pontos),0,7,guia=(1,0,0)))
    return [m.colocar(p) for p in partes]
