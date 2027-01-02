"""Perfil da estrela-do-mar, em coordenadas do topo. O sorriso acompanha a mesma casca."""
from math import sqrt

# Altura, largura, profundidade e desvio da ponta para o lado.
PERFIL = [
    (-1.99, .22, .36, 0),
    (-1.91, .62, .77, 0),
    (-1.72, .91, .98, 0),
    (-1.49, 1.06, 1.085, 0),
    (-1.23, 1.10, 1.115, 0),
    (-.96, 1.085, 1.09, 0),
    (-.67, 1.02, 1.04, 0),
    (-.38, .94, .97, 0),
    (-.09, .78, .82, -.02),
    (.21, .57, .61, -.08),
    (.51, .41, .45, -.19),
    (.79, .27, .31, -.33),
    (.97, .155, .19, -.43),
    (1.03, .065, .09, -.485),
]


def frente(x, z, relevo=0):
    for a, b in zip(PERFIL, PERFIL[1:]):
        if a[0] <= z <= b[0]:
            t = (z - a[0]) / (b[0] - a[0])
            r, d, dx = (v + (w-v)*t for v, w in zip(a[1:], b[1:]))
            return (x, -d * sqrt(1 - ((x-dx)/r)**2) - relevo, z)
    raise ValueError((x, z))
