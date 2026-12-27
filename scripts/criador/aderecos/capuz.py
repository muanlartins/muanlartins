from math import cos, pi, radians, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="chapeu", nome="Capuz de manto", cores=["#bc3543", "#893141"], ponto="topo")


def modelar(m):
    # Nested rings from the face opening back to the nape. The face stays open.
    aneis = []
    for t in [0, .04, .10, .20, .32, .45, .58, .70, .81, .91, .99]:
        anel = []
        for a in angulos(56):
            s = sin(a)
            abertura = radians(68 - 13 * abs(s))
            phi = abertura + t * (pi - abertura)
            x = 1.18 * sin(phi) * cos(a)
            z = -.90 + sin(phi) * (1.13 if s > 0 else .95) * s
            y = .04 - 1.24 * cos(phi)
            anel.append((x, y, z))
        aneis.append(anel)
    pano = secoes(m,"Capuz",aneis)
    # secoes closes each end. Remove the front cap to leave the hood hollow.
    import bmesh
    bm=bmesh.new()
    bm.from_mesh(pano.data)
    frente=next(f for f in bm.faces if len(f.verts)==56 and all(v.index<56 for v in f.verts))
    bm.faces.remove(frente)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(pano.data)
    bm.free()
    pano.data.materials.append(m.material(1))
    for f in pano.data.polygons:
        if max(f.vertices)<112: f.material_index=1
    return [m.colocar(pano)]
