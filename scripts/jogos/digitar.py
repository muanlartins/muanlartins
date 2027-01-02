"""How somebody typing moves (public/stream/jogos/stop/digitar.json): the trunk, the head and where the hands wander, off
CMU's take 79_85, "typing on a laptop" (free for any use; scripts/criador/ANIMACOES.md). The actor mimes it standing and
his fingers weren't captured, so it isn't a clip of the kit: the newsroom (stop/gente.js) lays this over its seated one
and puts the fingers on the keys by itself, at the recorded takes' own times.

  <a Python with numpy> -I scripts/jogos/digitar.py [take.bvh]
"""

import json
import sys
from pathlib import Path

import numpy as np

FONTE = Path.home() / ".local/share/muanlartins/criador/fontes/cmu/79_85.bvh"
SAI = Path(__file__).resolve().parents[2] / "public/stream/jogos/stop/digitar.json"
FPS, LACO = 20, 0.9  # the seconds of its end melted into what came before its start


def ler(f):
    linhas = Path(f).read_text().splitlines()
    ossos, pilha, i, atual = [], [], 0, 0
    while not linhas[i].startswith("MOTION"):
        w = linhas[i].split()
        if w[:1] in (["ROOT"], ["JOINT"], ["End"]):
            ossos.append({"n": w[1] if w[0] != "End" else None, "pai": pilha[-1] if pilha else -1, "canais": []})
            atual = len(ossos) - 1
        elif w[:1] == ["{"]:
            pilha.append(atual)
        elif w[:1] == ["}"]:
            pilha.pop()
        elif w[:1] == ["OFFSET"]:
            ossos[pilha[-1]]["de"] = np.array([float(x) for x in w[1:]])
        elif w[:1] == ["CHANNELS"]:
            ossos[pilha[-1]]["canais"] = w[2:]
        i += 1
    return ossos, float(linhas[i + 2].split()[-1]), np.array([[float(x) for x in ln.split()] for ln in linhas[i + 3 :] if ln.strip()])


def giro(eixo, a):
    c, s, o, z = np.cos(a), np.sin(a), np.ones_like(a), np.zeros_like(a)
    m = {"X": [[o, z, z], [z, c, -s], [z, s, c]], "Y": [[c, z, s], [z, o, z], [-s, z, c]], "Z": [[c, -s, z], [s, c, z], [z, z, o]]}[eixo]
    return np.moveaxis(np.array(m), 2, 0)


def mundo(ossos, M):
    P, R, k = [], [], 0
    for o in ossos:
        r, p = np.tile(np.eye(3), (len(M), 1, 1)), np.tile(o["de"], (len(M), 1)).astype(float)
        for c in o["canais"]:
            if c.endswith("position"):
                p[:, "XYZ".index(c[0])] = M[:, k]
            else:
                r = r @ giro(c[0], np.radians(M[:, k]))
            k += 1
        if o["pai"] >= 0:
            p = P[o["pai"]] + np.einsum("nij,nj->ni", R[o["pai"]], p)
            r = R[o["pai"]] @ r
        P.append(p)
        R.append(r)
    nomes = {o["n"]: i for i, o in enumerate(ossos) if o["n"]}
    return {n: P[i] for n, i in nomes.items()}, {n: R[i] for n, i in nomes.items()}


def main():
    ossos, dt, M = ler(sys.argv[1] if len(sys.argv) > 1 else FONTE)
    P, R = mundo(ossos, M)
    alto = np.minimum(P["LeftHand"][:, 1], P["RightHand"][:, 1]) > P["Hips"][:, 1] + 0.2
    teclando = np.flatnonzero(alto)
    a, b = teclando[0] + int(0.5 / dt), teclando[-1] - int(0.5 / dt)
    braco = np.linalg.norm(P["LeftArm"] - P["LeftForeArm"], axis=1).mean() + np.linalg.norm(P["LeftHand"] - P["LeftForeArm"], axis=1).mean()
    ombros = (P["LeftArm"] + P["RightArm"]) / 2
    tronco = ombros - P["Hips"]
    linha = P["LeftArm"] - P["RightArm"]
    rosto = R["Head"][:, :, 2]
    lado = R["Head"][:, :, 0]
    canais = np.column_stack([
        np.arctan2(tronco[:, 2], tronco[:, 1]), np.arctan2(tronco[:, 0], tronco[:, 1]), np.arctan2(-linha[:, 2], linha[:, 0]),  # leans on, leans aside, turns
        np.arctan2(rosto[:, 0], rosto[:, 2]), -np.arcsin(rosto[:, 1]), np.arcsin(lado[:, 1]),  # the head: turned, down, tipped
        *((P["LeftHand"] - ombros) / braco).T, *((P["RightHand"] - ombros) / braco).T,
    ])[a:b]
    # 5 Hz and under: the strikes are the page's
    w = np.hanning(int(0.2 / dt) | 1)
    canais = np.column_stack([np.convolve(np.pad(c, len(w) // 2, mode="edge"), w / w.sum(), mode="valid") for c in canais.T])
    n = int(len(canais) * dt * FPS)
    q = np.column_stack([np.interp(np.arange(n) / FPS / dt, np.arange(len(canais)), c) for c in canais.T])
    m = int(LACO * FPS)
    k = (0.5 - 0.5 * np.cos(np.pi * (np.arange(m) + 1) / (m + 1)))[:, None]
    q[-m:] = q[-m:] * (1 - k) + q[:m] * k
    q = q[m:] - q[m:].mean(0)
    print(f"{a * dt:.1f}-{b * dt:.1f} s, loop {len(q) / FPS:.1f} s, spread", q.std(0).round(3))
    SAI.write_text(json.dumps({"fps": FPS, "canais": ["adiante", "tomba", "vira", "olha", "baixa", "inclina", "lx", "ly", "lz", "rx", "ry", "rz"], "quadros": q.round(3).tolist()}, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
