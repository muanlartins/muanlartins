from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _carros import miniatura

ADERECO = dict(nome="Octane em miniatura", slot="chapeu", ponto="topo", cabelo="aperta",
               cores=["#2383ff", "#1c2540", "#fff0b2"])


def modelar(m):
    return miniatura(m, "octane")
