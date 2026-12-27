"""Casco, olhos e quatro barbatanas. O maxilar é outra peça do criador."""
from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo, oval

ADERECO = dict(slot="chapeu", ponto="topo", cabelo="aperta", nome="Elmo de dragão celeste",
               ocupa=["oculos", "orelhas"], cores=["#208e64", "#151528", "#ffdb51"])


def modelar(m):
    def volume(nome, perfil, cor=0):
        return secoes(m, nome, [[(w*cos(a), y, z+h*sin(a)) for a in angulos(20)]
                                for y, z, w, h in perfil], cor)

    partes = [
        volume("Crânio", [(1.12, -.86, .23, .34), (.9, -.83, .7, .75), (.51, -.85, .98, .94),
                          (.06, -.84, 1.12, 1.02), (-.47, -.88, 1.098, .93), (-.87, -.94, .84, .707),
                          (-1.16, -1.01, .61, .41), (-1.42, -1.114, .52, .245),
                          (-1.64, -1.182, .33, .168), (-1.676, -1.217, .241, .092)]),
    ]
    for s in (-1, 1):
        # Wrap the tapered sockets round the bridge of the helmet.
        contorno = [(.155,-1.518,-1.052), (.35,-1.343,-.809), (.71,-1.048,-.678),
                    (.93,-.72,-.608), (.826,-.88,-.88), (.665,-1.14,-1.035),
                    (.432,-1.364,-1.083)]
        aneis = [[(s*(x+t),y-t,z) for x,y,z in contorno] for t in (-.165,.018)]
        partes.append(secoes(m, "Órbita", aneis if s>0 else aneis[::-1], 1, suave=False))
        for nome,x,y,z,rx,ry,rz,cor in [
            ("Íris",.519,-1.293,-.883,.134,.106,.129,2), ("Pupila",.52,-1.384,-.884,.053,.041,.082,1),
            ("Brilho",.558,-1.404,-.843,.028,.025,.027,2), ("Narina",.215,-1.571,-1.058,.044,.038,.028,1)]:
            partes.append(oval(m,nome,(s*x,y,z),(rx,ry,rz),cor,10,5))
        for nome, perf in [
            ("Chifre", [(.59, -.35, -.54, .42, .263), (.854, -.03, -.36, .315, .17),
                        (1.14, .34, -.067, .21, .09), (1.43, .79, .09, .162, .07),
                        (1.755, 1.28, .506, .009, .01)]),
            ("Barbatana", [(.74, -.45, -1.03, .288, .228), (.98, -.31, -1.175, .241, .136),
                           (1.38, .167, -1.593, .195, .075), (1.55, .48, -1.755, .019, .008)])]:
            aneis = [[(s*x, y+ry*cos(a), z+rz*sin(a)) for a in angulos(10)]
                     for x,y,z,ry,rz in perf]
            partes.append(secoes(m, nome, aneis if s>0 else aneis[::-1]))
        partes.append(tubo(m, "Listra lateral", [(s*x,y,z) for x,y,z in
                     [(.485,-.45,-.052), (.69,-.084,-.074), (.7,.44,-.127),
                      (.631,.808,-.328), (.405,1.039,-.549), (-.01,1.12,-.714)]],
                     [.04,.044,.047,.046,.045,.043], 2, lados=7, guia=(0,0,1)))
    anel = [(.45*cos(a), -.571+.318*sin(a), -.034+.165*sin(a)-.080*cos(a)**2-.033*min(0,sin(a))**2)
            for a in angulos(28)]
    partes.append(tubo(m, "Anel solar", anel, [.049]*len(anel), 2, lados=8, guia=(0,0,1), fechado=True))
    return [m.colocar(p) for p in partes]
