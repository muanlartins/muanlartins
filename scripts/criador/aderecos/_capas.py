from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, secoes, tubo


def capa(m, modelo):
    """Three cuts of a pleated capelet, measured from the neck pivot."""
    unico = modelo == "ombro"
    gala = modelo == "gala"
    perfil = [(.50,.62,.29),(.60,.68,.22),(.73,.75,.145),(1.26,.94,.115),
              (1.62,1.11,-.105),(1.86,1.25,-.54),(1.99,1.36,-1.02),
              (2.02,1.38,-1.11),(2.025,1.39,-1.14)]
    aneis = []
    n = 48
    for j, (rx, ry, z) in enumerate(perfil):
        abertura = .06+.038*max(0,j-2)
        if unico:
            inicio, fim = pi+.11, 2*pi-.12
        else:
            inicio, fim = abertura, 2*pi-abertura
        volta = []
        for k in range(n+1):
            a = inicio+(fim-inicio)*k/n
            pregas = 1 + .035*cos(9*a)*max(0,-z)
            frente = max(0,cos(a))
            queda = .09*frente + max(0,-z)*(.27*frente+.09*cos(5*a))
            if unico:
                queda += max(0,-z)*(.25+.094*cos(23*a))
            if gala:
                queda += max(0,-z)*(.12+.24*sin(a))
            volta.append((rx*sin(a)*pregas,-ry*cos(a)*(1+.24*frente)*pregas,z-queda))
        aneis.append(volta + [(x*.975,y*.975,h-.024) for x,y,h in reversed(volta)])
    pano = secoes(m, "Pregas", aneis)
    for i in (1,2):
        pano.data.materials.append(m.material(i))
    for f in pano.data.polygons:
        j,k = divmod(f.index,2*(n+1))
        k = min(k,2*n-k)
        if not unico and (j==6 or k in (-1,0,n-1,n)):
            f.material_index = 1
        elif gala and (k < 24 or j <= 1):
            f.material_index = 2
    partes = [pano]
    if unico:
        partes.append(tubo(m, "Cordão",[(0,-.81,.01),(.46,-.89,-.08),(.79,-.48,-.08),
                                          (.81,.11,-.033),(.5,.46,-.04),(0,.55,-.014)], [.049]*6))
    for s in ([-1] if unico else [-1,1]):
        partes.append(oval(m,"Fecho",(s*.37,-1.29,-.25),(.182,.121,.18),1,12,6))
        partes.append(oval(m,"Pedra",(s*.37,-1.36,-.25),(.096,.07,.098),2,10,5))
    if not unico:
        partes.append(tubo(m,"Corrente",[(-.37,-1.29,-.25),(0,-1.49,-.41),(.37,-1.29,-.25)],[.045]*3,1))
    return [m.colocar(p) for p in partes]
