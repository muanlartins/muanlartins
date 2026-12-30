// The pre-show's characters, each baked once for the whole page. Until 2026-12-29 every slide asked fas3d.js's
// retrato for its own pictures (four poses at every size), so the same player was baked three or four times, one after
// the other, and the slides went by with nobody in them. Here a player is one job, the poses they show and no more, at
// the biggest size any slide has them; every slide draws from it.
import { FOTO, fonte, lookDe, poseDaFesta } from "../fas3d.js"

const TENTATIVAS = 4

export function criarElenco(aparencias) {
  const todos = new Map()
  let tirar = null
  const pendente = () => [...todos.values()].find((x) => !x.acabou)
  function acabar(x, fotos) {
    x.fotos = fotos
    x.acabou = true
    x.figuras.forEach((f) => f())
    x.resolver()
  }
  // One job is out at a time (fas3d.js's queue), so being asked again with the same one still undone means it failed
  // (the network, or a character without a sheet, which the queue bakes the second time).
  function proximo() {
    let x = pendente()
    while (x && x.tentativas >= TENTATIVAS) {
      console.warn("prejogo: sem personagem", x.login)
      acabar(x, null)
      x = pendente()
    }
    if (!x) {
      tirar?.()
      tirar = null
      return null
    }
    x.tentativas++
    return { look: x.look, poses: x.poses, px: x.altura / FOTO.inteiro.h, quadro: "inteiro", valido: () => !x.acabou, guardar: (f) => acabar(x, f), falhar: () => {} }
  }
  /** Asks for someone's pictures, `altura` px tall; who asked first is baked first. */
  function pedir(login, altura = 730) {
    let x = todos.get(login)
    if (x) return x
    const look = lookDe(aparencias[login] ?? null, login)
    const festa = poseDaFesta(look.fes)
    x = { login, look, altura, festa, poses: [...new Set(["parado", festa, ...(festa === "palmas" ? ["cima"] : [])])], fotos: null, acabou: false, tentativas: 0, figuras: new Set() }
    x.pronto = new Promise((r) => (x.resolver = r))
    todos.set(login, x)
    tirar ??= fonte(proximo, 5)
    return x
  }
  /** Someone in `caixa`, filling its height: { festa(ms), largar() }. Empty until baked, then drawn by itself. */
  function figura(caixa, login) {
    const x = pedir(login)
    const q = FOTO.inteiro
    const tela = document.createElement("canvas")
    tela.className = "retrato3d"
    tela.height = Math.round(x.altura)
    tela.width = Math.round((x.altura * q.w) / q.h)
    caixa.appendChild(tela)
    const g = tela.getContext("2d")
    let pose = "parado"
    let volta = 0
    let palmas = 0
    const desenhar = () => {
      const f = x.fotos?.[pose] ?? x.fotos?.parado
      g.clearRect(0, 0, tela.width, tela.height)
      if (!f) return
      const kx = tela.width / f.W
      const ky = tela.height / f.H
      g.drawImage(f.img, f.x * kx, f.y * ky, f.img.width * kx, f.img.height * ky)
    }
    const mudar = (p) => {
      pose = p
      desenhar()
    }
    const parar = () => {
      clearTimeout(volta)
      clearInterval(palmas)
    }
    x.figuras.add(desenhar)
    desenhar()
    return {
      festa(ms = 2000) {
        parar()
        mudar(x.festa)
        if (x.festa === "palmas") palmas = setInterval(() => mudar(pose === "palmas" ? "cima" : "palmas"), 170)
        volta = setTimeout(() => {
          parar()
          mudar("parado")
        }, ms)
      },
      largar() {
        parar()
        x.figuras.delete(desenhar)
      },
    }
  }
  return {
    pedir,
    figura,
    /** Resolves with everyone of `logins` baked (or given up on), or after `ms`. */
    prontos: (logins, ms) => Promise.race([Promise.all(logins.map((l) => pedir(l).pronto)), new Promise((r) => setTimeout(r, ms))]),
    feitos: (logins) => logins.filter((l) => todos.get(l)?.acabou).length,
  }
}
