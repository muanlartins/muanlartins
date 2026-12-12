from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo
from _mascotes import perfil

ADERECO = dict(nome="Pelagem de guaxinim", slot="chapeu", ponto="topo",
               cores=["#8e7869","#403a3a","#e2d4b9"])


def modelar(m):
    partes = [perfil(m, "Crânio", [(-1.83,.40,.55,0),(-1.52,.90,1.01,0),
                    (-1.06,1.10,1.10,.01),(-.61,1.07,1.04,.02),(-.23,.85,.90,.03),
                    (.025,.57,.53,.07),(.12,.15,.16,.06)], lados=20)]
    for s in (-1,1):
        partes.append(tubo(m,"Orelha",[(s*.63,.035,-.30),(s*.79,.05,.08),(s*.89,.06,.39)],
                           [.30,.20,.034],0,9))
        partes.append(tubo(m,"Interior",[(s*.68,-.16,-.15),(s*.78,-.12,.09),(s*.86,-.012,.29)],
                           [.15,.105,.014],2,8))
        partes.append(oval(m,"Máscara dos olhos",(s*.51,-.90,-.92),(.47,.21,.29),1,18,6))
        partes.append(tubo(m,"Sobrancelha clara",[(s*.16,-1.06,-.76),(s*.48,-1.02,-.62),
                      (s*.72,-.85,-.61),(s*.86,-.67,-.56)],[.035,.067,.05,.009],2,7))
        for i in range(2):
            partes.append(tubo(m,"Tufo da bochecha",[(s*.67,-.43,-1.11-i*.17),
                       (s*.98,-.36,-1.12-i*.16),(s*(1.23-.09*i),-.22,-1.0-i*.24)],
                       [.15,.16,.012],2 if i else 0,7))
        partes.append(oval(m,"Focinho",(s*.13,-1.06,-1.37),(.25,.34,.175),2,14,6))
    partes.append(oval(m,"Trufa",(0,-1.34,-1.27),(.15,.12,.083),1,16,5))
    return [m.colocar(p) for p in partes]
