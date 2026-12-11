from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, secoes

ADERECO = dict(slot="chapeu", nome="Boina de esponja", cores=['#f6cf3f', '#28794a', '#d99a33'], ponto="topo", cabelo="pousa")


def modelar(m):
    partes = []
    contorno=[(-.86,-.75),(.86,-.75),(1.06,-.56),(1.06,.59),(.85,.78),(-.85,.78),(-1.06,.59),(-1.06,-.56)]
    for nome,cor,niveis in [("Espuma",0,[(0,.94),(.035,1),(.30,1),(.33,.98)]),
                              ("Fibra",1,[(.31,.99),(.35,1.01),(.405,.97)])]:
        partes.append(secoes(m,nome,[[(x*k,y*k,z) for x,y in contorno] for z,k in niveis],cor,suave=False))
    for x,z,r in [(-.72,-.03,.055),(-.44,.08,.037),(-.05,-.10,.067),(.34,.06,.052),(.72,-.07,.047)]:
        partes.append(oval(m,"Poro",(x,-.75,z+.17),(r,.013,r*.75),2,10,4))
    return [m.colocar(p) for p in partes]
