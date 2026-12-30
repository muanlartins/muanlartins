"""A prop (adereço), modelled by its own script on the mold, exported in its point's frame into the kit.

    uv run --no-project --with playwright python3 scripts/criador/molde.py          # once, or after the mannequin changes
    blender -b --python scripts/criador/adereco.py -- <kit> <id> [<id> …] [--de <pasta>]

Each prop is a script, scripts/criador/aderecos/<id>.py (or <pasta>/<id>.py), with:

    ADERECO = dict(slot="chapeu", nome="Boné", cores=["#1d3b8a", "#f2f2ee"],   # T1, T2, T3: the colours a person picks
                   ponto="topo",            # kit.js's PONTOS: topo rosto orelhaE pescoco costas maoE peito cintura golaE (D: its mirror)
                   cabelo="aperta",         # topo only: "pousa" (sits on any hair), "aperta" (presses it in, a cap) or "contorna" (goes round it to the ears: headphones)
                   par=False,               # an E point's prop mirrored on the D twin too (earrings)
                   pegada="punho",          # maoE only: "punho" (the hand closes round it) or "aberta"
                   ocupa=[],                # other slots it takes (their props come off)
                   tags=["esporte"])
    def modelar(m):
        ...                                 # make mesh objects with bpy, return them

`m` is the mold (<kit>/../molde/molde.glb, molde.py's): the mannequin at rest, both hands closed, every hair style
("cabelo:<id>:<n>"), and an empty per point ("ponto:<nome>") whose scale is the point's measure. Model either way:

  - in the point's units, in Blender's axes (z up, -y the character's front, +x its left): build around the origin
    (the point), then `m.colocar(ob)` puts it at the point. In `topo`'s units the skull is the unit sphere centred at
    (0, 0, -1) (its top at the origin, the eyes' height at z = -1); in `rosto`'s the origin is the irises' middle and
    1 is about half an eye; in `orelhaE`'s the origin is the ear's outermost point and 1 the top-to-eyes height; in
    `maoE`'s the handle runs along z through the origin (+z towards the index finger, +x towards the knuckles), and 1
    is the body's neck-to-hips (a handle 0.15 long is short);
  - or in the body's metres (Blender's axes: z up, the character facing -y), against the mold's meshes.

`m.material(i)` is T{i+1} in ADERECO's colour i. Then this script joins the objects, moves them into the point's frame
(the empty's inverse), checks them (at most 3000 triangles, only T1–T3), writes <kit>/pecas/<id>.glb and merges the
entry into <kit>/catalogo.json:

    { "id", "slot", "nome", "arquivo", "cores", "encaixe": { "ponto", "cabelo", "par", "ocupa" }, "pegada", "tags",
      "padrao": false }

kit.js's porPonto puts it at each recipe's frame. Proof sheet after: scripts/criador/prova.py <id>. The rule: a prop
that only looks right with a number in the catalogue means the contract is wrong; say so instead.
"""
import bpy, bmesh, importlib.util, json, os, pathlib, sys

AQUI = pathlib.Path(__file__).resolve().parent
args = sys.argv[sys.argv.index("--") + 1:]
de = AQUI / "aderecos"
if "--de" in args:
    i = args.index("--de")
    de = pathlib.Path(args[i + 1]).expanduser().resolve()
    del args[i:i + 2]
KIT = pathlib.Path(args[0]).expanduser().resolve()
IDS = args[1:]
MOLDE = KIT.parent / "molde" / "molde.glb"
PONTOS = {"maxilar", "topo", "rosto", "orelhaE", "orelhaD", "pescoco", "costas", "maoE", "maoD", "peito", "cintura", "golaE", "golaD"}
# mao2 (the right hand) isn't a part's slot: it takes the parts of mao, on maoD (receita.js's SLOT_DAS_PECAS)
SLOTS = {"brincos", "face", "chapeu", "oculos", "orelhas", "pescoco", "costas", "mao", "peito", "cintura", "ombro"}
MAX_TRIANGULOS = 3000


def linear(h):
    rgb = [int(h[k:k + 2], 16) / 255 for k in (1, 3, 5)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]


class Molde:
    def __init__(self, d):
        self.d = d
        self.ponto = bpy.data.objects[f"ponto:{d['ponto']}"]
        self._mats = {}

    def material(self, i):
        if i not in self._mats:
            mat = bpy.data.materials.new(f"T{i + 1}")
            mat.use_nodes = True
            cor = self.d["cores"][i] if i < len(self.d["cores"]) else "#ffffff"
            mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*linear(cor), 1)
            self._mats[i] = mat
        return self._mats[i]

    def colocar(self, ob):
        """An object modelled in the point's units, put at the point."""
        bpy.context.view_layer.update()  # its matrix_world after any location/rotation/scale just set
        ob.matrix_world = self.ponto.matrix_world @ ob.matrix_world
        return ob

    def objeto(self, nome):
        return bpy.data.objects[nome]


def exportar(id_):
    caminho = de / f"{id_}.py"
    spec = importlib.util.spec_from_file_location(f"adereco_{id_.replace('-', '_')}", caminho)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    d = mod.ADERECO
    assert d["slot"] in SLOTS, f"{id_}: slot {d['slot']} não é de adereço ({sorted(SLOTS)})"
    assert d["ponto"] in PONTOS, f"{id_}: ponto {d['ponto']} não existe ({sorted(PONTOS)})"
    assert 1 <= len(d["cores"]) <= 3, f"{id_}: de 1 a 3 cores"
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(MOLDE))
    m = Molde(d)
    obs = [o for o in mod.modelar(m) if o and o.type == "MESH"]
    assert obs, f"{id_}: modelar não devolveu malhas"
    inv = m.ponto.matrix_world.inverted()
    grafo = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    nomes = []
    for o in obs:
        avaliado = o.evaluated_get(grafo)
        me = bpy.data.meshes.new_from_object(avaliado)
        me.transform(inv @ o.matrix_world)
        mapa = []
        for mat in me.materials:
            assert mat and mat.name.split(".")[0] in ("T1", "T2", "T3"), f"{id_}: material {mat and mat.name} (só T1, T2, T3: m.material(i))"
            n = mat.name.split(".")[0]
            if n not in nomes:
                nomes.append(n)
            mapa.append(nomes.index(n))
        if not mapa:
            if "T1" not in nomes:
                nomes.append("T1")
            mapa = [nomes.index("T1")]
        tmp = bmesh.new()
        tmp.from_mesh(me)
        for f in tmp.faces:
            f.material_index = mapa[min(f.material_index, len(mapa) - 1)]
        tmp.to_mesh(me)
        tmp.free()
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    novo = bpy.data.meshes.new(id_)
    bm.to_mesh(novo)
    bm.free()
    tris = sum(len(p.vertices) - 2 for p in novo.polygons)
    assert tris <= MAX_TRIANGULOS, f"{id_}: {tris} triângulos (máximo {MAX_TRIANGULOS})"
    for n in sorted(nomes):
        novo.materials.append(m.material(int(n[1]) - 1))
    # the faces' material indices follow `nomes`' order: put them in T order
    ordem = {nomes.index(n): sorted(nomes).index(n) for n in nomes}
    for p in novo.polygons:
        p.material_index = ordem[p.material_index]
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    ob = bpy.data.objects.new(id_, novo)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    arquivo = f"pecas/{id_}.glb"
    (KIT / "pecas").mkdir(exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(KIT / arquivo), export_format="GLB", use_selection=True, export_yup=True,
                              export_morph=False, export_skins=False, export_animations=False, export_apply=False,
                              export_materials="EXPORT", export_attributes=False)
    xs = [v.co for v in novo.vertices]
    caixa = [[round(min(c[k] for c in xs), 2), round(max(c[k] for c in xs), 2)] for k in range(3)]
    encaixe = {"ponto": d["ponto"]}
    for k in ("cabelo", "par", "ocupa", "relevoFacial", "minimo"):
        if d.get(k):
            encaixe[k] = d[k]
    entrada = {"id": id_, "slot": d["slot"], "nome": d["nome"], "arquivo": arquivo, "cores": list(d["cores"]),
               "encaixe": encaixe, "padrao": False}
    if d.get("pegada"):
        entrada["pegada"] = d["pegada"]
    if d.get("tags"):
        entrada["tags"] = list(d["tags"])
    print(f"ok {id_}: {tris} triângulos, {len(nomes)} cores, caixa nas unidades do ponto (x, y, z do Blender) {caixa}")
    return entrada


cat_path = KIT / "catalogo.json"
cat = json.load(open(cat_path))
for id_ in IDS:
    entrada = exportar(id_)
    cat["pecas"] = [p for p in cat["pecas"] if p["id"] != id_] + [entrada]
json.dump(cat, open(cat_path, "w"), ensure_ascii=False, indent=1)
print("ok", len(IDS), "adereço(s) no catálogo")
