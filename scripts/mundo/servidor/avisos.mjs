// What Luan hears about on Discord: the reports, and the month's bytes running out. A channel's webhook, which can only
// write there; its address is a secret. Nothing here waits for Discord: a report is already on disk when it's sent.
const FILA = 50, TITULO = { denuncia: 0xffc845, aviso: 0x2f5bea }
const nick = (n) => "`" + String(n ?? "?").replace(/[^\w]/g, "") + "`"

export function criarAvisos({ webhook, buscar = fetch, espera = (ms) => new Promise((ok) => setTimeout(ok, ms).unref()), avisar = () => {} }) {
  if (!/^https:\/\/discord\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(webhook)) throw new Error("O endereço do canal do Discord não é um webhook.")
  const fila = []; let andando = null, perdidos = 0
  async function esvaziar() {
    while (fila.length) {
      const corpo = JSON.stringify({ username: "Mundo", allowed_mentions: { parse: [] }, embeds: [fila[0]] })
      for (let vez = 1; ; vez++) {
        const r = await buscar(webhook, { method: "POST", headers: { "content-type": "application/json" }, body: corpo, signal: AbortSignal.timeout(8000) }).catch(() => null)
        if (r?.ok) break
        if (vez === 4 || (r && r.status !== 429 && r.status < 500)) { perdidos++; avisar(`O Discord não recebeu um aviso (${r?.status ?? "sem resposta"}). As denúncias continuam em denuncias.jsonl.`); break }
        const s = r?.status === 429 ? Number(r.headers.get("retry-after")) || 5 : 2 ** vez
        await espera(Math.min(60, s) * 1000)
      }
      fila.shift()
    }
  }
  function mandar(embed) { if (fila.length >= FILA) return void perdidos++; fila.push(embed); andando ??= esvaziar().finally(() => { andando = null }) }
  return {
    denuncia: ({ deNome, alvoNome, motivo, onde, vezes }) => mandar({ title: `Denúncia: ${motivo}`, color: TITULO.denuncia, description: `${nick(deNome)} denunciou ${nick(alvoNome)}.`, fields: [{ name: "Onde", value: onde, inline: true }, { name: "Denúncias contra essa pessoa", value: String(vezes), inline: true }], timestamp: new Date().toISOString() }),
    aviso: (texto) => mandar({ description: texto, color: TITULO.aviso }),
    fim: () => andando, get perdidos() { return perdidos },
  }
}
