from math import cos, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes

ADERECO = dict(slot="costas", ponto="costas", nome="Capa com forro contrastante",
               cores=["#222e54","#f1daab","#bc9347"])


def modelar(m):
    # The pleats and the lining share the hem all the way to the neck.
    aneis = []
    n = 32
    for z, largura, prof in [(.29,.26,.006),(.17,.42,.074),(0,.508,.12),
                              (-.62,.65,.24),(-1.36,.778,.44),(-1.54,.82,.49),(-1.58,.83,.5)]:
        volta = []
        for i in range(n+1):
            x = 2*i/n-1
            y = prof + .038*cos(6*pi*x) - (.18 if z>.1 else .33)*x*x
            volta.append((largura*x,y,z+.04*x*x-.022*cos(6*pi*x)))
        aneis.append(volta+[(x,y+.033,h) for x,y,h in reversed(volta)])
    capa = secoes(m,"Forro",aneis)
    for i in (1,2):
        capa.data.materials.append(m.material(i))
    for face in capa.data.polygons:
        j,k = divmod(face.index,2*(n+1))
        face.material_index = 2 if j>=5 or k in (0,n,n*2+1) else int(k<n)
    return [m.colocar(capa)]
