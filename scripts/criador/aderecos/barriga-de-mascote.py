from math import sin,cos
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes
from _mascotes import perfil

ADERECO = dict(slot="peito", nome="Barriga de mascote", ponto="peito", cores=["#f89548","#ffe4ab"])


def modelar(m):
    # Rounded belly with the contrasting front following its surface and clear of the shoulders.
    secoes_z = [(-1.09,.22,.291,.217),(-1.01,.354,.385,.235),(-.87,.421,.438,.243),
                (-.69,.428,.439,.229),(-.51,.392,.398,.213),(-.27,.341,.339,.20),
                (-.053,.318,.326,.211),(.17,.297,.276,.218),(.294,.204,.233,.206)]
    corpo = perfil(m,"Tronco",secoes_z)
    faixas = []
    for (z,rx,ry,y), arco in zip(secoes_z,[.17,.858,1.047,1.098,1.035,.882,.693,.382,.035]):
        # The return edge is inside the body.
        frente = [arco*i/9 for i in range(-9,10)]
        faixas.append([((rx+.011)*sin(a), y-(ry+.014)*cos(a), z) for a in frente]+[(0,y,z)])
    painel = secoes(m,"Barriga",faixas,1)
    return [m.colocar(corpo),m.colocar(painel)]
