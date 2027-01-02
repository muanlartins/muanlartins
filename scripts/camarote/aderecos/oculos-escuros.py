import sys
from math import cos, pi, sin
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _modulo import quina, secoes, tubo

# The guard's shades: dark lenses that hide the eyes in a heavy frame, straight at the brow, a streak of light on each.
ADERECO = dict(slot="oculos", ponto="rosto", nome="Óculos escuros", cores=["#15171f", "#161c2e", "#8fa6d8"])
N = 38


def modelar(m):
    curva = lambda x: -1.02 + .119 * x * x

    def borda(lado, k, frente=0.0):
        """The lens's outline at k of its size: wider at the brow than at the cheek."""
        pts = []
        for i in range(N):
            a = 2 * pi * i / N
            z = quina(sin(a))
            x = lado * (1.64 + k * (1.33 + .13 * z) * quina(cos(a)))
            pts.append((x, curva(x) - frente, .02 + k * 1.02 * z))
        return pts

    partes = []
    for s in (-1, 1):
        partes.append(tubo(m, "Aro", borda(s, 1), [.135] * N, fechado=True))
        partes.append(secoes(m, "Lente", [borda(s, k, .14 * (1 - k * k)) for k in (1, .75, .4, .04)], 1))
        # the light: a slanted band and a thinner one beside it, just over the glass
        for x0, w in ((-.52, .2), (-.08, .075)):
            faixa = []
            for i in range(7):
                z = -.42 + .98 * i / 6
                x = s * 1.64 + x0 + .5 * (z + .1)
                y = curva(x) - .2
                faixa.append([(x - w, y, z), (x + w, y, z), (x + w, y + .03, z), (x - w, y + .03, z)])
            partes.append(secoes(m, "Brilho", faixa, 2, False))
        haste = [(3.02, curva(3.02), .5), (3.2, .21, .52), (3.52, 1.07, .55), (3.72, 2.1, .65), (3.9, 3.1, .8), (4.04, 3.83, .94), (4.1, 4.31, .56), (4.05, 4.55, -.08)]
        partes.append(tubo(m, "Haste", [(s * x, y, z) for x, y, z in haste], [.16, .16, .14, .12, .11, .11, .11, .1], guia=(0, 0, 1)))
    partes.append(tubo(m, "Ponte", [(x, curva(x), .5 - .9 * x * x) for x in (-.36, -.22, -.1, 0, .1, .22, .36)], [.13] * 7))
    return [m.colocar(p) for p in partes]
