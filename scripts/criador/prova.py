#!/usr/bin/env python3
"""A prop's proof sheet, drawn by the runtime itself (kit.js, the toon and outline OBS and the site draw).

    uv run --no-project --with playwright --with pillow python3 scripts/criador/prova.py [<kit>] <id> [<id> …] [--fundo '#ff00ff']

Writes <kit>/../provas/<id>.png: rows of the mannequin wearing the prop, each in four views (front, three quarters,
profile, back), standing in its idle at rest: on the head (topo, rosto, orelha*) one row per hair (shaved, short,
spiky, afro, long, bun); elsewhere one per build (default, strong and full, feminine); then a row of eight plain
defaults wearing it as small as the stand draws them (130 px), the test of being recognised. Magenta behind
(`--fundo`) shows holes. `<a>+<b>` wears both (a cap with headphones), the rows going by the last. A hand's prop
adds a row of that hand up close. A prop goes into the catalogue's styles and the editor's lists only once its sheet is right.
Refuses while OBS is live or recording.
"""
import base64, io, json, sys
from pagina import IMPORTS, kit_de, rodar

PAGINA = """<!doctype html><html><head><meta charset='utf-8'>%s</head><body><canvas id='c'></canvas><script type='module'>
import * as THREE from "three"
import { carregarKit, prepararReceita, montarPreparada } from "/stream/torcedor3d/kit.js"
import { criarDesenho, enquadrar } from "/stream/torcedor3d/personagem.js"
import { PADRAO, normalizar, receitaPadrao } from "/stream/torcedor3d/receita.js"
const { ids, fundo } = %s
const CABELOS = ["cabelo-raspado", "cabelo-curto", "cabelo-espetado", "cabelo-black", "cabelo-longo", "cabelo-coque"]
const CORPOS = [{}, { forte: 1, cheinho: 1 }, { feminino: 1 }]
const VISTAS = [0, 0.785, 1.571, 3.1416]
window.pronto = (async () => {
  const kit = await carregarKit()
  const canvas = document.getElementById("c")
  const desenho = criarDesenho(canvas)
  desenho.renderer.setPixelRatio(1)
  const camera = new THREE.PerspectiveCamera()
  const saida = {}
  for (const id of ids) {
    // "a+b": worn together (a cap and headphones), the rows going by the last one
    const defs = id.split("+").map((x) => kit.porId.get(x))
    const falta = id.split("+").find((x, i) => !defs[i])
    if (falta) return "ERRO " + falta + " não está no catálogo"
    const def = defs.at(-1)
    const naCabeca = /^(topo|rosto|orelha)/.test(def.encaixe?.ponto ?? (def.encaixe === "osso" ? "" : "topo"))
    const vestir = (r) => { for (const d of defs) r.pecas[d.slot] = { id: d.id, cores: [...d.cores] }; return r }
    const linhas = naCabeca
      ? CABELOS.filter((c) => kit.porId.get(c)).map((c) => { const r = structuredClone(normalizar(PADRAO, kit.catalogo)); r.pecas.cabelo = { id: c, cores: [...kit.porId.get(c).cores] }; return vestir(r) })
      : CORPOS.map((k) => { const r = receitaPadrao("prova", kit.catalogo); Object.assign(r.corpo, { feminino: 0, forte: 0, cheinho: 0 }, k); return vestir(r) })
    const H = naCabeca ? 300 : 420, W = Math.round(H * (naCabeca ? 0.9 : 0.62)), quadro = naCabeca ? "cabeca" : "corpo"
    const P = 130, PW = Math.round(P * 0.62), fileira = 8
    // what a hand holds: a row of the hand up close too (the grip, the fingers round it)
    const lado = { maoE: "L", maoD: "R" }[def.encaixe?.ponto]
    const M = lado ? W : 0
    const folha = document.createElement("canvas")
    folha.width = Math.max(W * VISTAS.length, PW * fileira)
    folha.height = H * linhas.length + M + P
    const g = folha.getContext("2d")
    g.fillStyle = fundo
    g.fillRect(0, 0, folha.width, folha.height)
    const pose = (c, giro) => { c.tocar("parado", 0, 0); c.expressao("neutro"); c.corpo.rotation.y = giro; c.corpo.updateMatrixWorld(true) }
    const foto = (c, w, h, q, x, y) => {
      desenho.renderer.setSize(w * 2, h * 2, false)
      const dist = enquadrar(camera, q, c.dy, w / h, c.topo, c.porMarcos ? c.marcos : null)
      const cena = new THREE.Scene()
      cena.add(c.corpo)
      desenho.desenhar(cena, camera, 2, dist)
      g.drawImage(canvas, x, y, w, h)
    }
    for (const [j, r] of linhas.entries()) {
      const c = montarPreparada(kit, await prepararReceita(kit, r))
      for (const [i, v] of VISTAS.entries()) { pose(c, v); foto(c, W, H, quadro, i * W, j * H) }
      c.descartar()
    }
    if (lado) {
      const c = montarPreparada(kit, await prepararReceita(kit, linhas[0]))
      const mao = new THREE.Vector3()
      for (const [i, v] of VISTAS.entries()) {
        pose(c, v)
        c.corpo.getObjectByName(`J_Bip_${lado}_Hand`).getWorldPosition(mao)
        mao.y += 0.03
        desenho.renderer.setSize(M * 2, M * 2, false)
        camera.fov = 30; camera.aspect = 1; camera.near = 0.05; camera.far = 20
        camera.position.set(mao.x, mao.y + 0.03, mao.z + 0.32)
        camera.lookAt(mao); camera.updateProjectionMatrix()
        const cena = new THREE.Scene()
        cena.add(c.corpo)
        desenho.desenhar(cena, camera, 2, 0.32)
        g.drawImage(canvas, i * W, H * linhas.length, M, M)
      }
      c.descartar()
    }
    for (let i = 0; i < fileira; i++) {
      const c = montarPreparada(kit, await prepararReceita(kit, vestir(receitaPadrao("prova" + i, kit.catalogo))))
      pose(c, 0.35)
      foto(c, PW, P, "corpo", i * PW, H * linhas.length + M)
      c.descartar()
    }
    saida[id] = folha.toDataURL("image/png")
  }
  return saida
})().catch((e) => "ERRO " + (e?.stack ?? e))
</script></body></html>"""


def main():
    argv = sys.argv[1:]
    fundo = "#ffffff"
    if "--fundo" in argv:
        i = argv.index("--fundo")
        fundo = argv[i + 1]
        del argv[i:i + 2]
    # the kit is a path (it has a slash); the rest are ids
    tem_kit = bool(argv) and "/" in argv[0]
    kit = kit_de(["", argv[0]] if tem_kit else [""])
    ids = argv[1:] if tem_kit else argv
    if not ids:
        sys.exit("uso: prova.py [<kit>] <id> [<id> …]")
    res = rodar(PAGINA % (IMPORTS, json.dumps({"ids": ids, "fundo": fundo})), kit)
    pasta = kit.parent / "provas"
    pasta.mkdir(exist_ok=True)
    for id_, url in res.items():
        (pasta / f"{id_}.png").write_bytes(base64.b64decode(url.split(",", 1)[1]))
        print("ok", pasta / f"{id_}.png")


if __name__ == "__main__":
    main()
