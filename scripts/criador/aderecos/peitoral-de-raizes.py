from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo, oval

ADERECO = dict(nome="Peitoral de raízes", slot="peito", ponto="peito",
               cores=["#93613b", "#c18c51", "#779744"])


def modelar(m):
    partes = []
    for i in range(-3, 4):
        x = i*.077
        partes.append(tubo(m, "Raiz entrelaçada",
                           [(x*1.1,-.014,.10-abs(x)*.49), (x,-.067,-.08),
                            (x*.47+.045,-.073,-.24), (x*.8-.034,-.064,-.39),
                            (x*.55,-.016,-.51+abs(x)*.75)],
                           [.021,.062,.054,.05,.009], abs(i)%2, lados=7))
    for x,z in ((-.14,-.05), (.13,-.20)):
        partes.append(oval(m, "Broto", (x,-.114,z), (.044,.02,.027), 2, 10, 4))
    return [m.colocar(p) for p in partes]
