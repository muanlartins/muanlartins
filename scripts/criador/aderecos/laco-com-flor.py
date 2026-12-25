from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes

ADERECO = dict(slot="peito", ponto="peito", nome="Laço com flor de lapela",
               cores=["#279075","#ffe66b","#efad3b"])


def modelar(m):
    partes = [oval(m,"Nó",(0,-.018,.044),(.042,.037,.04),0,12,5)]
    for s in (-1,1):
        partes.append(secoes(m,"Laço",[[(s*x,-.005+r*.54*cos(a),.044+r*sin(a)) for a in angulos(10)]
                                       for x,r in [(.016,.021),(.095,.06),(.133,.055),(.146,.013)]]))
    for a in angulos(8):
        partes.append(oval(m,"Pétala",(-.185+.043*cos(a),-.006,-.062+.043*sin(a)),(.029,.025,.03),1,9,4))
    partes.append(oval(m,"Miolo",(-.185,-.026,-.062),(.035,.026,.035),2,10,5))
    return [m.colocar(p) for p in partes]
