// node --test scripts/oficina/oficina.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { aplicar, passarTempo, vistaDaCena } from "./oficina.mjs"

const hook = (evento) =>
  JSON.parse(
    execFileSync("python3", ["-I", "-c", `import json,sys; sys.path.insert(0, "scripts/oficina"); import hook; print(json.dumps(hook.reduzir(json.load(sys.stdin))))`], {
      input: JSON.stringify({ session_id: "s1", session_title: "Mestrado", ...evento }),
    }).toString(),
  )

test("o hook manda só a estação, nunca o comando, o caminho ou o texto", () => {
  const e = hook({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "ffmpeg -i /mnt/d/Videos/segredo.mp4 out.mp4" } })
  assert.equal(e.estacao, "ilha")
  assert.equal(e.evento, "ferramenta")
  assert.ok(!JSON.stringify(e).includes("segredo"))
  assert.deepEqual(Object.keys(e).sort(), ["estacao", "evento", "nome", "pid", "sessao", "t"])
  assert.equal(hook({ hook_event_name: "PreToolUse", tool_name: "Edit", tool_input: { file_path: "/x" } }).estacao, "bancada")
  assert.equal(hook({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "pnpm lint" } }).estacao, "maquina")
  assert.equal(hook({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "git push origin x" } }).estacao, "expedicao")
  assert.equal(hook({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "grep -rn foo ." } }).estacao, "estante")
  assert.equal(hook({ hook_event_name: "PreToolUse", tool_name: "AskUserQuestion", tool_input: { questions: [] } }).evento, "esperando")
  assert.equal(hook({ hook_event_name: "Stop", agent_id: "a1" }), null)
})

test("a cena só vê as bancadas, pelo nome que o Luan deu", () => {
  const t0 = 1_000_000
  aplicar({ evento: "pensando", sessao: "s9", pid: 77, nome: "Mestrado", t: t0 / 1000 }, t0)
  const v = vistaDaCena(t0)
  assert.ok(!JSON.stringify(v).includes("Mestrado"))
})

test("um evento de ferramenta atrasado não tira o Claudinho do descanso", () => {
  const t0 = 2_000_000
  aplicar({ evento: "pensando", sessao: "s2", pid: 12, t: t0 / 1000 }, t0)
  aplicar({ evento: "ferramenta", estacao: "estante", sessao: "s2", pid: 12, t: (t0 + 1000) / 1000 }, t0 + 1000)
  aplicar({ evento: "pronto", sessao: "s2", pid: 12, t: (t0 + 3000) / 1000 }, t0 + 3000)
  assert.equal(aplicar({ evento: "ferramenta", estacao: "maquina", sessao: "s2", pid: 12, t: (t0 + 2000) / 1000 }, t0 + 3100), false)
  passarTempo(t0 + 100_000)
})

test("the host's line never says a session's name, a path or an e-mail", async () => {
  const { limparFala } = await import("./oficina.mjs")
  const nomes = [
    { nome: "Bancada teste", rotulo: "Teste de recado" },
    { nome: "Mestrado", rotulo: null },
  ]
  assert.equal(limparFala("Repassei a pergunta para a Bancada teste.", nomes), "Repassei a pergunta para a Teste de recado.")
  assert.equal(limparFala('A sessão "Mestrado [08d1a6]" não está na oficina.', nomes), "A uma sessão particular não está na oficina.")
  assert.equal(limparFala("Mexi em ~/repos/site/app/page.tsx e mandei pra luan@exemplo.com", nomes), "Mexi em um arquivo e mandei pra um e-mail")
  assert.equal(limparFala("**Pronto**, tá no `main`.", nomes), "Pronto, tá no main.")
})

test("a bench's label is said as it is, even when a session's name is inside it", async () => {
  const { limparFala } = await import("./oficina.mjs")
  const nomes = [
    { nome: "Bancada teste", rotulo: "Teste de recado" },
    { nome: "Mestrado", rotulo: null },
  ]
  assert.equal(limparFala("A bancada Teste de recado está fechada agora.", nomes), "A bancada Teste de recado está fechada agora.")
  assert.equal(limparFala("A Bancada teste respondeu 56.", nomes), "A Teste de recado respondeu 56.")
})
