"""Check the menu's rigs and exercise the hats in a local kit. No network or profiles."""
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from pagina import IMPORTS, rodar

PAGINA = """<!doctype html><head>%s</head><script type="module">
import { Matrix4 } from "three"
import { carregarKit, montarReceita } from "/stream/torcedor3d/kit.js"
import { acoesDe } from "/stream/torcedor3d/personagem.js"
import { famosos } from "/stream/torcedor3d/famosos.js"
import { normalizar, receitaDoCodigo, codigoDe } from "/stream/torcedor3d/receita.js"

window.pronto = (async () => {
  const kit = await carregarKit()
  const lista = famosos(kit.catalogo)
  const testes = %s
  const esperadas = Object.keys(acoesDe({acoes: kit.acoesPublicas}, n => kit.acoes.some(a => a.name === n)))
  for (const {ref, id} of [...lista, ...testes.map(r => ({ref: codigoDe(r), id: r.pecas.chapeu.id}))]) {
    const receita = receitaDoCodigo(ref)
    const r = normalizar(receita, kit.catalogo)
    if (!receita || JSON.stringify(receita.pecas) !== JSON.stringify(r.pecas)) throw Error(id + " perdeu peças")
    for (const p of Object.values(r.pecas)) if (!await kit.peca(p.id)) throw Error(id + " perdeu " + p.id)
    const c = await montarReceita(kit, r)
    const cabeca = c.corpo.getObjectByName("J_Bip_C_Head")
    if (!cabeca || !c.tem("parado")) throw Error(id + " sem esqueleto")
    const acoes = acoesDe({acoes: kit.acoesPublicas}, c.tem)
    for (const a of esperadas) if (!acoes[a]) throw Error(id + " sem " + a)
    if (testes.some(t => t.pecas.chapeu.id === id)) {
      const partes = []
      cabeca.traverse(o => { if (o.isMesh && o.userData.adereco === id) partes.push(o) })
      if (partes.length < 3) throw Error(id + " sem as três tintas na cabeça")
      const relativas = () => partes.map(p => new Matrix4().copy(cabeca.matrixWorld).invert().multiply(p.matrixWorld))
      c.corpo.updateMatrixWorld(true)
      const repouso = relativas()
      for (const [nome, a] of Object.entries(acoes)) for (const t of [0, .25, .5, .75, .99]) {
        c.tocar(nome, a.dur*t, 0)
        c.expressao(a.exp(a.dur*t))
        c.corpo.updateMatrixWorld(true)
        relativas().forEach((m, i) => {
          if (m.elements.some((x, k) => !Number.isFinite(x) || Math.abs(x-repouso[i].elements[k]) > 1e-5))
            throw Error(id + " saiu do lugar em " + nome)
        })
      }
      const cores = () => partes.map(p => p.material.uniforms.uFator.value.clone())
      for (let i = 0; i < 3; i++) {
        const antes = cores()
        r.pecas.chapeu.cores[i] = ["#aa1111", "#335599", "#ffee00"][i]
        c.recolorir(r, {})
        if (cores().filter((cor, j) => !cor.equals(antes[j])).length !== 1)
          throw Error(id + " falhou na tinta " + (i+1))
      }
      delete r.pecas.chapeu
      const sem = await montarReceita(kit, r)
      sem.corpo.traverse(o => { if (o.userData.adereco === id) throw Error(id + " ficou após remoção") })
      sem.descartar()
    }
    c.descartar()
  }
  return {catalogo: lista.length, chapeus: testes.length, acoes: esperadas.length}
})().catch(e => "ERRO " + e.stack)
</script>"""

if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("uso: conferir.py <kit>")
    receitas = [json.loads((HERE / "receitas" / f"{nome}.json").read_text())
                for nome in ("octane", "fennec")]
    print(rodar(PAGINA % (IMPORTS, json.dumps(receitas)), Path(sys.argv[1]).expanduser().resolve()))
