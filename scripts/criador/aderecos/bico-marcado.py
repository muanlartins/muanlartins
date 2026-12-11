from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _mascotes import bico

ADERECO = dict(
    nome="Bico com cicatriz",
    slot="face",
    ponto="topo",
    cores=["#efa549", "#ce743b", "#6d4235"],
)


def modelar(m):
    return bico(m, 0.64, 0.80, 0.27, True)
