from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, secoes, tubo

ADERECO = dict(slot="mao", ponto="maoE", nome="Lâmina de brasa", pegada="punho",
               cores=["#30262a", "#d9974c", "#ff4322"])


def modelar(m):
    partes = []
    def placa(nome, perfil, y, esp, cor):
        partes.append(secoes(m, nome, [[(x, y+d, z) for x, z in perfil]
                                       for d in (-esp,esp)], cor, suave=False))

    partes.append(tubo(m, "Empunhadura", [(0,0,-.245),(0,0,.17)], [.048,.055]))
    for z in (-.226, .132):
        partes.append(tubo(m, "Aro", [(0,0,z-.017),(0,0,z+.017)], [.062,.062], 1))
    partes.append(oval(m, "Pomo", (0,0,-.274), (.069,.061,.065), 1, 10, 5))
    # The cutting edge flares towards the tip. Both faces carry the same ember inlay.
    placa("Gume", [(-.055,.185),(.15,.175),(.257,.246),(.193,.286),(.194,.5),
                   (.244,.748),(.342,.939),(.125,.858),(-.025,.75),(-.107,.599),
                   (-.115,.463),(-.178,.537),(-.154,.342)], 0, .021, 1)
    perfil = [(-.034,.211),(.16,.232),(.144,.438),(.197,.716),(.273,.877),
              (.089,.777),(-.047,.633),(-.089,.444),(-.137,.484),(-.102,.333)]
    placa("Aço", perfil, 0, .034, 0)
    placa("Guarda", [(-.177,.10),(-.058,.146),(.113,.133),(.20,.078),(.167,.237),
                     (.053,.304),(-.112,.236)], 0, .05, 1)
    for lado in (-1,1):
        placa("Veio", [(-.012,.224),(.084,.395),(.016,.51),(.164,.744),(.06,.52),
                       (.134,.398),(.054,.21)], lado*.036, .005, 2)
        placa("Fagulha", [(-.042,.375),(-.008,.442),(-.034,.557),(-.067,.429)], lado*.036, .005, 2)
        partes.append(oval(m, "Engaste", (.015,lado*.052,.189), (.092,.024,.088), 0, 12, 5))
        partes.append(oval(m, "Brasa", (.015,lado*.075,.189), (.046,.018,.048), 2, 10, 4))
    return [m.colocar(p) for p in partes]
