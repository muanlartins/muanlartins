// Check the published kit's visible skeleton against its own mannequin, without WebGL.
// node scripts/criador/conferir-corpos.mjs <kit>
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import { famosos } from "../../public/stream/torcedor3d/famosos.js"
import { montarPreparada } from "../../public/stream/torcedor3d/kit.js"
import { normalizar, receitaDoCodigo, slotsDaMascara } from "../../public/stream/torcedor3d/receita.js"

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
function conferirRosto(c, nome) {
  for (const [expressao, alvo] of [["piscar", "Fcl_EYE_Close"], ["grito", "Fcl_MTH_A"]]) {
    c.expressao(expressao)
    let ativo = false
    c.corpo.traverseVisible(o => {
      const i = o.morphTargetDictionary?.[alvo]
      if (i !== undefined && o.morphTargetInfluences[i] > .5) ativo = true
    })
    assert(ativo, nome + " sem " + expressao)
  }
  c.expressao("neutro")
}

async function conferir(nome, r) {
  const gltfs = new Map()
  for (const { id } of Object.values(r.pecas)) gltfs.set(id, await ler(porId.get(id).arquivo))
  const c = montarPreparada(kit, { r, gltfs })
  conferirRosto(c, nome)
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
const mascaras = new Map(Object.values(catalogo.mascaras).map(m => [m.base, m]))
for (const { id, nome, ref } of lista) {
  const r = normalizar(receitaDoCodigo(ref), catalogo)
  await conferir(nome, r)
  const slots = Object.keys(r.pecas).flatMap(s => slotsDaMascara(r.pecas, catalogo, s))
  const m = mascaras.get(id)
  if (!m) {
    assert.equal(slots.length, 0, nome + " com máscara imprevista")
    continue
  }
  assert.deepEqual(slots, [m.slot, ...Object.keys(m.detalhes)], nome)
  for (const s of slots) {
    const def = porId.get(r.pecas[s].id)
    assert(["topo", "rosto"].includes(def.encaixe?.ponto), nome + " " + s)
    delete r.pecas[s]
  }
  await conferir(nome + " sem máscara", r)
  mascaras.delete(id)
}
assert.equal(mascaras.size, 0, "Máscaras sem personagem")
console.log(lista.length, "personagens conferidos em", gestos.join(", "))
