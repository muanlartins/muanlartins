from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, tubo

ADERECO = dict(slot="mao", nome="Cajado lunar", cores=['#88453d', '#e3b857', '#ce3658'], ponto="maoE", pegada="punho")


def modelar(m):
    partes = [tubo(m,"Haste",[(0,0,-1.45),(0,0,-1.39),(0,0,1.00),(0,0,1.07)],[.043,.050,.043,.064]),
              tubo(m,"Engaste",[(0,0,.96),(0,0,1.15)],[.063,.079],1)]
    arco = [(.25*cos(a),0,1.34+.25*sin(a)) for a in angulos(24) if not .45<a<1.8]
    # Open the crescent at the upper right.
    arco = arco[2:]+arco[:2]
    partes.extend([tubo(m,"Lua",arco,[.02]+[.049]*(len(arco)-2)+[.013],1),
                   oval(m,"Gema",(0,0,1.34),(.135,.105,.135),2)])
    return [m.colocar(p) for p in partes]
