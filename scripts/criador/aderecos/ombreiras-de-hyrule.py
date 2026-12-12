from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="ombro", ponto="golaE", par=True, nome="Ombreiras reais",
               cores=["#e3b95d", "#946b38"])


def modelar(m):
    def calota(nome, camadas, cor):
        return secoes(m, nome, [
            [(.17+r*cos(a), .02+.85*r*sin(a), z-.14*r*cos(a)) for a in angulos(24)]
            for z,r in camadas], cor)
    partes = [calota("Orla", [(-.22,.61),(-.18,.64),(-.13,.64)], 1),
              calota("Ombreira", [(-.135,.65),(-.08,.66),(.09,.45),(.16,.14)], 0)]
    return [m.colocar(p) for p in partes]
