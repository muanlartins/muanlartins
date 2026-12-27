from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _mascotes import capsula

ADERECO = dict(
    nome="Cápsula com aparelho",
    slot="chapeu",
    ponto="topo",
    cores=["#f3ce4c", "#46362c", "#adc3cf"],
)


def modelar(m):
    return capsula(m, 1.23, 0.14, "espigado", True)
