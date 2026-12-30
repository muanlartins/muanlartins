// The jan-ken-pon's wardrobe: the two who play come with a festival coat over their own clothes in their side's colours,
// a tied sash, a headband and sandals; the crowd comes as it is, some with the headband. The headband is this game's own
// (pecas.json, made by scripts/jogos/aderecos/); the rest is the kit's.
import { juntarPecas } from "../../torcedor3d/kit.js"
import { codigoDe, receitaDoCodigo, receitaPadrao } from "../../torcedor3d/receita.js"

const LADOS = [
  { cima: ["#1c46d6", "#2f5ff0", "#f4efe2"], faixa: ["#ffc94d", "#f4efe2", "#ffc94d"], testa: ["#f4efe2", "#1c46d6"] },
  { cima: ["#d8362e", "#ee5346", "#f4efe2"], faixa: ["#0b1a55", "#ffc94d", "#0b1a55"], testa: ["#f4efe2", "#d8362e"] },
]
const conta = (t) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

/** `lado`: 0 or 1 for who plays; else the crowd. */
export async function vestirFestival(ref, login, { lado = null } = {}) {
  const kit = await juntarPecas(new URL("./pecas.json", import.meta.url).href)
  const r = ref.startsWith("KP:") ? receitaPadrao(ref.slice(3), kit.catalogo) : ref.startsWith("K1:") ? receitaDoCodigo(ref) : null
  if (!r) return ref
  const p = r.pecas
  const l = LADOS[lado ?? conta(login) % 2]
  r.gorroAutomatico = false
  // whoever wears something on their head keeps it: it's who they are
  if (!p.chapeu && !p.orelhas && (lado !== null || conta(login) % 3 === 0)) p.chapeu = { id: "hachimaki", cores: l.testa }
  if (lado === null) return codigoDe(r)
  p.cima = { id: "haori-xadrez", cores: l.cima }
  p.cintura = { id: "faixa-com-no", cores: l.faixa }
  p.ombro = { id: "aba-de-quimono", cores: [l.cima[0], l.cima[2]] } // its slot is only the one nobody else uses
  if (!p.pes || !/palmados|mascote/.test(p.pes.id)) p.pes = { id: "sandalias", cores: ["#8a5a34", "#c49458"] }
  delete p.mao
  delete p.mao2
  return codigoDe(r)
}
