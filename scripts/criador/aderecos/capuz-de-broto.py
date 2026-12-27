from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _repteis import capuz

ADERECO = dict(slot="chapeu", nome="Capuz de broto", ponto="topo", cabelo="aperta",
               ocupa=["oculos","orelhas"], cores=["#7dd4b8","#8c2145","#fffdf4"])


def modelar(m):
    return capuz(m, [(-1.86,.28,.36,0),(-1.79,.76,.85,-.074),(-1.57,1.19,1.14,-.105),
                     (-1.34,1.346,1.249,-.106),(-1.14,1.365,1.265,-.083),
                     (-.87,1.318,1.197,-.03),(-.48,1.215,1.085,0),
                     (-.18,1.065,.897,0),(.02,.74,.629,0),(.114,.264,.256,0)],
                 (.766,-.838,.294,.421,.225,.442),
                 [(0,-1.362),(.19,-1.359),(.39,-1.34),(.63,-1.277),(.86,-1.209),(1.04,-1.117)],
                 orelhas=True,presas=True)
