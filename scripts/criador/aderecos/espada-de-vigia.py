from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, secoes, tubo

ADERECO = dict(slot="mao", nome="Espada de vigia", ponto="maoE", pegada="punho",
               cores=["#38304d", "#b3c0d2", "#ef2838"])


def modelar(m):
    partes = [tubo(m, "Cabo", [(0,0,-.31),(0,0,.17)], [.04,.045]),
              oval(m,"Pomo",(0,0,-.315),(.061,.056,.077),0,10,5)]
    for z in (-.265,.126):
        partes.append(tubo(m, "Anel", [(0,0,z-.015),(0,0,z+.015)], [.051,.051], 1))
    perfil = [(.088,.215),(.069,.314),(.096,.381),(.079,1.278),(.004,1.539)]
    partes.append(secoes(m, "Gume", [[(-w,0,z),(0,-.029,z),(w,0,z),(0,.029,z)]
                                     for w,z in perfil], 1, suave=False))
    for lado in (-1,1):
        asa = [(0,.247),(.133,.225),(.238,.305),(.338,.317),(.285,.275),
               (.193,.165),(.099,.153),(0,.114)]
        partes.append(secoes(m, "Guarda", [[(lado*x,y,z) for x,z in asa]
                                          for y in (-.043,.043)], 0, suave=False))
    for w,a,b,cor in [(.108,.088,.324,0),(.052,.143,.276,2)]:
        partes.append(secoes(m, "Losango", [[(0,y,a),(w,y,.21),(0,y,b),(-w,y,.21)]
                                            for y in (-.055-cor*.006,.055+cor*.006)], cor, suave=False))
    # O sulco afina na direção da ponta. O mesmo detalhe fica visível nas duas mãos.
    sulco = [(0,.352),(-.036,.405),(-.014,.522),(0,1.313),(.014,.522),(.036,.405)]
    partes.append(secoes(m, "Sulco", [[(x,y,z) for x,z in sulco] for y in (-.031,.031)], 0, suave=False))
    for o in partes:
        o.rotation_euler.y = .34
        o.location.rotate(o.rotation_euler)
    return [m.colocar(o) for o in partes]
