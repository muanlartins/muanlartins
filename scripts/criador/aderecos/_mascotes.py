"""Peças de mascote no referencial do manequim. A cabeça, o olhar e o tronco vestem separadamente."""

from math import cos, sin, sqrt
import bpy

from _formas import angulos, oval, secoes, tubo


def perfil(m, nome, secoes_z, cor=0, lados=24):
    return secoes(
        m,
        nome,
        [
            [(rx * cos(a), y + ry * sin(a), z) for a in angulos(lados)]
            for z, rx, ry, y in secoes_z
        ],
        cor,
    )


def capsula(m, largura, topo, penteado, aparelho=False):
    # A domed crown and tapered chin give each shell a readable outline in profile.
    redonda = penteado in ("liso", "espigado")
    partes = [
        perfil(
            m,
            "Cápsula",
            [
                (-2.19, 0.54, 0.60, 0.01),
                (-2.10, 0.86, 0.88, 0.02),
                (-1.87, largura * (0.89 if redonda else 0.95), 1.08, 0.02),
                (-1.37, largura, 1.13, 0),
                (-1.14, largura, 1.13, 0),
                (-1.05, min(largura, 1.141), 1.125, 0),
                (-0.814, min(largura, 1.141), 1.125, 0),
                (-0.72, largura, 1.13, 0),
                (-0.44, largura * 0.99, 1.10, 0),
                (topo - 0.22, largura * (0.85 if redonda else 0.92), 0.98, 0),
                (topo - 0.067, largura * 0.55, 0.68, 0),
                (topo, 0.12, 0.16, 0),
            ],
        )
    ]
    # The corners follow the curvature of the cheeks; the cheeks can differ in width.
    canto = {"feixe": 0.13, "repartido": 0.065, "liso": 0.23, "espigado": 0.10}[
        penteado
    ]
    vies = 0.11 if penteado == "repartido" else 0
    sorriso = [
        (
            x,
            -1.134 * sqrt(max(0.1, 1 - (x / largura) ** 2)),
            -1.63 + canto * (x / 0.43) ** 2 + vies * x / 0.43,
        )
        for x in [-0.43, -0.30, -0.14, 0, 0.14, 0.30, 0.43]
    ]
    partes.append(
        tubo(
            m,
            "Sorriso",
            sorriso,
            [0.011, 0.021, 0.034, 0.038, 0.034, 0.021, 0.011],
            1,
            8,
        )
    )
    if aparelho:
        dentes = oval(
            m,
            "Sorriso com aparelho",
            (0, -1.12, -1.58),
            (0.414, 0.069, 0.126),
            2,
            18,
            6,
        )
        partes.append(dentes)
        for x in [-0.29, -0.10, 0.10, 0.29]:
            partes.append(
                oval(
                    m,
                    "Fixador",
                    (x, -1.193, -1.581 + 0.023 * abs(x) / 0.24),
                    (0.042, 0.023, 0.036),
                    1,
                    8,
                    4,
                )
            )
        partes.append(
            tubo(
                m,
                "Arco do aparelho",
                [(x, y - 0.041, z + 0.018) for x, y, z in sorriso],
                [0.013] * 7,
                2,
                6,
            )
        )
        for x, y, z in sorriso[1:-1]:
            partes.append(
                oval(
                    m,
                    "Bráquete",
                    (x, y - 0.054, z + 0.020),
                    (0.038, 0.019, 0.033),
                    2,
                    8,
                    4,
                )
            )
    if penteado == "feixe":
        for i in range(-3, 4):
            x = i * 0.059
            partes.append(
                tubo(
                    m,
                    "Mecha ereta",
                    [
                        (x * 0.43, 0, topo - 0.065),
                        (x, 0.012, topo + 0.17),
                        (x * 1.92 + 0.055, 0.10, topo + 0.48 - 0.055 * abs(i)),
                    ],
                    [0.044, 0.041, 0.009],
                    1,
                    7,
                )
            )
    elif penteado == "repartido":
        for s in [-1, 1]:
            for i in range(3):
                y = -0.42 + i * 0.36
                partes.append(
                    tubo(
                        m,
                        "Risca de lado",
                        [
                            (-0.15 + s * 0.015, y, topo + 0.013),
                            (s * 0.40, y - 0.13, topo + 0.033),
                            (s * 0.72, y - 0.24, topo - 0.09),
                            (s * 0.91, y - 0.34, topo - 0.27),
                        ],
                        [0.030, 0.054, 0.048, 0.013],
                        1,
                        8,
                    )
                )
    elif penteado == "espigado":
        for i in range(-4, 5):
            x = i * 0.13
            partes.append(
                tubo(
                    m,
                    "Fio curto",
                    [
                        (x, 0.02, topo - 0.10),
                        (x * 1.08, 0.02, topo + 0.06),
                        (x * 1.16, 0.07, topo + 0.14 - (i % 3) * 0.03),
                    ],
                    [0.027, 0.024, 0.006],
                    1,
                    7,
                )
            )
    return [m.colocar(o) for o in partes]


def oculos(m, monoculo=False):
    z = -0.93
    partes = [
        perfil(
            m,
            "Tira de borracha",
            [
                (z - 0.131, 1.08, 1.134, 0),
                (z - 0.10, 1.18, 1.168, 0),
                (z + 0.085, 1.18, 1.168, 0),
                (z + 0.124, 1.08, 1.134, 0),
            ],
            1,
        )
    ]
    for x in [0] if monoculo else [-0.46, 0.46]:
        r = 0.627 if monoculo else 0.475
        aneis = [
            [(x + r * k * cos(a), y, z + r * k * sin(a)) for a in angulos(24)]
            for k, y in [
                (1, -1.006),
                (1.018, -1.142),
                (0.994, -1.238),
                (0.905, -1.275),
                (0.827, -1.249),
                (0.831, -1.112),
            ]
        ]
        partes.append(secoes(m, "Aro de aço", aneis, 0, True, True))
        partes.append(
            oval(m, "Esclera", (x, -1.15, z), (r * 0.859, 0.119, r * 0.859), 2, 20, 8)
        )
        partes.append(
            oval(
                m,
                "Reflexo",
                (x - 0.051, -1.351, z + 0.091),
                (0.038, 0.014, 0.041),
                2,
                10,
                4,
            )
        )
    if monoculo:
        # A sloping upper visor gives the one-eyed lens its relaxed expression.
        xs = [-0.45, -0.34, -0.18, 0, 0.18, 0.34, 0.45]
        aneis = []
        for x in xs:
            alto = sqrt(max(0, 0.53**2 - x**2))
            baixo = min(alto - 0.02, 0.18 + 0.16 * x)
            aneis.append(
                [
                    (x, -1.243, z + alto),
                    (x, -1.278, z + alto),
                    (x, -1.297, z + baixo),
                    (x, -1.240, z + baixo),
                ]
            )
        partes.append(secoes(m, "Quebra-luz inclinado", aneis, 0, False))
    # The buckle closes the strap at the nape; the lens frame remains separate from the iris.
    for zeta in (-0.135, 0.135):
        partes.append(
            tubo(
                m,
                "Fivela",
                [(-0.21, 1.172, z + zeta), (0.21, 1.172, z + zeta)],
                [0.025, 0.025],
                0,
            )
        )
    for x in (-0.21, 0.21):
        partes.append(
            tubo(
                m,
                "Fivela",
                [(x, 1.172, z - 0.135), (x, 1.172, z + 0.135)],
                [0.025, 0.025],
                0,
            )
        )
    for s in [-1, 1]:
        partes.append(
            oval(
                m,
                "Dobradiça",
                (s * (0.69 if monoculo else 0.951), -1.06, z),
                (0.095, 0.115, 0.135),
                0,
                12,
                6,
            )
        )
    return [m.colocar(o) for o in partes]


def iris(m, monoculo=False):
    partes = []
    for i, x in enumerate([0] if monoculo else [-0.46, 0.46]):
        raio = 0.255 if monoculo else 0.198
        partes.append(
            oval(m, "Íris", (x, -1.261, -0.93), (raio, 0.050, raio), i, 18, 6)
        )
        partes.append(
            oval(
                m,
                "Pupila",
                (x, -1.308, -0.93),
                (raio * 0.52, 0.032, raio * 0.55),
                2,
                14,
                5,
            )
        )
    return [m.colocar(o) for o in partes]


def plumagem(m, largura, topo, olhar, crista=False):
    # The black hood follows the skull past the jaw. Ivory facial discs overlap at the beak.
    base_larga = {"firme": 0.96, "atento": 0.79, "torto": 0.92, "doce": 0.82}[olhar]
    partes = [
        perfil(
            m,
            "Nuca e coroa",
            [
                (-2.17, 0.49, 0.61, 0.02),
                (-2.03, largura * base_larga, 0.96, 0.03),
                (-1.65, largura, 1.09, 0.01),
                (-1.07, largura, 1.11, 0),
                (-0.61, largura * 0.97, 1.075, 0.02),
                (topo - 0.40, largura * 0.90, 1.01, 0.025),
                (topo - 0.23, largura * 0.76, 0.88, 0.04),
                (topo - 0.10, largura * 0.55, 0.65, 0.05),
                (topo - 0.022, largura * 0.28, 0.35, 0.06),
                (topo, 0.08, 0.105, 0.06),
            ],
        )
    ]
    partes.append(
        oval(m, "Garganta clara", (0, -0.844, -1.56), (0.68, 0.268, 0.519), 1, 16, 5)
    )
    abertura, altura_face, raio_olho = {
        "firme": (0.42, 0.62, 0.91),
        "atento": (0.34, 0.82, 0.94),
        "torto": (0.42, 0.70, 0.96),
        "doce": (0.35, 0.76, 1.16),
    }[olhar]
    for s in [-1, 1]:
        partes.append(
            oval(
                m,
                "Face clara",
                (s * abertura, -0.878, -1.12),
                (0.595, 0.305, altura_face),
                1,
                16,
                6,
            )
        )
        x = s * (0.39 if olhar != "atento" else 0.34)
        z = -0.993
        partes.append(
            oval(
                m,
                "Olho",
                (x, -1.149, z),
                (0.242 * raio_olho, 0.086, 0.283 * raio_olho),
                1,
                16,
                6,
            )
        )
        partes.append(
            oval(
                m,
                "Íris",
                (x, -1.228, z),
                (0.158 * raio_olho, 0.047, 0.183 * raio_olho),
                2,
                14,
                5,
            )
        )
        partes.append(oval(m, "Pupila", (x, -1.27, z), (0.087, 0.027, 0.112), 0, 12, 5))
        partes.append(
            oval(
                m, "Luz", (x - 0.033, -1.293, z + 0.048), (0.030, 0.013, 0.032), 1, 8, 4
            )
        )
        if olhar != "doce":
            baixo = {
                "firme": 0.24,
                "atento": (0.11 if s > 0 else -0.08),
                "torto": 0.22 if s < 0 else 0.015,
            }[olhar]
            partes.append(
                tubo(
                    m,
                    "Pálpebra",
                    [
                        (x - s * 0.24, -1.15, z + 0.18 - baixo),
                        (x, -1.207, z + 0.207 - baixo * 0.42),
                        (x + s * 0.215, -1.09, z + 0.19),
                    ],
                    [0.043, 0.078, 0.027],
                    0,
                    9,
                )
            )
    if crista:
        for i in range(-2, 3):
            partes.append(
                tubo(
                    m,
                    "Topete de penas",
                    [
                        (i * 0.10, 0, topo - 0.12),
                        (i * 0.14, 0.025, topo + 0.12),
                        (i * 0.21 + 0.16, 0.37, topo + 0.59 - 0.085 * abs(i)),
                    ],
                    [0.148, 0.124, 0.009],
                    0,
                    8,
                )
            )
    return [m.colocar(o) for o in partes]


def bico(m, largura, comprimento, altura, cicatriz=False):
    partes = []
    # A flat cutting edge between two rounded mandibles keeps the smile legible in profile.
    for inferior in [False, True]:
        base = -1.46 if not inferior else (-1.61 if cicatriz else -1.50)
        aneis = []
        for u, w, h in [
            (0, 0.72, 0.64),
            (0.16, 1, 0.98),
            (0.43, 0.92, 1),
            (0.75, 0.64, 0.72),
            (1, 0.026, 0.09),
        ]:
            anel = []
            for a in angulos(16):
                vz = sin(a)
                vz = max(-0.1, vz) if not inferior else min(0.07, vz) * 0.72
                anel.append(
                    (
                        largura * w * cos(a),
                        -0.948 - comprimento * u,
                        base + altura * h * vz + 0.044 * u,
                    )
                )
            aneis.append(anel)
        partes.append(
            secoes(m, "Mandíbula" if inferior else "Bico", aneis, 1 if inferior else 0)
        )
    for s in [-1, 1]:
        partes.append(
            oval(
                m,
                "Narina",
                (s * largura * 0.63, -1.10, -1.46 + 0.72 * altura),
                (0.036, 0.045, 0.015),
                2,
                8,
                4,
            )
        )
    if cicatriz:
        # A diagonal notch crosses the top lip where it remains visible from three quarters.
        pontos = [
            (0.20, -1.50, -1.248),
            (0.30, -1.42, -1.24),
            (0.43, -1.32, -1.262),
            (0.56, -1.24, -1.332),
        ]
        partes.append(
            tubo(m, "Marca do bico", pontos, [0.017, 0.048, 0.042, 0.014], 2, 8)
        )
    return [m.colocar(o) for o in partes]


def torso(m, jardineira, largura=1, altura=1):
    # Coordinates measured from the front of the chest. The belly continues down past the hips.
    anels = [
        (-1.08, 0.29, 0.29, 0.23),
        (-1.00, 0.46, 0.37, 0.24),
        (-0.77, 0.53, 0.43, 0.24),
        (-0.53, 0.51, 0.418, 0.23),
        (-0.30, 0.46, 0.397, 0.22),
        (-0.06, 0.40, 0.35, 0.24),
        (0.18, 0.30, 0.28, 0.22),
        (0.29, 0.229, 0.23, 0.21),
    ]
    anels = [(z * altura, rx * largura, ry, y) for z, rx, ry, y in anels]
    if jardineira:
        # The denim must clear the projected abdomen on the broad builds too.
        anels = [
            (z, rx, ry + 0.096 * max(0, 1 - abs(z + 0.63) / 0.49), y)
            for z, rx, ry, y in anels
        ]
    else:
        # The armature bends the shirt and waistband underneath this chest attachment.
        # Move only the front forward, preserving the back seam and the tail position.
        folgas = [0.05, 0.18, 0.25, 0.25, 0.16, 0.045, 0, 0]
        anels = [
            (z, rx, ry + folga / 2, y - folga / 2)
            for (z, rx, ry, y), folga in zip(anels, folgas, strict=True)
        ]
    corpo = perfil(m, "Barriga", anels, 0)
    partes = [corpo]
    corpo.data.materials.append(m.material(1))
    corpo.data.update()
    if jardineira:
        for poligono in corpo.data.polygons:
            if poligono.center.z < -0.53:
                poligono.material_index = 1
    # An open surface follows the cross-sections of the belly. Its changing arc
    # makes the edge of the bib round even on a very squat recipe.
    aberturas = (
        [0.55, 1.20, 1.24, 1.07, 0.95, 0.77, 0.18, 0.01]
        if not jardineira
        else [1.30, 1.36, 1.39, 1.25, 0.92, 0.81, 0, 0]
    )
    pontos, faces = [], []
    for i, ((z, rx, ry, y), abertura) in enumerate(zip(anels, aberturas)):
        if not abertura:
            break
        for k in range(15):
            a = (k / 7 - 1) * abertura
            pontos.append(((rx + 0.007) * sin(a), y - (ry + 0.011) * cos(a), z + 0.001))
            if i and k:
                j = i * 15 + k
                faces.append((j - 16, j - 15, j, j - 1))
    painel = bpy.data.meshes.new("Peitilho")
    painel.from_pydata(pontos, [], faces)
    painel.materials.append(m.material(1))
    for poligono in painel.polygons:
        poligono.use_smooth = True
    ob = bpy.data.objects.new("Peitilho", painel)
    bpy.context.collection.objects.link(ob)
    partes.append(ob)
    if jardineira:
        partes.append(
            tubo(
                m,
                "Costura do bolso",
                [
                    (-0.14, -0.244, -0.40),
                    (-0.13, -0.267, -0.56),
                    (0, -0.297, -0.62),
                    (0.13, -0.267, -0.56),
                    (0.14, -0.244, -0.40),
                ],
                [0.011] * 5,
                2,
                7,
            )
        )
        for s in [-1, 1]:
            partes.append(
                tubo(
                    m,
                    "Alça",
                    [
                        (s * 0.215, -0.133, -0.26),
                        (s * 0.226, -0.107, -0.10),
                        (s * 0.242, -0.008, 0.12),
                        (s * 0.215, 0.13, 0.245),
                        (s * 0.195, 0.33, 0.24),
                        (s * 0.168, 0.48, 0.12),
                        (s * 0.125, 0.58, -0.06),
                        (s * 0.078, 0.64, -0.30),
                        (s * 0.073, 0.718, -0.55),
                    ],
                    [0.048, 0.050, 0.048, 0.048, 0.048, 0.048, 0.048, 0.055, 0.061],
                    1,
                    8,
                )
            )
            partes.append(
                oval(
                    m,
                    "Botão",
                    (s * 0.215, -0.163, -0.23),
                    (0.035, 0.017, 0.036),
                    2,
                    10,
                    4,
                )
            )
    else:
        # Short, overlapping tail feathers project behind the pelvis, including in profile.
        for i in (-1, 0, 1):
            x = i * 0.092 * largura
            pena = oval(
                m,
                "Pena da cauda",
                (0, 0, 0),
                (0.11, 0.25 - 0.055 * abs(i), 0.078),
                0,
                12,
                5,
            )
            pena.location = (x, 0.65, -0.81 * altura)
            pena.rotation_euler.x = -0.33
            pena.rotation_euler.z = -0.22 * i
            partes.append(pena)
    return [m.colocar(o) for o in partes]
