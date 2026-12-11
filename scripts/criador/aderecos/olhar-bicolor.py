from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _mascotes import iris

ADERECO = dict(
    nome="Olhar de duas cores",
    slot="face",
    ponto="topo",
    cores=["#926038", "#926038", "#282323"],
)


def modelar(m):
    return iris(m, False)
