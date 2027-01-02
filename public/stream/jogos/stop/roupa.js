// The newsroom's wardrobe: everyone's head with an old newsman's green eyeshade (this game's own, pecas.json,
// scripts/jogos/aderecos/viseira.py), and over an ordinary top, braces or a waistcoat; costumes stay.
import { juntarPecas } from "../../torcedor3d/kit.js"
import { codigoDe, receitaDoCodigo, receitaPadrao } from "../../torcedor3d/receita.js"
import { CABECA, COMUM, conta } from "../roupa.js"

const ABAS = [["#1fa36b", "#1b2340"], ["#23a77a", "#5a3420"], ["#159260", "#8d1f2b"]]
const SUSPENSORIOS = [["#f1ead8", "#c9bea2", "#8d1f2b"], ["#dfe7f5", "#a9b7d4", "#1b2f7a"], ["#f3dcc2", "#c99f77", "#5a3420"], ["#e7efe0", "#aebf9f", "#23283f"]]
const COLETES = [["#f6f1e4", "#39414a", "#8d1f2b"], ["#eef2fb", "#1b2f7a", "#c98f35"], ["#f6ecd8", "#6b3f25", "#1f6b4f"]]

export async function vestirReporter(ref, login) {
  const kit = await juntarPecas(new URL("./pecas.json", import.meta.url).href)
  const r = ref.startsWith("KP:") ? receitaPadrao(ref.slice(3), kit.catalogo) : ref.startsWith("K1:") ? receitaDoCodigo(ref) : null
  if (!r) return ref
  const h = conta(login)
  const p = r.pecas
  const aba = ABAS[h % ABAS.length]
  r.gorroAutomatico = false
  if (p.chapeu && CABECA.test(p.chapeu.id)) p.orelhas = { id: "viseira-alto", cores: aba }
  else {
    p.chapeu = { id: "viseira", cores: aba }
    delete p.orelhas
  }
  if (!p.cima || COMUM.test(p.cima.id)) p.cima = (h >> 3) % 2 ? { id: "camiseta-com-suspensorio", cores: SUSPENSORIOS[(h >> 5) % 4] } : { id: "camisa-com-colete", cores: COLETES[(h >> 5) % 3] }
  // both hands are for the typewriter
  delete p.mao
  delete p.mao2
  return codigoDe(r)
}
