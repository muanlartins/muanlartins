"""The creator's clothes, made from the mannequin's own skin: a garment is the body's surface over what it covers,
cut clean along planes (a collar, a sleeve, a hem), smoothed of anatomy and pushed out. So it fits by construction,
moves with the same weights, and follows the body's sliders (it carries the same corpo_* shape keys).

    blender -b ~/.local/share/muanlartins/criador/base.blend --python scripts/criador/pecas.py -- <pasta do kit> [id …]

Writes <kit>/pecas/<id>.glb and merges their entries into <kit>/catalogo.json (`pecas`). Each garment has two
materials: "T1", its main colour (the runtime may print a pattern on it, the shirts' stripes), and "T2", the trims
(collar, cuffs, hems, a sole). The format of an entry is scripts/criador/README.md's.
"""
import bpy, bmesh, sys, os, json, math
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comum
from nadadeiras import extremidades
from comum import CABECA, PESCOCO, TRONCO, BRACO, PERNA

args = sys.argv[sys.argv.index("--") + 1:]
KIT = os.path.abspath(args[0])
SO = set(args[1:])
os.makedirs(os.path.join(KIT, "pecas"), exist_ok=True)
arm = bpy.data.objects["boneco"]
BODY = bpy.data.objects["Body"]
O = comum.ossos(arm)
TOPO = O["J_Bip_C_Neck"].z
VIRILHA = O["L_UpperLeg"].z - 0.06


def z_tronco(t):
    return TOPO - t * (TOPO - VIRILHA)


def na_cadeia(cadeia, L, t):
    """The point at coordinate t along an arm or a leg (comum.py's polyline) and the limb's direction there."""
    if cadeia == BRACO:
        pts = [O[f"{L}_UpperArm"], O[f"{L}_LowerArm"], O[f"{L}_Hand"], O[f"{L}_Middle3_end"]]
    else:
        pts = [O[f"{L}_UpperLeg"], O[f"{L}_LowerLeg"], O[f"{L}_Foot"], O[f"{L}_ToeBase_end"]]
    comp = [(pts[i + 1] - pts[i]).length for i in range(3)]
    alvo = t * sum(comp[:2])
    for i in range(3):
        if alvo <= comp[i] or i == 2:
            f = alvo / comp[i]
            d = (pts[i + 1] - pts[i]).normalized()
            return pts[i] + (pts[i + 1] - pts[i]) * f, d
        alvo -= comp[i]


# --- cuts ---------------------------------------------------------------------------------------------------------------
# A cut is (point, normal, chains it applies to, side or None, solta, faixa): faces of those chains on the normal's side
# go; `solta`: the garment loosens towards this edge (a sleeve, a hem; not a waist or a collar); `faixa`: a trim this
# wide (m) along it, in the second colour.

def gola(funda=0.012, frente=0.45):
    """A round collar: lower in front."""
    no = Vector((0, -frente, 1)).normalized()
    return (Vector((0, O["J_Bip_C_Neck"].y, TOPO - funda)), no, {PESCOCO, TRONCO}, None, False, 0.011)


def gola_v(funda=0.0, abre=1.3, frente=0.6):
    """A V neck: the round collar plus a plane per side meeting at the middle of the front, `funda` (m) under the
    neck's base, rising `abre` m per m out towards the shoulders and leaning `frente` back, so the back stays high."""
    cortes = [(*gola(0.025, 0.0)[:5], 0)]   # the back's collar, plain: its trim showed through the V
    for L, s in (("L", 1), ("R", -1)):
        no = Vector((-abre * s, -frente, 1)).normalized()
        cortes.append((Vector((0, O["J_Bip_C_Neck"].y, TOPO - funda)), no, {PESCOCO, TRONCO}, L, False, 0.011))
    return cortes


def barra(t, chains=(TRONCO, PERNA), acima=True, faixa=0.014):
    """A horizontal hem at the trunk's coordinate t: keep above (a shirt's hem, loose) or below (a waist, snug)."""
    no = Vector((0, 0, -1 if acima else 1))
    return (Vector((0, 0, z_tronco(t))), no, set(chains), None, acima, faixa)


def manga(t):
    """Sleeves ending at the arm's coordinate t (both sides)."""
    cortes = []
    for L in "LR":
        p, d = na_cadeia(BRACO, L, t)
        cortes.append((p, d, {BRACO}, L, True, 0.013))
    return cortes


def perna(t, chains=(PERNA,)):
    cortes = []
    for L in "LR":
        p, d = na_cadeia(PERNA, L, t)
        cortes.append((p, d, set(chains), L, True, 0.013))
    return cortes


def cava(funda=0.02, recuo=0.012):
    """A tank top's armholes: the arm off from a plane leaning in over the shoulder joint."""
    cortes = []
    for L, s in (("L", 1), ("R", -1)):
        p = O[f"{L}_UpperArm"] + Vector((-recuo * s, 0, -funda))
        no = Vector((s, 0, 0.35)).normalized()
        cortes.append((p, no, {TRONCO, BRACO}, L, False, 0.008))
    return cortes


# --- the garments --------------------------------------------------------------------------------------------------------
# cadeias: the chains it's made of; cortes; folga: how far out (m); solta: extra looseness growing towards each hem
# (m); barra: trims' width in edge rings (0: none); cobre: what the runtime hides (receita.js's chains; the trunk's
# start moves down to the collar's lowest point by itself, fundo_da_gola).
PECAS = {
    "beca-escolar": dict(slot="cima", nome="Beca escolar com gravata", tipo="beca",
                         cores=["#282934", "#d7d3ca", "#964032"], cadeias={TRONCO, BRACO, PESCOCO},
                         cortes=[gola(), barra(.67), *manga(.97)], saia=.50, folga_da_saia=.012,
                         folga=.014, solta=.014, cobre={"tronco":[0,.64],"braco":[0,.95]}),
    "jaqueta-de-gola": dict(slot="cima", nome="Jaqueta com zíper", tipo="jaqueta",
                          cores=["#e28630","#354b6b","#ddd9c8"], cadeias={TRONCO, BRACO, PESCOCO},
                          cortes=[gola(), barra(.85), *manga(.95)], folga=.013, solta=.012,
                          cobre={"tronco":[0,.82],"braco":[0,.92]}),
    "haori-xadrez": dict(slot="cima", nome="Haori xadrez", tipo="xadrez",
                          cores=["#4d9e85","#272e35","#382f37"], cadeias={TRONCO, BRACO, PESCOCO},
                          cortes=[gola(), barra(.92), *manga(.86)], folga=.019, solta=.030,
                          cobre={"tronco":[0,.90],"braco":[0,.82]}),
    "colete-aberto": dict(slot="cima", nome="Colete aberto", tipo="aberto",
                          cores=["#bf3834","#e1b962"], cadeias={TRONCO, BRACO, PESCOCO},
                          cortes=[*gola_v(.09), barra(.60), *cava()], folga=.012, solta=.008,
                          cobre={}),
    "sandalias": dict(slot="pes", nome="Sandálias de tira", tipo="sandalia", cores=["#976441","#c49458"],
                      cadeias={PERNA}, cortes=[(p,-d,s,l,True,0) for p,d,s,l,*_ in perna(.96)],
                      folga=.008, solta=0, cobre={}),
    "camiseta": dict(slot="cima", nome="Camiseta", padrao=True, cores=["#3f5f9e", "#f2f2ee"],
                     cadeias={TRONCO, BRACO, PESCOCO}, cortes=[gola(), barra(0.8), *manga(0.27)],
                     folga=0.011, solta=0.022, camada=2, cobre={"tronco": [0, 0.8], "braco": [0, 0.25]}, estampa=True),
    "camiseta-gola-v": dict(slot="cima", nome="Camiseta gola V", padrao=True, cores=["#c94b4b", "#f2f2ee"],
                            cadeias={TRONCO, BRACO, PESCOCO}, cortes=[*gola_v(), barra(0.8), *manga(0.27)],
                            folga=0.011, solta=0.022, camada=2, cobre={"tronco": [0.1, 0.8], "braco": [0, 0.25]}, estampa=True),
    "regata": dict(slot="cima", nome="Regata", padrao=False, cores=["#e8e6df", "#2f3442"],
                   cadeias={TRONCO, PESCOCO, BRACO}, cortes=[gola(0.045, 0.6), barra(0.8), *cava()],
                   folga=0.009, solta=0.012, camada=2, cobre={"tronco": [0.12, 0.8]}, estampa=True),
    "manga-longa": dict(slot="cima", nome="Manga longa", padrao=True, cores=["#2f3442", "#e8e6df"],
                        cadeias={TRONCO, BRACO, PESCOCO}, cortes=[gola(), barra(0.82), *manga(0.96)],
                        folga=0.011, solta=0.014, camada=2, cobre={"tronco": [0, 0.82], "braco": [0, 0.94]}, estampa=True),
    "tunica-com-cinto": dict(slot="cima", nome="Túnica com cinto", cores=["#bf3944", "#a22f42", "#2d3747"],
                     cadeias={TRONCO, BRACO, PESCOCO}, cortes=[gola(), barra(.64, faixa=0), *manga(.27)],
                     folga=.009, solta=.004, camada=1, saia=.72, folga_da_saia=.009, folga_da_anca=.024, dobra_do_cinto=.045, cobre={"tronco":[0,.65], "braco":[0,.25]}),
    "vestido-de-inverno": dict(slot="cima", nome="Vestido de inverno", cores=["#a92f45", "#fff3dc", "#513836"],
                     cadeias={TRONCO, BRACO, PESCOCO}, cortes=[gola(), barra(.68), *manga(.96)],
                     folga=.010, solta=.006, camada=1, saia=.49, cobre={"tronco":[0,.65], "braco":[0,.94]}),
    "vestido-de-maga": dict(slot="cima", nome="Vestido de maga", tipo="maga", cores=["#f5f0e7", "#d3b46b", "#242331"],
                            cadeias={TRONCO, BRACO, PESCOCO}, cortes=[gola(), barra(.638, faixa=0), *manga(.95)],
                            folga=.010, solta=.009, camada=1, saia=.60, folga_da_saia=.009, cobre={"tronco":[0,.65], "braco":[0,.93]}),
    "camisa-com-colete": dict(slot="cima", nome="Camisa com colete e faixa", cores=["#ede1c3", "#39414a", "#9a5848"],
                     cadeias={TRONCO, BRACO, PESCOCO}, cortes=[*gola_v(.037), barra(.87), *manga(.87)],
                     folga=.014, solta=.025, camada=2, tipo="colete", cobre={"tronco":[.12,.84], "braco":[0,.84]}),
    "bota-dobrada": dict(slot="pes", nome="Botas de cano dobrado", cores=["#664731", "#a07951"], tipo="bota",
                  cadeias={PERNA}, cortes=[(p, -d, s, lado, True, 0) for p, d, s, lado, *_ in perna(.65)],
                  folga=.024, solta=.015, camada=2, cobre={"perna":[.66,9]}),
    "colete-curto": dict(slot="cima", nome="Colete curto", padrao=False, cores=["#67412e", "#ae834a"],
                  cadeias={TRONCO, PESCOCO, BRACO}, cortes=[*gola_v(0.09), barra(0.37), *cava()],
                  folga=0.010, solta=0.006, camada=2, cobre={"tronco": [0.25, 0.36]}),
    "calca-cintura-baixa": dict(slot="baixo", nome="Calça de cintura baixa", padrao=False, cores=["#644332", "#af814c"],
                  cadeias={TRONCO, PERNA}, cortes=[barra(0.79, acima=False), *perna(0.89)],
                  folga=0.008, solta=0.016, camada=1, cobre={"tronco": [0.79, 1], "perna": [0, 0.87]}),
    "bermuda": dict(slot="baixo", nome="Bermuda", padrao=True, cores=["#2f3a52", "#2f3a52"],
                    cadeias={TRONCO, PERNA}, cortes=[barra(0.6, acima=False), *perna(0.42)],
                    folga=0.01, solta=0.03, camada=1, cobre={"tronco": [0.6, 1], "perna": [0, 0.4]}),
    "calca": dict(slot="baixo", nome="Calça", padrao=True, cores=["#24364f", "#24364f"],
                  cadeias={TRONCO, PERNA}, cortes=[barra(0.6, acima=False), *perna(1.0)],
                  folga=0.009, solta=0.016, camada=1, cobre={"tronco": [0.6, 1], "perna": [0, 0.98]}),
    "short": dict(slot="baixo", nome="Short", padrao=True, cores=["#3a3f4a", "#e8e6df"], estilo="feminino",
                  cadeias={TRONCO, PERNA}, cortes=[barra(0.6, acima=False), *perna(0.17)],
                  folga=0.009, solta=0.02, camada=1, cobre={"tronco": [0.6, 1], "perna": [0, 0.15]}),
    "tenis": dict(slot="pes", nome="Tênis", padrao=True, cores=["#f2f2ee", "#f2f2ee"], tipo="calcado",
                  cadeias={PERNA}, cortes=[(p, -d, s, L, False, 0) for (p, d, s, L, *_) in perna(0.99)],
                  folga=0.012, solta=0.0, barra=0, cobre={"perna": [0.95, 9]}),
}


# --- building ----------------------------------------------------------------------------------------------------------------
PECAS["jaqueta-ajustada"] = dict(PECAS["jaqueta-de-gola"], nome="Jaqueta ajustada", folga=.010,
    cortes=[gola(-.018, .18), barra(.825, faixa=0), *manga(.988)],
    solta=.003, camada=2, cores=["#252238", "#151425", "#bcc1d2"],
    cobre={"tronco": [0, .81], "braco": [0, .962]})
PECAS["jaqueta-ampla"] = dict(PECAS["jaqueta-de-gola"], nome="Jaqueta ampla", folga=.015,
    cortes=[gola(-.014, .23), barra(.85), *manga(.96)],
    solta=.007, camada=2, cintura_reta=True, cores=["#c4352f", "#89272c", "#f1cb9a"])
PECAS["cardiga-xadrez"] = dict(PECAS["jaqueta-ampla"], nome="Cardigã com camisa xadrez",
    tipo="jaqueta", xadrez_interno=True, cores=["#273d5b", "#8baec6", "#496788"])
PECAS["paleto-com-colete"] = dict(PECAS["jaqueta-ampla"], nome="Paletó com colete",
    tipo="alfaiataria", cores=["#61398a", "#f4b548", "#229674"])
PECAS["blusa-de-losangos"] = dict(PECAS["manga-longa"], nome="Blusa de losangos", tipo="losangos",
    padrao=False, estampa=False, cores=["#bf243e","#201e2c"])
PECAS["calca-bicolor"] = dict(PECAS["calca"], nome="Calça bicolor", tipo="bicolor",
    padrao=False, cores=["#201e2c","#bf243e"])
PECAS["camisa-social"] = dict(PECAS["manga-longa"], nome="Camisa social com gravata", tipo="gravata",
    cores=["#ffda77", "#593b32", "#e4ac56"], cortes=[gola(-.011, .23), barra(.75, faixa=0), *manga(.965)],
    padrao=False, estampa=False, cintura_reta=True, cracha=True, folga=.011, solta=.003, cobre={"tronco":[.05,.73], "braco":[0,.94]})
PECAS["camisa-com-gravata"] = dict(PECAS["regata"], nome="Camisa sem manga com gravata", tipo="gravata",
    cores=["#c8d1db", "#16c6bc", "#35324d"], cortes=[gola(.010, .33), barra(.636, faixa=0), *cava(.012, recuo=.005)],
    estampa=False, folga=.011, solta=.003, cobre={"tronco":[.35,.62]})
PECAS["vestido-de-fada"] = dict(PECAS["regata"], nome="Vestido de pétalas", saia=.68, petalas=True,
    cores=["#ec73b2", "#f6b7da", "#98c26a"], cortes=[gola(.045,.6), barra(.63), *cava()],
    folga=.008, solta=.004, estampa=False, cobre={"tronco":[.12,.62]})
PECAS["saia-com-short"] = dict(PECAS["short"], nome="Saia curta com short", saia=.70,
    cores=["#33aace", "#9adcea", "#3486ad"], folga_da_saia=.006)
PECAS["top-de-fada"] = dict(PECAS["regata"], nome="Top de fada", cortes=[gola(.045,.6), barra(.52), *cava()],
    estampa=False, folga=.008, solta=.004, cobre={"tronco":[.12,.50]})
PECAS["camisa-de-competicao"] = dict(
    PECAS["camiseta"], nome="Camisa de competição", tipo="competicao", padrao=False,
    cores=["#f29dc7", "#24212c", "#ffc7df"], estampa=False,
    cortes=[gola(-.022, .25), barra(.82, faixa=0), *manga(.31)],
    folga=.012, solta=.014,
    cobre={"tronco": [0, .8], "braco": [0, .29]},
)
PECAS["blusa-de-zenith"] = dict(PECAS["manga-longa"], nome="Blusa de Zenith", tipo="zenith",
    cores=["#8551c4", "#bbdcec", "#b995f0"], estampa=False, folga=.008, solta=.004)

PECAS["haori-de-triangulos"] = dict(PECAS["haori-xadrez"], nome="Haori de triângulos", tipo="triangulos",
                                    cores=["#efb237","#fff1c8","#38303d"])
PECAS["tunica-cruzada"] = dict(PECAS["vestido-de-maga"], nome="Túnica transpassada", tipo="cruzada",
                               cores=["#e5dcc6","#c2ae96","#72513d"], saia=.66, folga=.018, solta=.014)


PECAS["camiseta-com-suspensorio"] = dict(PECAS["camiseta"], nome="Camiseta listrada com suspensório",
    tipo="suspensorio", padrao=False, cores=["#d8c6a3","#6e6451","#be713a"], estampa=False)
PECAS["blusa-de-marinheiro"] = dict(PECAS["manga-longa"], nome="Blusa de marinheiro com lenço",
    tipo="marinheiro", padrao=False, cores=["#222632","#e3ad38","#c4463a"], estampa=False)
PECAS["vestido-com-cardiga"] = dict(PECAS["vestido-de-inverno"], nome="Vestido com cardigã de uma manga",
    tipo="cardiga", padrao=False, cores=["#789e55","#ae3534","#e1d6af"], saia=.56)
PECAS["camiseta-listras-largas"] = dict(PECAS["camiseta"], nome="Camiseta de listras largas",
    tipo="listras", padrao=False, cores=["#ee902e", "#fff2ce"], estampa=False)
PECAS["camisa-de-cintura-alta"] = dict(PECAS["camiseta"], nome="Camisa de cintura alta",
    tipo="cintura-alta", padrao=False, cores=["#f3e4ad", "#6b4894"], estampa=False)
PECAS["jaleco-de-laboratorio"] = dict(PECAS["beca-escolar"], nome="Jaleco de laboratório",
    padrao=False, cores=["#e8ecdf", "#2b3034", "#2b3034"], saia=.64)
PECAS["jaleco-clinico"] = dict(PECAS["jaleco-de-laboratorio"], nome="Jaleco clínico",
    cortes=[gola(-.008, .29), barra(.67), *manga(.94)], clinico=True,
    folga=.016, solta=.009, saia=.735, folga_da_saia=.006, folga_da_anca=.012,
    cores=["#faf9ff", "#26acaa", "#b8dee6"], cobre={"tronco":[0,.64],"braco":[0,.92]})
PECAS["blusa-de-macacao"] = dict(PECAS["manga-longa"], nome="Blusa com macacão", padrao=False,
    tipo="jardineira", cores=["#f3ce4c","#507598"], estampa=False)
PECAS["asas-nadadeiras"] = dict(PECAS["regata"], nome="Asas nadadeiras", padrao=False,
    cores=["#242c39","#414956"], cobre={"tronco":[.12,.80], "braco":[0,9]}, estampa=False)
PECAS["bracos-de-mascote"] = dict(PECAS["asas-nadadeiras"], nome="Braços de mascote", cores=["#71c3c8","#fff4da"])
PECAS["pes-de-mascote"] = dict(PECAS["tenis"], nome="Patas de mascote", padrao=False,
    cores=["#71c3c8","#fff4da"], folga=.003, solta=.001)
PECAS["pes-palmados"] = dict(PECAS["tenis"], nome="Pés palmados", padrao=False,
    cores=["#e5a052","#bf7640"], folga=.004, solta=.001)
PECAS["sapato-com-meiao"] = dict(PECAS["bota-dobrada"], nome="Sapatos com meião", tipo="meiao",
    cores=["#37312b","#e6b845"], folga=.007, solta=.003,
    cortes=[(p,-d,s,lado,True,0) for p,d,s,lado,*_ in perna(.54)], cobre={"perna":[.55,9]})
PECAS["botas-altas"] = dict(PECAS["bota-dobrada"], nome="Botas acima do joelho", folga=.008, solta=.002,
    cores=["#28283e", "#1ccac3"], cortes=[(p, -d, s, lado, False, 0) for p, d, s, lado, *_ in perna(.32)],
    dobra=.017, cobre={"perna":[.335, 9]})
PECAS["botas-ajustadas"] = dict(PECAS["bota-dobrada"], nome="Botas ajustadas", folga=.008, solta=.002)
PECAS["vestido-de-cerimonia"] = dict(PECAS["vestido-de-inverno"], nome="Vestido de cerimônia",
                                     folga=.018, solta=.012, saia=.40, folga_da_saia=.012)

PECAS["tabardo-debrum"] = dict(PECAS["vestido-de-maga"], nome="Tabardo debruado", tipo="tabardo",
                                cores=["#254fa2","#cb4437","#f1e8d7"], saia=.54)
PECAS["camisa-de-naipes"] = dict(PECAS["camiseta"], nome="Camisa de naipes", tipo="naipes", padrao=False,
                                  estampa=False, solta=.012, cores=["#bbdae9","#473453","#e88da2"])
PECAS["calca-fofa"] = dict(PECAS["calca"], nome="Calça bufante", tipo="bufante", padrao=False, solta=0,
                           folga=.010, cores=["#b5d8e7","#d97f97"])


PECAS["quimono-de-treino"] = dict(PECAS["camiseta"], nome="Quimono com munhequeiras",
    cortes=[gola(-.013, .20), barra(.76, faixa=0), *manga(.18)], padrao=False, estampa=False,
    tipo="quimono", interna=True, punhos=(.82,.99), cores=["#ff870b","#0a4487"], solta=.009,
    cobre={"tronco":[.14,.75], "braco":[0,.16]})
PECAS["tunica-de-luta"] = dict(PECAS["camiseta"], nome="Túnica com braçadeiras",
    cortes=[*gola_v(.052,1.3,.65), barra(.77, faixa=0), *manga(.12)], padrao=False, estampa=False,
    tipo="quimono", punhos=(.115,.97), faixas=True, cores=["#643597","#377aca","#ff9b99"], solta=.013,
    cobre={"tronco":[.34,.76], "braco":[0,.10]})
PECAS["regata-com-luvas"] = dict(PECAS["regata"], nome="Regata com luvas longas",
    punhos=(.69,None), estampa=False, cores=["#073360","#f7f7fe"],
    cortes=[gola(-.014, .34), barra(.76, faixa=0), *cava(.018, -.011)], solta=.004,
    sem_debrum=True,
    cobre={"tronco":[.18,.75], "braco":[.71,9]})
PECAS["vestido-duo"] = dict(PECAS["vestido-de-inverno"], nome="Vestido bicolor de gola alta",
    cortes=[gola(-.029,.12), barra(.67, faixa=0), *manga(.985)], saia=.635, tipo="duo", folga_da_anca=.012,
    cores=["#ef567e","#fff7e6"], cobre={"tronco":[.04,.65], "braco":[0,.95]})
PECAS["botas-com-biqueira"] = dict(PECAS["botas-ajustadas"], nome="Botas com biqueira",
    biqueira=True, folga=.012, solta=.001, cores=["#fcfcfc","#e5b55e"])


PECAS["calca-de-luta"] = dict(PECAS["calca-fofa"], nome="Calça bufante curta",
    cortes=[barra(.60, acima=False), *perna(.74)], cobre={"tronco":[.60,1], "perna":[0,.73]})
PECAS["calca-justa"] = dict(PECAS["calca"], nome="Calça justa", padrao=False,
    folga=.003, solta=0, cortes=[barra(.60, acima=False), *perna(.93)],
    cobre={"tronco":[.60,1], "perna":[0,.92]})


PECAS["botas-de-gala"] = dict(PECAS["botas-ajustadas"], nome="Botas de gala", debrum=True,
    folga=.012, solta=.002, cores=["#242333","#e4b550"], dobra=.028)
PECAS["botinhas"] = dict(PECAS["botas-com-biqueira"], nome="Botinhas de punho curto",
    cortes=[(p,-d,s,lado,True,0) for p,d,s,lado,*_ in perna(.8)], cobre={"perna":[.81,9]})
PECAS["tunica-de-cavaleiro"] = dict(PECAS["manga-longa"], nome="Túnica com mangas contrastantes",
    padrao=False, estampa=False, tipo="cavaleiro", cortes=[gola(), barra(.83), *manga(.84)],
    cores=["#fff5df", "#324467", "#885039"], cobre={"tronco":[0,.82], "braco":[0,.82]})
PECAS["casaca-de-gala"] = dict(PECAS["tunica-de-cavaleiro"], nome="Casaca de gala", tipo="gala",
    cortes=[gola(), barra(.89), *manga(.96)], cores=["#fff4d7", "#ac3743", "#d6a352"],
    cobre={"tronco":[0,.88], "braco":[0,.94]})
PECAS["vestido-de-cauda"] = dict(PECAS["vestido-de-inverno"], nome="Vestido com cauda em pétalas",
    tipo="cauda", cortes=[gola(), barra(.66, faixa=0), *manga(.90)], saia=.45,
    folga_da_anca=.014, cores=["#fffaff", "#bd8acb", "#88443b"],
    cobre={"tronco":[0,.65], "braco":[0,.88]})
PECAS["segunda-pele-atletica"] = dict(PECAS["camiseta"], nome="Segunda pele atlética",
    tipo="atletica", padrao=False, estampa=False, camada=1, sem_debrum=True,
    cortes=[gola(-.006, .16), barra(.65, faixa=0), *manga(.80)], folga=.003, solta=0,
    punhos=(.79,.985), cores=["#443657","#963af8","#291831"], cobre={"tronco":[0,.63], "braco":[0,.78]})
PECAS["segunda-pele-de-guerra"] = dict(PECAS["segunda-pele-atletica"], nome="Segunda pele de guerra",
    pintura=True, cores=["#d1c9c4","#6a3e31","#a32626"])
PECAS["regata-de-treino"] = dict(PECAS["regata"], nome="Regata de treino", estampa=False,
    cortes=[gola(.015, .34), barra(.78, faixa=0), *cava(.018, -.011)], solta=.003,
    cobre={"tronco":[.18,.76]})
PECAS["calca-de-punho"] = dict(PECAS["calca-fofa"], nome="Calça com punho no joelho",
    cortes=[barra(.6, acima=False), *perna(.56)], cobre={"tronco":[.6,1], "perna":[0,.55]})


PECAS["bermuda-florida"] = dict(
    PECAS["bermuda"], nome="Bermuda florida", padrao=False, tipo="florida",
    cores=["#c5df36", "#95b632", "#ad79c3"],
)


def copia_do_corpo(nome):
    me = BODY.data.copy()
    ob = bpy.data.objects.new(nome, me)
    bpy.context.collection.objects.link(ob)
    ob.parent = arm
    for g in BODY.vertex_groups:
        ob.vertex_groups.new(name=g.name)
    m = ob.modifiers.new("arm", "ARMATURE"); m.object = arm
    return ob


def cadeia_e_lado(bm, f, lay_r):
    # the chain most of its corners are in (a mean would put a face between trunk (2) and leg (4) in the arm (3))
    rs = [int(round(v[lay_r])) for v in f.verts]
    c = max(set(rs), key=rs.count)
    x = f.calc_center_median().x
    return c, ("L" if x > 0 else "R")


def cortar(ob, d):
    bm = bmesh.new(); bm.from_mesh(ob.data)
    # VRoid's body is split along its UV seams: welded, the garment is one surface (no false edges, no gaps)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-4)
    lay_r = bm.verts.layers.float.get("_REGIAO")
    def bissetar(co, no, chains, lado):
        faces = [f for f in bm.faces if (lambda cl: cl[0] in chains and (lado is None or cl[1] == lado))(cadeia_e_lado(bm, f, lay_r))]
        geom = list({e for f in faces for e in f.edges}) + faces + list({v for f in faces for v in f.verts})
        bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-6, plane_co=co, plane_no=no)
    for (co, no, chains, lado, solta, faixa) in d["cortes"]:
        bissetar(co, no, chains, lado)
        if faixa:   # the trim's inner edge, as clean as the cut
            bissetar(co - no * faixa, no, chains, lado)
    fora = []
    for f in bm.faces:
        c, L = cadeia_e_lado(bm, f, lay_r)
        if c not in d["cadeias"]:
            fora.append(f); continue
        p = f.calc_center_median()
        for (co, no, chains, lado, *_) in d["cortes"]:
            if c in chains and (lado is None or lado == L) and (p - co).dot(no) > 0:
                fora.append(f); break
    bmesh.ops.delete(bm, geom=fora, context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    # keep only the biggest connected pieces (a stray sliver of a finger, a lone face)
    ilhas, visto = [], set()
    for f in bm.faces:
        if f in visto: continue
        pilha, ilha = [f], []
        visto.add(f)
        while pilha:
            g = pilha.pop(); ilha.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h not in visto: visto.add(h); pilha.append(h)
        ilhas.append(ilha)
    maior = max(len(i) for i in ilhas)
    bmesh.ops.delete(bm, geom=[f for i in ilhas if len(i) < maior * 0.15 for f in i], context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.faces.ensure_lookup_table()
    cadeias = [cadeia_e_lado(bm, f, lay_r) for f in bm.faces]
    bm.to_mesh(ob.data); bm.free(); ob.data.update()
    return cadeias


def aneis_da_borda(me):
    """Each vertex's distance in edges from the garment's open edges (0 on them)."""
    n = len(me.vertices)
    viz = [[] for _ in range(n)]
    cont = {}
    for p in me.polygons:
        for k in p.edge_keys:
            cont[k] = cont.get(k, 0) + 1
    for (a, b) in cont:
        viz[a].append(b); viz[b].append(a)
    dist = np.full(n, 99)
    fila = [v for (a, b), c in cont.items() if c == 1 for v in (a, b)]
    for v in fila: dist[v] = 0
    i = 0
    while i < len(fila):
        v = fila[i]; i += 1
        for w in viz[v]:
            if dist[w] > dist[v] + 1:
                dist[w] = dist[v] + 1; fila.append(w)
    borda = np.zeros(n, bool)
    borda[[v for (a, b), c in cont.items() if c == 1 for v in (a, b)]] = True
    return dist, viz, borda


def taubin(co, viz, borda, vezes, fixo=None):
    co = co.copy()
    for k in range(vezes * 2):
        lam = 0.5 if k % 2 == 0 else -0.53
        media = co.copy()
        for i, nb in enumerate(viz):
            if not nb: continue
            nbs = [j for j in nb if borda[j]] if borda[i] else nb   # an edge vertex slides along the edge
            if nbs: media[i] = co[nbs].mean(0)
        delta = (media - co) * lam
        if fixo is not None: delta[fixo] = 0
        co += delta
    return co


def vestir(ob, d, cadeia_da_face):
    me = ob.data
    dist, viz, borda = aneis_da_borda(me)
    me.update()
    co0 = np.array([v.co[:] for v in me.vertices])
    normais = np.array([v.normal[:] for v in me.vertices])
    # smoothed normals: an open edge's own normal leans with its last ring of faces and the edge comes out ragged
    for _ in range(4):
        media = np.array([normais[nb].mean(0) if nb else normais[i] for i, nb in enumerate(viz)])
        normais = media / np.linalg.norm(media, axis=1, keepdims=True)
    # looseness grows towards the loose edges only (a sleeve's end, a shirt's hem), in edge rings from them
    perto = lambda p, co, no, tol=0.004: abs((Vector(p) - co).dot(no)) < tol
    sementes = [i for i in np.where(borda)[0] if any(solta and perto(co0[i], co, no) for (co, no, _, _, solta, _) in d["cortes"])]
    soltura = np.full(len(co0), 99)
    fila = list(sementes)
    for i in fila: soltura[i] = 0
    k = 0
    while k < len(fila):
        v = fila[k]; k += 1
        for w in viz[v]:
            if soltura[w] > soltura[v] + 1:
                soltura[w] = soltura[v] + 1; fila.append(w)
    folga = d["folga"] + d["solta"] * np.clip(1 - soltura / 6.0, 0, 1) ** 2 + 0.004 * d.get("camada", 0)
    if d.get("tipo") == "atletica":
        # Athletic compression top. Sculpt once in rest space so the fit follows
        # every body slider and the folds stay centred through elbow flexion.
        x, z = np.abs(co0[:, 0]), co0[:, 2]
        def volume(cx, cz, rx, rz):
            return np.exp(-((x-cx)/rx)**2 - ((z-cz)/rz)**2)
        frente = np.clip(-normais[:, 1]*1.6, 0, 1)
        tronco = np.clip((.173-x)/.05, 0, 1)
        peitoral = .029 * volume(.060, 1.206, .070, .071)
        abdomen = sum(.012 * volume(.035, h, .031, .025) for h in (1.125, 1.076, 1.027))
        folga += (peitoral + abdomen) * frente * tronco
        folga += .028 * volume(.117, 1.195, .051, .093) * (1 - frente*.65)
        folga += .042 * volume(.152, 1.267, .056, .054)
        folga += .032 * volume(.210, 1.174, .055, .060)
        folga += .012 * volume(.311, 1.080, .052, .059)
        folga += .014 * np.clip((z_tronco(.48) - z)/.044, 0, 1) * tronco
    if d.get("tipo") == "competicao" or d.get("cintura_reta"):
        # Let the fabric hang straight from the rib cage instead of hugging the waist.
        cintura = (co0[:, 2] - z_tronco(.56)) / .089
        folga += .027 * np.exp(-cintura ** 2) * np.abs(normais[:, 0])
    if d.get("cintura_reta"):
        # Keep the cuffs close and give the waistband clearance over trousers.
        braco = np.clip((np.abs(co0[:, 0]) - .15) / .10, 0, 1)
        folga += (1 - braco) * .010 * np.exp(-((co0[:, 2] - z_tronco(.69)) / .077) ** 2)
        folga = folga * (1 - braco) + braco * .014
    if d.get("tipo") == "bufante":
        # Full through the thigh and calf, gathered back to the body at the ankle.
        joelho, tornozelo = O["L_LowerLeg"].z, O["L_Foot"].z
        altura = np.clip((co0[:,2]-tornozelo)/(O["L_UpperLeg"].z-tornozelo),0,1)
        folga += .036*np.sin(np.pi*altura)**.8*(1+.25*np.cos((co0[:,2]-joelho)*24))
    if d.get("tipo") == "bufante" and d["cobre"]["perna"][1] < .8:
        folga *= np.clip((co0[:,2] - co0[:,2].min()) / .075, .25, 1)
    keys = me.shape_keys.key_blocks
    base = np.array([v.co[:] for v in keys["Basis"].data])
    for kb in keys:
        orig = np.array([v.co[:] for v in kb.data])
        co = taubin(orig, viz, borda, d.get("suave", 12))
        # never inside the skin: at least `folga` out along the skin's normal from where it was
        dentro = ((co - orig) * normais).sum(1)
        co = co + normais * (folga - np.minimum(dentro, 0))[:, None]
        if d.get("tipo") == "atletica":
            # Blend the shoulder and chest volumes without moving seams.
            for _ in range(3):
                media = np.array([co[nb].mean(0) if nb else co[i] for i, nb in enumerate(viz)])
                co[~borda] += .49 * (media-co)[~borda]
            dentro = ((co-orig)*normais).sum(1)
            co += normais * np.maximum(.004-dentro, 0)[:, None]
        if d.get("tipo") in ("calcado", "bota"):
            co = calcado(co, base)
            if d.get("biqueira"):
                # Keep a round toe box even on short builds where the legs compress.
                piso = base[:, 2].min()
                z = co[:, 2] - piso
                co[:, 2] += .032 * np.clip(z/.036, 0, 1) * np.clip((.13-z)/.078, 0, 1)
        kb.data.foreach_set("co", co.reshape(-1))
    me.vertices.foreach_set("co", np.array([v.co[:] for v in keys["Basis"].data]).reshape(-1))
    # materials: T1 the garment, T2 its trims (a band along each trimmed cut, or a shoe's sole)
    me.materials.clear()
    for nome, c in (("T1", d["cores"][0]), ("T2", d["cores"][1] if len(d["cores"]) > 1 else d["cores"][0])):
        m = bpy.data.materials.new(nome)
        h = c.lstrip("#"); m.diffuse_color = (*[int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], 1)
        me.materials.append(m)
    zs = co0[:, 2]
    for p in me.polygons:
        if d.get("tipo") == "calcado":
            continue
        c = Vector(co0[list(p.vertices)].mean(0))
        cad = cadeia_da_face[p.index]
        faixa = any(f and cad[0] in ch and (ld is None or ld == cad[1]) and -f - 1e-4 <= (c - co).dot(no) <= 1e-4
                    for (co, no, ch, ld, _, f) in d["cortes"])
        if d.get("tipo") == "jardineira":
            p.material_index = int(cad[0] != BRACO and c.z < z_tronco(.25))
        else:
            p.material_index = int(faixa and not d.get("sem_debrum"))
    if d.get("tipo") in ("florida", "atletica", "cavaleiro", "gala", "cauda", "alfaiataria", "gravata", "competicao", "zenith", "suspensorio", "marinheiro", "cardiga", "colete", "maga", "beca", "jaqueta", "xadrez", "triangulos", "cruzada", "tabardo", "naipes"):
        me.materials.append(bpy.data.materials.new("T3"))
    if d.get("tipo") in ("florida", "atletica", "cavaleiro", "gala", "cauda", "duo", "quimono", "bicolor", "losangos", "alfaiataria", "gravata", "competicao", "zenith", "suspensorio", "marinheiro", "cardiga", "meiao", "colete", "bota", "maga", "beca", "jaqueta", "xadrez", "triangulos", "cruzada", "tabardo", "naipes", "aberto", "sandalia", "listras", "cintura-alta"):
        paineis_da_roupa(ob, d)
    if d.get("tipo") == "calcado":
        sola(ob)
    for nome in ("_REGIAO", "_AO_LONGO"):
        if nome in me.attributes: me.attributes.remove(me.attributes[nome])
    for p in me.polygons: p.use_smooth = True


def paineis_da_roupa(ob, d):
    """Cut material boundaries on the fitted mesh so colours also follow its morphs."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    def dividir(ponto, normal):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-6,
                               plane_co=ponto, plane_no=normal)
    vertical = Vector((0, 0, 1))
    if d["tipo"] == "florida":
        # Recorte a flor no tecido para que acompanhe o volume e a flexão da coxa.
        # Cada corte só precisa atingir as faces ao longo de uma aresta da pétala.
        for x, z, fase in ((-.082, .883, .2), (.067, .738, -.35), (.10, .964, .34), (-.126, .612, .1)):
            pontos = []
            for i in range(20):
                a = i * math.pi / 10
                r = (.52, .91, 1, .91)[i % 4]
                pontos.append((x + .052*r*math.cos(a+fase), z + .078*r*math.sin(a+fase)))
            bordas = list(zip(pontos, pontos[1:] + pontos[:1]))
            for (x1, z1), (x2, z2) in bordas:
                faces = [f for f in bm.faces if any(v.co.x >= min(x1, x2) for v in f.verts)
                         and any(v.co.x <= max(x1, x2) for v in f.verts)
                         and any(v.co.z >= min(z1, z2) for v in f.verts)
                         and any(v.co.z <= max(z1, z2) for v in f.verts)]
                arestas = {e for f in faces for e in f.edges}
                vertices = {v for e in arestas for v in e.verts}
                bmesh.ops.bisect_plane(bm, geom=faces+list(arestas)+list(vertices),
                                       plane_co=(x1, 0, z1), plane_no=Vector((z2-z1, 0, x1-x2)).normalized(),
                                       dist=1e-6)
            for f in bm.faces:
                c = f.calc_center_median()
                if abs(c.x - x) <= .052 and abs(c.z - z) <= .078 and sum(
                    (z1 > c.z) != (z2 > c.z) and c.x < x1 + (c.z-z1)*(x2-x1)/(z2-z1)
                    for (x1, z1), (x2, z2) in bordas
                ) % 2:
                    f.material_index = 2
    elif d["tipo"] == "atletica":
        # Shallow chevrons model the lower edge of each muscle in a third shade.
        # Only split the front of the shirt. The back and sleeves stay continuous.
        def corte(x, z, inclinacao):
            faces = [f for f in bm.faces if f.calc_center_median().y < 0 and
                     abs(f.calc_center_median().x) < .165]
            arestas = {e for f in faces for e in f.edges}
            vertices = {v for e in arestas for v in e.verts}
            bmesh.ops.bisect_plane(bm, geom=faces+list(arestas)+list(vertices),
                                   plane_co=(x,0,z), plane_no=Vector((inclinacao,0,1)).normalized(),
                                   dist=1e-6)
        for lado in (-1, 1):
            for h, k in ((.162,.20),(.176,.20),(.255,.98),(.267,.98)):
                corte(0, TOPO-h, lado*k)
            for h in (.221, .273):
                corte(0, TOPO-h, lado*.16)
                corte(0, TOPO-h-.012, lado*.04)
            corte(lado*.062, TOPO-.31, lado*12)
            corte(lado*.004, TOPO-.12, -lado*22)
        corte(0, TOPO-.095, 0)
        if d.get("pintura"):
            # Two oblique stripes meeting over the sternum. Upper sweep wraps over
            # the left shoulder. The right side has a single armoured sleeve.
            for h, k in ((.111,.71),(.172,.71),(.116,-1.51),(.216,-1.51)):
                dividir((0,0,TOPO-h), Vector((-k,0,1)).normalized())
            dividir((0,0,TOPO-.137), vertical)
            for x in (-.110, .15):
                dividir((x,0,0), (1,0,0))
            for lado in ("L","R"):
                for t in (.24,.295,.60,.645,.707,.736):
                    dividir(*na_cadeia(BRACO, lado, t))
        dividir((0,0,z_tronco(.555)), vertical)
        for f in bm.faces:
            c = f.calc_center_median()
            h, x = TOPO-c.z, abs(c.x)
            if c.z < z_tronco(.555) and x < .17:
                f.material_index = 1
                continue
            if d.get("pintura"):
                lado = "L" if c.x > 0 else "R"
                if x > .15:
                    def depois(t):
                        p, n = na_cadeia(BRACO, lado, t)
                        return (c-p).dot(n) > 0
                    if depois(.60):
                        f.material_index = 2 if not depois(.645) or (depois(.707) and not depois(.736)) else 1
                    elif not depois(.295):
                        f.material_index = 1 if lado=="R" else 2
                    continue
                if c.x < -.110 and h < .137:
                    f.material_index = 1
                    continue
                faixa = (.111 < h+.71*c.x < .172 if h < .137 else .116 < h-1.51*c.x < .216)
                if faixa and (c.y < 0 or h < .137):
                    f.material_index = 2
                    continue
            if c.y > -.048 or x > .14:
                continue
            peitoral = .162+.20*x < h < min(.176+.20*x, .267-.98*x)
            lateral = .255-.98*x < h < .267-.98*x and x < .125 and h < .176+.20*x
            abdomen = x < .062+(.31-h)/12 and any(z+.16*x < h < z+.012+.04*x for z in (.221,.273))
            centro = .095 < h < .163 and x < .004+(.12-h)/22
            if peitoral or lateral or abdomen or centro:
                f.material_index = 1 if d.get("pintura") else 2
    elif d["tipo"] in ("cavaleiro", "gala", "cauda"):
        # The waist, front placket and lining keep the skin weights of the original surface.
        for z in (.54, .625):
            dividir((0,0,z_tronco(z)), vertical)
        for lado in (-1,1):
            for x in (.005, .061, .069, .15):
                dividir((lado*x,0,0), (1,0,0))
            dividir((0,0,z_tronco(.50)), (lado*2.36,0,1))
        for f in bm.faces:
            c = f.calc_center_median()
            x = abs(c.x)
            frente = c.y < O["J_Bip_C_Neck"].y
            if d["tipo"] == "cavaleiro":
                f.material_index = int(not f.material_index) if x > .15 else 2 if z_tronco(.625)<c.z<z_tronco(.54) else 0
            elif d["tipo"] == "gala":
                painel = frente and x < .069
                f.material_index = 2 if (painel and (x < .005 or x > .061)) or f.material_index else int(painel)
            else:
                f.material_index = int(frente and c.z > z_tronco(.50)+x*2.36)
    elif d["tipo"] == "duo":
        dividir((0,0,z_tronco(.41)), vertical)
        for f in bm.faces:
            c = f.calc_center_median()
            f.material_index = int(c.z < z_tronco(.41) and abs(c.x) < .19)
    elif d["tipo"] == "quimono":
        # A sash follows the waist. The inner shirt shows inside a V on the chest.
        dividir((0,0,z_tronco(.625)), vertical)
        camada = d.get("interna", False)
        if camada:
            dividir((0,0,0), (1,0,0))
            for lado in (-1,1):
                dividir((0,0,TOPO-.203), (lado*1.92,0,1))
        for f in bm.faces:
            c = f.calc_center_median()
            decote = c.y < O["J_Bip_C_Neck"].y and c.z > TOPO-.203+1.92*abs(c.x)
            f.material_index = int(c.z < z_tronco(.625) or (camada and (decote or f.material_index)))
    elif d["tipo"] in ("bicolor", "losangos"):
        dividir((0,0,0), (1,0,0))
        centros = [(.043,.107), (.094,.154), (.046,.204)] if d["tipo"] == "losangos" else []
        for x, h in centros:
            for lado in (-1,1):
                for corte in (-.041,.041):
                    dividir((x,0,TOPO-h+corte),Vector((lado*1.52,0,1)).normalized())
        for f in bm.faces:
            c = f.calc_center_median()
            marca = any(abs(c.x-x)*1.52 + abs(TOPO-c.z-h) < .041 for x,h in centros)
            f.material_index = int((c.x > 0) != marca)
    elif d["tipo"] == "alfaiataria":
        # Front panels, lapels and tie follow the jacket, including on the belly morph.
        dividir((0,0,0),(1,0,0))
        for lado in (-1,1):
            for h,k in [(.35, 2.62),(.393,2.36),(.086,-.75),(.233,.88),(-.05,-10)]:
                dividir((0,0,TOPO-h),Vector((-lado*k,0,1)).normalized())
        for f in bm.faces:
            c = f.calc_center_median()
            h,x = TOPO-c.z,abs(c.x)
            f.material_index = 0
            if c.y < O["J_Bip_C_Neck"].y and h < .35-2.62*x:
                f.material_index = 2 if h < .086+.75*x or (h < .233-.88*x and h > 10*x-.05) else 1
            elif c.y < O["J_Bip_C_Neck"].y and h < .393-2.36*x:
                f.material_index = 2
    elif d["tipo"] == "gravata":
        # The tie, knot and folded collar are part of the surface, including
        # on the chest and belly morphs. Distances measured down from the neck.
        def costura(h, slope):
            for side in (-1, 1):
                dividir((0, 0, TOPO-h), Vector((side*slope, 0, 1)).normalized())
        dividir((0, 0, 0), (1, 0, 0))
        costura(.09, -.78)
        costura(.055, .67)
        costura(.116, -1.52)
        costura(.287, -.98)
        costura(-.053, 10)
        if d.get("cracha"):
            for x in (.05, .109):
                dividir((x, 0, 0), (1, 0, 0))
            for h in (.115, .142):
                dividir((0, 0, TOPO-h), vertical)
        for face in bm.faces:
            c = face.calc_center_median()
            x, h = abs(c.x), TOPO-c.z
            if c.y < 0:
                if h < .287-.98*x and (h > 10*x-.053 or (.055+.67*x < h < .09-.78*x)):
                    face.material_index = 1
                elif d.get("cracha") and .05 < c.x < .109 and .115 < h < .142:
                    face.material_index = 1
                elif h < .116-1.52*x:
                    face.material_index = 2
    elif d["tipo"] == "competicao":
        # Tonal panels below the shoulder yoke, with a dark seam around each sleeve.
        peito = z_tronco(.15)
        dividir((0, 0, peito), vertical)
        largura = .031
        for i in range(-4, 4):
            dividir(((i + .5) * largura, 0, 0), (1, 0, 0))
        ombro = O["L_UpperArm"].x + .009
        ponta_gola = z_tronco(.075)
        dividir((0, 0, 0), (1, 0, 0))
        for lado in (-1, 1):
            dividir((0, 0, ponta_gola), (-lado * 1.45, -.44, 1))
            for inicio in (ombro, ombro + .018):
                dividir((lado * inicio, 0, peito), (lado, 0, -.32))
        for f in bm.faces:
            c = f.calc_center_median()
            costura = abs(c.x) - .32 * (c.z - peito)
            if c.z > ponta_gola + 1.45 * abs(c.x) + .44 * c.y:
                f.material_index = 1
            elif c.z >= peito and ombro < costura < ombro + .018:
                f.material_index = 1
            elif not f.material_index and c.z < peito and abs(c.x) < 3.5 * largura and round(abs(c.x) / largura) % 2:
                f.material_index = 2
    elif d["tipo"] in ("listras", "cintura-alta"):
        niveis = (.25, .43, .61, .79) if d["tipo"] == "listras" else (.48,)
        alturas = [z_tronco(n) for n in niveis]
        for z in alturas:
            dividir((0, 0, z), vertical)
        for f in bm.faces:
            f.material_index = sum(f.calc_center_median().z < z for z in alturas) % 2
    elif d["tipo"] == "zenith":
        # Contrast sleeves and two narrow chevron seams dipping towards the crystal.
        ombro = abs(O["L_UpperArm"].x) * .89
        peito = z_tronco(.40)
        for lado in (-1, 1):
            dividir((lado*ombro,0,0), (1,0,0))
            for h in (0,.010):
                dividir((0,0,peito+h), (-lado*.45,0,1))
        for f in bm.faces:
            c = f.calc_center_median()
            h = c.z - peito - .45*abs(c.x)
            f.material_index = 1 if abs(c.x) > ombro else 2 if 0 < h < .010 else 0
    elif d["tipo"] == "suspensorio":
        alturas = [z_tronco(n/12) for n in range(1,11)]
        for z in alturas:
            dividir((0,0,z), vertical)
        inclinacoes = (.36, -.12)  # os dois tirantes passam pelo mesmo ombro
        for inclinacao in inclinacoes:
            for x in (.064,.085):
                dividir((x,0,TOPO),(1,0,-inclinacao))
        for f in bm.faces:
            c = f.calc_center_median()
            faixa = any(.064 < c.x-inclinacao*(c.z-TOPO) < .085 for inclinacao in inclinacoes)
            f.material_index = 2 if faixa else sum(c.z < z for z in alturas) % 2
    elif d["tipo"] == "marinheiro":
        # Twin gold stripes across the V collar, plus the red neckerchief down its centre.
        peito = z_tronco(.38)
        for lado in (-1,1):
            for h in (0,.010,.021,.031):
                dividir((0,0,peito+h),(-lado*.74,0,1))
            dividir((lado*.017,0,peito),(1,0,0))
        for z in (z_tronco(.18),z_tronco(.60)):
            dividir((0,0,z),vertical)
        for f in bm.faces:
            c = f.calc_center_median()
            h = c.z-peito-.74*abs(c.x)
            lenco = abs(c.x)<.017 and z_tronco(.60)<c.z<z_tronco(.18) and c.y<O["J_Bip_C_Neck"].y
            f.material_index = 2 if lenco else int(0<h<.010 or .021<h<.031)
    elif d["tipo"] == "cardiga":
        for z in (z_tronco(.09), z_tronco(.16)):
            dividir((0,0,z),vertical)
        dividir((.056,0,z_tronco(.25)),(1,0,-.22))
        for f in bm.faces:
            c = f.calc_center_median()
            manga = c.x-.22*(c.z-z_tronco(.25)) > .056
            f.material_index = 2 if c.z>z_tronco(.09) else int(manga or c.z>z_tronco(.16))
    elif d["tipo"] == "meiao":
        tornozelo = O["L_Foot"].z + .023
        dividir((0,0,tornozelo),vertical)
        for f in bm.faces:
            f.material_index = int(f.calc_center_median().z > tornozelo)
    elif d["tipo"] == "bota":
        if d.get("biqueira"):
            ponta = O["L_Foot"].y * .42 + O["L_ToeBase_end"].y * .58
            dividir((0,ponta,0), (0,1,0))
        dobra = max(v.co.z for v in bm.verts) - d.get("dobra", .052)
        dividir(Vector((0, 0, dobra)), vertical)
        if d.get("debrum"):
            for z in (.018,.118,.137):
                dividir((0,0,z), vertical)
        for f in bm.faces:
            c = f.calc_center_median()
            f.material_index = int(c.y < ponta if d.get("biqueira") else c.z >= dobra)
            if d.get("debrum") and (.118 < c.z < .137 or c.z < .018):
                f.material_index = 1
    elif d["tipo"] == "sandalia":
        piso = min(v.co.z for v in bm.verts)
        tornozelo = O["L_Foot"].y
        dedos = O["L_ToeBase_end"].y
        faixas = [tornozelo + (dedos - tornozelo)*t for t in (.35,.58)]
        dividir((0,0,piso+.018), vertical)
        for y in faixas:
            dividir((0,y,0), (0,1,0))
        for f in bm.faces:
            f.material_index = int(f.calc_center_median().z < piso+.018)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if not f.material_index and
                                   not min(faixas) <= f.calc_center_median().y <= max(faixas)], context="FACES")
    elif d["tipo"] in ("aberto","beca","jaqueta","xadrez","triangulos"):
        tipo = d["tipo"]
        eixo = Vector((1,0,0))
        abertura = {"aberto": .042, "beca": .046, "jaqueta": .005, "xadrez": .036, "triangulos": .036}[tipo]
        for x in (-abertura, abertura):
            dividir((x,0,0), eixo)
        if d.get("clinico"):
            for lado in (-1, 1):
                for h, k in ((.131, 2.92), (.27, 2.76), (.239, 2.76)):
                    dividir((0, 0, TOPO-h), Vector((lado*k,0,-1)).normalized())
        elif tipo == "beca":
            for x in (-.010,.010):
                dividir((x,0,0), eixo)
            dividir((0,0,z_tronco(.38)), vertical)
        if tipo == "jaqueta":
            dividir((0,0,z_tronco(.22)), vertical)
            if d.get("xadrez_interno"):
                for lado in (-1, 1):
                    dividir((0, 0, TOPO-.36), Vector((lado*3.85,0,-1)).normalized())
                for x in range(-3,4):
                    dividir((x*.026,0,0), eixo)
                for i in range(1,12):
                    dividir((0,0,TOPO-.026*i), vertical)
        if tipo == "xadrez":
            passo = .063
            for i in range(math.floor(min(v.co.x for v in bm.verts)/passo)+1,
                           math.ceil(max(v.co.x for v in bm.verts)/passo)):
                dividir((i*passo,0,0), eixo)
            for i in range(math.floor(min(v.co.z for v in bm.verts)/passo)+1,
                           math.ceil(max(v.co.z for v in bm.verts)/passo)):
                dividir((0,0,i*passo), vertical)
        if tipo == "triangulos":
            passo = .11
            # Intersect three families of planes so the little triangles deform with the cloth.
            for nx,nz in [(0,1),(1.65,1),(-1.65,1)]:
                valores = [nx*v.co.x+nz*v.co.z for v in bm.verts]
                for i in range(math.floor(min(valores)/passo), math.ceil(max(valores)/passo)+1):
                    dividir((0,0,i*passo),Vector((nx,0,nz)).normalized())
        remover = []
        for f in bm.faces:
            c = f.calc_center_median()
            frente = c.y < O["J_Bip_C_Neck"].y and abs(c.x) < abertura
            if tipo == "aberto" and frente:
                remover.append(f)
            elif d.get("clinico"):
                h, x = TOPO-c.z, abs(c.x)
                f.material_index = int(frente or f.material_index == 1)
                if c.y < 0 and h < .131-2.92*x:
                    f.material_index = 2
                elif c.y < 0 and .239 < h+2.76*x < .27:
                    f.material_index = 2
            elif tipo == "beca":
                f.material_index = 2 if frente and abs(c.x)<.010 and c.z>z_tronco(.38) else int(frente)
            elif tipo == "jaqueta" and d.get("xadrez_interno"):
                h = TOPO-c.z
                if c.y < 0 and h < .36-3.85*abs(c.x):
                    f.material_index = 1 + (math.floor(c.x/.026) + math.floor(h/.026)) % 2
                else:
                    f.material_index = 2 if frente else 0
            elif tipo == "jaqueta":
                f.material_index = 2 if frente else int(c.z > z_tronco(.22) or f.material_index == 1)
            elif tipo == "triangulos":
                coluna = round(c.x*1.65/passo)
                local_x = abs(c.x*1.65/passo-coluna)
                local_z = (c.z/passo)%1
                f.material_index = 2 if frente else int(local_x < .5 and local_z < .59 and local_x < local_z)
            elif tipo == "xadrez":
                f.material_index = 2 if frente else (math.floor(c.x/passo)+math.floor(c.z/passo)) % 2
        if remover:
            bmesh.ops.delete(bm, geom=remover, context="FACES")
    elif d["tipo"] == "tabardo":
        cavas = [(p,n) for p,n,*_ in cava()]
        for p,n in cavas:
            dividir(p,n)
            dividir(p-n*.012,n)
        for x in (-.009,.009):
            dividir((x,0,0),(1,0,0))
        for f in bm.faces:
            c=f.calc_center_median()
            ombro=max((c-p).dot(n) for p,n in cavas)
            frente=c.y < O["J_Bip_C_Neck"].y
            f.material_index = 2 if ombro>0 else int(ombro>-.012 or (frente and abs(c.x)<.009) or f.material_index==1)
    elif d["tipo"] == "naipes":
        # Cut the silhouettes directly into the shirt. Both suits keep their
        # shape and stay flush when the viewer changes the body sliders.
        clube=[(-.22,-.51),(.22,-.51),(.10,-.17),(.38,-.23),(.49,-.07),(.46,.12),(.30,.21),(.14,.13),
               (.24,.32),(.14,.51),(-.09,.55),(-.24,.38),(-.18,.13),(-.34,.20),(-.49,.10),(-.48,-.11),(-.30,-.23),(-.10,-.16)]
        espada=[(0,.57),(.45,.13),(.51,-.07),(.39,-.24),(.19,-.26),(.08,-.13),(.22,-.51),(-.22,-.51),
                (-.08,-.13),(-.24,-.26),(-.43,-.21),(-.51,-.02),(-.41,.18)]
        for x0,contorno in [(-.058,clube),(.058,espada)]:
            pts=[(x0+.074*x,z_tronco(.285)+.083*z) for x,z in contorno]
            for (x,z),(xx,zz) in zip(pts,pts[1:]+pts[:1]):
                # Limit the bisect to the local panel; full planes would split the back and sleeves.
                painel=[f for f in bm.faces if any(abs(v.co.x-x0)<.065 and abs(v.co.z-z_tronco(.285))<.075
                                                    and v.co.y<O["J_Bip_C_Neck"].y for v in f.verts)]
                geom=set(painel)
                for f in painel:
                    geom.update(f.edges)
                    geom.update(f.verts)
                bmesh.ops.bisect_plane(bm,geom=list(geom),dist=1e-6,plane_co=(x,0,z),
                                       plane_no=Vector((zz-z,0,x-xx)).normalized())
            for f in bm.faces:
                c=f.calc_center_median()
                if c.y >= O["J_Bip_C_Neck"].y: continue
                dentro=False
                for (x,z),(xx,zz) in zip(pts,pts[1:]+pts[:1]):
                    if (z>c.z)!=(zz>c.z) and c.x < x+(xx-x)*(c.z-z)/(zz-z):
                        dentro=not dentro
                if dentro: f.material_index=1
        for f in bm.faces:
            if f.material_index==1 and abs(f.calc_center_median().x)>.11:
                f.material_index=2
    elif d["tipo"] == "cruzada":
        base = z_tronco(.30)
        for sinal in (-1,1):
            for delta in (-.010,.010):
                dividir((0,0,base+delta),Vector((sinal*1.9,0,1)).normalized())
        for f in bm.faces:
            c=f.calc_center_median()
            gola = c.y < O["J_Bip_C_Neck"].y and c.z > base-.06 and (abs(c.x*1.9-(c.z-base))<.012 or (c.z>base and abs(c.x*1.9+(c.z-base))<.012))
            f.material_index=int(gola or f.material_index == 1)
    elif d["tipo"] == "maga":
        faixas = [(z_tronco(t+.026), z_tronco(t)) for t in (.19, .30, .41)]
        meia_largura = .062
        for x in (-meia_largura, meia_largura):
            dividir(Vector((x,0,0)), Vector((1,0,0)))
        for baixo, alto in faixas:
            for z in (baixo, alto):
                dividir(Vector((0,0,z)), vertical)
        for f in bm.faces:
            c = f.calc_center_median()
            if abs(c.x) < meia_largura and c.y < O["J_Bip_C_Neck"].y and any(a < c.z < b for a,b in faixas):
                f.material_index = 2
    else:
        faixa = [z_tronco(t) for t in (.78, .66)]
        for z in faixa:
            dividir(Vector((0, 0, z)), vertical)
        abertura = .041
        for x in (-abertura, abertura):
            dividir(Vector((x, 0, 0)), Vector((1, 0, 0)))
        cavas = [(p, n) for p, n, *_ in cava()]
        for ponto, normal in cavas:
            dividir(ponto, normal)
        for f in bm.faces:
            c = f.calc_center_median()
            no_tronco = all((c - ponto).dot(normal) < 0 for ponto, normal in cavas)
            abertura_frontal = c.y < O["J_Bip_C_Neck"].y and abs(c.x) < abertura
            f.material_index = int(no_tronco and not abertura_frontal)
            if no_tronco and faixa[0] < c.z < faixa[1]:
                f.material_index = 2
    bm.to_mesh(ob.data)
    bm.free()


def sola(ob, alto=0.014):
    """A shoe's sole: everything under a clean line `alto` over the floor, in the second colour."""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    piso = min(v.co.z for v in bm.verts)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-6,
                           plane_co=Vector((0, 0, piso + alto)), plane_no=Vector((0, 0, 1)))
    for f in bm.faces:
        f.material_index = 1 if f.calc_center_median().z < piso + alto else 0
    bm.to_mesh(ob.data); bm.free(); ob.data.update()


def calcado(co, base):
    """A sneaker from the foot's skin: each point of the foot's shell moved onto a rounded box around the foot's axis
    (wider at the ball, a round toe a little past the toes, a tall heel), the bottom flat on the floor. The ankle's
    opening keeps its own shape."""
    out = co.copy()
    piso = base[:, 2].min()
    n = 3.2   # the box's roundness (2 an ellipse, more a box)
    for L in "LR":
        A, T = O[f"{L}_Foot"], O[f"{L}_ToeBase_end"]
        f = Vector((T.x - A.x, T.y - A.y, 0)).normalized()
        lat = Vector((0, 0, 1)).cross(f)
        lado = (base[:, 0] > 0) if L == "L" else (base[:, 0] <= 0)
        idx = np.where(lado)[0]
        rel = co[idx] - np.array([A.x, A.y, piso])
        x = rel @ np.array(f[:]); y = rel @ np.array(lat[:]); z = rel[:, 2]
        x0, x1 = x.min() - 0.006, x.max() + 0.022
        u = np.clip((x - x0) / (x1 - x0), 0, 1)
        meia = 0.037 * (0.82 + 0.3 * np.sin(np.pi * np.clip(u * 1.15, 0, 1)) ** 0.7)   # half width
        alto = 0.056 - 0.02 * np.clip((u - 0.45) / 0.55, 0, 1) ** 1.3                  # height of the box
        zc = alto / 2
        a = np.arctan2(z - zc, y)
        r = 1 / ((np.abs(np.cos(a)) / meia) ** n + (np.abs(np.sin(a)) / (alto / 2)) ** n) ** (1 / n)
        ny = r * np.cos(a); nz = zc + r * np.sin(a)
        nx = x0 + u * (x1 - x0)
        # the ankle's collar: the higher up the shell, the more it keeps its own place
        keep = np.clip((z - 0.062) / 0.035, 0, 1)[:, None]
        alvo = np.array([A.x, A.y, piso]) + np.outer(nx, f[:]) + np.outer(ny, lat[:]) + np.outer(np.maximum(nz, 0), [0, 0, 1])
        out[idx] = alvo * (1 - keep) + co[idx] * keep
    out[:, 2] = np.maximum(out[:, 2], piso - 0.004)
    return out


def fundo_da_gola(ob, d):
    """How far down the trunk (its coordinate t) the collar opens, from the cut garment's open edge on a collar plane
    (a cut of the neck's chain), or None. The runtime hides the skin under the garment only below it: hidden above
    it, the opening showed the background through a gap between the neck and the collar."""
    golas = [(co, no) for (co, no, ch, *_r) in d["cortes"] if PESCOCO in ch]
    if not golas:
        return None
    me = ob.data
    cont = {}
    for pl in me.polygons:
        for k in pl.edge_keys:
            cont[k] = cont.get(k, 0) + 1
    borda = {v for (a, b), c in cont.items() if c == 1 for v in (a, b)}
    zs = [me.vertices[i].co.z for i in borda
          if any(abs((me.vertices[i].co - co).dot(no)) < 2e-3 for (co, no) in golas)]
    return (TOPO - min(zs)) / (TOPO - VIRILHA) if zs else None


def saia_da_tunica(id_, d):
    """Fit the waist and hips to each body morph. The lower rings flare and follow the thighs."""
    n = 48
    cintura = z_tronco(.61)
    barra_z = d["saia"]
    altura = cintura - barra_z
    niveis = [0, .012, .065, .08, .25, .46, .7, .90, .96, 1]
    dobra = d.get("dobra_do_cinto", 0)
    if dobra:
        niveis.insert(0, 0)
    fase = np.arange(n) * (2 * math.pi / n)
    zona = np.array([x.value for x in BODY.data.attributes["_REGIAO"].data])
    corpo = (zona == TRONCO) | (zona == PERNA)
    keys = BODY.data.shape_keys.key_blocks
    base = np.array([v.co[:] for v in keys["Basis"].data])
    cintura_mask = corpo & (abs(base[:, 2] - cintura) < .035)
    anca_mask = corpo & (abs(base[:, 2] - O["L_UpperLeg"].z) < .048)

    def aneis(key):
        co = np.array([v.co[:] for v in key.data])
        def medidas(mask):
            pontos = co[mask]
            return np.array([max(abs(pontos[:, 0]))+.025, -min(pontos[:, 1])+.028, max(pontos[:, 1])+.028])
        cima, anca = medidas(cintura_mask), medidas(anca_mask)
        cima += d.get("folga_da_saia", 0)
        anca += d.get("folga_da_anca", d.get("folga_da_saia", 0))
        vertices = []
        for j, t in enumerate(niveis):
            ate_anca = min(1, t*altura/.13)
            rx, frente, costas = cima*(1-ate_anca) + anca*ate_anca
            if dobra and j == 0:
                rx, frente, costas = rx-dobra, frente-dobra, costas-dobra
            drapeado = max(0, t*altura-.10)
            if d.get("tipo") in ("duo", "cauda"):
                drapeado *= .38
            onda = 1+.025*t*np.cos(10*fase)
            xs = (rx + drapeado*.28)*np.cos(fase)*onda
            ys = (np.where(np.sin(fase)<0, frente, costas)+drapeado*.24)*np.sin(fase)*onda
            alturas = np.full(n, cintura-t*altura)
            if d.get("tipo") == "cauda":
                # A short lined front fans into long, scalloped tails at the back.
                frente_curta = np.clip(.34 - .70*np.sin(fase), 0, 1)
                alturas += t**1.5 * (.271*frente_curta - .016*t**2*np.cos(10*fase))
            if d.get("petalas"):
                alturas -= .031 * t**3 * (.5+.5*np.cos(6*fase))
            vertices.extend(zip(xs,ys,alturas))
        return np.array(vertices)

    faces = []
    for j in range(len(niveis)-1):
        for i in range(n):
            a = fase[i] + math.pi/n
            if d.get("tipo") == "tabardo" and j >= 4 and abs(math.sin(a)) < .30:
                continue
            if d.get("tipo") == "beca" and math.sin(a)<0 and abs(math.cos(a))<.26:
                continue  # the open robe reveals the trousers as the legs move
            k = (i+1)%n
            faces.append((j*n+i,(j+1)*n+i,(j+1)*n+k,j*n+k))
    me = bpy.data.meshes.new(id_+"-saia")
    me.from_pydata(aneis(keys["Basis"]).tolist(), [], faces)
    ob = bpy.data.objects.new(me.name, me)
    bpy.context.collection.objects.link(ob)
    ob.parent = arm
    for i in range(3):
        mat = bpy.data.materials.new(f"T{i+1}")
        mat.diffuse_color = (.6,.35,.35,1)
        me.materials.append(mat)
    for f in me.polygons:
        j = f.index//n
        if d.get("tipo") == "cauda":
            ang = fase[f.index % n] + math.pi/n
            f.material_index = 2 if j < 3 else int(math.sin(ang)<-.89 or j == len(niveis)-3)
        elif d.get("tipo") == "duo":
            f.material_index = 1
        elif d.get("tipo") == "tabardo":
            j, i = divmod(f.vertices[0], n)
            angulo = fase[i] + math.pi/n
            lateral = abs(math.sin(angulo))
            f.material_index=int(j>=len(niveis)-3 or abs(math.cos(angulo))<.10 or (j>=4 and lateral<.42))
        elif d.get("tipo") == "beca":
            f.material_index = 0
        else:
            f.material_index = 2 if j < 3 + bool(dobra) else 1 if j>=len(niveis)-3 else 0
        f.use_smooth = True
    pelvis = ob.vertex_groups.new(name="J_Bip_C_Hips")
    pernas = [ob.vertex_groups.new(name=f"J_Bip_{lado}_UpperLeg") for lado in ["R","L"]]
    for j,t in enumerate(niveis):
        peso = .72 * t**1.45
        for i,a in enumerate(fase):
            idx=[j*n+i]
            esquerda=float(np.clip(.5+1.7*math.cos(a),0,1))
            pelvis.add(idx,1-peso,"REPLACE")
            for g,w in zip(pernas,[1-esquerda, esquerda]):
                if w*peso: g.add(idx,w*peso,"REPLACE")
    ob.shape_key_add(name="Basis")
    for key in list(keys)[1:]:
        k = ob.shape_key_add(name=key.name,from_mix=False)
        k.data.foreach_set("co",aneis(key).reshape(-1))
    mod=ob.modifiers.new("Armature","ARMATURE")
    mod.object=arm
    return ob


def punhos(id_, d):
    """A separate cut preserves bare elbows and the original finger weights inside gloves."""
    inicio, fim = d["punhos"]
    cortes = [(p,-n,ch,l,False,0) for p,n,ch,l,*_ in manga(inicio)]
    if fim:
        cortes.extend(manga(fim))
    molde = dict(cadeias={BRACO}, cortes=cortes, suave=2, solta=0,
                 folga=.005 if fim else .002, cores=d["cores"])
    ob = copia_do_corpo(id_ + "-punhos")
    vestir(ob, molde, cortar(ob, molde))
    if not d.get("faixas"):
        for f in ob.data.polygons:
            f.material_index = 1
    else:
        # Paired bands, divided along the actual arm axis so the seams stay smooth
        # through the elbow bend. The open areas show the wearer's own skin.
        ob.data.materials.append(bpy.data.materials.new("T3"))
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        for lado, sinal in (("L", 1), ("R", -1)):
            planos = [na_cadeia(BRACO, lado, t) for t in (.18,.295,.305,.42,.58,.695,.705,.82)]
            for p, n in planos:
                bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:],
                                       plane_co=p, plane_no=n, dist=1e-6)
            fora = []
            for f in bm.faces:
                c = f.calc_center_median()
                if sinal*c.x <= 0:
                    continue
                zona = sum((c-p).dot(n)>0 for p,n in planos)
                if zona in (1,3,5,7):
                    f.material_index = 2
                elif zona in (2,6):
                    f.material_index = 0
                else:
                    fora.append(f)
            bmesh.ops.delete(bm, geom=fora, context="FACES")
        bm.to_mesh(ob.data)
        bm.free()
    return ob


def exportar(ob, id_, saia=None):
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True); ob.select_set(True)
    if saia is not None: saia.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(KIT, "pecas", f"{id_}.glb"), export_format="GLB", use_selection=True,
        export_morph=True, export_morph_normal=False, export_attributes=False, export_skins=True,
        export_animations=False, export_yup=True, export_apply=False, export_materials="EXPORT")


BODY.hide_set(True)
cat_path = os.path.join(KIT, "catalogo.json")
cat = json.load(open(cat_path)) if os.path.exists(cat_path) else {"pecas": [], "rosto": {}}
cat.setdefault("pecas", [])
for id_, d in PECAS.items():
    if SO and id_ not in SO:
        continue
    ob = copia_do_corpo(id_)
    cadeias = cortar(ob, d)
    cobre = {k: list(v) for k, v in d["cobre"].items()}
    gola_t = fundo_da_gola(ob, d)
    if gola_t is not None and "tronco" in cobre:
        cobre["tronco"][0] = round(max(cobre["tronco"][0], gola_t + 0.012), 3)
    vestir(ob, d, cadeias)
    complemento = saia_da_tunica(id_, d) if "saia" in d else None
    if "punhos" in d:
        complemento = punhos(id_, d)
    if id_ in {"bracos-de-mascote", "pes-de-mascote"}:
        complemento = extremidades(arm, O, asas=id_ == "bracos-de-mascote", patas=True)
    if id_ in {"asas-nadadeiras", "pes-palmados"}:
        complemento = extremidades(arm, O, asas=id_ == "asas-nadadeiras")
    exportar(ob, id_, complemento)
    if complemento is not None: bpy.data.objects.remove(complemento)
    entrada = {"id": id_, "slot": d["slot"], "nome": d["nome"], "arquivo": f"pecas/{id_}.glb", "cores": d["cores"],
               "cobre": cobre, "padrao": d.get("padrao", False)}
    for k in ("estilo", "estampa"):
        if k in d: entrada[k] = d[k]
    cat["pecas"] = [p for p in cat["pecas"] if p["id"] != id_] + [entrada]
    print("peça", id_, len(ob.data.vertices), "vértices")
    bpy.data.objects.remove(ob)
json.dump(cat, open(cat_path, "w"), ensure_ascii=False, indent=1)
print("ok", len(cat["pecas"]), "peças no catálogo")
