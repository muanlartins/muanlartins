from math import cos, pi, sin, sqrt

import bpy


ADERECO = dict(slot="chapeu", nome="Boné", cores=["#ff5c9a", "#f4f5f7"],
               ponto="topo", cabelo="aperta")


def modelar(m):
    def peca(nome, vertices, faces, cor):
        malha = bpy.data.meshes.new(nome)
        malha.from_pydata(vertices, [], faces)
        malha.materials.append(m.material(cor))
        for face in malha.polygons:
            face.use_smooth = True
        obj = bpy.data.objects.new(nome, malha)
        bpy.context.collection.objects.link(obj)
        return m.colocar(obj)

    # Seções horizontais do crânio do molde. A faixa inferior tem um pequeno
    # ressalto e a frente da copa é mais cheia nas diagonais da testa.
    secoes = [(-.710, 1.025), (-.700, 1.055), (-.635, 1.060), (-.620, 1.053),
              (-.530, 1.050), (-.390, 1.015), (-.260, .940), (-.145, .815),
              (-.050, .650), (.018, .440), (.049, .240), (.057, .085)]
    n = 48
    vertices, faces = [], []
    for j, (z, raio) in enumerate(secoes):
        for i in range(n):
            a = 2 * pi * i / n
            frente = max(0, cos(a))
            r = raio * (1 + .044 * frente * sin(2 * a) ** 2)
            vertices.append((.970 * r * sin(a), -r * cos(a), z))
            if j:
                k, l = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                faces.append((k, l, l + n, k + n))
    faces.extend([tuple(reversed(range(n))), tuple(range(len(vertices) - n, len(vertices)))])
    copa = peca("Copa", vertices, faces, 0)

    # A aba nasce dentro da faixa. A ponta arredondada cai para os lados.
    vertices, faces = [], []
    passos = 32
    for i in range(passos + 1):
        a = pi * (i / passos - .5)
        x = .97 * sin(a)
        raiz = -.90 * sqrt(max(0, 1 - x * x))
        ponta = raiz - .10 - .68 * cos(a)
        z = -.631 - .090 * sin(a) ** 2
        vertices.extend([(x, raiz, z), (x, ponta, z - .045 * cos(a)),
                         (x, ponta + .008, z - .045 * cos(a) - .029), (x, raiz, z - .029)])
        if i:
            for j in range(4):
                k, l = 4 * (i - 1) + j, 4 * (i - 1) + (j + 1) % 4
                faces.append((k, l, l + 4, k + 4))
    faces.extend([(3, 2, 1, 0), tuple(range(len(vertices) - 4, len(vertices)))])
    aba = peca("Aba curva", vertices, faces, 1)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=8, location=(0, 0, .059))
    botao = bpy.context.object
    botao.scale = (.084, .082, .031)
    botao.data.materials.append(m.material(1))
    for face in botao.data.polygons:
        face.use_smooth = True
    return [copa, aba, m.colocar(botao)]
