// The links Luan makes by hand between a Discord account and a Twitch login, for the live's call only (voz.mjs): the
// file they're kept in and who has been in the calls lately. The Sala dock's Call tab (public/stream/voz-painel.js)
// writes them through the bridge; nothing here reaches the site.
import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs"
import { join } from "node:path"

export const ehId = (id) => typeof id === "string" && /^\d{15,22}$/.test(id)

/** What he typed → a Twitch login ("@Nome", "twitch.tv/nome" and spaces taken care of), or null when it can't be one. */
export function limparLogin(texto) {
  const t = String(texto ?? "").trim().toLowerCase().replace(/^(https?:\/\/)?((www|m)\.)?twitch\.tv\//, "").replace(/^@/, "").replace(/[/?#].*$/, "")
  return /^[a-z0-9_]{2,25}$/.test(t) ? t : null
}

/** The whole file, notes ("_" keys) included. No file is an empty list; a broken one throws. */
export function lerArquivo(arquivo) {
  if (!existsSync(arquivo)) return {}
  const lista = JSON.parse(readFileSync(arquivo, "utf8"))
  if (!lista || typeof lista !== "object" || Array.isArray(lista)) throw new Error("não é uma lista de vínculos")
  return lista
}

/** Only the links: { Discord id: login }. */
export const soVinculos = (lista) =>
  Object.fromEntries(Object.entries(lista).filter(([id, login]) => !id.startsWith("_") && typeof login === "string" && login))

/** Sets a link, or takes it out (login null). The file is replaced whole, and never when it can't be read first. */
export function gravarVinculo(arquivo, id, login) {
  const lista = lerArquivo(arquivo)
  if (login) lista[id] = login
  else delete lista[id]
  writeFileSync(`${arquivo}.novo`, JSON.stringify(lista, null, 2) + "\n")
  renameSync(`${arquivo}.novo`, arquivo)
  return soVinculos(lista)
}

/** Who came into a call in the last `dias` days of the bridge's record: Map of id → { id, nome, visto }. */
export function lerRecentes(pasta, dias = 60, agora = Date.now()) {
  const gente = new Map()
  if (!existsSync(pasta)) return gente
  const desde = new Date(agora - dias * 86400e3).toISOString().slice(0, 10)
  for (const arquivo of readdirSync(pasta).sort()) {
    if (!/^\d{4}-\d\d-\d\d\.jsonl$/.test(arquivo) || arquivo.slice(0, 10) < desde) continue
    for (const linha of readFileSync(join(pasta, arquivo), "utf8").split("\n")) {
      if (!linha.includes('"entrou"')) continue
      try {
        const { id, nome, em } = JSON.parse(linha)
        if (ehId(id)) gente.set(id, { id, nome: nome ?? id, visto: em })
      } catch {}
    }
  }
  return gente
}
