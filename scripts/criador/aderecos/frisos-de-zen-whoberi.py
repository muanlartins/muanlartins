from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = dict(nome="Frisos prateados de Zen-Whoberi", slot="face", ponto="topo",
               cores=["#d3d6bd"])


def modelar(m):
    partes = []
    for s in (-1, 1):
        for linha in (0, 1):
            h = linha*.063
            pontos = [(s*.29,-.95,-.77+h), (s*.48,-.91,-.66+h),
                      (s*.65,-.80,-.68+h), (s*.79,-.65,-.76+h)]
            partes.append(tubo(m,"Friso da têmpora",pontos,[.009,.019,.018,.006],lados=6))
    return [m.colocar(p) for p in partes]
