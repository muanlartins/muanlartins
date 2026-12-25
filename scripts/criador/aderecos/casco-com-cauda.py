from math import cos, sin, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo

ADERECO = dict(slot="costas", ponto="costas", nome="Casco com cauda em espiral",
               cores=["#a65332","#fff3d7","#74c7e6"])


def modelar(m):
    partes = []
    aneis = [[(.602*r*cos(a),y,-.451+.733*r*sin(a)) for a in angulos(24)]
             for y,r in [(.529,.115),(.502,.374),(.436,.635),(.31,.839),(.135,1),(-.118,.994),(-.221,.86)]]
    partes.append(secoes(m,"Casco",aneis))
    partes.append(tubo(m,"Borda",[(.609*cos(a),-.066,-.45+.749*sin(a)) for a in angulos(32)],
                       [.062]*32,1,8,fechado=True))
    hexagono = [(.274*cos(a+pi/2),.499,-.451+.343*sin(a+pi/2)) for a in angulos(6)]
    partes.append(tubo(m,"Placa central",hexagono,[.021]*6,1,6,fechado=True))
    for x,y,z in hexagono:
        partes.append(tubo(m,"Divisão",[(x*t,h,-.451+(z+.451)*t) for t,h in
                       [(1,y),(1.4,.44),(1.84,.315),(2.16,.134),(2.16,-.04)]],[.015]*5,1,6))
    curva = [(0,.15,-.916),(.19,.438,-1.041),(.359,.566,-1.105)]
    raios = [.128,.144,.158]
    for i in range(26):
        a = -1.88 + 7.09*i/25
        r = .486-.315*(i/25)**1.48
        curva.append((.536+.756*r*cos(a),.562-.208*(i/25),-.714+.845*r*sin(a)))
        raios.append(.14+.037*sin(pi*i/25) if i<24 else (.118 if i==24 else .07))
    partes.append(tubo(m,"Espiral",curva,raios,2,14))
    return [m.colocar(p) for p in partes]
