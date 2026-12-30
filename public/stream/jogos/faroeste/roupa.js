// The western's wardrobe: everyone comes as themselves, with a cowboy hat, a scarf, boots, a waistcoat over an ordinary
// top (never over a costume), and, for the two in the duel, the belt with the revolver. The props are this game's own
// (pecas.json, made by scripts/jogos/aderecos/); the rest is the kit's.
import { juntarPecas } from "../../torcedor3d/kit.js"
import { codigoDe, receitaDoCodigo, receitaPadrao } from "../../torcedor3d/receita.js"

// a head that is a prop itself keeps it, the hat up on top
const CABECA = /esponja|capuz|cranio|olho-e|plumagem|capsula|pelagem|mascara|elmo|capacete|carro|ornitorrinco|crista|diadema-orbital|gorro-de-(dobra|caranguejo)/
const COMUM = /^(camiseta|camiseta-gola-v|regata|manga-longa|camisa-social|camisa-com-gravata|camiseta-listras-largas|jaqueta-de-gola|jaqueta-ampla|jaqueta-ajustada|camiseta-com-suspensorio|cardiga-xadrez)$/
const COUROS = [["#8a5a34", "#3b2416"], ["#4a3a30", "#c9a063"], ["#c69a62", "#5b341c"], ["#2f3340", "#8f97b8"], ["#e6d3ad", "#7a4f2e"], ["#6b2f24", "#d9b27a"]]
const LENCOS = ["#c94b4b", "#e0b23c", "#3e8a5a", "#3f6fd1", "#b0496f", "#d9773a"]
const conta = (t) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

/** `duelo`: a duellist's whole outfit; else the crowd's hat and scarf. */
export async function vestirVaqueiro(ref, login, { duelo = false, lenco = "" } = {}) {
  const kit = await juntarPecas(new URL("./pecas.json", import.meta.url).href)
  const r = ref.startsWith("KP:") ? receitaPadrao(ref.slice(3), kit.catalogo) : ref.startsWith("K1:") ? receitaDoCodigo(ref) : null
  if (!r) return ref
  const h = conta(login)
  const [couro, fita] = COUROS[h % COUROS.length]
  const p = r.pecas
  const por = (slot, id, cores) => kit.porId.has(id) && (p[slot] = { id, cores })
  r.gorroAutomatico = false
  if (p.chapeu && CABECA.test(p.chapeu.id)) por("orelhas", "chapeu-de-vaqueiro-alto", [couro, fita, "#ffc94d"])
  else {
    por("chapeu", "chapeu-de-vaqueiro", [couro, fita, "#ffc94d"])
    delete p.orelhas
  }
  if (!p.pescoco) por("pescoco", "lenco-pescoco", [lenco || LENCOS[(h >> 4) % LENCOS.length]])
  if (!duelo) return codigoDe(r)
  if (p.cima && COMUM.test(p.cima.id)) por("cima", "camisa-com-colete", ["#ede1c3", p.cima.cores[0], fita])
  if (p.pes && !/palmados|mascote/.test(p.pes.id)) por("pes", "bota-dobrada", [couro, fita])
  por("cintura", "coldre", ["#6b3f22", "#ffc94d", "#c9d2ea"])
  por("mao2", "revolver", ["#c9d2ea", "#5b341c", "#ffc94d"])
  delete p.mao
  return codigoDe(r)
}
