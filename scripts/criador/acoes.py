"""acoes.glb: the creator's moves, the animations alone (no mesh), for every character built on the mannequin.

    python3 scripts/criador/acoes.py <origem.glb> <saida.glb> [clipe …]

Takes the clips out of a character made on the same VRoid skeleton (bone names J_Bip_*, rest in the A pose of
preparar.py), today Leila's (the made-to-measure 3e17f421, an original of the channel), and writes a GLB with only
its nodes and those clips. The runtime binds them to the mannequin's bones by name. Clips that key a node the
mannequin lacks lose that track; scale tracks are dropped (a hand variant shown by scale belongs to that character),
and translations too but the hips' (a bone's place is the mannequin's own: its chibi head moved the eyes).
A meshopt-compressed source goes through descomprimir.py first.

The hips' translation is moved by the difference between the two rests (the source's hips stand higher or lower
than the mannequin's, base.glb beside the output): a jump keeps its height, the feet keep the floor.

`BRACOS` lowers the upper arms in some clips (degrees, in the shoulder's frame): the source's idle keeps the A pose
of the rest, arms open, which reads stiff on a plain character.
"""
import json, math, os, struct, sys

PADRAO = ["parado", "apresentacao", "comemora", "aceno", "palmas", "triste", "risada", "danca", "sentado",
          "mao_levantada", "digitando", "deitado"]
BRACOS = {"parado": 16}


def qmul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return (aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
            aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz)


def qconj(q):
    return (-q[0], -q[1], -q[2], q[3])


def girar_no_mundo(q, pai_mundo, graus):
    """A bone's local rotation q turned by `graus` about the world's Z (glTF's forward), its parent's world rotation
    `pai_mundo` known: q' = P⁻¹ · Rz · P · q."""
    a = math.radians(graus) / 2
    rz = (0.0, 0.0, math.sin(a), math.cos(a))
    return qmul(qconj(pai_mundo), qmul(rz, qmul(pai_mundo, q)))


def ler(caminho):
    b = open(caminho, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20:20 + n])
    m = struct.unpack("<I", b[20 + n:24 + n])[0]
    return j, b[28 + n:28 + n + m]


def compartilhar_amostras(acessores, vistas, dados, animacoes):
    """Share identical samples after all rest-pose corrections. The packed views are dense."""
    indices = {}
    remap = []
    novos, blocos, binario = [], [], bytearray()
    for acesso in acessores:
        vista = vistas[acesso["bufferView"]]
        inicio = vista["byteOffset"]
        carga = bytes(dados[inicio:inicio + vista["byteLength"]])
        formato = {k: v for k, v in acesso.items() if k != "bufferView"}
        chave = (json.dumps(formato, sort_keys=True), carga)
        if chave not in indices:
            indices[chave] = len(novos)
            binario.extend(b"\0" * (-len(binario) % 4))
            blocos.append({"buffer": 0, "byteOffset": len(binario), "byteLength": len(carga)})
            novos.append({**formato, "bufferView": len(blocos) - 1})
            binario.extend(carga)
        remap.append(indices[chave])
    for animacao in animacoes:
        for amostra in animacao["samplers"]:
            for chave in ("input", "output"):
                amostra[chave] = remap[amostra[chave]]
    return novos, blocos, binario


def main(metadados=None):
    origem, saida, *clipes = sys.argv[1:]
    clipes = clipes or PADRAO
    j, binario = ler(origem)
    novo_bin = bytearray()
    accs, views = [], []

    def copiar(ai):
        a = j["accessors"][ai]
        v = j["bufferViews"][a["bufferView"]]
        ini = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        comp = {5126: 4, 5123: 2, 5121: 1, 5125: 4}[a["componentType"]]
        nc = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
        passo = v.get("byteStride", comp * nc)
        dados = bytearray()
        for k in range(a["count"]):
            dados += binario[ini + k * passo: ini + k * passo + comp * nc]
        while len(novo_bin) % 4:
            novo_bin.append(0)
        views.append({"buffer": 0, "byteOffset": len(novo_bin), "byteLength": len(dados)})
        novo_bin.extend(dados)
        na = {k: a[k] for k in ("componentType", "count", "type", "min", "max", "normalized") if k in a}
        na["bufferView"] = len(views) - 1
        accs.append(na)
        return len(accs) - 1

    pais = {f: i for i, n in enumerate(j["nodes"]) for f in n.get("children", [])}

    def primeira_rotacao(an, no):
        for c in an["channels"]:
            if c["target"]["node"] == no and c["target"]["path"] == "rotation":
                a = j["accessors"][an["samplers"][c["sampler"]]["output"]]
                v = j["bufferViews"][a["bufferView"]]
                return struct.unpack_from("<4f", binario, v.get("byteOffset", 0) + a.get("byteOffset", 0))
        return tuple(j["nodes"][no].get("rotation", (0, 0, 0, 1)))

    def pai_mundo(an, no):
        """The world rotation of `no`'s parent in the clip's first frame (the root's own rotation included)."""
        cadeia, p = [], pais.get(no)
        while p is not None:
            cadeia.append(p); p = pais.get(p)
        w = (0.0, 0.0, 0.0, 1.0)
        for p in reversed(cadeia):
            w = qmul(w, primeira_rotacao(an, p))
        return w

    # the mannequin's hips at rest (base.glb beside the output), against the source's
    desvio = (0.0, 0.0, 0.0)
    base_glb = os.path.join(os.path.dirname(os.path.abspath(saida)), "base.glb")
    if os.path.exists(base_glb):
        jb, _ = ler(base_glb)
        nb = next((n for n in jb["nodes"] if n.get("name") == "J_Bip_C_Hips"), None)
        ns = next((n for n in j["nodes"] if n.get("name") == "J_Bip_C_Hips"), None)
        if nb and ns:
            desvio = tuple(a - b for a, b in zip(nb.get("translation", (0, 0, 0)), ns.get("translation", (0, 0, 0))))
            print("quadril: desvio", [round(x, 4) for x in desvio])

    anims = []
    for an in j.get("animations", []):
        if an.get("name") not in clipes:
            continue
        samplers, canais = [], []
        for c in an["channels"]:
            if c["target"]["path"] not in ("rotation", "translation"):
                continue
            nome = j["nodes"][c["target"]["node"]].get("name", "")
            # only the hips move: every other bone's place is the mannequin's own (its chibi head moved the eyes')
            if c["target"]["path"] == "translation" and nome != "J_Bip_C_Hips":
                continue
            if not (nome.startswith("J_") or nome == "Root"):
                continue
            s = an["samplers"][c["sampler"]]
            saida_ai = copiar(s["output"])
            graus = BRACOS.get(an["name"], 0)
            if graus and c["target"]["path"] == "rotation" and nome in ("J_Bip_L_UpperArm", "J_Bip_R_UpperArm"):
                # the left arm (+X) comes down turning about +Z negatively, the right one positively; the parent's
                # world rotation from the clip's first frame (an idle barely moves)
                pai = pai_mundo(an, c["target"]["node"])
                v = views[accs[saida_ai]["bufferView"]]
                ini, n = v["byteOffset"], accs[saida_ai]["count"]
                for k in range(n):
                    q = struct.unpack_from("<4f", novo_bin, ini + 16 * k)
                    struct.pack_into("<4f", novo_bin, ini + 16 * k, *girar_no_mundo(q, pai, -graus if "_L_" in nome else graus))
            if c["target"]["path"] == "translation" and nome == "J_Bip_C_Hips" and any(desvio):
                v = views[accs[saida_ai]["bufferView"]]
                ini, n = v["byteOffset"], accs[saida_ai]["count"]
                for k in range(n):
                    t = struct.unpack_from("<3f", novo_bin, ini + 12 * k)
                    struct.pack_into("<3f", novo_bin, ini + 12 * k, *(a + b for a, b in zip(t, desvio)))
                accs[saida_ai].pop("min", None); accs[saida_ai].pop("max", None)
            samplers.append({"input": copiar(s["input"]), "output": saida_ai,
                             "interpolation": s.get("interpolation", "LINEAR")})
            canais.append({"sampler": len(samplers) - 1, "target": c["target"]})
        anims.append({"name": an["name"], "samplers": samplers, "channels": canais})
        if metadados and an["name"] in metadados:
            anims[-1]["extras"] = {"acao": metadados[an["name"]]}
        print(an["name"], len(canais), "trilhas")
    falta = set(clipes) - {a["name"] for a in anims}
    if falta:
        sys.exit(f"faltam clipes em {origem}: {sorted(falta)}")
    # the nodes as they are (names, rest transforms, hierarchy), without meshes or skins
    nos = []
    for n in j["nodes"]:
        nos.append({k: n[k] for k in ("name", "children", "translation", "rotation", "scale") if k in n})
    accs, views, novo_bin = compartilhar_amostras(accs, views, novo_bin, anims)
    doc = {"asset": {"version": "2.0", "generator": "muanlartins criador/acoes.py"},
           "scene": 0, "scenes": [{"nodes": j["scenes"][j.get("scene", 0)]["nodes"]}],
           "nodes": nos, "animations": anims, "accessors": accs, "bufferViews": views,
           "buffers": [{"byteLength": len(novo_bin)}]}
    meta = json.dumps(doc, separators=(",", ":")).encode()
    meta += b" " * (-len(meta) % 4)
    while len(novo_bin) % 4:
        novo_bin.append(0)
    total = 12 + 8 + len(meta) + 8 + len(novo_bin)
    with open(saida, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, total))
        f.write(struct.pack("<I4s", len(meta), b"JSON") + meta)
        f.write(struct.pack("<I4s", len(novo_bin), b"BIN\x00") + bytes(novo_bin))
    print("ok", saida, total // 1024, "KB")


if __name__ == "__main__":
    main()
