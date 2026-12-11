from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = dict(slot="mao", nome="Faíscas", cores=['#63baff', '#e9faff'], ponto="maoE", pegada="aberta")


def modelar(m):
    partes = []
    for s in [-1,1]:
        arco=[(.05,s*.09,-.22),(.21,s*.18,-.04),(.16,s*.23,-.01),(.30,s*.12,.19),(.24,s*.06,.16),(.32,0,.38)]
        partes.append(tubo(m,"Faísca",arco,[.008,.025,.017,.024,.016,.004],int(s>0),lados=5))
    return [m.colocar(p) for p in partes]
