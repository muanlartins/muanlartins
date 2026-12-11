#!/usr/bin/env python3
"""The mold the props are modelled on: the mannequin with its points' frames, from the runtime itself.

    uv run --no-project --with playwright python3 scripts/criador/molde.py [<kit>]

Writes <kit>/../molde/molde.glb and molde.json (beside the kit, never in it: publicar_personagens.py ships the kit's
every folder). The GLB is kit.js's `montarPreparada(…, { molde: true })` baked: the bald mannequin in the default
clothes at rest, both hands closed as a held prop closes them ("corpo:…", "rosto:…", "cima:…" meshes), each hair
style to model a hat against ("cabelo:<id>:<n>", one set per style), and an empty per point, "ponto:<nome>", in its
frame: origin, axes, and the point's measure as its scale (kit.js's PONTOS). molde.json has the same frames as
matrices. A prop is modelled on it in Blender and exported in its point's frame by adereco.py; run this again after
the mannequin, the default clothes, the hair or a point's measure changes (then export the props again).
Refuses while OBS is live or recording.
"""
import base64, json, sys
from pagina import IMPORTS, kit_de, rodar

CABELOS = ["cabelo-curto", "cabelo-espetado", "cabelo-black", "cabelo-longo", "cabelo-coque"]

PAGINA = """<!doctype html><html><head><meta charset='utf-8'>%s</head><body><script type='module'>
import * as THREE from "three"
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js"
import { carregarKit, prepararReceita, montarPreparada } from "/stream/torcedor3d/kit.js"
import { PADRAO, normalizar } from "/stream/torcedor3d/receita.js"
const CABELOS = %s
window.pronto = (async () => {
  const kit = await carregarKit()
  const base = () => structuredClone(normalizar(PADRAO, kit.catalogo))
  const careca = base()
  delete careca.pecas.cabelo
  const { cena, pontos } = montarPreparada(kit, await prepararReceita(kit, careca), { molde: true })
  for (const id of CABELOS) {
    const def = kit.porId.get(id)
    if (!def) continue
    const r = base()
    r.pecas.cabelo = { id, cores: [...def.cores] }
    const m = montarPreparada(kit, await prepararReceita(kit, r), { molde: true })
    m.cena.children.filter((o) => o.name.startsWith("cabelo:")).forEach((o, i) => { o.name = `cabelo:${id}:${i}`; cena.add(o) })
  }
  const glb = new Uint8Array(await new GLTFExporter().parseAsync(cena, { binary: true }))
  let bin = ""
  for (let i = 0; i < glb.length; i += 0x8000) bin += String.fromCharCode(...glb.subarray(i, i + 0x8000))
  return { glb: btoa(bin), pontos }
})().catch((e) => "ERRO " + (e?.stack ?? e))
</script></body></html>"""


def main():
    kit = kit_de(sys.argv)
    res = rodar(PAGINA % (IMPORTS, json.dumps(CABELOS)), kit)
    pasta = kit.parent / "molde"
    pasta.mkdir(exist_ok=True)
    (pasta / "molde.glb").write_bytes(base64.b64decode(res["glb"]))
    json.dump({"pontos": res["pontos"], "cabelos": CABELOS}, open(pasta / "molde.json", "w"), indent=1)
    print(f"ok {pasta / 'molde.glb'}: {len(res['pontos'])} pontos ({', '.join(res['pontos'])})")


if __name__ == "__main__":
    main()
