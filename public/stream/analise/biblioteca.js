// The matches Luan opened for the Sala de Análise: each .replay whole, kept in the browser's own database (IndexedDB),
// which the docks and the sources of OBS share, as they do localStorage. The dock (analise/painel.js) puts them there,
// the scene reads them; nothing leaves the PC. The newest 12 stay.
const MAX = 12
let aberta = null
const banco = () =>
  (aberta ??= new Promise((ok, erro) => {
    const p = indexedDB.open("analise", 1)
    p.onupgradeneeded = () => p.result.createObjectStore("replays", { keyPath: "id" })
    p.onsuccess = () => ok(p.result)
    p.onerror = () => {
      aberta = null
      erro(p.error)
    }
  }))
const pedir = async (modo, fn) => {
  const t = (await banco()).transaction("replays", modo)
  const p = fn(t.objectStore("replays"))
  return new Promise((ok, erro) => {
    t.oncomplete = () => ok(p?.result)
    t.onerror = t.onabort = () => erro(t.error)
  })
}

/** Every match kept, newest first, without its bytes: { id, nome, em, tamanho }. */
export async function listar() {
  const todos = (await pedir("readonly", (s) => s.getAll())) ?? []
  return todos.map(({ id, nome, em, bytes }) => ({ id, nome, em, tamanho: bytes.byteLength })).sort((a, b) => b.em - a.em)
}
export const ler = (id) => pedir("readonly", (s) => s.get(id))
export const apagar = (id) => pedir("readwrite", (s) => s.delete(id))
/** Keeps a .replay (a File); the same file again is the same entry. Returns its id. */
export async function guardar(arquivo) {
  const bytes = await arquivo.arrayBuffer()
  const soma = new Uint8Array(await crypto.subtle.digest("SHA-1", bytes))
  const id = [...soma.slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("")
  await pedir("readwrite", (s) => s.put({ id, nome: arquivo.name.replace(/\.replay$/i, ""), em: Date.now(), bytes }))
  for (const velho of (await listar()).slice(MAX)) await apagar(velho.id)
  return id
}
