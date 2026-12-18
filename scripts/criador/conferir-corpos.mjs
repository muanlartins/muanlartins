// Check the published kit's visible skeleton against its own mannequin, without WebGL.
// node scripts/criador/conferir-corpos.mjs <kit>
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import { famosos } from "../../public/stream/torcedor3d/famosos.js"
import { montarPreparada } from "../../public/stream/torcedor3d/kit.js"
import { normalizar, receitaDoCodigo } from "../../public/stream/torcedor3d/receita.js"

const pasta = process.argv[2]
assert(pasta, "Informe a pasta do kit")
globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({}) // No texture decoding for bone measurements.
const ler = async (arquivo) => {
  const bytes = await readFile(join(pasta, arquivo))
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer, "")
}
const catalogo = JSON.parse(await readFile(join(pasta, "catalogo.json"), "utf8"))
const porId = new Map(catalogo.pecas.map(p => [p.id, p]))
const acoes = [...(await ler("acoes.glb")).animations, ...(await ler("movimentos.glb")).animations]
const kit = { catalogo, porId, info: {}, base: await ler("base.glb"), acoes }
const lista = famosos(catalogo)
assert(lista.length && catalogo.bases.every(b => lista.some(f => f.id === b.id)))
const gestos = ["aceno", "palmas", "comemora", "danca", "passinho"]

function articulacoes(raiz) {
  const mapa = new Map()
  raiz.traverseVisible(o => {
    if (!o.isSkinnedMesh) return
    const { skinWeight, skinIndex } = o.geometry.attributes
    for (let i = 0; i < skinWeight.count; i++) {
      for (let j = 0; j < 4; j++) {
        if (skinWeight.getComponent(i, j) <= .001) continue
        const osso = o.skeleton.bones[skinIndex.getComponent(i, j)]
        mapa.set(osso.name, osso)
      }
    }
  })
  return mapa
}

const padrao = articulacoes(kit.base.scene)
for (const { nome, ref } of lista) {
  const r = normalizar(receitaDoCodigo(ref), catalogo)
  const gltfs = new Map()
  for (const { id } of Object.values(r.pecas)) gltfs.set(id, await ler(porId.get(id).arquivo))
  const c = montarPreparada(kit, { r, gltfs })
  const ossos = articulacoes(c.corpo)
  for (const nomeOsso of padrao.keys()) assert(ossos.has(nomeOsso), nome + " sem " + nomeOsso)
  for (const gesto of gestos) {
    const clipe = acoes.find(a => a.name === gesto)
    assert(clipe, gesto)
    let inicio
    const ativos = new Set()
    for (const t of [0, .28, .57, .88]) {
      c.tocar(gesto, clipe.duration * t, 0)
      c.corpo.updateMatrixWorld(true)
      const agora = new Map()
      for (const nomeOsso of padrao.keys()) {
        const m = ossos.get(nomeOsso).matrixWorld.elements
        assert(m.every(Number.isFinite), nome + " " + gesto)
        agora.set(nomeOsso, m.slice())
        if (inicio && m.some((v, i) => Math.abs(v - inicio.get(nomeOsso)[i]) > .001)) ativos.add(nomeOsso)
      }
      inicio ??= agora
    }
    if (gesto === "danca" || gesto === "passinho") {
      assert.equal(ativos.size, padrao.size, nome + " " + gesto)
    } else {
      assert(ativos.has("J_Bip_L_Hand") || ativos.has("J_Bip_R_Hand"), nome + " " + gesto)
    }
  }
  c.descartar()
}
console.log(lista.length, "personagens conferidos em", gestos.join(", "))
