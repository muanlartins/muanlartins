/*
 * The stand's chat commands, shared by the crowd overlay (torcida.html) and the end of the live (encerramento.html, which adds !tchau):
 * whoever types one in the chat moves their own fan. The list of every command, these and the chat bot's, with
 * what each does, is comandos.json (the site's /canal/comandos, the Twitch panel and StreamElements read it).
 *
 *   !pula      three jumps                                  \
 *   !danca     a sway, arms taking turns                     > one of the three every 8 s per person
 *   !comemora  their own goal celebration, from /perfil     /
 *   !grito     their arrival shout, from /perfil, again     once every 30 s per person
 *   !ola       a wave across the whole stand, out from them one at a time for everyone, every 15 s
 *   !pipoca, !hamburguer, !refri, !pizza   that vendor comes along the row to them, and they eat (or drink) it  \
 *   !banheiro  up to the bathroom and back                                                                     > one a minute
 *   !soneca    a nap in their seat, until something happens                                                   /  per person
 *
 * The moves are the page's to draw (both stands are arquibancada3d.js since the 3D fan): this file only says who
 * moves how, and when they may. A name with accents counts as without them (!dança is !danca).
 *
 * Comandos.criar({ pessoa, pausado, falar, frase, mover, ola, vida }) gives comando(login, text), true when the text was
 * one of these commands (moved or not, so the page knows not to show it as a balloon):
 *   pessoa(login)    → the person, when their fan is on the stand, or nothing
 *   pausado()        → true while the stand is busy (a goal's party or mourning): commands wait
 *   falar(p, text)   → their line at the rail
 *   frase(p)         → their arrival shout ("" when they have none)
 *   mover(p, move)   → "pula", "danca" or "comemora" (their own celebration)
 *   ola(p)           → a wave out from them
 *   vida(p, what)    → "pipoca", "hamburguer", "refri", "pizza", "banheiro" or "soneca" (the stand's life,
 *                      arquibancada-vida.js); false when it couldn't (then it doesn't count against their minute)
 */
window.Comandos = (() => {
  const ESPERA_MS = 8000
  const GRITO_MS = 30000
  const OLA_MS = 15000
  const VIDA_MS = 60000
  // Other ways the chat types them (comandos.json's `apelidos`): !grita is !grito.
  const APELIDOS = { grita: "grito", burger: "hamburguer", refrigerante: "refri", cochilo: "soneca", dormir: "soneca" }

  /** "!Dança agora" → "danca". */
  const nome = (texto) =>
    String(texto)
      .trim()
      .split(/\s/)[0]
      .slice(1)
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{M}/gu, "")

  function criar({ pessoa, pausado = () => false, falar = () => {}, frase = () => "", mover = () => {}, ola: onda = () => {}, vida = () => false }) {
    const vez = new Map() // `${login} ${group}` → when they last used one of the group
    let ultimaOla = 0

    const ACOES = {
      pula: { grupo: "mexe", espera: ESPERA_MS, fazer: (p) => mover(p, "pula") },
      danca: { grupo: "mexe", espera: ESPERA_MS, fazer: (p) => mover(p, "danca") },
      comemora: { grupo: "mexe", espera: ESPERA_MS, fazer: (p) => mover(p, "comemora") },
      grito: {
        espera: GRITO_MS,
        fazer(p) {
          const texto = frase(p)
          if (!texto) return false
          falar(p, texto)
        },
      },
      ...Object.fromEntries(
        ["pipoca", "hamburguer", "refri", "pizza", "banheiro", "soneca"].map((o) => [o, { grupo: "vida", espera: VIDA_MS, fazer: (p) => (vida(p, o) ? undefined : false) }]),
      ),
      ola: {
        espera: 0,
        fazer(p) {
          if (Date.now() - ultimaOla < OLA_MS) return false
          ultimaOla = Date.now()
          onda(p)
        },
      },
    }

    return function comando(login, texto) {
      const qual = APELIDOS[nome(texto)] ?? nome(texto)
      const acao = ACOES[qual]
      if (!acao) return false
      const p = pessoa(login)
      if (!p || pausado()) return true
      const chave = `${p.login ?? login} ${acao.grupo ?? qual}`
      if (acao.espera && Date.now() - (vez.get(chave) || 0) < acao.espera) return true
      if (acao.fazer(p) !== false && acao.espera) vez.set(chave, Date.now())
      return true
    }
  }

  return { criar, nome }
})()
