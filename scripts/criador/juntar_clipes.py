"""New moves into a kit's file without making the others again (the whole file takes minutes):

    python3 -I scripts/criador/juntar_clipes.py <movimentos.glb> <novos.glb> <saida.glb>

`novos.glb` is `transferir.py`'s output for the new names, made with the kit's `base.glb` beside it (the hips' offset).
Every clip already there stays byte by byte; one with a new clip's name is replaced.
"""
import json, struct, sys


def ler(p):
    b = open(p, "rb").read()
    n = struct.unpack_from("<I", b, 12)[0]
    return json.loads(b[20:20 + n]), bytearray(b[28 + n:28 + n + struct.unpack_from("<I", b, 20 + n)[0]])


def main():
    velho, novo, saida = sys.argv[1:4]
    a, ba = ler(velho)
    b, bb = ler(novo)
    nomes = {x["name"] for x in b["animations"]}
    a["animations"] = [x for x in a["animations"] if x["name"] not in nomes]
    while len(ba) % 4:
        ba.append(0)
    desloca, v0, s0 = len(ba), len(a["bufferViews"]), len(a["accessors"])
    ba += bb
    for v in b["bufferViews"]:
        a["bufferViews"].append({**v, "byteOffset": v.get("byteOffset", 0) + desloca})
    for x in b["accessors"]:
        a["accessors"].append({**x, "bufferView": x["bufferView"] + v0})
    no = {n.get("name"): i for i, n in enumerate(a["nodes"])}
    for an in b["animations"]:
        for s in an["samplers"]:
            s["input"] += s0
            s["output"] += s0
        for c in an["channels"]:
            c["target"]["node"] = no[b["nodes"][c["target"]["node"]]["name"]]
        a["animations"].append(an)
    a["buffers"] = [{"byteLength": len(ba)}]
    texto = json.dumps(a, separators=(",", ":")).encode()
    texto += b" " * (-len(texto) % 4)
    ba += b"\0" * (-len(ba) % 4)
    with open(saida, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, 28 + len(texto) + len(ba)) + struct.pack("<I4s", len(texto), b"JSON") + texto + struct.pack("<I4s", len(ba), b"BIN\0") + ba)
    print("ok", saida, len(a["animations"]), "clipes", len(ba) // 1024, "KB")


main()
