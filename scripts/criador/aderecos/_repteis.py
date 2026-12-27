"""Capuzes com perfis próprios. Os traços acompanham a curvatura da testa e do focinho."""
from math import cos, sin, sqrt
from _formas import angulos, tubo, secoes
from _mascotes import perfil


def capuz(m, niveis, olho, sorriso, *, orelhas=False, presas=False):
    partes = [perfil(m, "Capuz", niveis, lados=32)]

    def frente(x, z, folga=.012):
        for a, b in zip(niveis, niveis[1:]):
            if a[0] <= z <= b[0]:
                t = (z-a[0])/(b[0]-a[0])
                rx, ry, y = [u*(1-t)+v*t for u,v in zip(a[1:], b[1:])]
                return x, y-ry*sqrt(max(.01,1-(x/rx)**2))-folga, z
        raise ValueError(z)

    def mancha(nome, x, z, rx, rz, cor, altura, inclina=0, base=0):
        aneis = []
        for escala, relevo in ((1,0),(.87,.005),(.45,.013),(.09,.016)):
            anel = []
            for a in angulos(18):
                dx = rx*cos(a)*escala
                dz = rz*sin(a)*escala
                anel.append(frente(x+dx, z+max(dz,-rz*(1-base)*escala)+inclina*dx, altura+relevo))
            aneis.append(anel)
        partes.append(secoes(m,nome,aneis,cor))

    cx, cz, w, h, inclinacao, corte = olho
    for s in (-1,1):
        if orelhas:
            # Rounded triangular ears with the lower edge embedded in the crown.
            aneis = [[(s*x+r*cos(a), y+ry*sin(a), z) for a in angulos(12)]
                     for x,y,z,r,ry in [(.85,.02,-.80,.49,.41),(.93,.025,-.39,.39,.31),
                                        (1.08,.074,-.042,.245,.213),(1.201,.12,.18,.089,.071),
                                        (1.21,.124,.21,.028,.024)]]
            partes.append(secoes(m,"Orelha",aneis))
        mancha("Contorno",s*cx,cz,w,h,1,.012,s*inclinacao,corte)
        mancha("Esclera",s*cx,cz,w*.89,h*.91,2,.034,s*inclinacao,corte)
        mancha("Íris",s*(cx-.031),cz+.002,w*.705,h*.917,1,.057,s*inclinacao,corte)
        mancha("Luz",s*(cx-.068),cz+h*.38,w*.218,h*.32,2,.078)
        mancha("Reflexo",s*(cx+.042),cz-h*.467,w*.105,h*.082,2,.078)
        x0,z0 = sorriso[0]
        partes.append(tubo(m,"Narina",[frente(s*.114,z0+.106),frente(s*.131,z0+.148)],[.011,.019],1,6))
        if presas:
            x,y,z = frente(s*.391,z0+.032,.036)
            partes.append(tubo(m,"Canino",[(x,y,z),(x*.96,y+.018,z-.115)],[.053,.005],2,8))

    pontos = [frente(-x,z,.018) for x,z in sorriso[:0:-1]] + [frente(x,z,.018) for x,z in sorriso]
    partes.append(tubo(m,"Sorriso",pontos,[.009]+[.02]*(len(pontos)-2)+[.009],1,7))
    return [m.colocar(p) for p in partes]
