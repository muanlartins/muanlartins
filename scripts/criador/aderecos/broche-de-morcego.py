from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, secoes

ADERECO = dict(slot="peito", ponto="peito", nome="Emblema de morcego",
               cores=["#191825","#ffce47"])


def modelar(m):
    fundo = oval(m,"Medalhão",(0,.007,-.067),(.265,.044,.146),0,32,7)
    ouro = oval(m,"Esmalte",(0,-.014,-.067),(.247,.032,.13),1,28,6)
    lado = [(0,.044),(.016,.041),(.034,.065),(.036,.012),(.07,.004),(.1,.031),(.088,.075),
            (.155,.056),(.205,.029),(.232,-.012),(.206,-.056),(.168,-.086),
            (.166,-.053),(.137,-.034),(.105,-.04),(.089,-.079),(.067,-.06),(.04,-.067),(0,-.122)]
    pontos = lado + [(-x,z) for x,z in lado[-2:0:-1]]
    morcego = secoes(m,"Morcego",[[(x,y,z-.051) for x,z in pontos] for y in (.006,-.055)],0,False)
    return [m.colocar(o) for o in (fundo,ouro,morcego)]
