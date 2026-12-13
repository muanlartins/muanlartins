/*
 * The day's plays on the live (the clips the Partidas dock had OBS save on goals and saves, served by
 * scripts/lances.py), shared by the pages that show them (2026-12-12). One player, jogadas.html, the "Tela · Jogadas"
 * source, sits UNDER the camera in the scenes that show plays (Fim and Campeonato); the page over the camera
 * (encerramento.html, campeonato.html) says what to play and draws everything else: the label, the wipe that hides
 * each swap, the camera's frame.
 *
 * Why apart: on the 2026-12-11 and 12-12 lives every play of Campeonato's post-game froze on one frame for 10–16 s
 * (the light H.264 copies too), while the same clips played smoothly in the post-credits; and the post-credits'
 * camera flickered dark, the gradient under their label covering it through a hole cut with clip-path that OBS's
 * browser didn't always keep. Under the camera the video needs no hole, and in a source of its own it plays in its own
 * browser, away from the 3D, the stand and the call of Campeonato's page.
 *
 * The two talk through the storage OBS's browser sources share (a page never hears its own writes):
 *   "jogadas:pedido"  the page → the player: { id, cena, acao: "carregar" | "mostrar" | "parar", lance: { url, som },
 *                     volume, velocidade, segundos, t }. `cena` is the OBS scene the page is in: the player obeys only
 *                     the scene on air, so a page left playing in a scene off the air never takes it over.
 *   "jogadas:estado"  the player → the page: { id, estado: "pronto" (with `duracao`, the seconds it will take) |
 *                     "erro" | "tocando" | "fim", t }
 *
 * The page's side: const j = jogadas({ cena: "Fim" }); await j.carregar(lance, opcoes) (null: no player answered, or
 * the clip didn't load); then, behind its wipe, await j.mostrar() (it's on screen), and await j.fim (it's over, or
 * past its length); j.parar() when the plays stop. The player's side is jogadas.html.
 */
// eslint-disable-next-line no-unused-vars
function jogadas({ cena }) {
  const PEDIDO = "jogadas:pedido"
  const ESTADO = "jogadas:estado"
  const esperando = new Map() // id → { estados: { estado: resolve }, ... }
  let atual = null // the clip loaded last: { id, duracao }
  addEventListener("storage", ({ key, newValue }) => {
    if (key !== ESTADO || !newValue) return
    let e
    try {
      e = JSON.parse(newValue)
    } catch {
      return
    }
    const w = esperando.get(e.id)
    if (!w) return
    w[e.estado]?.(e)
    if (e.estado === "erro") w.pronto?.(null)
  })
  const pedir = (acao, extra = {}) => {
    const id = extra.id ?? `${cena}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
    try {
      localStorage.setItem(PEDIDO, JSON.stringify({ id, cena, acao, t: Date.now(), ...extra }))
    } catch {}
    return id
  }
  /** Resolves on the state `estado` of `id`, or with `valor` after `ms`. */
  const quando = (id, estado, ms, valor = null) =>
    new Promise((resolve) => {
      const w = esperando.get(id) ?? {}
      esperando.set(id, w)
      const t = setTimeout(() => resolve(valor), ms)
      w[estado] = (e) => (clearTimeout(t), resolve(e))
    })

  return {
    /** Loads a play out of sight. { volume (0–1), velocidade (rate), segundos (its last seconds; 0 all) }. */
    async carregar(lance, { volume = 0, velocidade = 1, segundos = 0 } = {}) {
      const id = pedir("carregar", { lance: { url: lance.url, som: lance.som ?? null }, volume, velocidade, segundos })
      const e = await quando(id, "pronto", 8000)
      if (!e) return esperando.delete(id), null
      atual = { id, duracao: e.duracao }
      return atual
    },
    /** Puts the loaded play on screen; resolves once it's playing (or after a moment). `fim` then resolves at its end. */
    async mostrar() {
      if (!atual) return null
      const { id, duracao } = atual
      const fim = quando(id, "fim", Math.max(4, duracao + 3) * 1000)
      pedir("mostrar", { id })
      await quando(id, "tocando", 700)
      const inicio = performance.now()
      fim.then(() => esperando.delete(id))
      return { fim, duracao, progresso: () => Math.min(1, (performance.now() - inicio) / 1000 / duracao) }
    },
    parar() {
      atual = null
      pedir("parar")
    },
  }
}
