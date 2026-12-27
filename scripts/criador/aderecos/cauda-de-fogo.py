from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo

ADERECO = dict(slot="costas", ponto="costas", nome="Cauda de fogo", cores=["#fa9447","#f04426","#ffe060"])


def modelar(m):
    curva = [(0,-.055,-.7),(.04,.237,-.799),(.169,.485,-.961),(.441,.624,-1.043),
             (.748,.624,-1.023),(.932,.545,-.879),(1.036,.438,-.63),(1.069,.36,-.405)]
    curva = [(.777*x, y, z) for x, y, z in curva]
    partes = [tubo(m,"Cauda",curva,[.188,.23,.194,.161,.134,.112,.093,.07],lados=16)]
    for x,y,z,w,h,inclina,cor in [(1.063,.36,-.56,.22,.713,-.015,1),(.957,.37,-.49,.133,.46,-.134,1),
                                    (1.152,.36,-.52,.151,.504,.145,1),(1.08,.24,-.53,.153,.46,.063,2),
                                    (1.049,.481,-.521,.143,.479,-.06,2)]:
        aneis = []
        for t, r in [(0,.166),(.109,.778),(.312,1),(.55,.68),(.79,.33),(1,.021)]:
            cx = .777*x+inclina*t+.177*w*sin(t*6.28)
            aneis.append([(cx+w*r*cos(a),y+.81*w*r*sin(a),z+h*t) for a in angulos(11)])
        partes.append(secoes(m,"Chama",aneis,cor))
    return [m.colocar(p) for p in partes]
