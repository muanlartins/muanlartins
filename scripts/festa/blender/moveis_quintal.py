# The back garden's pieces (festa/_projeto, stage 5), built by code like moveis.py: each at its own origin facing +z,
# at the guests' scale. The pool's loungers and parasols, the inflatables (a flamingo and a doughnut, floated by the
# page), the outdoor shower and the ladder; the dance floor's DJ booth, speakers and strings of bulbs; the mango tree
# with its round bench and its swing; banana plants and palms for the beds along the walls.
import math, random
import bpy
from base import caixa, cilindro, esfera, tubo, almofada, mat, malha, para_animados
import moveis_jogos as mj
import moveis_varanda as mva

def _m():
    m = mva._m()
    m.update({
        "toalha_a": mat("toalha_klein", "#2f4fb8", "tecido"),
        "toalha_b": mat("toalha_coral", "#e96a4f", "tecido"),
        "toalha_c": mat("toalha_amarela", "#f2b632", "tecido"),
        "lona": mat("lona_branca", "#f6f1e6", "tecido"),
        "aluminio": mat("aluminio", "#d9dce1", "metal"),
        "rosa": mat("flamingo", "#f27ba5", "liso"),
        "rosa_escuro": mat("flamingo_bico", "#26262b", "liso"),
        "rosquinha": mat("rosquinha", "#e8b36a", "liso"),
        "cobertura": mat("cobertura_rosa", "#f59ac0", "liso"),
        "granulado": mat("granulado", "#2f4fb8", "liso"),
        "tronco_manga": mat("tronco_mangueira", "#5d4433", "couro", cor2="#6b4f3b"),
        "copa": mat("copa_mangueira", "#2f6a3c", "folha", cor2="#3b7d47", escala=4),
        "copa_clara": mat("copa_clara", "#4a8a4b", "folha", escala=4),
        "manga": mat("manga", "#f0a13a", "liso"),
        "manga_rosa": mat("manga_rosada", "#e0603e", "liso"),
        "corda": mat("corda", "#d8c49a", "tecido"),
        "bananeira": mat("folha_bananeira", "#4f9a46", "folha", cor2="#5aa84f"),
        "pseudo": mat("caule_bananeira", "#7d8f4a", "couro"),
        "palmeira": mat("folha_palmeira", "#3f8a4a", "folha"),
        "caule_palmeira": mat("caule_palmeira", "#a8925f", "couro"),
        "caixa_som": mat("caixa_som", "#1f2127", "couro"),
        "cone_som": mat("cone_som", "#3a3d46", "liso"),
        "fio": mat("fio_luzes", "#22242a", "liso"),
        "bulbo": mat("bulbo", "#ffd58a", "emissao", forca=10.0),
        "pedra": mat("pedra_caminho", "#d9cdb5", "cal", escala=6),
    })
    return m

# ---------------------------------------------------------------- by the pool
def espreguicadeira(toalha="toalha_a", inclina=0.62, acao="deitado"):
    """A lounger of slatted ipê on four short legs, the back raised by `inclina`, a white cushion in two parts and a
    striped towel over it. Its head end at −z, the feet toward +z. Drawn at an adult's measures (placed at ESCALA)."""
    m = _m()
    L, W, h = 1.9, 0.66, 0.3
    costas = 0.7  # the raised part's length
    for sx in (-1, 1):
        caixa("lounger_longarina", 0.05, L, 0.08, (sx * (W / 2 - 0.025), 0, h - 0.08), m["ipe"], bevel=0.01, segs=1)
        for z in (-L / 2 + 0.12, L / 2 - 0.12):
            caixa("lounger_pe", 0.06, 0.06, h - 0.08, (sx * (W / 2 - 0.04), z, 0), m["ipe"], bevel=0.008, segs=1)
    # the flat part's slats
    n = 12
    for i in range(n):
        z = -L / 2 + costas + (i + 0.5) * (L - costas) / n
        caixa("lounger_ripa", W - 0.06, (L - costas) / n - 0.02, 0.025, (0, z, h - 0.025), m["ipe"], bevel=0.006, segs=1)
    # the back, hinged at its end and raised
    z0 = -L / 2 + costas
    c, s = math.cos(inclina), math.sin(inclina)
    mz, my = z0 - costas / 2 * c, h + costas / 2 * s
    caixa("lounger_costas", W - 0.06, costas, 0.025, (0, mz, my - 0.0125), m["ipe"], bevel=0.006, segs=1, rx=inclina, base=False)
    tubo("lounger_escora", [(0, z0 - costas * 0.7 * c, h + costas * 0.7 * s - 0.03), (0, z0 - costas * 0.55, h - 0.05)], 0.012, m["cromo"], verts=6)
    # the cushion: the seat's flat, the back's raised with it
    almofada("lounger_almofada", W - 0.08, L - costas - 0.04, 0.07, (0, (z0 + L / 2) / 2, h), m["lona"], fofura=0.5)
    almofada("lounger_almofada_costas", W - 0.08, costas - 0.02, 0.07, (0, mz + 0.03 * s, my + 0.02), m["lona"], rx=inclina, fofura=0.5, base=False)
    # the towel draped over the back and the seat, in two lengths
    caixa("lounger_toalha", 0.42, costas - 0.1, 0.012, (0, mz + 0.06 * s, my + 0.07), m[toalha], rx=inclina, base=False)
    caixa("lounger_toalha", 0.42, 0.5, 0.012, (0, z0 + 0.25, h + 0.07), m[toalha])
    for k in range(3):
        caixa("lounger_listra", 0.42, 0.05, 0.013, (0, z0 + 0.06 + k * 0.17, h + 0.071), m["lona"])
    # where the hips go: on the cushion just past the hinge; the body along +z, the back raised by `inclina`
    return [("espreguicadeira", 0, z0 + 0.2, h + 0.07, 0.0, {"tipo": "deitar", "acao": acao, "inclina": inclina})]

def guarda_sol(r=1.15, altura=2.05, cores=("toalha_a", "lona")):
    """A beach parasol: a white pole on a weighted foot, the canopy in eight gores alternating two colours, a
    scalloped valance."""
    m = _m()
    cilindro("sol_base", 0.2, 0.08, (0, 0, 0), m["concreto"], verts=20, bevel=0.02)
    cilindro("sol_haste", 0.02, altura + 0.1, (0, 0, 0.08), m["lona"], verts=10)
    N = 8
    topo, borda = altura + 0.28, altura - 0.05
    for k in range(N):
        a0, a1 = k / N * math.tau, (k + 1) / N * math.tau
        verts = [(0, 0, topo)]
        S = 6
        for i in range(S + 1):
            a = a0 + (a1 - a0) * i / S
            # each gore bellies a little between its ribs
            rr = r * (1 - 0.06 * math.sin((a - a0) / (a1 - a0) * math.pi))
            verts.append((math.cos(a) * rr, math.sin(a) * rr, borda))
        faces = [[0, i + 1, i + 2] for i in range(S)]
        malha("sol_gomo", verts, faces, m[cores[k % 2]], espessura=0.01)
        # the valance
        vv, ff = [], []
        for i in range(S + 1):
            a = a0 + (a1 - a0) * i / S
            rr = r * (1 - 0.06 * math.sin((a - a0) / (a1 - a0) * math.pi))
            vv += [(math.cos(a) * rr, math.sin(a) * rr, borda), (math.cos(a) * rr, math.sin(a) * rr, borda - 0.09 - 0.03 * math.sin((a - a0) / (a1 - a0) * math.pi))]
        for i in range(S):
            ff.append([2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1])
        malha("sol_babado", vv, ff, m[cores[k % 2]], espessura=0.008)
        tubo("sol_vareta", [(0, 0, topo - 0.02), (math.cos(a0) * r, math.sin(a0) * r, borda - 0.01)], 0.006, m["lona"], verts=5)
    esfera("sol_ponta", 0.04, (0, 0, topo + 0.02), m["lona"], segs=10)
    return []

def boia_flamingo(grupo="flamingo"):
    """The pink flamingo inflatable: a puffed ring of a body, the neck's S rising from its front, the head with its
    black-tipped beak, a tail. Its own object (the page floats it)."""
    m = _m()
    antes = set(bpy.data.objects)
    # the body: a fat torus, flattened
    verts, faces = [], []
    U, V, R, r = 28, 12, 0.42, 0.17
    for i in range(U):
        a = i / U * math.tau
        for j in range(V):
            b = j / V * math.tau
            x = (R + r * math.cos(b)) * math.cos(a) * 1.08
            z = (R + r * math.cos(b)) * math.sin(a)
            y = r * math.sin(b) * 0.85 + r * 0.85
            verts.append((x, z, y))
    for i in range(U):
        for j in range(V):
            a, b = i * V + j, ((i + 1) % U) * V + j
            faces.append([a, b, ((i + 1) % U) * V + (j + 1) % V, i * V + (j + 1) % V])
    malha("flamingo_corpo", verts, faces, m["rosa"])
    pts = [(0, R + 0.05, 0.25), (0, R + 0.2, 0.5), (0, R + 0.08, 0.78), (0, R - 0.06, 0.95), (0, R + 0.06, 1.08)]
    tubo("flamingo_pescoco", pts, 0.07, m["rosa"], verts=14)
    esfera("flamingo_cabeca", 0.11, (0, R + 0.08, 1.12), m["rosa"], escala=(0.85, 0.9, 1.15), segs=14)
    tubo("flamingo_bico", [(0, R + 0.17, 1.12), (0, R + 0.3, 1.06), (0, R + 0.33, 0.98)], 0.035, m["rosa_escuro"], verts=10)
    for sx in (-1, 1):
        esfera("flamingo_olho", 0.018, (sx * 0.075, R + 0.13, 1.16), m["rosa_escuro"], segs=8)
    tubo("flamingo_rabo", [(0, -R - 0.05, 0.3), (0, -R - 0.18, 0.42)], 0.06, m["rosa"], verts=10)
    para_animados(grupo, antes)
    return [(grupo, 0, 0, 0, 0.0, {"tipo": "boia", "grupo": grupo})]

def boia_rosquinha(grupo="rosquinha"):
    """The doughnut inflatable: a golden ring with pink icing dripping over its top and blue sprinkles."""
    m = _m()
    antes = set(bpy.data.objects)
    U, V, R, r = 30, 14, 0.36, 0.16
    for parte in ("massa", "cobertura"):
        verts, faces = [], []
        for i in range(U):
            a = i / U * math.tau
            for j in range(V + 1):
                if parte == "massa":
                    b = j / V * math.tau
                else:
                    # the icing over the top half, its edge in drips
                    pinga = 0.35 + 0.25 * max(0, math.sin(a * 7)) ** 2
                    b = -pinga + (math.pi + 2 * pinga) * j / V
                rr = r + (0.008 if parte == "cobertura" else 0)
                x = (R + rr * math.cos(b)) * math.cos(a)
                z = (R + rr * math.cos(b)) * math.sin(a)
                y = rr * math.sin(b) + r
                verts.append((x, z, y))
        n = V + 1
        for i in range(U):
            for j in range(V):
                a, b = i * n + j, ((i + 1) % U) * n + j
                faces.append([a, b, b + 1, a + 1])
        malha("rosquinha_" + parte, verts, faces, m["rosquinha" if parte == "massa" else "cobertura"])
    random.seed(9)
    for k in range(34):
        a = random.uniform(0, math.tau)
        b = random.uniform(0.3, math.pi - 0.3)
        x, z, y = (R + (r + 0.012) * math.cos(b)) * math.cos(a), (R + (r + 0.012) * math.cos(b)) * math.sin(a), (r + 0.012) * math.sin(b) + r
        caixa("granulado", 0.03, 0.008, 0.008, (x, z, y), [m["granulado"], m["lona"], m["toalha_c"]][k % 3], rot=random.uniform(0, 3), bevel=0.003, segs=1)
    para_animados(grupo, antes)
    return [(grupo, 0, 0, 0, 0.0, {"tipo": "boia", "grupo": grupo})]

def ducha(altura=2.1):
    """The outdoor shower: a chrome pipe up from a round stone, bent over into a wide rain head; a lever."""
    m = _m()
    cilindro("ducha_base", 0.34, 0.05, (0, 0, 0), m["pedra"], verts=28, bevel=0.015)
    cilindro("ducha_ralo", 0.06, 0.006, (0, 0, 0.05), m["cromo"], verts=16)
    tubo("ducha_cano", [(0, -0.22, 0.05), (0, -0.22, altura - 0.2), (0, -0.18, altura - 0.04), (0, -0.06, altura), (0, 0.06, altura)], 0.025, m["cromo"], verts=12)
    cilindro("ducha_crivo", 0.14, 0.025, (0, 0.06, altura - 0.04), m["cromo"], verts=24, bevel=0.008)
    tubo("ducha_alavanca", [(0, -0.22, 1.05), (0.12, -0.22, 1.08)], 0.01, m["cromo"], verts=6)
    return [("ducha", 0, 0, 0, 0.0, {"tipo": "ducha", "altura": altura})]

def escada_piscina(degraus=3, fundo=1.2):
    """The pool's steel ladder: two handrails curving out of the deck and down the wall, steps between them."""
    m = _m()
    for sx in (-1, 1):
        x = sx * 0.24
        tubo("escada_corrimao", [(x, -0.35, 0.0), (x, -0.35, 0.55), (x, -0.2, 0.75), (x, 0.0, 0.7), (x, 0.08, 0.4), (x, 0.08, -fundo)], 0.022, m["cromo"], verts=12)
    for i in range(degraus):
        y = -0.25 - i * 0.28
        caixa("escada_degrau", 0.46, 0.08, 0.025, (0, 0.13, y), m["cromo"], bevel=0.008, segs=1)
    return []

def pedra(w=0.55, d=0.38, giro=0.0):
    m = _m()
    caixa("pedra", w, d, 0.06, (0, 0, -0.05), m["pedra"], bevel=0.04, segs=3, rot=giro)
    return []

# ---------------------------------------------------------------- the dance floor
def caixa_de_som(altura=1.05):
    """A PA speaker on a tripod: the box in black, a big cone and a horn, a gold Σ badge."""
    m = _m()
    for k in range(3):
        a = k / 3 * math.tau + 0.4
        tubo("som_tripe", [(0, 0, 0.6), (math.cos(a) * 0.32, math.sin(a) * 0.32, 0.0)], 0.012, m["preto"], verts=6)
    cilindro("som_mastro", 0.02, 0.6, (0, 0, 0.05), m["preto"], verts=8)
    caixa("som_caixa", 0.4, 0.34, 0.6, (0, 0, altura - 0.6), m["caixa_som"], bevel=0.03, segs=2)
    cilindro("som_cone", 0.14, 0.02, (0, 0.17, altura - 0.4), m["cone_som"], verts=24, rx=math.pi / 2, base=False)
    cilindro("som_miolo", 0.045, 0.03, (0, 0.18, altura - 0.4), m["preto"], verts=16, rx=math.pi / 2, base=False)
    caixa("som_corneta", 0.26, 0.02, 0.1, (0, 0.17, altura - 0.14), m["cone_som"], bevel=0.01)
    caixa("som_selo", 0.06, 0.005, 0.06, (0.13, 0.172, altura - 0.05), m["latao"])
    return []

def dj(largura=1.8, h=0.66):
    """The DJ's booth facing +z: a table skirted in Klein with the gold Σ glowing on its front, two decks and the
    mixer, a laptop, headphones; the DJ stands behind it (−z)."""
    m = _m()
    caixa("dj_mesa", largura, 0.6, 0.05, (0, 0, h - 0.05), m["preto"], bevel=0.01, segs=1)
    caixa("dj_saia", largura, 0.02, h - 0.05, (0, 0.29, 0), m["fibra_klein"])
    for sx in (-1, 1):
        caixa("dj_saia_lado", 0.02, 0.6, h - 0.05, (sx * largura / 2, 0, 0), m["fibra_klein"])
    caixa("dj_placa", 0.5, 0.015, 0.5, (0, 0.305, h / 2 - 0.25), mat("placa_neon", "#1d2230", "liso"), bevel=0.01)
    s = 0.12
    y = h / 2
    pts = [(s, 0.32, y + s * 0.85), (s, 0.32, y + s * 1.05), (-s, 0.32, y + s * 1.05), (s * 0.2, 0.32, y), (-s, 0.32, y - s * 1.05), (s, 0.32, y - s * 1.05), (s, 0.32, y - s * 0.85)]
    tubo("dj_neon", pts, 0.012, mat("neon_branco", "#fff4d0", "emissao", forca=12.0))
    tubo("dj_neon_halo", [(x, 0.315, z) for x, _, z in pts], 0.026, m["neon_ouro"])
    for sx in (-1, 1):
        caixa("dj_toca", 0.42, 0.34, 0.06, (sx * 0.5, 0, h), m["cone_som"], bevel=0.01, segs=1)
        cilindro("dj_prato", 0.14, 0.012, (sx * 0.5 - 0.03, 0, h + 0.06), m["preto"], verts=28)
        cilindro("dj_selo", 0.045, 0.004, (sx * 0.5 - 0.03, 0, h + 0.072), m["toalha_c"] if sx < 0 else m["toalha_b"], verts=16)
        tubo("dj_braco", [(sx * 0.5 + 0.15, -0.12, h + 0.08), (sx * 0.5 + 0.1, 0.06, h + 0.075)], 0.006, m["cromo"], verts=5)
    caixa("dj_mixer", 0.26, 0.3, 0.07, (0, 0, h), m["preto"], bevel=0.01, segs=1)
    random.seed(4)
    for i in range(12):
        cilindro("dj_botao", 0.012, 0.015, (-0.08 + (i % 4) * 0.055, -0.1 + (i // 4) * 0.05, h + 0.07), [m["cromo"], m["toalha_b"], m["granulado"]][i % 3], verts=8)
    for i in range(3):
        caixa("dj_fader", 0.012, 0.08, 0.02, (-0.06 + i * 0.06, 0.08, h + 0.07), m["lona"])
    caixa("dj_laptop", 0.3, 0.21, 0.012, (0.62, 0.18, h + 0.06), m["aluminio"])
    caixa("dj_tela", 0.3, 0.01, 0.2, (0.62, 0.075, h + 0.07), m["aluminio"], rx=-0.25)
    tubo("dj_fone", [(-0.75, 0.2, h + 0.02), (-0.75, 0.15, h + 0.12), (-0.75, 0.05, h + 0.12), (-0.75, 0.0, h + 0.02)], 0.012, m["preto"], verts=8)
    return [("dj", 0, -0.55, 0, 0.0, {"tipo": "dj", "mesa": h, "largura": largura})]

def varal_luzes(a, b, flecha=0.35, passo=0.42, semente=0):
    """A string of bulbs from a to b (page points), sagging `flecha` in the middle: the black cord, a socket and a
    warm bulb hanging every `passo`."""
    m = _m()
    d = math.dist(a, b)
    n = max(2, int(d / 0.25))
    pts = []
    for i in range(n + 1):
        t = i / n
        pts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - flecha * 4 * t * (1 - t)))
    tubo("varal_fio", pts, 0.006, m["fio"], verts=5)
    k = max(1, int(d / passo))
    for i in range(1, k):
        t = i / k
        x, z, y = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - flecha * 4 * t * (1 - t))
        cilindro("varal_soquete", 0.018, 0.05, (x, z, y - 0.05), m["fio"], verts=8)
        esfera("varal_bulbo", 0.035, (x, z, y - 0.085), m["bulbo"], escala=(1, 1.2, 1), segs=10)
    return []

# ---------------------------------------------------------------- the mango tree, its bench and its swing
def mangueira(raio=3.2, altura=4.1, semente=11):
    """An old mango tree: a thick trunk splitting into limbs that reach into a low, wide, dense crown of leafy clumps
    (dark under, lighter on top), ripe mangoes hanging under it, a round slatted bench about its foot. The swing hangs
    from its west limb (balanco)."""
    m = _m()
    random.seed(semente)
    tubo("manga_tronco", [(0, 0, -0.1), (0.05, 0.02, 0.8), (0.0, -0.05, 1.5), (0.1, 0.0, 1.9)], 0.3, m["tronco_manga"], verts=16)
    cilindro("manga_raiz", 0.48, 0.25, (0, 0, -0.08), m["tronco_manga"], verts=16, r2=0.3)
    for k, (dx, dz) in enumerate(((-1.9, 0.2), (1.6, 1.1), (0.7, -1.7), (-0.7, 1.7), (1.5, -0.7), (-1.3, -1.3))):
        # each limb rises into the crown and forks there
        meio = (dx * 0.5, dz * 0.5, 2.55 + 0.1 * (k % 3))
        fim = (dx, dz, 3.25 + 0.15 * (k % 2))
        tubo("manga_galho", [(0.1, 0.0, 1.8), meio, fim], 0.14 - k * 0.006, m["tronco_manga"], verts=12)
        for s_ in (-1, 1):
            tubo("manga_galho", [fim, (fim[0] * 1.25 - s_ * fim[1] * 0.25, fim[1] * 1.25 + s_ * fim[0] * 0.25, fim[2] + 0.45)], 0.06, m["tronco_manga"], verts=8)
    # the swing's limb: long and level to the west
    tubo("manga_galho_balanco", [(0.0, 0.0, 1.9), (-1.0, 0.3, 2.6), (-2.2, 0.5, 2.85), (-2.9, 0.55, 2.95)], 0.11, m["tronco_manga"], verts=12)
    # the crown: a wide low dome of clumps, the bottom ones darker and flatter
    for i in range(150):
        a = random.uniform(0, math.tau)
        u = random.uniform(0.0, 1.0) ** 0.55
        rr = raio * u
        topo = altura - 0.9 * (rr / raio) ** 2
        y = random.uniform(3.0, topo) if rr < raio * 0.85 else random.uniform(3.0, 3.6)
        r = random.uniform(0.42, 0.7)
        baixo = y < 3.4
        esfera("manga_copa", r, (math.cos(a) * rr, math.sin(a) * rr, y), m["copa"] if (baixo or random.random() < 0.55) else m["copa_clara"], escala=(1.0, 0.68, 1.0), segs=10)
    for i in range(30):
        a = random.uniform(0, math.tau)
        rr = random.uniform(0.7, raio * 0.92)
        y = 2.75 + random.uniform(-0.1, 0.15)
        esfera("manga", 0.07, (math.cos(a) * rr, math.sin(a) * rr, y), m["manga"] if random.random() < 0.6 else m["manga_rosa"], escala=(0.8, 1.15, 0.8), segs=10)
        tubo("manga_cabo", [(math.cos(a) * rr, math.sin(a) * rr, y + 0.06), (math.cos(a) * rr, math.sin(a) * rr, y + 0.3)], 0.006, m["tronco_manga"], verts=4)
    # the round bench: an octagon of slats on posts, guests seated facing out
    marcas = []
    N = 8
    R0, R1, hb = 0.62, 1.0, 0.36
    for k in range(N):
        a0, a1 = k / N * math.tau, (k + 1) / N * math.tau
        for j in range(4):
            r = R0 + (j + 0.5) * (R1 - R0) / 4
            p0 = (math.cos(a0) * r, math.sin(a0) * r)
            p1 = (math.cos(a1) * r, math.sin(a1) * r)
            mx, mz = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
            comp = math.dist(p0, p1)
            caixa("banco_ripa", comp + 0.02, (R1 - R0) / 4 - 0.02, 0.03, (mx, mz, hb - 0.03), m["ipe"], rot=-(a0 + a1) / 2 + math.pi / 2, bevel=0.006, segs=1)
        a = a0
        for r in (R0 + 0.06, R1 - 0.06):
            caixa("banco_pe", 0.05, 0.05, hb - 0.03, (math.cos(a) * r, math.sin(a) * r, 0), m["ipe"], bevel=0.006, segs=1)
    for k, a in enumerate((0.4, 1.4, 2.6, 3.9, 5.1)):
        r = (R0 + R1) / 2
        # facing out, away from the trunk: the page's giro of the direction (cos a, sin a) in (x, z)
        g = math.atan2(math.cos(a), math.sin(a))
        marcas.append((f"banco_manga_{k}", math.cos(a) * r, math.sin(a) * r, hb, g, {"_assento": True, "acao": "sentado_falando" if k % 2 else "sentado_quieto", "chegar": 0.45}))
    return marcas

def balanco(galho=2.9, assento=0.45, grupo="balanco"):
    """A swing: a plank on two ropes from the limb above (its pivot `galho` high). Its own object (the page swings
    it, its rider on it)."""
    m = _m()
    for sx in (-1, 1):
        tubo("balanco_amarra", [(sx * 0.24, 0, galho + 0.08), (sx * 0.24, 0, galho - 0.06)], 0.03, m["corda"], verts=8)
    antes = set(bpy.data.objects)
    for sx in (-1, 1):
        tubo("balanco_corda", [(sx * 0.24, 0, galho), (sx * 0.24, 0, assento + 0.03)], 0.012, m["corda"], verts=6)
    caixa("balanco_tabua", 0.6, 0.24, 0.04, (0, 0, assento), m["ipe"], bevel=0.012, segs=2)
    para_animados(grupo, antes)
    return [(grupo, 0, 0, assento + 0.04, 0.0, {"tipo": "balanco", "grupo": grupo, "pivo": galho, "acao": "sentado_quieto"})]

# ---------------------------------------------------------------- plants for the beds
def bananeira(altura=2.6, folhas=8, semente=1):
    """A banana plant: a green-brown pseudostem and long paddle leaves arching out, their edges torn."""
    m = _m()
    random.seed(semente)
    cilindro("bananeira_caule", 0.13, altura * 0.62, (0, 0, 0), m["pseudo"], verts=14, r2=0.09)
    for k in range(folhas):
        a = k * 2.4 + random.uniform(-0.2, 0.2)
        comp = random.uniform(1.0, 1.4)
        larg = 0.32
        sobe = random.uniform(0.6, 1.1)
        base = (0, 0, altura * 0.6)
        verts, faces = [], []
        N = 14
        for i in range(N + 1):
            t = i / N
            # the midrib arches up then droops
            r = t * comp
            y = base[2] + math.sin(t * math.pi * 0.8) * 0.5 * sobe - t * t * 0.55
            w = larg * math.sin(min(1, t * 1.15) * math.pi) ** 0.6 * (1 if (i % 3) else 0.75)  # torn edges
            cx, cz = math.cos(a) * r, math.sin(a) * r
            px, pz = -math.sin(a), math.cos(a)
            verts += [(cx + px * w, cz + pz * w, y - 0.08 * w), (cx, cz, y + 0.02), (cx - px * w, cz - pz * w, y - 0.08 * w)]
        for i in range(N):
            for j in range(2):
                a0 = i * 3 + j
                faces.append([a0, a0 + 3, a0 + 4, a0 + 1])
        malha("bananeira_folha", verts, faces, m["bananeira"], espessura=0.006)
    return []

def palmeira(altura=2.4, folhas=9, semente=2):
    """An areca palm clump: three thin ringed stems, each crowned with arching fronds of narrow leaflets."""
    m = _m()
    random.seed(semente)
    for s in range(3):
        ox, oz = random.uniform(-0.18, 0.18), random.uniform(-0.18, 0.18)
        h = altura * random.uniform(0.75, 1.0)
        tubo("palmeira_caule", [(ox, oz, 0), (ox * 1.6, oz * 1.6, h * 0.5), (ox * 2.2, oz * 2.2, h)], 0.04, m["caule_palmeira"], verts=8)
        topo = (ox * 2.2, oz * 2.2, h)
        verts, faces = [], []
        for k in range(folhas):
            a = k / folhas * math.tau + random.uniform(-0.2, 0.2)
            comp = random.uniform(0.9, 1.25)
            N = 12
            for i in range(N):
                t = (i + 0.5) / N
                r = t * comp
                y = topo[2] + math.sin(t * math.pi * 0.7) * 0.45 - t * t * 0.7
                cx, cz = topo[0] + math.cos(a) * r, topo[1] + math.sin(a) * r
                px, pz = -math.sin(a), math.cos(a)
                lf = 0.32 * (1 - t * 0.6)
                for lado in (-1, 1):
                    # a leaflet: a thin quad out and down from the rib
                    b = len(verts)
                    ex, ez = cx + px * lado * lf + math.cos(a) * 0.08, cz + pz * lado * lf + math.sin(a) * 0.08
                    verts += [(cx, cz, y), (cx + math.cos(a) * 0.05, cz + math.sin(a) * 0.05, y), (ex, ez, y - 0.12), (ex - math.cos(a) * 0.03, ez - math.sin(a) * 0.03, y - 0.13)]
                    faces.append([b, b + 1, b + 2, b + 3])
            tubo("palmeira_raque", [topo] + [(topo[0] + math.cos(a) * t * comp, topo[1] + math.sin(a) * t * comp, topo[2] + math.sin(t * math.pi * 0.7) * 0.45 - t * t * 0.7) for t in (0.3, 0.6, 1.0)], 0.01, m["caule_palmeira"], verts=5)
        malha("palmeira_folhas", verts, faces, m["palmeira"], liso=False, espessura=0.004)
    return []
