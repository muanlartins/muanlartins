"""Tronco jovem, com uma cavidade rasa no topo e placas que seguem o veio da madeira."""
from math import cos, sin, sqrt
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo, oval

ADERECO = dict(nome="Coroa de casca com brotos", slot="chapeu", ponto="topo",
               cores=["#b38356", "#d4a36c", "#78ad43"])


def modelar(m):
    partes = []
    aneis = []
    for z, rx, ry, relevo in [(-2.07,.38,.52,0),(-1.91,.73,.87,0),(-1.54,1.01,1.10,0),
                              (-1.03,1.13,1.16,0),(-.58,1.14,1.14,.03),(-.19,1.03,1.03,.06),
                              (.14,.85,.82,.17),(.06,.68,.65,.14),(-.13,.14,.15,0)]:
        aneis.append([(rx*cos(a),ry*sin(a),z+relevo*(sin(a*3+.7)+.65*cos(a*5))) for a in angulos(32)])
    partes.append(secoes(m,"Casca do tronco",aneis))
    for i,a in enumerate(angulos(16)):
        frente = max(0,-sin(a))
        topo = .14 + .17*(sin(a*3+.7)+.65*cos(a*5))
        pontos = [(r*cos(a+v),r*sin(a+v),h) for r,v,h in
                  [(1.07,.07,-1.34+.97*frente**3),(1.09,.015,-.66+.35*frente**3),
                   (1.025,-.025,-.20),(.86,.03,topo),(.82,.085,topo+[.09,.26,.13,.33][i%4])]]
        partes.append(tubo(m,"Crista de casca",pontos,[.013,.043,.073,.09,.014],int(i%3!=0),6))
        if i in (1,7,12):
            x,y,h=pontos[-1]
            partes.append(tubo(m,"Folha aberta",[(x,y,h-.03),(x+.067,y-.015,h+.055),
                               (x+.18,y-.025,h+.12)],[.014,.066,.005],2,6))
    # Grain bends across the forehead and the nape with the curvature of the trunk.
    for a in angulos(13):
        frontal = max(0, -sin(a))
        forcar = .80*frontal
        trilha = [(r*cos(a+v), r*sin(a+v), h) for r,v,h in
                  [(.88,.04,.07), (1.025,-.04,-.20), (1.106,-.11,-.46),
                   (1.141,-.06,-.75), (1.12,.025,-1.59+forcar)]]
        partes.append(tubo(m,"Veio longitudinal",trilha,[.012,.021,.031,.027,.009],1,lados=6))
    for lado in (-1,1):
        # Broad wood-grain ridges below the eyes turn back along the cheeks.
        for i in (0,1):
            xs=[lado*x for x in (.38+i*.09,.54+i*.10,.68+i*.11)]
            pontos=[(x,-1.105*sqrt(1-(x/1.08)**2),z) for x,z in zip(xs,(-1.73,-1.59,-1.50))]
            partes.append(tubo(m,"Veio da bochecha",pontos,[.009,.028,.009],1,7))
    return [m.colocar(p) for p in partes]
