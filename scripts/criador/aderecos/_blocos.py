"""Rounded boxes and shells for the creator's headgear. Dimensions are half-extents."""
from math import copysign, cos, sin

from _formas import angulos, secoes


def curva(a, n):
    return copysign(abs(a) ** (2 / n), a)


def bloco(m, nome, centro, tamanho, cor, canto=.12, lados=20, expoente=5):
    x, y, z = centro
    rx, ry, rz = tamanho
    perfil = [(-1, 1-canto), (-1+.32*canto, 1-.28*canto), (-1+canto, 1),
              (1-canto, 1), (1-.32*canto, 1-.28*canto), (1, 1-canto)]
    return secoes(m, nome, [[(x+rx*r*curva(cos(a), expoente), y+ry*r*curva(sin(a), expoente), z+rz*h)
                             for a in angulos(lados)] for h, r in perfil], cor)
