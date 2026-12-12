from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = dict(slot="face", ponto="maxilar", nome="Bigode fino caído", cores=["#322b29"])


def modelar(m):
    partes=[]
    for lado in (-1,1):
        pontos=[(.006,-1.033,.113),(.125,-1.010,.136),(.255,-.955,.111),(.365,-.882,.065),(.417,-.846,.02)]
        partes.append(tubo(m,"Bigode",[(lado*x,y,z) for x,y,z in pontos],[.021,.047,.048,.033,.009]))
    return [m.colocar(p) for p in partes]
