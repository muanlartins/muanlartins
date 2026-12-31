// The São João's wardrobe: everyone comes as themselves in a straw hat whose brim has come undone, a scarf, a checked
// shirt over an ordinary top (never over a costume) and, on a bare face, the party's paint: freckles or a drawn
// moustache. The hat is this game's own (pecas.json, scripts/jogos/aderecos/); the rest is the kit's.
import { juntarPecas } from "../../torcedor3d/kit.js"
import { codigoDe, receitaDoCodigo, receitaPadrao } from "../../torcedor3d/receita.js"
import { CABECA, COMUM, conta } from "../roupa.js"

const PALHAS = [["#ecc56b", "#c08a35"], ["#e3b553", "#a8752c"], ["#f3d58a", "#cc9a48"]]
const CHITAS = ["#d8343c", "#2456e6", "#2fa75c", "#ff8a2b", "#c044c9", "#1b2f7a"]
const XADREZ = [["#c9303c", "#f4e6cf", "#7d1d2b"], ["#2650c4", "#e8eefc", "#142c74"], ["#2f8f52", "#f1ecd0", "#1c5a34"], ["#e07a28", "#fbeacb", "#8f4513"], ["#8a3fb4", "#f1e2f7", "#562476"]]

export async function vestirCaipira(ref, login) {
  const kit = await juntarPecas(new URL("./pecas.json", import.meta.url).href)
  const r = ref.startsWith("KP:") ? receitaPadrao(ref.slice(3), kit.catalogo) : ref.startsWith("K1:") ? receitaDoCodigo(ref) : null
  if (!r) return ref
  const h = conta(login)
  const p = r.pecas
  const [palha, fiapo] = PALHAS[h % PALHAS.length]
  const chita = CHITAS[(h >> 3) % CHITAS.length]
  r.gorroAutomatico = false
  if (p.chapeu && CABECA.test(p.chapeu.id)) p.orelhas = { id: "chapeu-caipira-alto", cores: [palha, chita, fiapo] }
  else {
    p.chapeu = { id: "chapeu-caipira", cores: [palha, chita, fiapo] }
    delete p.orelhas
  }
  if (!p.pescoco) p.pescoco = { id: "lenco-pescoco", cores: [CHITAS[(h >> 6) % CHITAS.length]] }
  if (!p.cima || COMUM.test(p.cima.id)) p.cima = { id: "cardiga-xadrez", cores: XADREZ[(h >> 8) % XADREZ.length] }
  if (!p.face && !(r.rosto.marcas ?? []).length) r.rosto.marcas = [r.corpo.feminino > 0.5 || h % 5 < 2 ? "sardas" : h % 5 < 4 ? "bigode-curto" : "cavanhaque-curto", "rubor"]
  // both hands are for the bomb
  delete p.mao
  delete p.mao2
  return codigoDe(r)
}
