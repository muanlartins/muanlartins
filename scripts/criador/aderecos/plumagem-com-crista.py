from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _mascotes import plumagem

ADERECO = dict(
    nome="Plumagem com crista",
    slot="chapeu",
    ponto="topo",
    cores=["#202738", "#f3efdd", "#719eaf"],
)


def modelar(m):
    return plumagem(m, 1.14, 0.18, "torto", True)
