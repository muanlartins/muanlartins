// The ways between places, found off the page's thread: a long one takes tens of milliseconds.
import { carregarChao } from "./chao.js"
let chao = null, fila = []
onmessage = async ({ data }) => {
  if (data.url) { chao = await carregarChao(data.url); for (const m of fila) responder(m); fila = []; return }
  if (chao) responder(data); else fila.push(data)
}
const responder = ({ n, de, para }) => postMessage({ n, rumo: chao.caminho(de, para) })
