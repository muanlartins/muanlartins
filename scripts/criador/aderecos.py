"""The creator's props (adereços): pieces held by a socket of the mannequin instead of dressed on its skin.

    blender -b --python scripts/criador/aderecos.py -- <kit> [<id> …]

Takes each prop out of a ready-made character (Codex's, `/personagens/<id>/torcedor.glb`, made on the same VRoid
skeleton) and writes it to <kit>/pecas/<id>.glb, with its entry merged into <kit>/catalogo.json (`pecas`, in the prop's
slot). A prop is a rigid mesh, measured once against the character it came from and stored in that measure, so the
runtime (kit.js's porAdereco) puts it on any recipe by measuring the recipe the same way. Three sockets (`encaixe`):

    "cabeca"  the head with its hair (a hat, a bandana, a cap, headphones, earrings): kit.js's medirCabeca, the
              Christmas hat's measure: the hair's dome top, its centre, its half width rx and half depth rz at the
              brim's height, and from the top down to the eyes' height (the eye bones, J_Adj_*_FaceEye), ry: a
              band sits on the brow, headphones on the ears, on any head. Stored as
              ((x - cx) / rx, (y - topo) / ry, (z - zc) / rz).
    "rosto"   the eyes (glasses): the middle of the two irises (in front, so the frame sits on the face), half the
              distance between them, s, and half an iris's height, sy (a chibi's eyes are big for their distance).
              Stored as ((x - mx) / s, (y - my) / sy, (z - mz) / s).
`assenta`: a head prop is let down onto the hair under it at runtime (kit.js), so a hat sits on any hair, and
`afunda` more into it (in the top-to-eyes measure); `escala` makes it bigger or smaller about where it sits (a head
prop's bottom middle, else its middle); `centrar` puts its middle height on the socket's (glasses on the eyes); `dz`
moves it towards the face (negative) or away, in the stored measure. `cobre`: a hat that covers the head (a cap)
goes by the skull at runtime, the hair over its rim pressed in under it (kit.js's apertarCabelo); measured here as any
head prop (by the source's head with its hair), so give it an `escala` if it comes out tight.
    "osso"    a bone (`osso`), in the world's axes at rest (both skeletons stand in preparar.py's A pose), at the scale
              of a length (`medida`): "tronco", the neck bone over the hips' (what a hand holds goes by the body: a
              chibi's hand is small), from the palm's middle (halfway from the hand bone to its middle finger's
              first), where the character held it; "ombros", shoulder to shoulder, from the bone. Stored as
              (p - origin) / medida.

Coordinates are glTF's (y up, z to the front), as three.js reads them. The materials become T1, T2, T3 in the order
`cores` names the character's materials, and their colours the entry's default `cores`, as a garment's.
"""
import bpy, bmesh, sys, os, json
import numpy as np

args = sys.argv[sys.argv.index("--") + 1:]
KIT = os.path.expanduser(args[0])
SO = set(args[1:])
ORIGEM = os.path.expanduser(os.environ.get("ORIGEM", "~/repos/klein-toon-kl6jIXTa/migracao/personagens"))

# id: from which character, its meshes (the import's object names; `materiais` keeps only those faces), the slot, the
# socket, its materials in T order. Found with each character's meshes listed by bone and material (the README).
ADERECOS = {
    "chapeu-cozinheiro": dict(assenta=True, afunda=0.16, escala=1.25, de="ktac3b14c1a3", nome="Chapéu de cozinheiro", slot="chapeu", encaixe="cabeca",
                              malhas=["Cabeca_4"], cores=["ChapeuOriginal_f4f5f7"]),
    "lenco-pescoco": dict(de="ktac3b14c1a3", nome="Lenço no pescoço", slot="pescoco", encaixe="osso",
                          osso="J_Bip_C_UpperChest", medida="ombros", malhas=["Traje_6"], cores=["Traje_e03131"]),
    "espatula": dict(de="ktac3b14c1a3", nome="Espátula", slot="mao", encaixe="osso", osso="J_Bip_L_Hand",
                     medida="tronco", malhas=["MaoL_8", "MaoL_9"], cores=["MaoL_c08b5c", "MaoL_8a5a36"]),
    "oculos-redondos": dict(centrar=True, escala=0.88, dz=-0.35, de="ktf126ffb1d4", nome="Óculos redondos", slot="oculos", encaixe="rosto",
                            malhas=["Cabeca_4"], cores=["Cabeca_b5462b"]),
    "vara-de-pesca": dict(de="ktf126ffb1d4", nome="Vara de pesca", slot="mao", encaixe="osso", osso="J_Bip_L_Hand",
                          medida="tronco", malhas=["MaoL_11", "MaoL_12", "MaoL_13"],
                          cores=["Traje_8a5a36", "MaoL_ff9f43", "Traje_f4f5f7"]),
    "bandana-pirata": dict(assenta=True, de="kt70067a9a18", nome="Bandana", slot="chapeu", encaixe="cabeca",
                           malhas=["Cabeca_4"], cores=["ChapeuOriginal_e03131"]),
    "argolas": dict(de="kt70067a9a18", nome="Argolas douradas", slot="orelhas", encaixe="cabeca",
                    malhas=["Cabeca_5"], cores=["Cabeca_ffd23f"]),
    "bone": dict(cobre=True, de="kt23d88bf6a5", nome="Boné", slot="chapeu", encaixe="cabeca",
                 malhas=["Cabeca_4", "Cabeca_5"], cores=["ChapeuOriginal_ff5c9a", "ChapeuOriginal_f4f5f7"]),
    "fone-microfone": dict(de="kt23d88bf6a5", nome="Fone com microfone", slot="orelhas", encaixe="cabeca",
                           malhas=["Cabeca_6", "Cabeca_7"], cores=["ChapeuOriginal_f4f5f7", "Cabeca_001447"]),
    "skate": dict(de="kt23d88bf6a5", nome="Skate", slot="mao", encaixe="osso", osso="J_Bip_L_Hand", medida="tronco",
                  malhas=["MaoL_12", "MaoL_13"], cores=["MaoL_ffd23f", "MaoL_2b2f38"]),
}


def gl(v):
    """Blender's world (z up, -y front) to glTF's (y up, z front)."""
    return np.array([v[0], v[2], -v[1]])


def de_gl(p):
    return (p[0], -p[2], p[1])


def p90(a):
    a = np.sort(np.asarray(a))
    return a[min(len(a) - 1, int(len(a) * 0.9))]


def medir_cabeca(pts, centro):
    """kit.js's medirCabeca, the same steps: the points above the head bone (glTF), the head bone's position."""
    pts = pts[pts[:, 1] > centro[1]]
    perto = pts[np.abs(pts[:, 0] - centro[0]) < 0.04]
    topo = perto[:, 1].max() if len(perto) else pts[:, 1].max()
    faixa = lambda y0: pts[np.abs(pts[:, 1] - y0) < 0.012]
    meio = faixa(centro[1] + (topo - centro[1]) * 0.45)
    r = p90(np.abs(meio[:, 0] - centro[0]))
    y = topo
    while y > centro[1] + r * 0.5:
        f = faixa(y)
        if len(f) >= 8 and p90(np.abs(f[:, 0] - centro[0])) >= r * 0.5:
            topo = y
            break
        y -= 0.005
    f = faixa(topo - r * 0.62)
    zs = np.sort(f[:, 2])
    zc = (zs[int(len(zs) * 0.05)] + zs[int(len(zs) * 0.95)]) / 2
    rx = p90(np.abs(f[:, 0] - centro[0])) * 1.12
    rz = p90(np.abs(f[:, 2] - zc)) * 1.12
    return dict(cx=centro[0], topo=topo, zc=zc, rx=rx, rz=rz)


def vertices(ob, so_materiais=None):
    me = ob.data
    vs = set()
    for p in me.polygons:
        if so_materiais is None or me.materials[p.material_index].name in so_materiais:
            vs.update(p.vertices)
    return np.array([gl(ob.matrix_world @ me.vertices[i].co) for i in sorted(vs)]) if vs else np.zeros((0, 3))


def hex_de(nome):
    return "#" + nome.rsplit("_", 1)[-1].lower()


def montar(id_, d, normal):
    """The prop's meshes joined into one object in the stored measure, its materials T1…"""
    novo = bpy.data.meshes.new(id_)
    bm = bmesh.new()
    mats = []
    for nome in d["malhas"]:
        ob = bpy.data.objects[nome]
        me = ob.data
        for p in me.polygons:
            mat = me.materials[p.material_index].name
            if mat not in d["cores"]:
                continue
            vs = [bm.verts.new(de_gl(normal(gl(ob.matrix_world @ me.vertices[i].co)))) for i in p.vertices]
            f = bm.faces.new(vs)
            f.material_index = d["cores"].index(mat)
            f.smooth = p.use_smooth
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.to_mesh(novo)
    bm.free()
    for i, m in enumerate(d["cores"]):
        mat = bpy.data.materials.new(f"T{i + 1}")
        mat.use_nodes = True
        h = hex_de(m)
        rgb = [int(h[k:k + 2], 16) / 255 for k in (1, 3, 5)]
        lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
        mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*lin, 1)
        novo.materials.append(mat)
        mats.append(h)
    ob = bpy.data.objects.new(id_, novo)
    bpy.context.scene.collection.objects.link(ob)
    return ob, mats


cat_path = os.path.join(KIT, "catalogo.json")
cat = json.load(open(cat_path))
os.makedirs(os.path.join(KIT, "pecas"), exist_ok=True)
por_origem = {}
for id_, d in ADERECOS.items():
    if not SO or id_ in SO:
        por_origem.setdefault(d["de"], []).append(id_)

for origem, ids in por_origem.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ORIGEM, origem, "torcedor.glb"))
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    osso = lambda n: gl(arm.matrix_world @ arm.data.bones[n].head_local)
    # the head's volume: every mesh but this character's props (all of them, so one never measures another)
    dele = {m for i, d in ADERECOS.items() if d["de"] == origem for m in d["malhas"]}
    cabeca = osso("J_Bip_C_Head")
    pts = np.concatenate([vertices(o) for o in bpy.data.objects
                          if o.type == "MESH" and o.name not in dele and not o.name.startswith("Icosphere")])
    for id_ in ids:
        d = ADERECOS[id_]
        if d["encaixe"] == "cabeca":
            m = medir_cabeca(pts, cabeca)
            ry = m["topo"] - (osso("J_Adj_L_FaceEye")[1] + osso("J_Adj_R_FaceEye")[1]) / 2
            normal = lambda p, m=m, ry=ry: np.array([(p[0] - m["cx"]) / m["rx"], (p[1] - m["topo"]) / ry, (p[2] - m["zc"]) / m["rz"]])
        elif d["encaixe"] == "rosto":
            irises = [o for o in bpy.data.objects if o.type == "MESH" and any("EyeIris" in (mt.name if mt else "") for mt in o.data.materials)]
            ws = np.concatenate([vertices(o, {mt.name for mt in o.data.materials if mt and "EyeIris" in mt.name}) for o in irises])
            l, r = ws[ws[:, 0] > 0].mean(0), ws[ws[:, 0] < 0].mean(0)
            meio, s = (l + r) / 2, np.linalg.norm(l - r) / 2
            ly = np.sort(ws[ws[:, 0] > 0][:, 1])
            sy = (ly[int(len(ly) * 0.95)] - ly[int(len(ly) * 0.05)]) / 2
            normal = lambda p, meio=meio, s=s, sy=sy: np.array([(p[0] - meio[0]) / s, (p[1] - meio[1]) / sy, (p[2] - meio[2]) / s])
        else:
            # a hand's prop from the palm's middle (the hand bone and its middle finger's first, halfway), the rest
            # from the bone
            b = (osso(d["osso"]) + osso(d["osso"].replace("Hand", "Middle1"))) / 2 if d["medida"] == "tronco" else osso(d["osso"])
            L = (osso("J_Bip_C_Neck")[1] - osso("J_Bip_C_Hips")[1] if d["medida"] == "tronco"
                 else np.linalg.norm(osso("J_Bip_L_UpperArm") - osso("J_Bip_R_UpperArm")))
            normal = lambda p, b=b, L=L: (p - b) / L
        pts_d = lambda: np.concatenate([np.array([normal(gl(o.matrix_world @ v.co)) for v in o.data.vertices]) for o in (bpy.data.objects[n] for n in d["malhas"])])
        if d.get("centrar"):
            # its middle height on the eyes' (glasses: the source's sat above them)
            q = pts_d()
            normal = lambda p, f=normal, dy=(q[:, 1].min() + q[:, 1].max()) / 2: f(p) - np.array([0, dy, 0])
        if d.get("dz"):
            # towards the face (negative) or away from it, in the stored measure
            normal = lambda p, f=normal, dz=d["dz"]: f(p) + np.array([0, 0, dz])
        if d.get("escala"):
            # bigger or smaller about where it sits: a head prop's bottom middle, else its middle
            q = pts_d()
            base = np.array([q[:, 0].mean(), q[:, 1].min() if d["encaixe"] == "cabeca" else (q[:, 1].min() + q[:, 1].max()) / 2, q[:, 2].mean()])
            normal = lambda p, f=normal, k=d["escala"], base=base: base + (f(p) - base) * k
        ob, cores = montar(id_, d, normal)
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        arquivo = f"pecas/{id_}.glb"
        bpy.ops.export_scene.gltf(filepath=os.path.join(KIT, arquivo), export_format="GLB", use_selection=True,
                                  export_morph=False, export_skins=False, export_animations=False, export_yup=True,
                                  export_apply=False, export_materials="EXPORT", export_attributes=False)
        entrada = {"id": id_, "slot": d["slot"], "nome": d["nome"], "arquivo": arquivo, "cores": cores,
                   "encaixe": d["encaixe"], "padrao": False}
        if d["encaixe"] == "osso":
            entrada.update(osso=d["osso"], medida=d["medida"])
        if d.get("assenta"):
            entrada["assenta"] = True
        if d.get("afunda"):
            entrada["afunda"] = d["afunda"]
        if d.get("cobre"):
            entrada["cobre"] = True
        cat["pecas"] = [p for p in cat["pecas"] if p["id"] != id_] + [entrada]
        print("ok", id_, d["encaixe"], len(ob.data.vertices), "vértices")

json.dump(cat, open(cat_path, "w"), ensure_ascii=False, indent=1)
print("ok", sum(1 for p in cat["pecas"] if p.get("encaixe")), "adereços no catálogo")
