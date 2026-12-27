#!/usr/bin/env python3
"""Recipes drawn by the runtime itself (kit.js, the toon and outline OBS and the site draw), one row each.

    uv run --no-project --with playwright --with pillow python3 scripts/criador/receitas.py [<kit>] <receita> [<receita> …]
        [-o <arquivo.png>] [--cor '#hex'] [--natal] [--fundo '#hex']

A recipe is a JSON file (`exemplos/leila.json`, `prontos/<id>.json`), a catalogue base (`base:<id>`), a `K1:` code or `KP:<login>`. Each row: front,
three quarters, profile and back, standing in its idle at rest, then the same as small as the stand draws it (130 px).
`--cor` is a team's colour (the plain default and the ready-made characters take it on their shirt, as the stand
does), `--natal` December's hat. Writes `-o`, or <kit>/../provas/receitas.png. Refuses while OBS is live or recording.
"""
import base64, json, pathlib, sys
from pagina import IMPORTS, kit_de, rodar

PAGINA = """<!doctype html><html><head><meta charset='utf-8'>%s</head><body><canvas id='c'></canvas><script type='module'>
import * as THREE from "three"
import { carregarKit, prepararReceita, montarPreparada } from "/stream/torcedor3d/kit.js"
import { chapeuDeNatal, criarDesenho, enquadrar } from "/stream/torcedor3d/personagem.js"
import { normalizar, receitaDoCodigo, receitaPadrao } from "/stream/torcedor3d/receita.js"
const { receitas, cor, natal, fundo, comparar = false } = %s
const VISTAS = [0, 0.785, 1.571, 3.1416]
window.pronto = (async () => {
  const kit = await carregarKit()
  const chapeu = natal ? await chapeuDeNatal("gorro") : null
  const canvas = document.getElementById("c")
  const desenho = criarDesenho(canvas)
  desenho.renderer.setPixelRatio(1)
  const camera = new THREE.PerspectiveCamera()
  const H = 420, W = Math.round(H * 0.92), P = 130, PW = Math.round(P * 0.92)
  const folha = document.createElement("canvas")
  folha.width = W * VISTAS.length + PW
  folha.height = H * receitas.length
  const g = folha.getContext("2d")
  g.fillStyle = fundo
  g.fillRect(0, 0, folha.width, folha.height)
  const pose = (c, giro) => { c.tocar("parado", 0, 0); c.expressao("neutro"); c.corpo.rotation.y = giro; c.corpo.updateMatrixWorld(true) }
  const elenco = []
  const foto = (c, w, h, x, y, topoComum = null) => {
    desenho.renderer.setSize(w * 2, h * 2, false)
    const dist = enquadrar(camera, "corpo", c.dy, w / h, topoComum ?? c.topo, c.porMarcos ? c.marcos : null)
    const cena = new THREE.Scene()
    cena.add(c.corpo)
    desenho.desenhar(cena, camera, 2, dist)
    g.drawImage(canvas, x, y, w, h)
  }
  for (const [j, { nome, valor }] of receitas.entries()) {
    let r
    if (typeof valor === "object") r = normalizar(valor, kit.catalogo)
    else if (valor.startsWith("base:")) {
      const base = kit.catalogo.bases?.find(b => b.id === valor.slice(5))
      if (!base) return "ERRO base ausente no catálogo: " + valor
      r = normalizar(base.receita, kit.catalogo)
    } else r = valor.startsWith("KP:") ? receitaPadrao(valor.slice(3), kit.catalogo) : receitaDoCodigo(valor)
    if (!r) return "ERRO " + nome + " não é uma receita"
    const c = montarPreparada(kit, await prepararReceita(kit, r), { cor: cor || null, chapeu })
    for (const [i, v] of VISTAS.entries()) { pose(c, v); foto(c, W, H, i * W, j * H) }
    if (comparar) elenco.push(c)
    else {
      pose(c, 0.35)
      foto(c, PW, P, VISTAS.length * W, j * H + H - P)
      c.descartar()
    }
  }
  if (comparar) {
    const topoComum = Math.max(...elenco.map(c => c.topo))
    for (const [j, c] of elenco.entries()) {
      pose(c, 0)
      foto(c, PW, P, VISTAS.length * W, j * H + H - P, topoComum)
      c.descartar()
    }
  }
  return folha.toDataURL("image/png")
})().catch((e) => "ERRO " + (e?.stack ?? e))
</script></body></html>"""


def opcao(argv, nome, padrao=None, valor=True):
    if nome not in argv:
        return padrao
    i = argv.index(nome)
    if not valor:
        del argv[i]
        return True
    v = argv[i + 1]
    del argv[i:i + 2]
    return v


def main():
    argv = sys.argv[1:]
    saida = opcao(argv, "-o")
    cor = opcao(argv, "--cor", "")
    fundo = opcao(argv, "--fundo", "#ffffff")
    natal = bool(opcao(argv, "--natal", False, valor=False))
    tem_kit = bool(argv) and pathlib.Path(argv[0]).expanduser().is_dir()
    kit = kit_de(["", argv[0]] if tem_kit else [""])
    itens = argv[1:] if tem_kit else argv
    if not itens:
        sys.exit(__doc__)
    receitas = []
    for item in itens:
        if item.startswith(("K1:", "KP:", "base:")):
            receitas.append({"nome": item[:16], "valor": item})
        else:
            receitas.append({"nome": item, "valor": json.loads(pathlib.Path(item).read_text())})
    url = rodar(PAGINA % (IMPORTS, json.dumps({"receitas": receitas, "cor": cor, "natal": natal, "fundo": fundo})), kit)
    destino = pathlib.Path(saida) if saida else kit.parent / "provas" / "receitas.png"
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_bytes(base64.b64decode(url.split(",", 1)[1]))
    print("ok", destino)


if __name__ == "__main__":
    main()
