from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _repteis import capuz

ADERECO = dict(slot="chapeu", nome="Capuz de tartaruga", ponto="topo", cabelo="aperta",
               ocupa=["oculos","orelhas"], cores=["#76c9e4","#482533","#fffefa"])


def modelar(m):
    return capuz(m, [(-1.881,.257,.41,.01),(-1.784,.70,.788,-.03),
                     (-1.58,1.034,1.072,-.057),(-1.343,1.202,1.241,-.082),
                     (-1.14,1.219,1.302,-.105),(-.928,1.202,1.17,0),
                     (-.54,1.168,1.095,0),(-.24,1.064,1.01,.03),
                     (.029,.845,.81,.04),(.203,.596,.596,.04),(.302,.204,.2,.04)],
                 (.688,-.738,.239,.38,-.016,.255),
                 [(0,-1.333),(.12,-1.273),(.235,-1.286),(.5,-1.314),(.706,-1.289),(.908,-1.192)])
