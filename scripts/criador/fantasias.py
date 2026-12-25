"""Two interchangeable skinned parts per creature. Run in the creator's base.blend with -- <kit>."""
from math import cos, sin, sqrt, tau, pi
from pathlib import Path
import json
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent / "aderecos"))
from _formas import angulos, oval, secoes, tubo

kit = Path(sys.argv[sys.argv.index("--")+1])
arm = bpy.data.objects["boneco"]
cat = json.loads((kit/"catalogo.json").read_text())
tinta = "#25202e"
branco = "#fffdf1"


class Roupa:
    def __init__(self, osso):
        self.osso = osso
        self.partes = []
        self.mats = {}

    def material(self, chave):
        if chave not in self.mats:
            nome = f"T{chave+1}" if isinstance(chave, int) else "Pigmento"+chave[1:]
            mat = bpy.data.materials.new(nome)
            if isinstance(chave, str):
                mat.use_nodes = True
                rgb = [int(chave[i:i+2],16)/255 for i in (1,3,5)]
                mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*rgb,1)
            self.mats[chave] = mat
        return self.mats[chave]

    def por(self, ob, osso=None):
        grupo = ob.vertex_groups.new(name="J_Bip_"+(osso or self.osso))
        grupo.add(list(range(len(ob.data.vertices))),1,"REPLACE")
        self.partes.append(ob)
        return ob

    def salvar(self, tipo, nome, cores, cabeca=False):
        slot = "chapeu" if cabeca else "cima"
        id_ = ("mascara-" if cabeca else "traje-")+tipo
        ocupa = ["cabelo","oculos","orelhas","face","brincos"] if cabeca else ["baixo","pes","peito","cintura","costas"]
        bpy.ops.object.select_all(action="DESELECT")
        for ob in self.partes:
            ob.select_set(True)
        bpy.context.view_layer.objects.active = self.partes[0]
        bpy.ops.object.join()
        ob = self.partes[0]
        ob.name = id_
        ob.parent = arm
        ob.modifiers.new("Armature","ARMATURE").object = arm
        arm.select_set(True)
        bpy.context.view_layer.objects.active = arm
        arquivo = "pecas/"+id_+".glb"
        bpy.ops.export_scene.gltf(filepath=str(kit/arquivo),export_format="GLB",use_selection=True,
            export_yup=True,export_animations=False,export_skins=True,export_morph=False)
        entrada = dict(id=id_,slot=slot,nome=nome,arquivo=arquivo,padrao=False,cores=cores,ocupa=ocupa,
                       tags=["mascara-integral" if cabeca else "traje-integral"])
        cat["pecas"] = [p for p in cat["pecas"] if p["id"] != id_] + [entrada]
        print("ok",id_,len(ob.data.vertices))
        bpy.data.objects.remove(ob,do_unlink=True)


def perfil(r, nome, niveis, cor=0, lados=32):
    r.por(secoes(r,nome,[[(rx*cos(a),y+ry*sin(a),z) for a in angulos(lados)]
                          for z,rx,ry,y in niveis],cor))

    def frente(x,z,d=.004):
        for a,b in zip(niveis,niveis[1:]):
            if a[0] <= z <= b[0]:
                t = (z-a[0])/(b[0]-a[0])
                rx,ry,y = [u+(v-u)*t for u,v in zip(a[1:],b[1:])]
                return (x,y-ry*sqrt(max(0,1-(x/rx)**2))-d,z)
        raise ValueError((nome,z))
    return frente


def cabeca(tipo, nome, cores, niveis, olhos, boca):
    r = Roupa("C_Head")
    f = perfil(r,"Cabeça",niveis,lados=48)
    broto = tipo == "de-broto"
    casco = tipo == "de-casco"

    def mancha(contorno, cor, relevo):
        # Project every ring, including the centre, onto the curved muzzle.
        x0,z0 = [sum(q)/len(q) for q in zip(*contorno)]
        aneis = [[f(x0+(x-x0)*t,z0+(z-z0)*t,relevo+.002*(1-t)) for x,z in contorno]
                 for t in (1,.77,.50,.25,.05)]
        r.por(secoes(r,"Pintura",aneis,cor))

    def lente(x,z,rx,rz,s,cor,d,recorte=0,ang=0):
        pts = []
        for a in angulos(26):
            dz = max(-1+recorte,sin(a))
            dx = cos(a)*(1-.13*dz)
            pts.append((s*(x+rx*dx),z+rz*dz+ang*dx))
        mancha(pts,cor,d)

    x,z,w,h = olhos
    for s in [-1,1]:
        if broto:
            aneis = [[(s*cx+rx*cos(a),cy+ry*sin(a),cz) for a in angulos(16)]
                for cx,cy,cz,rx,ry in [(.218,-.204,1.343,.148,.131),(.25,-.192,1.445,.12,.115),
                   (.291,-.177,1.535,.084,.084),(.343,-.165,1.606,.028,.029),(.35,-.16,1.61,.012,.013)]]
            r.por(secoes(r,"Orelha",aneis))
            r.por(tubo(r,"Vinco",[(s*.25,-.304,1.465),(s*.264,-.287,1.505),(s*.31,-.248,1.541)],
                       [.001,.006,.001],1,6))
        inclina = .025 if broto else .004
        corte = .38 if broto else .13
        lente(x,z,w,h,s,tinta,.004,corte,inclina)
        lente(x,z,w*.94,h*.95,s,branco,.008,corte,inclina)
        lente(x-.009,z,w*(.699 if broto else .755),h*.921,s,"#8b223e" if broto else 1,.011,corte,inclina)
        lente(x-.008,z+h*.091,w*.58,h*.75,s,2,.014,corte,inclina)
        lente(x-.016,z+h*.46,w*.216,h*.335,s,branco,.019)
        lente(x+.012,z-h*.393,w*.165,h*.112,s,"#f3939a" if broto else 1,.018)
        if not broto:
            lente(x+.009,z-h*.523,w*.32,h*.115,s,"#f3939a" if broto else 1,.018)
        z0 = boca[0][1]
        r.por(tubo(r,"Narina",[f(s*.029,z0+.033),f(s*.035,z0+.045)],[.002,.004],tinta,6))

    if broto:
        for pts in [[(-.116,1.444),(-.059,1.501),(.047,1.508),(.08,1.489),(-.046,1.407)],
                    [(.041,1.367),(.097,1.437),(.119,1.42),(.113,1.35)],
                    [(-.147,1.389),(-.129,1.417),(-.104,1.396),(-.121,1.351)]]:
            mancha(pts,1,.007)

    if not casco:
        borda = [(-x,z) for x,z in boca[:0:-1]]+boca
        for d,cor,t in [(.005,tinta,1),(.009,"#76364b",.91),(.013,"#f39ba3",.66)]:
            pts = []
            for x,z in borda:
                q = x/boca[-1][0]
                y = z-(1-t)*.012
                if t < .8:
                    y -= .024 + .007*abs(q)
                pts.append((x*t,y))
            for x,z in reversed(borda[1:-1]):
                q = x/boca[-1][0]
                pts.append((x*t,z-.089*(1-q*q)*t-(.014 if t<.8 else 0)))
            mancha(pts,cor,d)
        for s in [-1,1]:
            x,z=boca[-3]
            r.por(tubo(r,"Canino",[f(s*x,z+.002,.024),f(s*x*.938,z-.032,.022)],[.016,.001],branco,9))
    pts = [f(-x,z,.012) for x,z in boca[:0:-1]]+[f(x,z,.012) for x,z in boca]
    r.por(tubo(r,"Sorriso",pts,[.001]+[.004]*(len(pts)-2)+[.001],tinta,7))
    r.salvar(tipo,nome,cores,True)


cabeca("de-broto","Máscara de broto",["#70ceae","#277768","#b52e49"],[
    (1.018,.072,.09,-.258),(1.047,.204,.217,-.266),(1.092,.316,.294,-.259),
    (1.169,.396,.367,-.246),(1.242,.411,.358,-.231),(1.341,.383,.333,-.212),
    (1.421,.344,.297,-.197),(1.474,.269,.243,-.177),(1.527,.126,.14,-.157),
    (1.54,.033,.034,-.159)],(.225,1.31,.084,.101),
    [(0,1.166),(.07,1.169),(.116,1.17),(.16,1.172),(.198,1.182),(.243,1.196),(.273,1.211)])
cabeca("de-brasa","Máscara de salamandra alegre",["#ff9949","#338fb6","#182039"],[
    (1.235,.059,.08,-.07),(1.265,.144,.17,-.07),(1.315,.219,.224,-.064),
    (1.389,.259,.285,-.05),(1.437,.255,.278,-.039),(1.491,.24,.251,-.012),
    (1.576,.238,.231,.002),(1.662,.22,.215,.012),(1.736,.179,.164,.021),
    (1.78,.108,.103,.024),(1.801,.026,.025,.024)],(.152,1.538,.051,.091),
    [(0,1.39),(.04,1.387),(.071,1.391),(.106,1.395),(.139,1.397),(.162,1.41),(.187,1.422)])
cabeca("de-casco","Máscara de tartaruga sorridente",["#71c6dc","#a75b64","#251e30"],[
    (1.232,.056,.064,0),(1.25,.116,.12,-.006),(1.289,.195,.189,-.017),
    (1.345,.261,.248,-.02),(1.417,.302,.293,-.02),(1.455,.301,.297,-.022),
    (1.526,.28,.269,-.004),(1.617,.266,.25,.005),(1.704,.222,.207,.016),
    (1.753,.157,.142,.021),(1.782,.08,.073,.024),(1.79,.015,.014,.025)],
    (.17,1.538,.055,.094),[(0,1.395),(.029,1.413),(.054,1.421),(.12,1.415),(.176,1.408),(.211,1.412),(.238,1.43)])


def perna(r,s,casco):
    osso = ("L" if s>0 else "R")+"_UpperLeg"
    x = s*(.156 if casco else .147)
    r.por(oval(r,"Coxa",(x,-.035,.844),(.126,.157,.18),0,20,10),osso)
    r.por(oval(r,"Pé",(1.13*x,-.11,.705),(.103,.154,.096),0,20,8),osso)
    for j in (-1,0,1):
        p = (1.12*x+.047*j,-.201,.682)
        r.por(tubo(r,"Dedos",[p,(p[0]+j*.011,-.258+.018*abs(j),.666),
                    (p[0]+j*.026,-.298+.024*abs(j),.645)],[.041,.032,.004],
                    0 if casco else branco,9,guia=(0,0,1)),osso)


def braco(r,s,casco):
    from mathutils import Matrix
    # Transfer the outstretched flipper to the mannequin's A pose.
    osso = ("L" if s>0 else "R")+"_UpperArm"
    origem = arm.matrix_world @ arm.data.bones["J_Bip_"+osso].head_local
    rotacao = Matrix.Rotation(-s*.55,3,"Y")

    def vestir(ob):
        for v in ob.data.vertices:
            v.co = origem+rotacao@(v.co-origem)
        r.por(ob,osso)

    d = .063 if casco else 0
    aneis = [[(x*s,y+ry*cos(a),z+rz*sin(a)) for a in angulos(16)] for x,y,z,ry,rz in [
        (.079,-.014,1.19,.029,.032),(.142,-.057,1.178,.091,.097),
        (.203,-.092,1.15,.092,.094),(.295,-.133-d,1.103,.079,.073),
        (.348,-.168-d,1.095,.052,.049),(.362,-.178-d,1.097,.014,.014)]]
    vestir(secoes(r,"Braço",aneis))
    for j in [-1,0,1]:
        vestir(tubo(r,"Dedos",[(s*.309,-.161-d,1.101+j*.034),
                (s*.357,-.187-d,1.101+j*.04),(s*(.413-.022*abs(j)),-.207-d,1.1+j*.071)],
                [.031,.027,.003],0,10))


def folha():
    r = Roupa("C_Hips")
    r.por(oval(r,"Dorso",(0,.095,.987),(.348,.454,.299),0,28,12))
    for s in (-1,1):
        for frente in (True,False):
            x = s*(.211 if frente else .228)
            y = -.164 if frente else .346
            osso = ("L" if s>0 else "R")+"_UpperLeg" if not frente else "C_Hips"
            aneis = [[(x*(1+.15*t)+w*cos(a),y-.038*t+w*sin(a),z) for a in angulos(20)]
                     for z,w,t in [(.615,.061,1),(.64,.109,.95),(.707,.13,.84),(.882,.143,.3),
                                 (1.001,.125,0),(1.087,.037,0)]]
            r.por(secoes(r,"Pata",aneis),osso)
            for j in (-1,0,1):
                r.por(tubo(r,"Garras",[(1.15*x+j*.05,y-.103,.673),(1.15*x+j*.057,y-.15+.011*abs(j),.646),
                      (1.15*x+j*.073,y-.185+.017*abs(j),.621)],[.031,.03,.002],branco,10,guia=(0,0,1)),osso)
            marca = oval(r,"Mancha",(x*1.12,y-.146,.781),(.069,.028,.051),1,6,4)
            for v in marca.data.vertices:
                v.co.z += s*.48*(v.co.x-x*1.12)
            r.por(marca,osso)
            r.por(oval(r,"Mancha",(x*1.6,y+.022,.819),(.027,.061,.071),1,6,4),osso)
        r.por(oval(r,"Mancha",(s*.332,.085,1.007),(.023,.086,.07),1,6,4))
    # Seven separate curved petals, each nested in its neighbours.
    for i in range(7):
        aneis = []
        for z,ra,w in [(1.065,.08,.096),(1.125,.236,.131),(1.247,.307,.176),(1.396,.295,.169),
                       (1.525,.225,.131),(1.617,.108,.085),(1.719,.049,.031),(1.755,.041,.008)]:
            t = (z-1.065)/.69
            a = tau*i/7+t*.57
            y = .28+.086*t+.127*t**5
            aneis.append([((ra+.53*w*cos(b))*cos(a)-w*sin(b)*sin(a),y+(ra+.53*w*cos(b))*sin(a)+w*sin(b)*cos(a),
                          z+.055*sin(i*2.7)*t**4) for b in angulos(12)])
        r.por(secoes(r,"Folha",aneis,[2,"#87c975",2,"#438957",2,"#87c975",2][i]))
    r.salvar("de-broto","Quadrúpede com bulbo",["#70ceae","#277768","#5fa761"])


def brasa():
    r = Roupa("C_Hips")
    f = perfil(r,"Barriga",[(.72,.065,.074,0),(.754,.137,.172,-.012),(.814,.197,.208,-.024),
        (.908,.227,.228,-.032),(1.014,.208,.209,-.038),(1.135,.171,.166,-.032),
        (1.219,.133,.137,-.02),(1.295,.111,.115,-.008),(1.358,.106,.099,0)])
    painel = []
    for z,w in [(.756,.039),(.793,.113),(.849,.147),(.908,.162),(.939,.164),(1.022,.15),
                 (1.112,.12),(1.185,.081),(1.23,.043),(1.246,.004)]:
        painel.append([f(w*j/12,z,.013) for j in range(-12,13)]+[(0,0,z)])
    r.por(secoes(r,"Peito",painel,1))
    for s in [-1,1]:
        braco(r,s,False)
        perna(r,s,False)
    curva = [(0,.085,.863),(.052,.244,.747),(.195,.371,.727),(.367,.411,.735),
             (.492,.377,.812),(.571,.318,.98),(.599,.26,1.095)]
    r.por(tubo(r,"Cauda",curva,[.117,.103,.077,.059,.047,.04,.029],0,18,guia=(1,0,0)))
    for x,y,z,h,w,dx,c in [(.599,.259,1.049,.309,.097,-.048,2),(.566,.26,1.069,.192,.065,-.099,2),
                             (.616,.25,1.083,.195,.067,.087,2),(.591,.194,1.059,.192,.061,-.036,"#ffdf57"),
                             (.589,.328,1.066,.174,.054,.029,"#ffdf57")]:
        aneis = [[(x+w*(k*cos(a)+.28*sin(t*tau))+dx*t,y+w*k*.84*sin(a),z+h*t) for a in angulos(14)]
                 for t,k in [(0,.126),(.105,.69),(.29,1),(.517,.781),(.71,.438),(.893,.214),(1,.021)]]
        r.por(secoes(r,"Fogo",aneis,c))
    r.salvar("de-brasa","Salamandra com cauda de fogo",["#fa9643","#ffe2a1","#f34527"])


def casco():
    r = Roupa("C_Hips")
    r.por(oval(r,"Casco",(0,.079,1.015),(.292,.236,.354),2,36,16))
    r.por(oval(r,"Peitoral",(0,-.028,1.013),(.248,.22,.305),1,36,16))
    r.por(tubo(r,"Borda",[(.283*cos(a),-.042,1.025+.339*sin(a)) for a in angulos(48)],
               [.029]*48,branco,10,guia=(0,1,0),fechado=True))
    def placa(a,b):
        pontos = []
        for j in range(15):
            t = j/14
            x,z = (a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t)
            y = -.028-.22*sqrt(max(.001,1-(x/.248)**2-(z/.305)**2))
            pontos.append((x,y,1.013+z))
        r.por(tubo(r,"Divisão",pontos,[.005]*15,"#805640",6))
    placa((0,-.201),(0,.184))
    for s in [-1,1]:
        braco(r,s,True)
        perna(r,s,True)
        for z,dz,x in [(-.201,-.16,.18),(0,.036,.244),(.184,.215,.16)]:
            placa((0,z),(s*x,dz))
    def sulco(a,b):
        pts = []
        for j in range(12):
            t = j/11
            x,z = a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t
            pts.append((x,.079+.236*sqrt(max(0,1-(x/.292)**2-(z/.354)**2)),z+1.015))
        r.por(tubo(r,"Sulco",pts,[.009]*12,"#f4d6ae",6))
    hexa = [(.136*cos(a+pi/2),.181*sin(a+pi/2)) for a in angulos(6)]
    for a,b in zip(hexa,hexa[1:]+hexa[:1]):
        sulco(a,b)
        sulco(a,(2*a[0],1.95*a[1]))
    pts = [(0,.12,.805),(.15,.298,.731),(.253,.395,.711)]
    raios = [.053,.073,.078]
    for i in range(32):
        t = i/31
        a = -1.97+7.332*t
        rad = .239-.159*t**1.55
        pts.append((.372+rad*cos(a),.39-.112*t,.955+rad*sin(a)))
        raios.append(.081+.02*sin(pi*t) if i < 30 else (.062 if i==30 else .027))
    r.por(tubo(r,"Cauda em espiral",pts,raios,0,16))
    r.salvar("de-casco","Tartaruga de casco segmentado",["#71c6dc","#ffe0a3","#a15938"])


folha()
brasa()
casco()
(kit/"catalogo.json").write_text(json.dumps(cat,indent=1,ensure_ascii=False))
