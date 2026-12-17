// node --test scripts/oficina/oficina.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { acessoDoCodex, comandarVitrine, aplicar, lerRollout, nomeDoAnexo, origemPermitida, passarTempo, planoDoRecado, vistaDaCena } from "./oficina.mjs"
import { criarVitrine, paginaLocal } from "./vitrine.mjs"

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

test("a vitrine só aceita prévias de uma bancada, e a cena só vê a que o Luan pôs no ar", () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "vitrine-"))
  const origem = path.join(pasta, "origem.png")
  fs.writeFileSync(origem, "png de mentira")
  const v = criarVitrine({ pasta: path.join(pasta, "v") })
  const bancada = { chave: "p1", rotulo: "Placar" }
  assert.ok(v.propor({ caminho: origem, titulo: "Placar novo" }, null).erro, "sem bancada, recusada")
  assert.ok(v.propor({ caminho: path.join(pasta, "x.txt"), titulo: "t" }, bancada).erro, "texto não vai pra vitrine")
  assert.ok(v.propor({ caminho: origem, titulo: " " }, bancada).erro, "precisa de título")
  assert.ok(v.propor({ url: "https://exemplo.com/x", titulo: "t" }, bancada).erro, "só páginas deste PC")
  const { id } = v.propor({ caminho: origem, titulo: "Placar novo" }, bancada)
  // a copy: the session changing its file later changes nothing on the air
  fs.writeFileSync(origem, "outra coisa")
  assert.equal(fs.readFileSync(v.arquivo(id).caminho, "utf8"), "png de mentira")
  assert.equal(v.vistaDaCena([bancada]), null, "nada no ar antes do Luan aprovar")
  assert.equal(v.acao({ acao: "mostrar", id }), null)
  assert.deepEqual(v.vistaDaCena([bancada]), { id, tipo: "imagem", titulo: "Placar novo", rotulo: "Placar", bancada: 0, src: `/vitrine/${id}` })
  v.bancadaSaiu("p1")
  assert.equal(v.vistaDaCena([]), null, "a bancada saiu: a prévia sai do ar")
  assert.equal(v.acao({ acao: "descartar", id }), null)
  assert.equal(v.arquivo(id), null)
  // a sound goes too (2026-12-15), served as audio
  const som = path.join(pasta, "hino.mp3")
  fs.writeFileSync(som, "mp3 de mentira")
  const s = v.propor({ caminho: som, titulo: "Hino da torcida" }, bancada)
  assert.equal(v.acao({ acao: "mostrar", id: s.id }), null)
  assert.equal(v.vistaDaCena([bancada]).tipo, "som")
  assert.equal(v.arquivo(s.id).tipo, "audio/mpeg")
  assert.equal(paginaLocal("http://localhost:8808/stream/podcast.html?demo"), "http://localhost:8808/stream/podcast.html?demo")
  assert.equal(paginaLocal("http://user:x@localhost/"), null)
  assert.equal(paginaLocal("file:///etc/passwd"), null)
  fs.rmSync(pasta, { recursive: true, force: true })
})

test("só as páginas do canal e deste PC falam com o servidor", () => {
  for (const ok of [undefined, "https://muanlartins.com.br", "http://localhost:8126", "http://127.0.0.1:8808", "http://localhost:3000"])
    assert.ok(origemPermitida(ok), ok)
  for (const nao of ["https://exemplo.com", "http://localhost.exemplo.com", "https://muanlartins.com.br.exemplo.com", "null", "http://192.168.0.5:8126"])
    assert.ok(!origemPermitida(nao), nao)
})

test("no Codex o hook manda o mesmo pouco, marcado como Codex", () => {
  const e = JSON.parse(
    execFileSync("python3", ["-I", "-c", `import json,sys; sys.argv=["hook.py","codex"]; sys.path.insert(0, "scripts/oficina"); import hook; print(json.dumps(hook.reduzir(json.load(sys.stdin))))`], {
      input: JSON.stringify({ session_id: "t1", hook_event_name: "PreToolUse", tool_name: "apply_patch", tool_input: { input: "*** Update File: /segredo/x.py" }, cwd: "/segredo" }),
    }).toString(),
  )
  assert.deepEqual(Object.keys(e).sort(), ["cerebro", "estacao", "evento", "nome", "pid", "sessao", "t"])
  assert.equal(e.cerebro, "codex")
  assert.equal(e.estacao, "bancada")
  assert.ok(!JSON.stringify(e).includes("segredo"))
})

test("o recado ao Codex roda com o acesso que a sessão já usa, nunca mais", () => {
  assert.deepEqual(acessoDoCodex({ sandbox_policy: { type: "danger-full-access" }, approval_policy: "never" }), ["--dangerously-bypass-approvals-and-sandbox"])
  assert.deepEqual(acessoDoCodex({ sandbox_policy: { type: "workspace-write", network_access: false }, approval_policy: { granular: {} } }), ["-c", 'sandbox_mode="workspace-write"', "-c", 'approval_policy="never"'])
  assert.deepEqual(acessoDoCodex({ sandbox_policy: { type: "danger-full-access" }, approval_policy: "on-request" }).slice(0, 2), ["-c", 'sandbox_mode="danger-full-access"'])
  assert.deepEqual(acessoDoCodex(null).slice(0, 2), ["-c", 'sandbox_mode="workspace-write"'])
})

test("um anexo guarda o nome do arquivo sem caminho", () => {
  assert.equal(nomeDoAnexo("../../etc/passwd"), "-..-etc-passwd")
  assert.equal(nomeDoAnexo("referência 1.png"), "referência 1.png")
  assert.equal(nomeDoAnexo(""), "colado.bin")
  assert.ok(!nomeDoAnexo("a/b\\c:d").includes("/"))
})

test("a conversa do Codex é lida pelo começo e pelo fim, por maior que seja", () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "rollout-")), "r.jsonl")
  const meio = `${JSON.stringify({ type: "response_item", payload: { texto: "x".repeat(4000) } })}\n`.repeat(2000)
  fs.writeFileSync(
    f,
    `${JSON.stringify({ type: "session_meta", payload: { cwd: "/tmp" } })}\n${JSON.stringify({ type: "turn_context", payload: { sandbox_policy: { type: "read-only" } } })}\n${meio}${JSON.stringify({ type: "turn_context", payload: { sandbox_policy: { type: "danger-full-access" }, approval_policy: "never" } })}\n${meio}`,
  )
  const { cwd, turno } = lerRollout(f)
  assert.equal(cwd, "/tmp")
  assert.equal(turno.sandbox_policy.type, "danger-full-access", "o último, não o primeiro")
  fs.rmSync(path.dirname(f), { recursive: true, force: true })
})

test("o anfitrião move a câmera: só a oficina, seguir uma bancada, voltar ao estúdio", () => {
  const bancadas = [
    { chave: "p1", rotulo: "Placar" },
    { chave: "p2", rotulo: "Placar do Campeonato" },
    { chave: "p3", rotulo: "Personagens 3D" },
  ]
  assert.deepEqual(planoDoRecado("oficina", bancadas), { modo: "oficina", seguir: null })
  assert.deepEqual(planoDoRecado("panorama", bancadas), { modo: "oficina", seguir: null })
  assert.deepEqual(planoDoRecado("seguir Personagens 3D", bancadas), { modo: "oficina", seguir: "p3" })
  assert.deepEqual(planoDoRecado("Seguir placar do campeonato", bancadas), { modo: "oficina", seguir: "p2" })
  assert.deepEqual(planoDoRecado("estúdio", bancadas), { modo: "estudio", seguir: null })
  assert.equal(planoDoRecado("bom dia", bancadas), null)
  // the scene gets the followed bench by its place, never its key
  const v = vistaDaCena()
  assert.deepEqual(Object.keys(v.plano).sort(), ["modo", "seguir", "semLuan"])
})

test("o tocador do painel manda na mídia da vitrine que está no ar", () => {
  assert.equal(comandarVitrine({ comando: "pausar" }, null), "nada tocando na vitrine")
  assert.equal(comandarVitrine({ comando: "pausar" }, { id: "a", tipo: "imagem" }), "nada tocando na vitrine")
  const som = { id: "s", tipo: "som" }
  assert.equal(comandarVitrine({ comando: "pausar" }, som), null)
  assert.equal(comandarVitrine({ comando: "pular", valor: -10 }, som), null)
  assert.equal(comandarVitrine({ comando: "ir", valor: 3 }, som), null)
  assert.equal(comandarVitrine({ comando: "volume", valor: 2 }, som), null)
  assert.ok(comandarVitrine({ comando: "volume", valor: "x" }, som))
  assert.ok(comandarVitrine({ comando: "apagar" }, som))
})
