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
 *   !pipoca, !hamburguer, !refri, !pizza, !sushi, !suco (and a flavour), !cerveja (it asks for an ID, and a draw, never
 *              the viewer's age, says who gets one)   that vendor comes along the row to them, and they eat (or drink)
 *              it; with someone's name after it ("!pipoca @fulano"), it goes to them, a treat                   \
 *   !banheiro  up to the bathroom and back                                                                     > one a minute
 *   !soneca    a nap in their seat, until something happens                                                   /  per person
 *   !brinde    whoever has a glass in hand raises it with them   once every 30 s per person
 *   !champanhe, !binoculo, !rodada   only for whoever is in the VIP box (camarote.js): a bottle popped, the opera glasses, a
 *              drink for the whole stand; anybody else hears no from its guard   once every 20 s per person
 *   !bola      a beach ball goes along the stand from head to head   one at a time for everyone, the stand's own wait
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
 *   vida(p, what)    → "pipoca", "hamburguer", "refri", "pizza", "sushi", "suco", "cerveja", "banheiro", "soneca", "brinde", "champanhe", "rodada", "binoculo" or
 *                      "bola" (the stand's life, arquibancada-vida.js), with { texto, para }: what came after the
 *                      command, and the login of whoever it's a treat for; false when it couldn't (then it doesn't
 *                      count against their minute)
 */
window.Comandos = (() => {
  const ESPERA_MS = 8000
  const GRITO_MS = 30000
  const OLA_MS = 15000
  const VIDA_MS = 60000
  const BRINDE_MS = 30000
  const CAMAROTE_MS = 20000
  // Other ways the chat types them (comandos.json's `apelidos`): !grita is !grito.
  const APELIDOS = { grita: "grito", burger: "hamburguer", refrigerante: "refri", cochilo: "soneca", dormir: "soneca", sucos: "suco", cerva: "cerveja", breja: "cerveja", chopp: "cerveja", chope: "cerveja", saude: "brinde", brindar: "brinde", champagne: "champanhe", espumante: "champanhe", binoculos: "binoculo", tintim: "brinde" }
  // What can be somebody else's: "!pizza @fulano".
  const LANCHES = ["pipoca", "hamburguer", "refri", "pizza", "sushi", "suco", "cerveja"]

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

    // A snack, theirs or a treat for whoever is named after it; someone who isn't on the stand gets nothing, and the
    // asker says so.
    function pedir(p, o, texto) {
      const resto = String(texto).trim().split(/\s+/).slice(1).join(" ")
      const marcado = LANCHES.includes(o) ? /@([\p{L}\p{N}_]{1,25})/u.exec(resto)?.[1] : null
      const outro = marcado ? pessoa(marcado.toLowerCase()) : null
      if (marcado && !outro) {
        falar(p, `cadê ${marcado}?`)
        return
      }
      return vida(p, o, { texto: resto, para: outro?.login ?? null }) ? undefined : false
    }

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
        [...LANCHES, "banheiro", "soneca"].map((o) => [o, { grupo: "vida", espera: VIDA_MS, fazer: (p, texto) => pedir(p, o, texto) }]),
      ),
      brinde: { espera: BRINDE_MS, fazer: (p) => (vida(p, "brinde", {}) ? undefined : false) },
      ...Object.fromEntries(["champanhe", "rodada", "binoculo"].map((o) => [o, { espera: CAMAROTE_MS, fazer: (p) => (vida(p, o, {}) ? undefined : false) }])),
      bola: { espera: 0, fazer: (p) => (vida(p, "bola", {}) ? undefined : false) },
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
      if (acao.fazer(p, texto) !== false && acao.espera) vez.set(chave, Date.now())
      return true
    }
  }

  return { criar, nome }
})()
