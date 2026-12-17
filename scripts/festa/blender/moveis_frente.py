# The front's pieces (festa/_projeto, stage 6), built by code like moveis.py: each at its own origin facing +z, at the
# guests' scale where they use it. A round little car under the carport, the flowering ipês (yellow in the garden, pink
# on the pavement), the street's concrete pole with its tangle of wires and the house's meter post, the cobogó screen,
# slatted gates, the balloon arch at the gate, the lavabo's toilet and basin, the mailbox, garden lights, a washing
# line in the side yard.
import math, random
import bpy
from base import caixa, cilindro, esfera, tubo, almofada, mat, malha, contorno_plano
import moveis as mv
import moveis_quintal as mq

def _m():
    m = mq._m()
    m.update({
        "carro": mat("carro_menta", "#7cc7b5", "liso"),
        "carro_vidro": mat("carro_vidro", "#2b3b52", "liso"),
        "pneu": mat("pneu", "#24252a", "couro"),
        "calota": mat("calota", "#e9e6df", "metal"),
        "farol": mat("farol", "#fff3c8", "emissao", forca=2.0),
        "lanterna": mat("lanterna", "#d8463a", "liso"),
        "cromo": mat("cromo", "#d2d6dc", "metal"),
        "concreto_poste": mat("concreto_poste", "#b9b4aa", "cal", escala=6),
        "isolador": mat("isolador", "#e8e2d4", "liso"),
        "fio_rua": mat("fio_rua", "#26272c", "liso"),
        "luminaria": mat("luminaria_rua", "#ffe2a8", "emissao", forca=8.0),
        "medidor": mat("medidor", "#c9ccd1", "metal"),
        "cobogo": mat("cobogo", "#efe7d8", "cal", escala=8),
        "ferro": mat("ferro_preto", "#2a2b30", "metal"),
        "ripa_portao": mat("ripa_portao", "#9a643b", "madeira", cor2="#865532", veio="z", escala=1.6),
        "balao_klein": mat("balao_klein", "#2f4fb8", "liso"),
        "balao_ouro": mat("balao_ouro", "#e8b33a", "liso"),
        "balao_branco": mat("balao_branco", "#f6f2ea", "liso"),
        "balao_coral": mat("balao_coral", "#ef7d5e", "liso"),
        "loica": mat("loica", "#f7f5f0", "liso"),
        "espelho": mat("espelho", "#c9dbe3", "liso"),
        "azulejo": mat("azulejo_verde", "#5e9c82", "tabuas", cor2="#6aa88d", junta="#eef0ea", comprido=0.22, largura=0.075, parede="x"),
        "ipe_amarelo": mat("ipe_amarelo", "#f2c12e", "folha", cor2="#f7d457", escala=5),
        "ipe_amarelo_sombra": mat("ipe_amarelo_sombra", "#d9a21f", "folha", escala=5),
        "ipe_rosa": mat("ipe_rosa", "#e78fb8", "folha", cor2="#f0a6c8", escala=5),
        "ipe_rosa_sombra": mat("ipe_rosa_sombra", "#c96f9b", "folha", escala=5),
        "tronco_ipe": mat("tronco_ipe", "#6b5a4b", "couro", cor2="#7a6857"),
        "copa_rua": mat("copa_rua", "#3c7a43", "folha", cor2="#4b8b4f", escala=4),
        "copa_rua_clara": mat("copa_rua_clara", "#5a9a52", "folha", escala=4),
        "hibisco": mat("hibisco", "#e0413e", "liso"),
        "arbusto": mat("arbusto", "#3f7f48", "folha", cor2="#4a8f52", escala=5),
        "correio": mat("correio", "#2f4fb8", "liso"),
        "roupa_a": mat("roupa_amarela", "#f2c232", "tecido"),
        "roupa_b": mat("roupa_klein", "#3a5cc6", "tecido"),
        "roupa_c": mat("roupa_coral", "#ef7d5e", "tecido"),
        "roupa_d": mat("roupa_branca", "#f4f1ea", "tecido"),
    })
    return m

# ---------------------------------------------------------------- the car
def carro(cor="carro"):
    """A small round hatchback, nose to +z: a soft body, the cabin's dark glass under a roof in the body's colour,
    fat tyres with white hubcaps, round headlamps, chrome bumpers, blank plates."""
    m = _m()
    c = m[cor]
    almofada("carro_corpo", 1.66, 3.55, 0.62, (0, 0, 0.27), c, fofura=0.3)
    almofada("carro_capo", 1.5, 0.95, 0.12, (0, 1.12, 0.82), c, fofura=0.5)
    almofada("carro_cabine", 1.4, 1.75, 0.5, (0, -0.35, 0.82), c, fofura=0.55)
    # the glass: the windscreen and the rear window leaning, two windows a side, inset in the cabin's colour
    almofada("carro_vidro", 1.16, 0.05, 0.4, (0, 0.5, 0.86), m["carro_vidro"], rx=-0.62, fofura=0.2)
    almofada("carro_vidro", 1.1, 0.05, 0.34, (0, -1.2, 0.88), m["carro_vidro"], rx=0.5, fofura=0.2)
    for sx in (-1, 1):
        for zc, w in ((0.05, 0.62), (-0.72, 0.6)):
            almofada("carro_vidro", 0.05, w, 0.3, (sx * 0.71, zc, 0.92), m["carro_vidro"], fofura=0.2)
        for zc in (1.12, -1.12):
            cilindro("carro_pneu", 0.31, 0.22, (sx * 0.74, zc, 0.31), m["pneu"], verts=24, bevel=0.05, base=False, rz=math.pi / 2)
            cilindro("carro_calota", 0.17, 0.23, (sx * 0.745, zc, 0.31), m["calota"], verts=20, bevel=0.02, base=False, rz=math.pi / 2)
            # the wheel arch: a dark band over the tyre
        caixa("carro_espelho", 0.12, 0.06, 0.08, (sx * 0.86, 0.5, 0.92), c, bevel=0.02)
        caixa("carro_macaneta", 0.02, 0.14, 0.03, (sx * 0.835, -0.2, 0.72), m["cromo"], bevel=0.008)
        esfera("carro_farol", 0.12, (sx * 0.52, 1.74, 0.64), m["farol"], escala=(1, 1, 0.6), segs=14)
        cilindro("carro_aro_farol", 0.135, 0.04, (sx * 0.52, 1.72, 0.64), m["cromo"], verts=20, base=False, rx=math.pi / 2)
        caixa("carro_lanterna", 0.24, 0.05, 0.14, (sx * 0.55, -1.78, 0.66), m["lanterna"], bevel=0.02)
    for zc, s in ((1.8, 1), (-1.8, -1)):
        caixa("carro_parachoque", 1.6, 0.12, 0.13, (0, zc, 0.27), m["cromo"], bevel=0.05, segs=3)
        caixa("carro_placa", 0.42, 0.02, 0.13, (0, zc + s * 0.07, 0.42 if s > 0 else 0.5), m["branco"], bevel=0.005)
    caixa("carro_grade", 0.5, 0.04, 0.1, (0, 1.78, 0.5), m["preto"], bevel=0.02)
    return []

# ---------------------------------------------------------------- trees in flower
def ipe(altura=5.2, raio=2.3, flor="ipe_amarelo", semente=5, chao=True):
    """An ipê in bloom, leafless as they flower: a tall grey trunk, limbs going up and out like a vase, a domed crown of
    flower clumps (the shaded ones deeper) and, under it, the carpet of fallen flowers on the lawn."""
    m = _m()
    random.seed(semente)
    sombra = m[flor + "_sombra"]
    tubo("ipe_tronco", [(0, 0, -0.1), (0.04, 0.03, 1.2), (-0.02, 0.0, 2.1)], 0.17, m["tronco_ipe"], verts=14)
    cilindro("ipe_raiz", 0.3, 0.18, (0, 0, -0.08), m["tronco_ipe"], verts=14, r2=0.17)
    topo = altura - 1.2
    galhos = []
    for k in range(6):
        a = k / 6 * math.tau + random.uniform(-0.3, 0.3)
        r = raio * random.uniform(0.45, 0.65)
        fim = (math.cos(a) * r, math.sin(a) * r, topo + random.uniform(-0.3, 0.3))
        tubo("ipe_galho", [(0, 0, 2.0), (fim[0] * 0.4, fim[1] * 0.4, 2.0 + (fim[2] - 2.0) * 0.55), fim], 0.08, m["tronco_ipe"], verts=8)
        for s_ in (-1, 1):
            p = (fim[0] * 1.3 - s_ * fim[1] * 0.3, fim[1] * 1.3 + s_ * fim[0] * 0.3, fim[2] + 0.5)
            tubo("ipe_galho", [fim, p], 0.035, m["tronco_ipe"], verts=6)
        galhos.append(fim)
    # the crown: many small clumps of flowers round the limbs' ends, a loose dome with sky through it
    pontas = [(fim[0] * 1.3 - s_ * fim[1] * 0.3, fim[1] * 1.3 + s_ * fim[0] * 0.3, fim[2] + 0.5) for fim in galhos for s_ in (-1, 1)] + galhos
    for i in range(320):
        px, pz, py = random.choice(pontas)
        a = random.uniform(0, math.tau)
        d = random.uniform(0, 0.95) ** 0.7
        x, z = px + math.cos(a) * d, pz + math.sin(a) * d
        y = py + random.uniform(-0.35, 0.45) - 0.25 * d
        if math.hypot(x, z) > raio * 1.1:
            continue
        r = random.uniform(0.17, 0.3)
        baixo = y < py - 0.1
        esfera("ipe_copa", r, (x, z, y), sombra if (baixo or random.random() < 0.25) else m[flor], escala=(1.0, 0.8, 1.0), segs=8)
    if chao:
        # the carpet: an uneven disc of fallen flowers, denser under the crown, a few strays beyond it
        pts = []
        for k in range(28):
            a = k / 28 * math.tau
            rr = raio * random.uniform(0.75, 1.0)
            pts.append((math.cos(a) * rr, math.sin(a) * rr))
        contorno_plano("ipe_chao", pts, 0.004, (0, 0, -0.055), m[flor], rx=0.0)
        for i in range(70):
            a = random.uniform(0, math.tau)
            rr = raio * random.uniform(0.9, 1.35)
            cilindro("ipe_flor_caida", random.uniform(0.03, 0.06), 0.006, (math.cos(a) * rr, math.sin(a) * rr, -0.056), m[flor], verts=7)
    return []

def arvore_rua(altura=4.4, raio=1.8, semente=8):
    """A pavement tree (an oiti): a straight trunk, a dense round green crown."""
    m = _m()
    random.seed(semente)
    tubo("arvore_tronco", [(0, 0, -0.1), (0.03, 0.02, 1.4), (0.0, 0.0, 2.3)], 0.13, m["tronco_ipe"], verts=12)
    for k in range(4):
        a = k / 4 * math.tau + 0.4
        tubo("arvore_galho", [(0, 0, 2.1), (math.cos(a) * raio * 0.5, math.sin(a) * raio * 0.5, 2.9)], 0.06, m["tronco_ipe"], verts=8)
    for i in range(70):
        a = random.uniform(0, math.tau)
        u = random.uniform(0.0, 1.0) ** 0.6
        rr = raio * u
        y = 2.7 + (altura - 2.7) * (1 - (rr / raio) ** 2) * random.uniform(0.5, 1.0)
        esfera("arvore_copa", random.uniform(0.38, 0.6), (math.cos(a) * rr, math.sin(a) * rr, y), m["copa_rua"] if y < 3.2 or random.random() < 0.5 else m["copa_rua_clara"], escala=(1.0, 0.8, 1.0), segs=9)
    return []

def canteiro_arvore(w=1.1):
    """The tree's square in the pavement: a granite kerb round earth."""
    m = _m()
    caixa("canteiro_terra", w, w, 0.03, (0, 0, -0.06), m["terra"])
    for sx, sz, cw, cd in ((0, -w / 2, w + 0.1, 0.06), (0, w / 2, w + 0.1, 0.06), (-w / 2, 0, 0.06, w), (w / 2, 0, 0.06, w)):
        caixa("canteiro_guia", cw, cd, 0.08, (sx, sz, -0.06), m["concreto"], bevel=0.01, segs=1)
    return []

# ---------------------------------------------------------------- the street's pole, the house's meter
def poste(altura=8.6):
    """A concrete street pole: tapered, its cross-arm with three insulators near the top, the street lamp on a curved
    arm over the road (−z), a coil of spare cable and a little sign of the company's number (blank)."""
    m = _m()
    cilindro("poste", 0.17, altura, (0, 0, 0), m["concreto_poste"], verts=12, r2=0.1)
    caixa("poste_cruzeta", 0.12, 1.9, 0.1, (0, 0, altura - 0.5), m["concreto_poste"], bevel=0.01, segs=1)
    for dz in (-0.8, 0.0, 0.8):
        cilindro("poste_isolador", 0.045, 0.12, (0, dz, altura - 0.4), m["isolador"], verts=10, r2=0.03)
    tubo("poste_braco", [(0, 0, altura - 1.6), (0, -0.6, altura - 1.4), (0, -1.5, altura - 1.25)], 0.03, m["ferro"], verts=6)
    caixa("poste_luminaria", 0.3, 0.6, 0.12, (0, -1.6, altura - 1.38), m["ferro"], bevel=0.04, segs=2)
    caixa("poste_lampada", 0.22, 0.46, 0.02, (0, -1.6, altura - 1.4), m["luminaria"])
    for k in range(5):
        a = k / 5 * math.tau
        tubo("poste_rolo", [(0.16 + 0.05 * math.cos(a), 0.05 * math.sin(a), altura - 2.6), (0.16 + 0.05 * math.cos(a + 1.3), 0.05 * math.sin(a + 1.3), altura - 2.7)], 0.012, m["fio_rua"], verts=4)
    caixa("poste_placa", 0.16, 0.02, 0.24, (0, -0.15, 2.6), m["isolador"])
    return []

def fio(a, b, flecha=0.4, raio=0.008):
    """A cable from a to b (page points) sagging `flecha`."""
    m = _m()
    n = max(4, int(math.dist(a, b) / 0.5))
    pts = []
    for i in range(n + 1):
        t = i / n
        pts.append(tuple(a[k] + (b[k] - a[k]) * t for k in range(2)) + (a[2] + (b[2] - a[2]) * t - flecha * 4 * t * (1 - t),))
    tubo("fio_rua", pts, raio, m["fio_rua"], verts=4)

def padrao_energia():
    """The house's meter post by the wall, facing the street (−z): a concrete post, the grey meter box with its little
    window, the mast with the drop cable's hook."""
    m = _m()
    caixa("padrao_poste", 0.2, 0.2, 2.1, (0, 0, 0), m["concreto_poste"], bevel=0.01, segs=1)
    caixa("padrao_caixa", 0.36, 0.2, 0.48, (0, -0.15, 1.15), m["medidor"], bevel=0.02, segs=2)
    caixa("padrao_visor", 0.16, 0.02, 0.12, (0, -0.255, 1.4), m["carro_vidro"], bevel=0.005)
    cilindro("padrao_mastro", 0.03, 1.4, (0, 0, 2.1), m["ferro"], verts=8)
    tubo("padrao_gancho", [(0, 0, 3.4), (0, -0.08, 3.45), (0, -0.12, 3.38)], 0.012, m["ferro"], verts=5)
    return []

# ---------------------------------------------------------------- walls and gates
def cobogo(largura=1.9, altura=2.54, nx=10, ny=13, prof=0.1, y0=0.0):
    """A cobogó screen (hollow concrete blocks), its lower edge at y 0: a grid of the blocks' sides, in each block a
    disc held by a cross; the light comes through in dots."""
    m = _m()
    cw, ch = largura / nx, altura / ny
    b = 0.028
    for i in range(nx + 1):
        caixa("cobogo_grade", b, prof, altura, (-largura / 2 + i * cw, 0, y0), m["cobogo"])
    for j in range(ny + 1):
        caixa("cobogo_grade", largura, prof, b, (0, 0, y0 + j * ch - (b / 2 if 0 < j < ny else (0 if j == 0 else b))), m["cobogo"])
    for i in range(nx):
        for j in range(ny):
            cx, cy = -largura / 2 + (i + 0.5) * cw, y0 + (j + 0.5) * ch
            cilindro("cobogo_disco", min(cw, ch) * 0.2, prof * 0.9, (cx, 0, cy), m["cobogo"], verts=12, base=False, rx=math.pi / 2)
            caixa("cobogo_cruz", cw, prof * 0.7, 0.018, (cx, 0, cy), m["cobogo"], base=False, rz=math.pi / 4)
            caixa("cobogo_cruz", cw, prof * 0.7, 0.018, (cx, 0, cy), m["cobogo"], base=False, rz=-math.pi / 4)
    return []

def ripado(largura, y0, y1, passo=0.11, ripa=0.06, prof=0.04):
    """Vertical wooden slats from y0 to y1 across `largura`, on a black rail top and bottom."""
    m = _m()
    n = max(1, int(largura / passo))
    for i in range(n):
        x = -largura / 2 + (i + 0.5) * largura / n
        caixa("ripado", ripa, prof, y1 - y0, (x, 0, y0), m["ripa_portao"])
    for y in (y0 + 0.05, y1 - 0.08):
        caixa("ripado_trilho", largura, 0.03, 0.04, (0, -0.03, y), m["ferro"])
    return []

def portao(largura=1.3, altura=1.85, abre=0.0, lado=-1):
    """A slatted gate in a black frame, hinged at x = lado·largura/2 and open by `abre` radians toward +z."""
    m = _m()
    hx = lado * largura / 2
    c, s = math.cos(abre), math.sin(abre)
    def pos(px, pz):
        # rotate (px - hx, pz) about the hinge, toward +z
        dx = px - hx
        return (hx + dx * c, pz - lado * dx * s)
    g = lado * abre
    def peca_(nome, w, d, h, px, y, mat_):
        x, z = pos(px, 0)
        caixa(nome, w, d, h, (x, z, y), mat_, rot=g)
    peca_("portao_quadro", largura, 0.05, 0.05, 0, 0.06, m["ferro"])
    peca_("portao_quadro", largura, 0.05, 0.05, 0, altura - 0.05, m["ferro"])
    peca_("portao_quadro", 0.05, 0.05, altura, -largura / 2 + 0.025, 0.0, m["ferro"])
    peca_("portao_quadro", 0.05, 0.05, altura, largura / 2 - 0.025, 0.0, m["ferro"])
    n = max(1, int((largura - 0.1) / 0.11))
    for i in range(n):
        x = -largura / 2 + 0.05 + (i + 0.5) * (largura - 0.1) / n
        peca_("portao_ripa", 0.06, 0.035, altura - 0.2, x, 0.1, m["ripa_portao"])
    hx_, hz_ = pos(-lado * (largura / 2 - 0.12), 0)
    caixa("portao_puxador", 0.03, 0.08, 0.3, (hx_, hz_ - 0.05, 0.9), m["latao"], rot=g)
    return []

def pilar(w=0.32, h=2.05, prof=0.32):
    m = _m()
    caixa("muro_pilar", w, prof, h, (0, 0, 0), mat("muro", "#ead9bf", "cal", cor2="#efe0c8"), bevel=0.01, segs=1)
    caixa("muro_pilar_tampa", w + 0.06, prof + 0.06, 0.05, (0, 0, h), mat("muro_tampa", "#cfc6b8", "cal"), bevel=0.01, segs=1)
    return []

def caixa_correio(h=1.25):
    """A little Klein letterbox on the pillar's street face (−z), with its slot and a brass flag; the intercom under it."""
    m = _m()
    caixa("correio", 0.26, 0.12, 0.32, (0, -0.06, h), m["correio"], bevel=0.02, segs=2)
    caixa("correio_fenda", 0.18, 0.02, 0.02, (0, -0.125, h + 0.24), m["preto"])
    caixa("correio_bandeira", 0.02, 0.08, 0.06, (0.14, -0.06, h + 0.2), m["latao"])
    caixa("interfone", 0.12, 0.04, 0.2, (0, -0.02, h - 0.42), m["aluminio"], bevel=0.01)
    cilindro("interfone_botao", 0.018, 0.02, (0, -0.045, h - 0.3), m["preto"], verts=10, base=False, rx=math.pi / 2)
    return []

# ---------------------------------------------------------------- the party at the gate
def arco_baloes(largura=2.2, altura=2.55, semente=3):
    """A balloon arch over the gate: clusters along a half ellipse, Klein, gold, white and coral, a few small ones
    tucked in; its feet weighted."""
    m = _m()
    random.seed(semente)
    cores = [m["balao_klein"], m["balao_ouro"], m["balao_branco"], m["balao_coral"]]
    n = 58
    for i in range(n + 1):
        t = i / n * math.pi
        x = -math.cos(t) * largura / 2
        y = math.sin(t) * (altura - 0.25) + 0.15
        for k in range(4):
            a = random.uniform(0, math.tau)
            r = random.uniform(0.11, 0.16)
            esfera("balao", r, (x + math.cos(a) * 0.1, math.sin(a) * 0.12, y + random.uniform(-0.08, 0.08)), cores[(i + k) % 4], escala=(1, 1.12, 1), segs=12)
        if i % 3 == 0:
            esfera("balao_mini", 0.06, (x + random.uniform(-0.15, 0.15), random.uniform(-0.17, 0.17), y + random.uniform(-0.1, 0.1)), cores[(i + 1) % 4], segs=8)
    for sx in (-1, 1):
        cilindro("balao_peso", 0.12, 0.14, (sx * largura / 2, 0, 0), m["balao_ouro"], verts=12, bevel=0.02)
    return []

def pergolado_garagem(largura=7.3, fundo=5.6, h=2.42):
    """The carport: ipê beams on two front posts and a ledger on the house (at z = fundo), slats across, glass over
    them (a part the page draws); its open side to the street (−z)."""
    m = _m()
    for x in (-largura / 2 + 0.25, largura / 2 - 0.25):
        caixa("garagem_pilar", 0.16, 0.16, h, (x, 0.25, -0.05), m["ipe"], bevel=0.012, segs=2)
        caixa("garagem_pilar_pe", 0.24, 0.24, 0.1, (x, 0.25, -0.05), m["concreto"], bevel=0.01, segs=1)
    caixa("garagem_viga", largura + 0.2, 0.16, 0.22, (0, 0.25, h - 0.05), m["ipe"], bevel=0.01, segs=1)
    caixa("garagem_viga", largura + 0.2, 0.12, 0.2, (0, fundo - 0.06, h - 0.03), m["ipe"], bevel=0.01, segs=1)
    for x in (-largura / 2 + 0.1, largura / 2 - 0.1):
        caixa("garagem_viga", 0.12, fundo, 0.2, (x, fundo / 2, h - 0.03), m["ipe"], bevel=0.01, segs=1)
    n = int(largura / 0.4)
    for i in range(n + 1):
        x = -largura / 2 + 0.1 + i * (largura - 0.2) / n
        caixa("garagem_ripa", 0.07, fundo + 0.3, 0.14, (x, fundo / 2 + 0.05, h + 0.17), m["ipe"], bevel=0.008, segs=1)
    from base import em
    em("vidros")
    caixa("vidro_garagem", largura + 0.1, fundo + 0.3, 0.012, (0, fundo / 2 + 0.05, h + 0.32), mat("vidro", "#d6eef7", "vidro"))
    em("moveis")
    return []

# ---------------------------------------------------------------- the lavabo
def vaso_sanitario():
    """A white toilet, its back to the wall (z 0), facing +z: the cistern, the bowl, the lid down."""
    m = _m()
    caixa("vaso_caixa", 0.4, 0.17, 0.36, (0, 0.1, 0.38), m["loica"], bevel=0.04, segs=3)
    caixa("vaso_botao", 0.08, 0.04, 0.02, (0, 0.1, 0.745), m["cromo"], bevel=0.008)
    cilindro("vaso_pe", 0.13, 0.3, (0, 0.38, 0), m["loica"], verts=24, r2=0.16, bevel=0.03)
    esfera("vaso_bacia", 0.2, (0, 0.42, 0.33), m["loica"], escala=(0.95, 0.42, 1.3), segs=24)
    esfera("vaso_tampa", 0.19, (0, 0.43, 0.41), m["loica"], escala=(0.92, 0.12, 1.25), segs=24)
    return []

def pia_lavabo(largura=0.9):
    """Against the wall (z 0), facing +z: a wooden shelf with a white bowl basin and a black tap, the round mirror over
    it, a towel on a ring beside, a soap and a little plant; green tiles behind up to 1.2."""
    m = _m()
    caixa("lavabo_azulejo", largura + 0.5, 0.012, 1.2, (0, 0.006, 0), m["azulejo"])
    caixa("lavabo_bancada", largura, 0.46, 0.06, (0, 0.24, 0.74), m["ipe"], bevel=0.012, segs=2)
    cilindro("lavabo_cuba", 0.19, 0.14, (0, 0.26, 0.8), m["loica"], verts=28, r2=0.21, bevel=0.03)
    cilindro("lavabo_agua", 0.17, 0.01, (0, 0.26, 0.9), m["carro_vidro"], verts=24)
    tubo("lavabo_torneira", [(0, 0.03, 1.05), (0, 0.1, 1.12), (0, 0.18, 1.08)], 0.014, m["preto"], verts=6)
    cilindro("lavabo_espelho", 0.32, 0.02, (0, 0.012, 1.62), m["espelho"], verts=40, base=False, rx=math.pi / 2)
    tubo("lavabo_espelho_aro", [(0.33 * math.cos(a / 24 * math.tau), 0.022, 1.62 + 0.33 * math.sin(a / 24 * math.tau)) for a in range(25)], 0.014, m["latao"], verts=6)
    tubo("lavabo_argola", [(largura / 2 + 0.12 + 0.08 * math.cos(a / 16 * math.tau), 0.06, 1.15 + 0.08 * math.sin(a / 16 * math.tau)) for a in range(17)], 0.008, m["latao"], verts=5)
    almofada("lavabo_toalha", 0.28, 0.035, 0.44, (largura / 2 + 0.12, 0.07, 0.72), m["toalha_c"], fofura=0.08)
    caixa("lavabo_sabonete", 0.08, 0.05, 0.04, (-largura / 2 + 0.16, 0.2, 0.8), m["toalha_b"], bevel=0.015)
    mv.vaso_pequeno((largura / 2 - 0.12, 0.2, 0.8), 0.12)
    return [("lavabo", 0, 0.78, 0, math.pi, {"tipo": "lugar", "acao": "em_pe"})]

# ---------------------------------------------------------------- the garden
def balizador(h=0.5):
    """A garden bollard: a dark post, its lit cap."""
    m = _m()
    cilindro("balizador", 0.05, h, (0, 0, -0.06), m["ferro"], verts=12)
    cilindro("balizador_luz", 0.055, 0.06, (0, 0, h - 0.12), m["bulbo"], verts=12)
    cilindro("balizador_tampa", 0.07, 0.03, (0, 0, h - 0.06), m["ferro"], verts=12, bevel=0.01)
    return []

def arandela(h=1.9):
    """A wall light on the wall at z 0, facing +z: a brass plate and a glowing glass half-globe."""
    m = _m()
    caixa("arandela_base", 0.12, 0.02, 0.2, (0, 0.01, h - 0.1), m["latao"], bevel=0.01)
    esfera("arandela_globo", 0.09, (0, 0.08, h), m["bulbo"], escala=(1, 1.2, 0.8), segs=12)
    return []

def arbusto(r=0.45, flores=0, semente=1):
    """A rounded shrub of a few lumps; `flores` red hibiscus dots on it."""
    m = _m()
    random.seed(semente)
    pts = []
    for k in range(5):
        a = k / 5 * math.tau + random.uniform(-0.3, 0.3)
        p = (math.cos(a) * r * 0.45, math.sin(a) * r * 0.45, r * 0.55 + random.uniform(-0.05, 0.08))
        esfera("arbusto", r * random.uniform(0.55, 0.7), p, m["arbusto"], escala=(1, 0.85, 1), segs=10)
        pts.append(p)
    esfera("arbusto", r * 0.7, (0, 0, r * 0.85), m["arbusto"], escala=(1, 0.85, 1), segs=10)
    for i in range(flores):
        a = random.uniform(0, math.tau)
        el = random.uniform(0.2, 1.2)
        rr = r * 0.95
        esfera("hibisco", 0.06, (math.cos(a) * rr * math.cos(el * 0.6), math.sin(a) * rr * math.cos(el * 0.6), r * 0.55 + math.sin(el) * r * 0.55), m["hibisco"], escala=(1, 0.5, 1), segs=8)
    return []

def varal(comprimento=5.0, altura=1.75, semente=2):
    """A washing line along z: two T posts, three wires, a few towels and shirts pegged on them."""
    m = _m()
    random.seed(semente)
    for z in (0.0, comprimento):
        caixa("varal_poste", 0.06, 0.06, altura, (0, z, -0.06), m["aluminio"])
        caixa("varal_t", 0.7, 0.05, 0.05, (0, z, altura - 0.1), m["aluminio"])
    roupas = [m["roupa_a"], m["roupa_b"], m["roupa_c"], m["roupa_d"]]
    for i, x in enumerate((-0.28, 0.0, 0.28)):
        fio((x, 0.0, altura - 0.05), (x, comprimento, altura - 0.05), 0.08, 0.004)
        z = 0.5 + random.uniform(0, 0.4)
        while z < comprimento - 0.6:
            w = random.uniform(0.35, 0.6)
            h = random.uniform(0.45, 0.7)
            caixa("varal_roupa", 0.015, w, h, (x, z + w / 2, altura - 0.08 - h - 0.06 * math.sin(math.pi * z / comprimento)), random.choice(roupas))
            z += w + random.uniform(0.2, 0.7)
    return []

def tanque():
    """The laundry tub on its post, against the wall at z 0, facing +z: white concrete, a tap and a bucket."""
    m = _m()
    caixa("tanque_pe", 0.2, 0.3, 0.68, (0, 0.25, 0), m["loica"], bevel=0.01)
    caixa("tanque", 0.62, 0.56, 0.26, (0, 0.3, 0.68), m["loica"], bevel=0.03, segs=2)
    caixa("tanque_esfrega", 0.5, 0.2, 0.02, (0, 0.4, 0.95), m["loica"], rx=-0.2)
    tubo("tanque_torneira", [(0.1, 0.02, 1.2), (0.1, 0.12, 1.2), (0.1, 0.16, 1.12)], 0.012, m["cromo"], verts=5)
    cilindro("balde", 0.16, 0.26, (0.5, 0.35, 0), m["toalha_a"], verts=20, r2=0.18)
    return []
