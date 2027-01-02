from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, secoes, tubo

ADERECO = dict(slot="mao", nome="Escudo de vigia", ponto="maoE", pegada="punho",
               cores=["#202532", "#7e8999", "#f42333"])


def modelar(m):
    # A alça acompanha o punho. O painel se inclina de volta sobre o antebraço.
    partes = [tubo(m, "Alça", [(0,-.22,-.145),(0,0,-.118),(0,0,.117),(0,-.205,.15)],
                   [.04,.036,.036,.04], guia=(1,0,0))]

    def local(x, z, d):
        return (.038+x+.21*d, -.198+.38*z+.16*x-.92*d, .077+.924*z+.38*d)

    def placa(nome, pontos, fundo, frente, cor):
        aneis = [[local(x,z,d) for x,z in pontos] for d in (fundo,frente)]
        partes.append(secoes(m,nome,aneis,cor,suave=False))

    perfil = [(0,.6),(-.19,.49),(-.44,.428),(-.41,.042),(-.335,-.197),(-.214,-.37),
              (0,-.554),(.214,-.37),(.335,-.197),(.41,.042),(.44,.428),(.19,.49)]
    placa("Orla", perfil, -.065, .016, 1)
    placa("Ferro", [(.88*x,.90*z) for x,z in perfil], .015, .043, 0)
    for lado in (-1,1):
        for x,z in ((.384,.382),(.344,-.05),(.153,-.355)):
            partes.append(oval(m, "Rebite", local(lado*x,z,.046), (.021,.022,.021), 1, 8, 4))
        asa = [(.017,-.024),(.15,.027),(.22,.125),(.331,.217),(.303,.106),(.209,.012),
               (.294,.046),(.246,-.04),(.139,-.076),(.206,-.095),(.166,-.154),(.073,-.106)]
        placa("Asa", [(lado*x,z) for x,z in asa], .041, .063, 1)
    placa("Cauda", [(0,.038),(-.065,-.101),(0,-.314),(.065,-.101)], .042, .073, 1)
    for x,z in [(-.075,.112),(.075,.112),(0,.243)]:
        placa("Triângulo", [(x-.07,z),(x+.07,z),(x,z+.121)], .041, .064, 2)
    return [m.colocar(o) for o in partes]
