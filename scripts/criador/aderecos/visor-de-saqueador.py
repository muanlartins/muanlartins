from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(nome="Visor de saqueador", slot="face", ponto="topo",
               cores=["#56585e","#b09d78","#ec4847"])


def modelar(m):
    partes = [oval(m,"Respirador",(0,-.92,-1.34),(.66,.23,.46),0,18,7)]
    for s in (-1,1):
        partes.append(oval(m,"Armação",(s*.49,-.91,-.94),(.38,.19,.30),0,16,7))
        partes.append(oval(m,"Aro de latão",(s*.46,-1.035,-.94),(.30,.13,.235),1,16,6))
        partes.append(oval(m,"Lente",(s*.45,-1.107,-.94),(.245,.094,.178),2,16,6))
        partes.append(tubo(m,"Conduto lateral",[(s*.77,-.65,-.92),(s*.74,-.83,-1.31),
                      (s*.49,-1.04,-1.62),(s*.27,-1.10,-1.64)], [.105,.13,.105,.055],1,8))
    for i in range(-2,3):
        x=i*.076
        partes.append(tubo(m,"Filtro",[(x,-1.147,-1.31),(x,-1.167,-1.46),
                      (x*.78,-1.115,-1.58)], [.019,.023,.012],1,7))
    return [m.colocar(p) for p in partes]
