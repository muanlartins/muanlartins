from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _mascotes import plumagem

ADERECO = dict(
    nome="Plumagem arredondada",
    slot="chapeu",
    ponto="topo",
    cores=["#202738", "#f3efdd", "#719eaf"],
)


def modelar(m):
    return plumagem(m, 1.16, 0.06, "doce")
