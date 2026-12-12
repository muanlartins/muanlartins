from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes

ADERECO = dict(slot="cintura", ponto="cintura", nome="Tabardo da família real",
               cores=["#583a95", "#e6b74f", "#d25772"])


def modelar(m):
    # The embroidered panel follows the widening skirt from the waist to the hem.
    def placa(nome, pontos, avanco, cor):
        return secoes(m, nome, [[(x,-max(.106, .066-.252*z)-avanco-d,z) for x,z in pontos]
                                for d in (0,.012)], cor, suave=False)

    borda = [(-.256,.086),(.256,.086),(.235,-.56),(0,-.735),(-.235,-.56)]
    partes = [placa("Debrum",borda,0,1),
              placa("Painel",[(x*.90,(z+.32)*.94-.32) for x,z in borda],.014,0)]
    for x,z in [(0,-.09),(-.056,-.187),(.056,-.187)]:
        partes.append(placa("Triforce",[(x,z+.065),(x+.054,z-.030),(x-.054,z-.030)],.035,1))
    for s in (-1,1):
        partes.append(placa("Asa",[(0,-.43),(s*.17,-.31),(s*.12,-.46),(s*.05,-.48),(0,-.58)],.032,2))
    return [m.colocar(p) for p in partes]
