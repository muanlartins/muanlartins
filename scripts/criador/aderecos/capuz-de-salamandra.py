from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _repteis import capuz

ADERECO = dict(slot="chapeu", nome="Capuz de salamandra", ponto="topo", cabelo="aperta",
               ocupa=["oculos","orelhas"], cores=["#fa9447","#193958","#fffef1"])


def modelar(m):
    return capuz(m, [(-1.863,.26,.44,-.09),(-1.762,.64,.814,-.12),
                     (-1.529,1.08,1.136,-.13),(-1.279,1.176,1.274,-.159),
                     (-1.06,1.145,1.17,-.061),(-.74,1.102,1.067,0),(-.38,1.038,1.01,0),
                     (-.076,.888,.895,0),(.17,.621,.627,.02),(.276,.245,.26,.036)],
                 (.666,-.788,.22,.413,.02,.17),
                 [(0,-1.416),(.16,-1.391),(.39,-1.362),(.52,-1.315),(.73,-1.239),(.8,-1.17)],
                 presas=True)
