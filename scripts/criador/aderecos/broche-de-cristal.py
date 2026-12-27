from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval

ADERECO = dict(nome="Broche de cristal", slot="peito", ponto="peito", cores=["#d9e5f4", "#91eb43"])


def modelar(m):
    aro = oval(m, "Engaste", (0,-.026,.045), (.094,.035,.126))
    cristal = oval(m, "Gota", (0,-.057,.051), (.066,.028,.093), 1)
    return [m.colocar(p) for p in (aro, cristal)]
