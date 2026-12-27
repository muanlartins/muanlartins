from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval

ADERECO = dict(nome="Fones de Melodia", slot="orelhas", ponto="orelhaE", par=True,
               cores=["#d85e89", "#403853", "#edbbdd"])


def modelar(m):
    partes = [oval(m, "Almofada", (.045,0,0), (.12,.26,.23), 1),
              oval(m, "Concha", (.13,0,0), (.095,.24,.21)),
              oval(m, "Botão", (.216,0,0), (.023,.110,.098), 2)]
    return [m.colocar(p) for p in partes]
