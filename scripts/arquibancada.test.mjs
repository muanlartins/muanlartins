// node --test scripts/arquibancada.test.mjs: the stand's snacks, its sequences and its chat commands agree with each other.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { ACHOCOLATADO, DOCUMENTOS, ITENS, SABORES, TIPOS, VENDEDORES, saborDe, tipoDe } from "../public/stream/arquibancada-vida.js"
import { SEQUENCIAS, posesDe, quadroDe } from "../public/stream/torcedor3d/sequencias.js"

const lista = JSON.parse(readFileSync(new URL("../public/stream/comandos.json", import.meta.url), "utf8"))
const texto = JSON.stringify(lista)

test("every snack has its vendor and its command on the list", () => {
  for (const tipo of TIPOS) {
    assert.ok(VENDEDORES[tipo], tipo)
    assert.ok(ITENS[tipo].grito.length, tipo)
    assert.ok(texto.includes(`!${tipo}`), `!${tipo} out of comandos.json`)
  }
  assert.ok(!TIPOS.includes(ACHOCOLATADO))
})

test("a juice's flavour is read as people type it", () => {
  assert.equal(saborDe("de maracujá"), "maracuja")
  assert.equal(saborDe("LIMÃO"), "limao")
  assert.equal(saborDe("limonada"), "limao")
  assert.equal(saborDe("de gasolina"), null)
  assert.equal(saborDe(undefined), null)
  for (const s of Object.keys(SABORES)) assert.equal(tipoDe(`suco:${s}`), "suco")
})

test("the ID check has cards for each way it ends", () => {
  for (const k of ["passa", "barra", "disfarce"]) assert.ok(DOCUMENTOS[k].length, k)
})

test("a sequence's pictures are all its own, from its first to its last", () => {
  for (const nome of Object.keys(SEQUENCIAS)) {
    const poses = posesDe(nome)
    assert.ok(poses.length > 1, nome)
    for (let t = 0; t < 8000; t += 37) assert.ok(poses.includes(`${nome}#${quadroDe(nome, t)}`), `${nome} at ${t}`)
  }
})
