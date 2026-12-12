from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from _bones_da_vila import copa, viseira
from _formas import oval

ADERECO=dict(slot="chapeu",ponto="topo",nome="Boné de gomos coloridos",cabelo="aperta",
             cores=["#263956","#ba4437","#d9ae47"])


def modelar(m):
    perfil=[(-.40,1.045),(-.31,1.05),(-.11,1.03),(.10,.91),(.29,.68),(.42,.36),(.46,.08)]
    partes=[copa(m,perfil,lambda f,c: 0 if f==0 else (0,2,1,0,2,1,0,1)[c//4]),
            viseira(m,0),oval(m,"Botão",(0,0,.47),(.10,.10,.047),1)]
    return [m.colocar(p) for p in partes]
