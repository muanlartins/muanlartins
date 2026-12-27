"""Um pino, uma haste fina e uma granada lapidada, em par."""
from pathlib import Path
from math import cos, sin
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes, tubo

ADERECO = dict(slot="brincos", nome="Brincos de gota", cores=["#d5af62", "#b13751"],
               ponto="orelhaE", par=True)


def modelar(m):
    pino = oval(m, "Pino", (.008, -.103, -.135), (.046,.050,.046))
    haste = tubo(m, "Elo", [(.008,-.103,-.14),(.018,-.109,-.207),(.028,-.110,-.247)],
                 [.014,.014,.019], guia=(0,1,0))
    perfil = [(-.502,.006),(-.468,.042),(-.386,.061),(-.317,.047),(-.234,.016)]
    gota = secoes(m, "Granada", [[(.028+r*cos(a),-.110+.78*r*sin(a),z) for a in angulos(10)]
                                  for z,r in perfil], 1, suave=False)
    return [m.colocar(o) for o in (pino, haste, gota)]
