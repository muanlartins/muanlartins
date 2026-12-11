from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _mascotes import bico

ADERECO = dict(
    nome="Bico largo e achatado",
    slot="face",
    ponto="topo",
    cores=["#efa549", "#ce743b", "#6d4235"],
)


def modelar(m):
    return bico(m, 0.65, 0.83, 0.22)
