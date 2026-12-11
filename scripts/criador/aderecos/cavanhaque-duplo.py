from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(slot="face", nome="Bigode e cavanhaque duplo", cores=["#34251f", "#af824a"], ponto="maxilar")


def modelar(m):
    partes = [oval(m, "Queixo", (0,-.854,-.146), (.147,.063,.089))]
    for s in (-1, 1):
        def linha(nome, pts, raios):
            partes.append(tubo(m, nome, [(s*x,y,z) for x,y,z in pts], raios))
        linha("Bigode", [(.010,-1.033,.110),(.13,-.988,.115),(.28,-.908,.095),(.43,-.814,.025)],
              [.021,.039,.040,.014])
        linha("Cavanhaque", [(.018,-.889,-.135),(.078,-.85,-.19),(.112,-.79,-.32),
                             (.115,-.70,-.43),(.15,-.68,-.56)], [.065,.077,.064,.048,.016])
        partes.append(oval(m, "Conta", (s*.125,-.705,-.415), (.060,.062,.034), 1, lados=12, faixas=5))
    return [m.colocar(p) for p in partes]
