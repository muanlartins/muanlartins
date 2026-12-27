from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes, tubo

ADERECO = dict(slot="mao", ponto="maoE", nome="Marreta de circo", pegada="punho",
               cores=["#282030","#d8263b","#f9dc9c"])


def modelar(m):
    cabo = tubo(m,"Cabo",[(0,0,-.362),(0,0,-.301),(0,0,.242),(.18,0,.636)],[.051,.035,.035,.043],0,14)
    partes = [cabo,tubo(m,"Ponteira",[(0,0,-.38),(0,0,-.31)],[.057,.053],1,14)]
    for x,r,w,cor in [(0,.236,.36,1),(-.277,.259,.061,0),(.277,.259,.061,0),
                       (-.373,.22,.033,2),(.373,.22,.033,2)]:
        partes.append(tubo(m,"Tambor",[(.18+x+d,0,.657) for d in (-w,w)],[r,r],cor,24))
    for x in (-.142,0,.142):
        for lado in (-1,1):
            partes.append(secoes(m,"Losango",[[(.18+x+dx,y*lado,.657+dz)
                    for dx,dz in [(0,-.124),(.071,0),(0,.124),(-.071,0)]]
                    for y in (.168,.237)],0,False))
    return [m.colocar(p) for p in partes]
