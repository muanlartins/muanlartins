"""A book secured on the hip, leaving the palms free even while cheering."""
from math import cos, sin
from pathlib import Path
import sys

from mathutils import Matrix

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes

ADERECO = dict(slot="cintura", ponto="cintura", nome="Grimório de cinto",
               cores=["#673924", "#f6e7be", "#e2af58"])


def modelar(m):
    def caixa(nome, x, y, z, w, d, h, cor):
        return secoes(m, nome, [
            [(x+i*w, y+j*d, z+t*h) for i,j in [(-1,-1), (1,-1), (1,1), (-1,1)]]
            for t in (-1,1)], cor, suave=False)

    faixa = secoes(m, "Correia", [
        [(.363*cos(a), .248+.32*sin(a), z) for a in angulos(40)]
        for z in (.179,.268)])
    partes = [faixa, caixa("Fivela",0,-.075,.222,.095,.024,.064,2),
              oval(m,"Centro",(0,-.097,.222),(.046,.019,.041),0,12,5)]
    livro = [caixa("Páginas",0,0,0,.118,.04,.158,1),
             caixa("Lombada",.121,0,0,.015,.055,.168,0),
             caixa("Capa",0,-.048,0,.132,.009,.17,0),
             caixa("Fundo",0,.048,0,.132,.009,.17,0),
             caixa("Presilha",0,0,.087,.14,.068,.026,2),
             oval(m,"Botão",(0,-.071,.087),(.025,.013,.026),0,10,5)]
    for s in (-1,1):
        livro.append(caixa("Canto",s*.103,-.052,-.139,.028,.009,.028,2))
    ajuste = Matrix.Translation((.279,.002,.06)) @ Matrix.Rotation(.51,4,"Z") @ Matrix.Rotation(-.18,4,"Y")
    for p in livro:
        p.data.transform(ajuste)
    return [m.colocar(p) for p in partes+livro]
