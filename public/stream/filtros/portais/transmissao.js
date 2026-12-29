// Only the OBS camera can ask the dock for a programme frame. In an ordinary
// browser the same gesture always stays within the local camera preview.
export function criarTransmissao() {
  let canal, id, pulso, resposta
  function ligar() {
    if (!globalThis.obsstudio || canal) return
    canal = new BroadcastChannel("filtros:portais")
    canal.postMessage({ tipo: "preparar" })
    canal.onmessage = ({ data }) => {
      if (id && data.tipo === "exibindo" && data.id === id) resposta = performance.now()
    }
  }
  function fim() {
    if (id) canal.postMessage({ tipo: "fim", id })
    id = null
    resposta = pulso = -Infinity
  }
  function atualizar({ queda, volta, centro, pontos, sentido }, now) {
    if (!canal) return
    if (queda < 0) return fim()
    if (!id) {
      id = Date.now()
      canal.postMessage({ tipo: "inicio", id })
    }
    // The overlay clears itself if these stop. Only send at drawing speed
    // while tracing or pulling the window open.
    if (now-pulso < (pontos.length || volta >= 0 ? 32 : 180)) return
    pulso = now
    canal.postMessage({ tipo: "pulso", id, centro, queda, volta,
      pontos: pontos.map(({ x, y }) => ({ x, y })), sentido })
  }
  fim()
  return {
    ligar, atualizar, fim,
    exibindo: now => now-resposta < 1200,
    desligar() {
      fim()
      canal?.close()
      canal = null
    },
  }
}
