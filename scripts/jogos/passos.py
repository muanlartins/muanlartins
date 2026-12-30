"""The dance battle's steps, from captures to public/stream/jogos/danca/{passos.glb, passos.json}.

    blender -b ~/.local/share/muanlartins/criador/base.blend --python scripts/criador/transferir.py -- <x>.glb --lista scripts/jogos/movimentos.json
    uv run --no-project --with numpy python3 scripts/jogos/passos.py <x>.glb

passos.json has, for each loop, how many beats it holds and where in it the first beat falls (seconds): a dancer hits its
pose on the beat, so that's where the body's speed is lowest, by the phase of the speed's harmonic at the beat.
"""
import json, os, shutil, struct, sys
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, "../../public/stream/jogos/danca")
LISTA = json.load(open(os.path.join(AQUI, "movimentos.json")))["clipes"]


def ler(p):
    b = open(p, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    j, dados = json.loads(b[20:20 + n]), b[20 + n + 8:]

    def ac(i):
        a = j["accessors"][i]
        bv = j["bufferViews"][a["bufferView"]]
        k = {"SCALAR": 1, "VEC3": 3, "VEC4": 4}[a["type"]]
        x = np.frombuffer(dados, {5126: "<f4", 5122: "<i2"}[a["componentType"]], a["count"] * k, bv.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, k).astype(float)
        return x / 32767 if a["componentType"] == 5122 else x
    for an in j["animations"]:
        yield an["name"], {(j["nodes"][c["target"]["node"]]["name"], c["target"]["path"]): (ac(an["samplers"][c["sampler"]]["input"])[:, 0], ac(an["samplers"][c["sampler"]]["output"])) for c in an["channels"]}


out = {}
for nome, d in ler(sys.argv[1]):
    dur = max(t[-1] for t, _ in d.values())
    n = LISTA[nome].get("batidas", 0)
    out[nome] = {"batidas": n} if n else {"batidas": 0, "dur": round(dur, 3)}
    if not n:
        continue
    g = np.linspace(0, dur, 240, endpoint=False)
    X = []
    for (osso, p), (t, v) in d.items():
        if p != "rotation" or not any(osso.endswith(x) for x in ("Hips", "Spine", "UpperChest", "Head", "UpperArm", "LowerArm", "UpperLeg", "LowerLeg")):
            continue
        v = v.copy()
        for i in range(1, len(v)):
            if v[i] @ v[i - 1] < 0:
                v[i] *= -1
        X.append(np.stack([np.interp(g, t, v[:, k]) for k in range(4)], 1))
    X = np.concatenate(X, 1)
    vel = np.linalg.norm(np.roll(X, -1, 0) - np.roll(X, 1, 0), axis=1)
    f = np.fft.rfft(vel - vel.mean())
    fase = (-np.angle(-f[n]) / (2 * np.pi * n) * dur) % (dur / n)
    out[nome].update(dur=round(dur, 3), fase=round(float(fase), 3))
os.makedirs(SAIDA, exist_ok=True)
json.dump(out, open(os.path.join(SAIDA, "passos.json"), "w"), indent=1)
shutil.copy(sys.argv[1], os.path.join(SAIDA, "passos.glb"))
print(json.dumps(out))
