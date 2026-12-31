from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes

ADERECO = dict(slot="cintura", ponto="cintura", nome="Fivela de cristal",
               cores=["#362053", "#9736ff", "#fffaff"])


def modelar(m):
    def placa(contorno, camadas, cor):
        return m.colocar(secoes(m, "Facetas", [[(x*r, y-.064, .23+z*r) for x,z in contorno]
                                                for y,r in camadas], cor, suave=False))
    base = [(.42,1),(-.42,1),(-1,.58),(-1,-.58),(-.42,-1),(.42,-1),(1,-.58),(1,.58)]
    losango = [(0,1.25),(-.85,0),(0,-1.25),(.85,0)]
    return [
        placa([(x*1.85,z) for x,z in base], [(.12,.125),(-.02,.13),(-.053,.112)], 0),
        placa([(x*1.5,z) for x,z in base], [(-.049,.112),(-.09,.091)], 1),
        placa(losango, [(-.071,.134),(-.112,.117)], 2),
        placa(losango, [(-.109,.061),(-.132,.047),(-.153,.003)], 1),
    ]
