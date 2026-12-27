from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes

ADERECO = dict(slot="pescoco", nome="Lenço no pescoço", cores=["#e03131"], ponto="pescoco")


def modelar(m):
    # A volta repousa sobre os ombros e desce em V para o nó na garganta.
    aneis = []
    for largura, frente, costas, z in [(.83, 1.13, .63, -.18), (.85, 1.15, .64, -.14),
                                      (.80, 1.06, .61, -.050), (.65, .86, .55, .040),
                                      (.57, .71, .49, .085)]:
        anel = []
        for a in angulos(40):
            f = cos(a)
            anel.append((largura * sin(a), -f * (frente if f > 0 else costas),
                         z - .26 * max(f, 0) ** 3))
        aneis.append(anel)
    partes = [secoes(m, "Volta do lenço", aneis),
              oval(m, "Nó", (.015, -1.08, -.35), (.205, .16, .17))]
    for s, tamanho in [(-1, .87), (1, 1.06)]:
        aneis = []
        for t, w in [(1, .016), (.79, .13), (.45, .14), (0, .076)]:
            x, y, z = .015 + s * (.035 + .28 * t), -1.10 - .37 * t + .11 * t * t, -.39 - .55 * tamanho * t
            aneis.append([(x + w * cos(a), y + .044 * sin(a), z + s * .28 * w * cos(a))
                          for a in angulos(10)])
        partes.append(secoes(m, "Ponta", aneis))
    return [m.colocar(p) for p in partes]
