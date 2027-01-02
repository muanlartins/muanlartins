"""The creator's face options, written into the kit's catalogue (`rosto` in catalogo.json).

    python3 scripts/criador/rosto.py <pasta do kit>

A face is layers (receita.js's CAMADAS_DO_ROSTO, plus `marcas`, up to four at once), each picked from these options.
An option is pure data, so a new one is a new entry here (or in the JSON), with no code:

    { "id": "puxado", "nome": "Puxados", "padrao": true,       `padrao`: the plain default may draw it
      "morfos": { "olho_puxado": 1 },                          the mannequin's face shapes it mixes (base.py's
                                                               FORMAS_ROSTO, the rosto_* sliders, VRoid's Fcl_*)
      "ocultar": ["FaceEyelash"],                              face materials it hides (by a piece of their name)
      "desenho": [ … ] }                                       what it draws on the face's skin (below)

`desenho` is drawn by kit.js on a copy of the face's skin texture, before the skin's colour is applied (so it follows
any skin tone), each stroke placed at one of the face's anchors (base.json's `uv`: nariz, narizBase, boca, testa,
bochechaL/R, olho L/R, olhoBaixoL/R) with sizes in centimetres of the face:

    { "forma": "elipse" | "linha" | "pontos",
      "em": "bochechaL", "dx": 0, "dy": 0,                     offset (cm; +dx away from the middle on an L anchor,
                                                               +dy downwards)
      "espelho": true,                                         drawn again on the other side (bochechaL → R)
      "rx": 0.6, "ry": 0.3, "rot": 0,                          elipse: radii (cm), turn (degrees)
      "pts": [[x, y], …], "largura": 0.08, "fechado": false,   linha: points (cm), stroke width, or a filled shape
      "n": 9, "raio": 0.9, "r": 0.05, "semente": 1,            pontos: n dots of radius r scattered within raio
      "cor": "#a86e58", "alfa": 0.6, "modo": "multiply",       colour, opacity, blend (multiply, screen, source-over)
      "borrar": 0.1 }                                          softness (cm)
"""
import json, os, sys

SOMBRA = "#b27a64"     # a nose's shade, warm: multiplied over any skin
TRACO = "#9a604c"


def placas():
    """Une os mesmos vértices entre pedras vizinhas, com quinas e alturas irregulares."""
    from random import Random
    rng = Random(414)
    linhas = []
    for j in range(11):
        y = -9.7 + j * 2.13
        linhas.append([(-11.2 + i * 1.4 + rng.uniform(-.37, .37),
                        y + (-1)**(j+i) * .35 + rng.uniform(-.23, .23)) for i in range(17)])

    def traco(pts, cor, largura=0, alfa=1):
        d = dict(forma="linha", em="testa", pts=pts, cor=cor, alfa=alfa)
        if largura:
            d["largura"] = largura
        else:
            d["fechado"] = True
        return d

    for j, (a, b) in enumerate(zip(linhas, linhas[1:])):
        for i in range(j % 2, 15, 2):
            p = a[i:i+3] + b[i:i+3][::-1]
            # O topo pega luz, a face inferior fecha antes da fenda.
            if rng.random() < .58:
                yield traco(p, "#ce9d84", alfa=rng.choice([.27, .46, .65]))
            yield traco([p[3], p[4], p[5], (p[4][0], p[4][1]-.25)], "#8e5b46", alfa=.66)
            yield traco(p[5:] + p[:3], "#713a2c", .155)


# drawn in this, a stroke is a tooth: the shader paints it white instead of in the skin's tone (personagem.js)
DENTE = "#ff00ff"
ROSTO = {
    "olhos": [
        {"id": "redondo", "nome": "Redondos", "padrao": True, "morfos": {}},
        {"id": "grande", "nome": "Grandes", "padrao": True, "morfos": {"rosto_olhos": 0.6, "iris_grande": 0.3}},
        {"id": "puxado", "nome": "Puxados", "padrao": True, "morfos": {"olho_puxado": 1}},
        {"id": "caido", "nome": "Caídos", "padrao": True, "morfos": {"olho_caido": 1}},
        {"id": "fino", "nome": "Finos", "padrao": True, "morfos": {"olho_fino": 1}},
        {"id": "sereno", "nome": "Serenos", "padrao": True, "morfos": {"olho_fino": 0.55, "olho_caido": 0.6}},
        {"id": "felino", "nome": "Felinos", "padrao": True, "morfos": {"olho_puxado": 1, "olho_fino": 0.45}},
    ],
    "iris": [
        {"id": "simples", "nome": "Normal", "padrao": True, "morfos": {}},
        {"id": "pequena", "nome": "Pequena", "padrao": True, "morfos": {"iris_pequena": 1}},
        {"id": "grande", "nome": "Grande", "padrao": True, "morfos": {"iris_grande": 1}},
        {"id": "luminosa", "nome": "Luminosa", "padrao": False, "luminosa": True},
        {"id": "sem-brilho", "nome": "Sem brilho", "padrao": False, "morfos": {"Fcl_EYE_Highlight_Hide": 1}},
    ],
    "sobrancelha": [
        {"id": "marcada", "nome": "Marcada", "padrao": False,
         "morfos": {"sobrancelha_brava": 1.65, "sobrancelha_grossa": .62, "sobrancelha_arco": -1.15}},
        {"id": "reta", "nome": "Reta", "padrao": True, "morfos": {}},
        {"id": "arqueada", "nome": "Arqueada", "padrao": True, "morfos": {"sobrancelha_arco": 1}},
        {"id": "grossa", "nome": "Grossa", "padrao": True, "morfos": {"sobrancelha_grossa": 1}},
        {"id": "fina", "nome": "Fina", "padrao": True, "morfos": {"sobrancelha_fina": 1, "sobrancelha_arco": 0.5}},
        {"id": "brava", "nome": "Brava", "padrao": True, "morfos": {"sobrancelha_brava": 1, "sobrancelha_grossa": 0.4}},
        {"id": "preocupada", "nome": "Preocupada", "padrao": True, "morfos": {"sobrancelha_preocupada": 1}},
        {"id": "alta", "nome": "Alta", "padrao": True, "morfos": {"sobrancelha_alta": 1, "sobrancelha_fina": 0.4}},
    ],
    "cilios": [
        {"id": "nenhum", "nome": "Sem cílios", "padrao": True, "ocultar": ["FaceEyelash"]},
        {"id": "longos", "nome": "Longos", "padrao": True, "morfos": {}},
    ],
    "nariz": [
        {"id": "ponto", "nome": "Ponto", "padrao": True, "desenho": [
            {"forma": "elipse", "em": "nariz", "dy": 0.12, "rx": 0.11, "ry": 0.07, "cor": SOMBRA, "alfa": 0.7, "borrar": 0.03}]},
        {"id": "traco", "nome": "Traço", "padrao": True, "desenho": [
            {"forma": "linha", "em": "nariz", "pts": [[0.05, -0.3], [-0.04, 0.14]], "largura": 0.07, "cor": TRACO, "alfa": 0.7,
             "borrar": 0.015}]},
        {"id": "sombra", "nome": "Sombra", "padrao": True, "desenho": [
            {"forma": "linha", "em": "nariz", "pts": [[0.03, -0.55], [0.17, 0.12], [-0.08, 0.14]], "fechado": True,
             "cor": SOMBRA, "alfa": 0.45, "borrar": 0.06}]},
        {"id": "botao", "nome": "Botão", "padrao": True, "desenho": [
            {"forma": "elipse", "em": "nariz", "dy": 0.05, "rx": 0.2, "ry": 0.13, "cor": SOMBRA, "alfa": 0.4, "borrar": 0.07},
            {"forma": "elipse", "em": "nariz", "dy": -0.06, "rx": 0.07, "ry": 0.05, "cor": "#ffffff", "alfa": 0.5,
             "modo": "screen", "borrar": 0.03}]},
        {"id": "narinas", "nome": "Narinas", "padrao": True, "desenho": [
            {"forma": "elipse", "em": "nariz", "dx": 0.09, "dy": 0.14, "rx": 0.045, "ry": 0.03, "rot": 20, "cor": TRACO,
             "alfa": 0.75, "espelho": True, "borrar": 0.01}]},
        # a big round nose: the slider's own shape, further than the slider goes
        {"id": "batata", "nome": "Batata", "padrao": False, "morfos": {"rosto_nariz": .5}, "desenho": [
            {"forma": "elipse", "em": "nariz", "dy": -.05, "rx": .1, "ry": .07, "cor": "#ffffff", "alfa": .4, "modo": "screen", "borrar": .04},
            {"forma": "linha", "em": "nariz", "espelho": True, "pts": [[.2, -.08], [.27, .05], [.2, .16], [.1, .15]], "largura": .035,
             "cor": TRACO, "alfa": .7, "borrar": .01}]},
        {"id": "nenhum", "nome": "Sem nariz", "padrao": False, "desenho": []},
    ],
    "boca": [
        {"id": "bochechas-infladas", "nome": "Bochechas infladas", "padrao": False,
         "morfos": {"boca_pequena": 0.9, "rosto_bochecha": 3.6}},
        {"id": "sorriso", "nome": "Normal", "padrao": True, "morfos": {}},
        {"id": "larga", "nome": "Larga", "padrao": True, "morfos": {"boca_larga": 1}},
        {"id": "pequena", "nome": "Pequena", "padrao": True, "morfos": {"boca_pequena": 1}},
        # a fang drawn on the skin under the line (the teeth, Fcl_HA_*, are hidden in every expression but talking)
        {"id": "presinha", "nome": "Presinha", "padrao": False, "desenho": [
            {"forma": "linha", "em": "boca", "pts": [[0.2, 0.04], [0.46, 0.04], [0.34, 0.34]], "fechado": True,
             "cor": "#ffffff", "alfa": 0.95, "modo": "source-over", "borrar": 0.01},
            {"forma": "linha", "em": "boca", "pts": [[0.2, 0.04], [0.34, 0.34], [0.46, 0.04]], "largura": 0.04,
             "cor": TRACO, "alfa": 0.8}]},
        {"id": "cerrada", "nome": "Cerrada", "padrao": False,
         "morfos": {"Fcl_MTH_Angry": .86, "Fcl_MTH_Down": .4, "boca_larga": .51},
         "desenho": [{"forma":"linha", "em":"boca", "espelho":True, "largura":.071,
                      "pts":[[.71,-.46],[.94,-.12],[1.09,.38]], "cor":"#975e50", "alfa":.75}]},
        {"id": "sorriso-de-palhaco", "nome": "Sorriso de palhaço", "padrao": False,
         "morfos": {"boca_larga": .86, "Fcl_MTH_Fun": .78},
         "desenho": [
             {"forma":"linha", "em":"boca", "espelho":True, "fechado":True, "cor":cor, "modo":"source-over", "pts":[[1.41*x,1.59*y] for x,y in pts]}
             for cor,pts in [
                 ("#b21539", [[-.02,-.15],[.53,-.15],[1.06,-.24],[1.44,-.49],[1.62,-.85],
                              [1.49,-.19],[1.14,.25],[.65,.55],[-.02,.6]]),
                 ("#471327", [[-.02,-.06],[.59,-.09],[1.03,-.16],[1.37,-.36],[1.07,.15],[.54,.42],[-.02,.47]]),
                 ("#fff5d6", [[-.02,-.03],[.59,-.04],[1,-.11],[1.28,-.25],[.95,.15],[.51,.34],[-.02,.38]])
             ]] + [
                 {"forma":"linha","em":"boca","espelho":True,"pts":[[1.41*x,1.59*y] for x,y in pts],"cor":"#86354a","largura":.045}
                 for pts in [[[.29,0],[.27,.39]],[[.59,-.03],[.55,.31]],[[.89,-.10],[.83,.20]]]
             ]},
        # an open grin, every upper tooth showing, full cheeks and a wide jaw
        {"id": "sorrisao", "nome": "Sorrisão", "padrao": False,
         "morfos": {"boca_larga": 1, "Fcl_MTH_Fun": .7, "rosto_bochecha": 2.6, "rosto_queixo": -2.4},
         "desenho": [
             {"forma": "linha", "em": "boca", "espelho": True, "fechado": True, "cor": "#6e2a2f", "modo": "source-over",
              "pts": [[-.02, -.3], [.6, -.34], [1.1, -.5], [1.5, -.82], [1.38, -.1], [1.0, .5], [.5, .84], [-.02, .94]]},
             {"forma": "linha", "em": "boca", "espelho": True, "fechado": True, "cor": DENTE, "modo": "source-over",
              "pts": [[-.02, -.22], [.6, -.26], [1.08, -.41], [1.38, -.64], [1.22, -.05], [.9, .34], [.45, .55], [-.02, .62]]},
         ] + [{"forma": "linha", "em": "boca", "espelho": True, "pts": p, "cor": "#a98f7c", "modo": "source-over", "largura": .03}
              for p in ([[0, -.2], [0, .6]], [[.38, -.23], [.36, .55]], [[.74, -.29], [.69, .43]], [[1.06, -.39], [.99, .22]])]
         + [{"forma": "linha", "em": "boca", "espelho": True, "pts": [[1.25, -1.9], [1.72, -1.3], [1.85, -.6], [1.72, .1]], "cor": TRACO,
             "largura": .07, "alfa": .7}]},
        {"id": "batom", "nome": "Batom rubi", "padrao": False, "desenho": [
             {"forma":"linha","em":"boca","espelho":True,"fechado":True,"cor":"#c62449",
              "pts":[[-.01,-.09],[.19,-.17],[.54,-.06],[.83,-.14],[.49,.17],[.24,.26],[-.01,.26]]}]},
    ],
    "marcas": [
        {"id": "bigode-curto", "nome": "Bigode curto", "padrao": False, "desenho": [
            {"forma": "linha", "em": "boca", "espelho": True, "fechado": True,
             "pts": [[.02, -.43], [.31, -.53], [.77, -.39], [1.17, -.01], [.86, -.14],
                     [.9, -.06], [.46, -.17], [.21, -.16], [.04, -.2]],
             "cor": "#513738", "alfa": .91}]},
        {"id": "cavanhaque-curto", "nome": "Cavanhaque curto", "padrao": False, "desenho": [
            {"forma": "linha", "em": "boca", "espelho": True, "fechado": True,
             "pts": [[0, .91], [.18, .83], [.24, .98], [.41, .88], [.39, 1.13],
                     [.63, .98], [.57, 1.47], [0, 1.85]], "cor": "#513738", "alfa": .85}]},
        {"id": "barba-por-fazer", "nome": "Barba por fazer", "padrao": False, "desenho": [
            {"forma": "linha", "em": "boca", "espelho": True, "cor": "#423237", "alfa": .84,
             "largura": .064, "pts": [[x, y], [x-.063, y+.184]]}
            for x, y in [(.14,-.39), (.35,-.41), (.54,-.38), (.72,-.33), (.9,-.24),
                         (.13,.75), (.37,.86), (.61,.89), (.79,.71), (.97,.65), (1.14,.49)]]},
        {"id":"estrela-e-lagrima","nome":"Estrela e lágrima","padrao":False,"desenho":[
            {"forma":"linha","em":"bochechaR","dy":-0.197,"fechado":True,"cor":"#ba3377",
             "pts":[[0,-0.886],[0.23,-0.262],[0.853,-0.262],[0.361,0.131],[0.525,0.787],[0,0.394],[-0.525,0.787],[-0.361,0.131],[-0.853,-0.262],[-0.23,-0.262]]},
            {"forma":"linha","em":"bochechaL","fechado":True,"cor":"#43a08d",
             "pts":[[0,-0.918],[0.164,-0.41],[0.476,0.197],[0.459,0.525],[0.262,0.787],[-0.115,0.804],[-0.377,0.558],[-0.426,0.23],[-0.262,-0.197]]}]},
        {"id": "raio", "nome": "Raio na testa", "padrao": False, "desenho": [
            {"forma":"linha","em":"testa","dx":-1.27,"dy":-.15,"pts":[[-.26,-.65],[.16,-.12],[-.11,-.08],[.18,.46]],
             "largura":.125,"cor":"#9b4343"}]},
        {"id":"riscos-nas-bochechas","nome":"Três riscos nas bochechas", "padrao": False,"desenho":[
            {"forma":"linha","em":"bochechaL","espelho":True,"pts":[[-.46,y],[.01,y-.07],[.53,y-.16+i*.12]],
             "largura":.090,"cor":"#67493d"} for i,y in enumerate([-.29,.035,.35])]},
        {"id":"cicatriz-costurada","nome":"Cicatriz costurada", "padrao": False,"desenho":[
            {"forma":"linha","em":"olhoBaixoL","dy":.35,"pts":pts,"largura":.089,"cor":"#855142"}
            for pts in [[[-.37,0],[.02,.09],[.55,-.03]],[[-.06,-.08],[0,.21]],[[.25,-.07],[.30,.17]]]]},
        {"id":"rugas-de-mestre","nome":"Rugas de mestre","desenho":[
            {"forma":"linha","em":"testa","dy":dy,"pts":[[-.90,-.10],[-.46,.09],[0,.02],[.46,.09],[.90,-.10]],
             "largura":.07,"cor":"#64785c"} for dy in (.10,.40)
        ] + [{"forma":"linha","em":"olhoBaixoL","espelho":True,"pts":[[-.38,.04],[.12,.11],[.52,-.06]],
              "largura":.055,"cor":"#64785c"}]},
        {"id":"marca-de-chama","nome":"Marca de chama", "padrao": False,"desenho":[
            {"forma":"linha","em":"testa","dx":1.45,"dy":-.13,"fechado":True,"cor":"#9d4349",
             "pts":[[-1.0,-.80],[-.47,-.67],[-.55,-1.15],[.22,-.75],[.83,-1.04],[.68,-.44],
                    [1.17,-.30],[.84,.34],[.39,.64],[.34,.94],[-.15,.61],[-.61,.75],[-.32,.25],[-.82,-.16]]}]},
        {"id": "sardas", "nome": "Sardas", "padrao": True, "desenho": [
            {"forma": "pontos", "em": "bochechaL", "dx": 0.1, "dy": -0.25, "raio": 0.75, "n": 8, "r": 0.06, "semente": 3,
             "cor": "#8f5638", "alfa": 0.55, "espelho": True},
            {"forma": "pontos", "em": "nariz", "dy": -0.25, "raio": 0.35, "n": 4, "r": 0.05, "semente": 7, "cor": "#8f5638",
             "alfa": 0.5}]},
        {"id": "blush", "nome": "Bochechas coradas", "padrao": True, "desenho": [
            {"forma": "elipse", "em": "bochechaL", "rx": 0.62, "ry": 0.32, "cor": "#ff8a8a", "alfa": 0.45, "borrar": 0.25,
             "espelho": True}]},
        {"id": "rubor", "nome": "Rubor de anime", "padrao": False, "desenho": [
            {"forma": "linha", "em": "bochechaL", "dx": x, "pts": [[0.06, -0.14], [-0.06, 0.14]], "largura": 0.05,
             "cor": "#d9555a", "alfa": 0.75, "espelho": True} for x in (-0.25, 0, 0.25)]},
        {"id": "pinta", "nome": "Pinta", "padrao": True, "desenho": [
            {"forma": "elipse", "em": "bochechaL", "dx": 0.45, "dy": 0.55, "rx": 0.075, "ry": 0.075, "cor": "#3a2418", "alfa": 0.85}]},
        {"id": "olheiras", "nome": "Olheiras", "padrao": False, "desenho": [
            {"forma": "elipse", "em": "olhoBaixoL", "dy": 0.05, "rx": 0.55, "ry": 0.13, "cor": "#8a6a9a", "alfa": 0.3,
             "borrar": 0.12, "espelho": True}]},
        {"id": "mascara-de-baile", "nome": "Máscara de baile", "padrao": False, "desenho": [
            {"forma":"linha","em":"olhoL","espelho":True,"fechado":True,"cor":"#231e32",
             "pts":[[-2.76,-.23],[-1.58,-.71],[-.57,-1.18],[.26,-1.19],[1.49,-.83],[1.93,-1.25],
                    [1.51,.05],[.78,.73],[.26,.91],[-.47,.83],[-1.1,.28],[-2.76,.34]]}]},
        {"id": "sombra-dramatica", "nome": "Sombra dramática", "padrao": False, "desenho": [
            {"forma":"linha","em":"olhoL","espelho":True,"fechado":True,"cor":"#271327",
             "pts":[[-1.86,-.57],[-.32,-1.84],[.72,-2.02],[1.47,-1.81],[.28,-1.53],[-.96,-.6]]},
            {"forma":"elipse","em":"olhoL","espelho":True,"rx":1.31,"ry":1.07,"rot":-14,
             "cor":"#562049","alfa":.89,"borrar":.19},
            {"forma":"linha","em":"olhoBaixoL","espelho":True,"pts":[[-.57,-.04],[.11,.22],[.62,.15],[.97,-.11]],
             "largura":.078,"cor":"#5e1b43"}]},
        {"id": "faixa-de-guerra", "nome": "Faixa de guerra", "padrao": False, "desenho": [
            {"forma":"linha","em":"olhoL","fechado":True,"cor":"#bd2424",
             "pts":[[-2.04,-11.2],[.52,-11.2],[.72,-5.6],[.63,-1.2],[.48,.02],
                    [.94,.88],[1.42,1.2],[1.23,1.95],[.36,1.52],[-.57,.46],
                    [-.83,-.82],[-1.07,-5.6]]}]},
        {"id": "placas-de-rocha", "nome": "Placas de rocha", "padrao": False,
         "corpo": True, "desenho": list(placas())},
    ],
}


# the strokes above are written at the face's real size; seen at the stand's size they need this much more
ESCALA = 1.7
TAMANHOS = ("dx", "dy", "rx", "ry", "largura", "raio", "r", "borrar")


def escalar(d):
    d = dict(d)
    for k in TAMANHOS:
        if k in d:
            d[k] = round(d[k] * ESCALA, 4)
    if "pts" in d:
        d["pts"] = [[round(x * ESCALA, 4), round(y * ESCALA, 4)] for x, y in d["pts"]]
    return d


def main():
    kit = os.path.abspath(sys.argv[1])
    caminho = os.path.join(kit, "catalogo.json")
    cat = json.load(open(caminho)) if os.path.exists(caminho) else {"pecas": []}
    cat["rosto"] = {k: [{**o, **({"desenho": [escalar(d) for d in o["desenho"]]} if "desenho" in o else {})} for o in ops]
                    for k, ops in ROSTO.items()}
    json.dump(cat, open(caminho, "w"), ensure_ascii=False, indent=1)
    print("ok", sum(len(v) for v in ROSTO.values()), "opções do rosto")


if __name__ == "__main__":
    main()
