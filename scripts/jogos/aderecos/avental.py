import sys
from math import cos, pi, sin
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _modulo import secoes, tubo

# the bib and the skirt of an artist's apron over the clothes, tied at the back, with the day's paint on it
ADERECO = dict(slot="peito", ponto="peito", nome="Avental de pintor", cores=["#f3e7cf", "#8a5a3c", "#2f6bff"])
# height, half width, half depth, the middle's y (the torso's, as the kit's mascots measure it)
CORPO = [(-1.30, 0.50, 0.56, 0.24), (-1.06, 0.485, 0.53, 0.24), (-0.80, 0.465, 0.49, 0.24), (-0.53, 0.415, 0.455, 0.23), (-0.30, 0.385, 0.425, 0.22), (-0.06, 0.36, 0.37, 0.24), (0.14, 0.31, 0.315, 0.225)]
ABRE = [1.02, 1.06, 1.10, 1.14, 0.74, 0.70, 0.68]  # how far round each height the cloth goes


def modelar(m):
    n = 15
    ponto = lambda i, a, fora: ((CORPO[i][1] + fora) * sin(a), CORPO[i][3] - (CORPO[i][2] + fora) * cos(a), CORPO[i][0])
    aneis = []
    for i, ab in enumerate(ABRE):
        angs = [(k / (n - 1) * 2 - 1) * ab for k in range(n)]
        aneis.append([ponto(i, a, 0.045) for a in angs] + [ponto(i, a, 0.015) for a in reversed(angs)])
    partes = [secoes(m, "Avental", aneis)]
    # the tie round the waist, and its bow behind
    volta = lambda z, f: [((0.42 + f) * cos(a), 0.23 + (0.457 + f) * sin(a), z) for a in [2 * pi * i / 40 for i in range(40)]]
    partes.append(secoes(m, "Tira", [volta(-0.55, 0.02), volta(-0.55, 0.055), volta(-0.48, 0.055), volta(-0.48, 0.02)], 1, fechado=True))
    for s in (-1, 1):
        partes.append(tubo(m, "Laço", [(0, 0.74, -0.51), (s * 0.13, 0.79, -0.44), (s * 0.2, 0.77, -0.52), (s * 0.11, 0.77, -0.57), (0, 0.74, -0.51)], [0.028] * 5, 1, 6))
        partes.append(tubo(m, "Ponta", [(0, 0.75, -0.52), (s * 0.07, 0.79, -0.7), (s * 0.1, 0.78, -0.86)], [0.028, 0.03, 0.02], 1, 6))
        # the straps over the shoulders to the nape
        partes.append(tubo(m, "Alça", [(s * 0.19, -0.10, 0.10), (s * 0.2, -0.03, 0.27), (s * 0.19, 0.12, 0.385), (s * 0.15, 0.32, 0.37), (s * 0.05, 0.45, 0.28)], [0.032] * 5, 1, 7))
    bolso = [(x, 0) for x in (-0.6, -0.3, 0, 0.3, 0.6)]
    f = lambda i, a: ponto(i, a, 0.052)
    mist = lambda p, q, t: tuple(u + (v - u) * t for u, v in zip(p, q))
    alto = [mist(f(2, a), f(1, a), 0.15) for a, _ in bolso]
    baixo = [mist(f(1, a), f(0, a), 0.1) for a, _ in bolso]
    partes.append(tubo(m, "Bolso", [alto[0], baixo[0], *baixo[1:4], baixo[4], alto[4], *alto[3:0:-1]], [0.014] * 10, 1, 5, fechado=True))
    # the paint: thumbed splashes on the bib and the skirt
    for i, a, t, r in ((4, 0.35, 0.3, 0.055), (4, 0.5, 0.75, 0.032), (3, -0.75, 0.2, 0.05), (1, 0.95, 0.5, 0.07), (1, 1.08, 0.1, 0.03), (0, -0.6, 0.4, 0.06), (0, -0.85, 0.7, 0.035)):
        c = mist(ponto(i, a, 0.052), ponto(i + 1, a, 0.052), t)
        u = (cos(a), sin(a), 0)
        d = (sin(a) * 0.012, -cos(a) * 0.012, 0)
        disco = lambda k, q: [tuple(c[j] + d[j] * k + 1.25 * r * q * (1 + 0.15 * sin(b * 4 + i) + 0.11 * sin(b * 7) + 0.1 * sin(b * 2 + i * 2)) * (cos(b) * u[j] + sin(b) * (0, 0, 1)[j]) for j in range(3)) for b in [2 * pi * e / 20 for e in range(20)]]
        partes.append(secoes(m, "Tinta", [disco(-0.6, 1), disco(0.5, 1), disco(1, 0.6)], 2))
    return [m.colocar(o) for o in partes]
