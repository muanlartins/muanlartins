// Who a highlight shows (the Conversa's scene and the Sala dock's tab ask the same way): `valor` is a Twitch login or a
// ready-made character (`p:<id>`, torcedor3d/famosos.js). Everything is loaded only when someone is called.
const PERFIL = "https://wtpv8afsak.execute-api.us-east-1.amazonaws.com"

let catalogo = null
export async function personagensProntos() {
  const { catalogoDoKit, famosos } = await import("../torcedor3d/famosos.js")
  const c = await (catalogo ??= catalogoDoKit())
  const lista = famosos(c)
  if (!c.bases?.length) catalogo = null // it couldn't be read: ask again the next time
  return lista
}

/** { nome, personagem, cor, chapeu, reacao } of `valor`, or null when there's no such character. */
export async function quemE(valor, { api = PERFIL } = {}) {
  if (valor.startsWith("p:")) {
    const f = (await personagensProntos()).find((x) => `p:${x.id}` === valor)
    return f ? { nome: f.nome, personagem: f.ref, cor: "", chapeu: null, reacao: "comemora" } : null
  }
  const { lookDe } = await import("../fas3d.js")
  let aparencia = null
  try {
    const r = await fetch(`${api}/torcedores?logins=${encodeURIComponent(valor)}`, { signal: AbortSignal.timeout(6000) })
    if (r.ok) aparencia = (await r.json())[valor] ?? null
  } catch {
    // Offline or the API down: the character their login gives them.
  }
  const look = lookDe(aparencia, valor)
  return { nome: valor, personagem: look.personagem, cor: look.corTime, chapeu: look.variante, reacao: look.reacaoGol || "comemora" }
}

/** What anyone's character can do besides its own moves: [clip, label]. */
export const GESTOS = [
  ["acenar", "Acenar"],
  ["reverencia", "Reverência"],
  ["musculos", "Mostrar os músculos"],
  ["pular_de_alegria", "Pular de alegria"],
  ["emburrado", "Emburrar"],
  ["sim", "Dizer que sim"],
  ["nao", "Dizer que não"],
]
export const chaves = { pedido: "conversa:destaque", giro: "conversa:destaque:giro", cena: "conversa:destaque:cena" }
export const ler = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k) ?? "null")
  } catch {
    return null
  }
}
export const gravar = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {}
}
