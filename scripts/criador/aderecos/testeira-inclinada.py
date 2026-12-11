from importlib import import_module
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
testeira = import_module("testeira-de-folha")
ADERECO = dict(testeira.ADERECO, nome="Testeira inclinada")


def modelar(m):
    return testeira.modelar(m, inclinacao=0.33)
