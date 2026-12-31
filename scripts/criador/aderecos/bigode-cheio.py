from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="face", ponto="maxilar", nome="Bigode cheio", cores=["#2c1c20"])


def modelar(m):
    # Taper at the corners while hugging the curve of the upper lip.
    perfil = [(0, -1.032, .132, .051), (.06, -1.03, .15, .071),
              (.135, -1.011, .14, .075), (.24, -.967, .126, .063),
              (.32, -.913, .114, .042), (.355, -.88, .083, .009)]
    secoes_x = [(-x, y, z, r) for x, y, z, r in perfil[:0:-1]] + perfil
    aneis = [[(x, y+r*.69*cos(a), z+r*sin(a)) for a in angulos(12)]
             for x, y, z, r in secoes_x]
    return [m.colocar(secoes(m, "Bigode", aneis))]
