import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _modulo import secoes, torno, tubo

# The opera glasses, at the eyes: two pearl barrels in gold rings, dark blue glass, a bridge with the focus wheel. They
# start ahead of whatever glasses its owner wears. personagem.js's `binoculo` poses lower them to the chest and put
# both hands on the barrels.
ADERECO = dict(slot="mao", ponto="rosto", nome="Binóculo de ópera", cores=["#f0b83c", "#123a9c", "#f7f1e4"])
X = 1.5


def modelar(m):
    partes = []
    for s in (-1, 1):
        x = s * X
        partes += [
            # the eyepiece's cup, wide enough to hide the eye from the side; the barrel opening outwards, the front ring
            torno(m, "Ocular", x, [(1.3, -.42), (1.34, -.6), (1.0, -1.14), (1.04, -1.46), (.84, -1.52)], 0),
            torno(m, "Corpo", x, [(.84, -1.5), (.86, -1.9), (.96, -2.3), (1.12, -2.72)], 2),
            torno(m, "Cinta", x, [(.9, -2.02), (1.0, -2.11), (.93, -2.22)], 0),
            torno(m, "Objetiva", x, [(1.1, -2.66), (1.3, -2.7), (1.37, -2.82), (1.37, -3.02), (1.3, -3.12), (1.14, -3.12), (1.08, -2.98)], 0),
            torno(m, "Vidro", x, [(1.1, -2.9), (1.08, -2.99), (.8, -3.05), (.4, -3.09), (.03, -3.1)], 1),
        ]
        for a, w, z0, z1 in ((-.5, .17, -.3, .62), (-.12, .07, -.2, .74)):
            faixa = []
            for i in range(6):
                z = z0 + (z1 - z0) * i / 5
                xx = x + a + .45 * z
                faixa.append([(xx - w, -3.13, z), (xx + w, -3.13, z), (xx + w, -3.08, z), (xx - w, -3.08, z)])
            partes.append(secoes(m, "Brilho", faixa, 2, False))
    for y, z in ((-1.75, .2), (-2.5, .2)):
        partes.append(tubo(m, "Ponte", [(-.8, y, z - .1), (-.35, y, z), (.35, y, z), (.8, y, z - .1)], [.15] * 4, 0, guia=(0, 0, 1)))
    partes.append(torno(m, "Foco", 0, [(.16, -1.6), (.34, -1.62), (.36, -1.9), (.2, -1.95), (.16, -2.3), (.36, -2.34), (.36, -2.62), (.16, -2.66)], 0, 16))
    return [m.colocar(p) for p in partes]
