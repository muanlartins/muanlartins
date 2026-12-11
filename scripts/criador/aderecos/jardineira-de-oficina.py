from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _mascotes import torso

ADERECO = dict(
    nome="Jardineira de oficina",
    slot="peito",
    ponto="peito",
    cores=["#f3ce4c", "#507598", "#303745"],
)


def modelar(m):
    return torso(m, True)
