from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _carros import miniatura

ADERECO = dict(nome="Fennec em miniatura", slot="chapeu", ponto="topo", cabelo="aperta",
               cores=["#ff7926", "#1c2540", "#e2efff"])


def modelar(m):
    return miniatura(m, "fennec")
