// The studio's wardrobe: everyone in a painter's beret and an apron with the day's paint on it, over their own clothes;
// whoever's drawing holds the brush and the palette. The pieces are this game's own (pecas.json, scripts/jogos/aderecos/).
import { juntarPecas } from "../../torcedor3d/kit.js"
import { codigoDe, receitaDoCodigo, receitaPadrao } from "../../torcedor3d/receita.js"
import { CABECA, conta } from "../roupa.js"

const BOINAS = [["#c9303c", "#8d1f2b"], ["#1f49c9", "#122c80"], ["#23283f", "#0f1222"], ["#e9b949", "#a67a1e"], ["#2f8f62", "#1b5a3c"], ["#7a3fb8", "#4d2478"], ["#e8713a", "#a1441a"], ["#f0e8d8", "#c2b495"]]
const TINTAS = ["#2f6bff", "#e23b3b", "#35b35a", "#8a45d6", "#ff8a2b", "#ff5fa8"]

/** `artista`: with the brush and the palette in hand. */
export async function vestirPintor(ref, login, { artista = false } = {}) {
  const kit = await juntarPecas(new URL("./pecas.json", import.meta.url).href)
  const r = ref.startsWith("KP:") ? receitaPadrao(ref.slice(3), kit.catalogo) : ref.startsWith("K1:") ? receitaDoCodigo(ref) : null
  if (!r) return ref
  const h = conta(login)
  const p = r.pecas
  const boina = BOINAS[h % BOINAS.length]
  r.gorroAutomatico = false
  if (p.chapeu && CABECA.test(p.chapeu.id)) p.orelhas = { id: "boina-alto", cores: boina }
  else {
    p.chapeu = { id: "boina", cores: boina }
    delete p.orelhas
  }
  p.peito = { id: "avental", cores: ["#f3e7cf", "#8a5a3c", TINTAS[(h >> 4) % TINTAS.length]] }
  delete p.mao
  delete p.mao2
  if (artista) {
    p.mao2 = { id: "pincel", cores: ["#c9303c", "#ccd4e6", TINTAS[(h >> 4) % TINTAS.length]] }
    p.mao = { id: "paleta", cores: ["#c98f55", "#e23b3b", "#ffd02e"] }
  }
  return codigoDe(r)
}
