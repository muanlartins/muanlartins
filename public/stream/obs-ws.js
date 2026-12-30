// A small obs-websocket v5 client: it connects to OBS on this PC with the password in the dock's URL (`#obs=`, put there
// by brand/twitch/obs.py; or a function that reads it at each try), reconnects on its own and answers each request with
// its responseData, or null when OBS refused it or isn't there. `eventos` (obs-websocket's subscription bits, none by
// default) and `aoEvento(tipo, dados)` hear OBS's events.
//
//   const obs = conectarObs(senha, { aoMudar: (pronto) => … })
//   await obs.pedir("SetSceneItemEnabled", { … })
//
// Never point it anywhere but 127.0.0.1:4455: that's the real OBS (a test server on 4455 once hijacked every dock).

const sha256 = async (texto) => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)))))

export function conectarObs(senha, { aoMudar = () => {}, eventos = 0, aoEvento = () => {} } = {}) {
  let ws = null
  let pronto = false
  let n = 0
  const esperando = new Map()

  function conectar() {
    ws = new WebSocket("ws://127.0.0.1:4455")
    ws.onmessage = async ({ data }) => {
      const { op, d } = JSON.parse(data)
      if (op === 0) {
        const identify = { rpcVersion: 1, eventSubscriptions: eventos }
        if (d.authentication) identify.authentication = await sha256((await sha256(((typeof senha === "function" ? senha() : senha) ?? "") + d.authentication.salt)) + d.authentication.challenge)
        ws.send(JSON.stringify({ op: 1, d: identify }))
      } else if (op === 2) {
        pronto = true
        aoMudar(true)
      } else if (op === 5) {
        aoEvento(d.eventType, d.eventData)
      } else if (op === 7) {
        esperando.get(d.requestId)?.(d.requestStatus.result ? (d.responseData ?? {}) : null)
        esperando.delete(d.requestId)
      }
    }
    ws.onerror = () => ws.close()
    ws.onclose = () => {
      const estava = pronto
      pronto = false
      for (const r of esperando.values()) r(null)
      esperando.clear()
      if (estava) aoMudar(false)
      setTimeout(conectar, 5000)
    }
  }
  conectar()

  return {
    get pronto() {
      return pronto
    },
    pedir(requestType, requestData = {}) {
      if (!pronto) return Promise.resolve(null)
      const requestId = String(++n)
      return new Promise((r) => {
        esperando.set(requestId, r)
        ws.send(JSON.stringify({ op: 6, d: { requestType, requestId, requestData } }))
        setTimeout(() => {
          if (esperando.has(requestId)) {
            esperando.delete(requestId)
            r(null)
          }
        }, 5000)
      })
    },
  }
}
