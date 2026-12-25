"""Capuzes abertos. A borda se dobra para dentro sob as têmporas e na nuca."""
from math import cos, sin
from _formas import angulos, secoes


def capuz(m, testa, duas_cores=False):
    # t follows a meridian from the cut edge to the crown.
    aneis = []
    for t,r in [(0,.82),(0,1.018),(.052,1.081),(.24,1.128),(.43,1.108),
                (.61,1.033),(.765,.928),(.89,.752),(.964,.484),(1,.074)]:
        anel = []
        for a in angulos(48):
            frente = max(0, -sin(a))
            h = testa(abs(cos(a)))
            limite = -1.642 + frente**2 * (h+1.642)
            z = limite*(1-t)**2 - 1.46*t*(1-t) + .135*t
            raio = r - .216*max(0,1-t*4)*(1-frente**3) + frente**2 * min(.09, max(0,-h-.55)*.15)*(1-t) - .18*frente**2*t*(1-t)
            anel.append((raio*cos(a), 1.034*raio*sin(a), z))
        aneis.append(anel)
    malha = secoes(m,"Capuz",aneis)
    if duas_cores:
        malha.data.materials.append(m.material(1))
        for f in malha.data.polygons:
            f.material_index = int(f.center.x < 0)
    return malha
