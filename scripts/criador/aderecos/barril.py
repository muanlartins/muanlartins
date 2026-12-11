from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo

ADERECO = dict(slot="mao", nome="Barril de carvalho", cores=['#9d532d', '#515464', '#d39a54'], ponto="maoE", pegada="punho")


def modelar(m):
    # The handle crosses the grip. The staves sit beyond the knuckles.
    cx = 0.54
    def aduela(nome, niveis, cor):
        return secoes(m, nome, [[(cx + r*cos(a), r*sin(a), z) for a in angulos(16)]
                                 for z, r in niveis], cor, suave=False)
    partes = [aduela("Aduelas", [(-.48,.31),(-.43,.35),(-.21,.39),(0,.41),(.21,.39),(.43,.35),(.48,.31)], 0)]
    for z, raio in [(-.38,.366),(-.16,.407),(.16,.407),(.38,.366)]:
        partes.append(aduela("Aro", [(z-.033,raio),(z+.033,raio)],1))
    partes.extend([aduela("Tampa",[(.482,.296),(.49,.287)],2),
                   tubo(m,"Alça",[(.22,0,-.20),(.045,0,-.20),(0,0,-.13),(0,0,.13),(.045,0,.20),(.22,0,.20)],
                        [.046]*6,1)])
    return [m.colocar(p) for p in partes]
