from math import cos, pi, sin

import bpy


ADERECO = dict(slot="mao", nome="Espátula", cores=["#c08b5c", "#8a5a36"],
               ponto="maoE", pegada="punho")


def modelar(m):
    def peca(nome, vertices, faces, cor):
        malha = bpy.data.meshes.new(nome)
        malha.from_pydata(vertices, [], faces)
        malha.materials.append(m.material(cor))
        obj = bpy.data.objects.new(nome, malha)
        bpy.context.collection.objects.link(obj)
        return obj

    # Lâmina de espátula de cozinha. As seções abrem em leque a partir do
    # pescoço; duas aberturas atravessam a pá, inclusive nas vistas de costas.
    secoes = [(.19, .029, .000), (.40, .030, .000), (.49, .052, .022),
              (.57, .135, .058), (.61, .147, .071), (.86, .168, .110),
              (.92, .168, .116), (.945, .146, .118)]
    colunas = [-1, -.53, -.19, .19, .53, 1]
    vertices, faces = [], []
    for z, largura, recuo in secoes:
        for x in colunas:
            for dy in [-.012, .012]:
                vertices.append((x * largura, recuo + dy, z))

    def indice(linha, coluna, camada):
        return 2 * (linha * len(colunas) + coluna) + camada

    bordas = {}
    for i in range(len(secoes) - 1):
        for j in range(len(colunas) - 1):
            if i == 4 and j in (1, 3):
                continue
            contorno = [indice(i, j, 0), indice(i, j + 1, 0),
                        indice(i + 1, j + 1, 0), indice(i + 1, j, 0)]
            faces.extend([contorno, tuple(k + 1 for k in reversed(contorno))])
            for a, b in zip(contorno, contorno[1:] + contorno[:1]):
                if (b, a) in bordas:
                    del bordas[b, a]
                else:
                    bordas[a, b] = True
    faces.extend((b, a, a + 1, b + 1) for a, b in bordas)
    lamina = peca("Lâmina vazada", vertices, faces, 0)
    bevel = lamina.modifiers.new("Borda arredondada", 'BEVEL')
    bevel.width = .006
    bevel.segments = 2
    bevel.limit_method = 'ANGLE'
    lamina.modifiers.new("Faces planas", 'WEIGHTED_NORMAL')

    # O miolo da empunhadura fica na origem de maoE. O talão arredondado
    # aparece abaixo do dedo mínimo; acima do indicador o cabo afina.
    aneis = [(-.176, .023), (-.168, .039), (-.145, .042), (-.09, .037),
             (.07, .034), (.16, .041), (.204, .039), (.219, .032)]
    vertices, faces = [], []
    n = 14
    for i, (z, r) in enumerate(aneis):
        for j in range(n):
            a = 2 * pi * j / n
            vertices.append((r * cos(a), .86 * r * sin(a), z))
            if i:
                k, l = (i - 1) * n + j, (i - 1) * n + (j + 1) % n
                faces.append((k, l, l + n, k + n))
    faces.extend([tuple(reversed(range(n))), tuple(range(len(vertices) - n, len(vertices)))])
    cabo = peca("Cabo", vertices, faces, 1)
    for face in cabo.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    return [m.colocar(lamina), m.colocar(cabo)]
