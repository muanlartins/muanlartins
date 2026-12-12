from math import cos, sin
from _formas import angulos, secoes


def copa(m, perfil, cor_da_face=None):
    lados = 32
    aneis = [[(r*cos(a), 1.04*r*sin(a), z) for a in angulos(lados)] for z,r in perfil]
    ob = secoes(m, "Copa", aneis)
    if cor_da_face:
        for i in (1,2):
            ob.data.materials.append(m.material(i))
        for f in ob.data.polygons:
            if f.index < lados*(len(perfil)-1):
                faixa, coluna = divmod(f.index, lados)
                f.material_index = cor_da_face(faixa, coluna)
    return ob


def viseira(m, cor):
    # The crescent meets the cap along its curved front edge.
    from math import pi
    fatias = []
    for j in range(17):
        a = (j-8)*pi/22
        x, y = sin(a), -cos(a)
        ponta = .36*cos(a)**2
        fatias.append([(x,.95*y,-.42),(x,y-ponta,-.48),(x,y-ponta,-.44),(x,.95*y,-.37)])
    return secoes(m, "Pala", fatias, cor)
