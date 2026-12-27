from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _mascotes import torso

ADERECO = dict(
    nome="Peito de ave redonda",
    slot="peito",
    ponto="peito",
    cores=["#202738", "#f3efdd"],
)


def modelar(m):
    return torso(m, False, 1.06, 0.95)
