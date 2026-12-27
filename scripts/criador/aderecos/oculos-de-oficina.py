from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _mascotes import oculos

ADERECO = dict(
    nome="Óculos duplos de oficina",
    slot="oculos",
    ponto="topo",
    cores=["#afb8bd", "#303438", "#fff8e6"],
)


def modelar(m):
    return oculos(m, False)
