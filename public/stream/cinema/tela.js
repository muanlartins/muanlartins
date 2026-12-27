// What plays on the Cinema's screen (cinema.html): one content at a time in `el` (the screen's box), with its volume
// under the page's control (the curtains closed, the tape on or the scene off the air mute it; the content stays loaded
// underneath, so going back to it is instant). See cinema/sessoes.js for the kinds.
//
// criarConteudo(el, { tipo, valor }) → { chave, volume(0..1), destruir() }

const HOST = location.hostname || "localhost"

function youtubeId(v) {
  const s = String(v ?? "").trim()
  const m = /(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/.exec(s)
  return m ? m[1] : /^[\w-]{11}$/.test(s) ? s : null
}

let twitchApi = null
function carregarTwitch() {
  twitchApi ??= new Promise((ok) => {
    if (window.Twitch?.Player) return ok(window.Twitch)
    const s = document.createElement("script")
    s.src = "https://player.twitch.tv/js/embed/v1.js"
    s.onload = () => ok(window.Twitch ?? null)
    s.onerror = () => ok(null)
    document.head.append(s)
    setTimeout(() => ok(window.Twitch ?? null), 8000)
  })
  return twitchApi
}

export function criarConteudo(el, conteudo) {
  const tipo = conteudo?.tipo ?? "obs"
  const valor = String(conteudo?.valor ?? "").trim()
  const chave = `${tipo}:${valor}`
  const caixa = document.createElement("div")
  caixa.className = "conteudo"
  el.append(caixa)
  let alvo = 1
  let aplicar = () => {}
  let tocar = () => {}

  if (tipo === "twitch" && valor) {
    const canal = valor.replace(/^https?:\/\/(www\.)?twitch\.tv\//, "").replace(/[^\w]/g, "")
    let player = null
    let iframe = null
    aplicar = (v) => {
      if (player) {
        try {
          player.setMuted(v <= 0)
          if (v > 0) player.setVolume(v)
        } catch {}
      }
    }
    carregarTwitch().then((Twitch) => {
      if (!caixa.isConnected) return
      if (Twitch?.Player) {
        const id = `twitch-${Math.random().toString(36).slice(2, 8)}`
        const div = document.createElement("div")
        div.id = id
        caixa.append(div)
        player = new Twitch.Player(id, { width: "100%", height: "100%", channel: canal, parent: [HOST], autoplay: true, muted: alvo <= 0 })
        player.addEventListener?.(Twitch.Player.READY, () => aplicar(alvo))
        player.addEventListener?.(Twitch.Player.PLAYING, () => aplicar(alvo))
        tocar = () => {
          try {
            if (player.isPaused?.()) player.play()
          } catch {}
        }
        // (Twitch won't start a player it thinks hidden: asked again while it sits paused on its own)
        player.addEventListener?.(Twitch.Player.READY, () => [500, 2000, 5000].forEach((ms) => setTimeout(tocar, ms)))
      } else {
        // the embed's script didn't come: the plain player (its sound can't be turned down from here)
        iframe = document.createElement("iframe")
        iframe.allow = "autoplay; fullscreen"
        iframe.src = `https://player.twitch.tv/?channel=${canal}&parent=${HOST}&autoplay=true&muted=false`
        caixa.append(iframe)
      }
    })
  } else if (tipo === "youtube" && youtubeId(valor)) {
    const f = document.createElement("iframe")
    f.allow = "autoplay; fullscreen; encrypted-media"
    f.src = `https://www.youtube.com/embed/${youtubeId(valor)}?autoplay=1&enablejsapi=1&controls=0&rel=0&modestbranding=1&playsinline=1`
    caixa.append(f)
    const mandar = (func, args = []) => f.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "*")
    aplicar = (v) => {
      mandar(v <= 0 ? "mute" : "unMute")
      if (v > 0) mandar("setVolume", [Math.round(v * 100)])
    }
    f.addEventListener("load", () => setTimeout(() => aplicar(alvo), 800))
  } else if (tipo === "video" && valor) {
    const v = document.createElement("video")
    v.src = valor
    v.autoplay = true
    v.playsInline = true
    v.loop = false
    caixa.append(v)
    aplicar = (k) => {
      v.volume = Math.max(0, Math.min(1, k))
      v.muted = k <= 0
      v.play?.().catch(() => {})
    }
  } else if (tipo === "pagina" && valor) {
    const f = document.createElement("iframe")
    f.allow = "autoplay; fullscreen"
    f.src = valor
    caixa.append(f)
  } else {
    // "obs" (or nothing to play): see-through, OBS's own source under the page shows
    caixa.classList.add("vazia")
  }

  return {
    chave,
    tipo,
    tocar: () => tocar(),
    volume(v) {
      if (v === alvo) return
      alvo = v
      aplicar(v)
    },
    destruir() {
      caixa.remove()
    },
  }
}
