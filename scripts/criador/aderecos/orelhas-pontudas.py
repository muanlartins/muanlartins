"""Orelhas longas com lóbulo, borda externa e concha voltada para o rosto."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes

ADERECO = dict(slot="orelhas", nome="Orelhas pontudas", cores=["#f8ddcf", "#e3af9e"],
               ponto="orelhaE", par=True)


def modelar(m):
    # A raiz cobre a orelha do manequim. As seções afinam e recuam até a ponta.
    perfil = [(-.21, -.07, .03, .14, .18), (-.08, -.065, .025, .16, .215),
              (.04, -.083, .028, .14, .185), (.15, -.043, .062, .098, .145),
              (.31, .010, .126, .071, .102), (.47, .070, .207, .042, .056),
              (.59, .12, .280, .006, .008)]
    # A dobra é parte da concha: o recuo entre suas bordas recebe a cor interna.
    contorno = [(0,1),(-.78,.83),(-1,.57),(-.51,.29),(-.46,-.26),
                (-.85,-.57),(-.62,-.84),(0,-1),(.7,-.66),(1,0),(.73,.72)]
    aneis = [[(x, y + ey*ry, z + ez*rz) for ey,ez in contorno]
             for x,y,z,ry,rz in perfil]
    ear = secoes(m, "Orelha", aneis)
    ear.data.materials.append(m.material(1))
    for face in ear.data.polygons:
        secao, arco = divmod(face.index, len(contorno))
        if 1 <= secao <= 4 and arco in (2,3,4):
            face.material_index = 1
    return [m.colocar(ear)]
