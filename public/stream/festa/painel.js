// The Festa's controls, as the Sala dock's fourth tab (sala-painel.html; Luan, 2026-12-14: the party "mesmo painel de
// cinema, sala de aula, terapia"). Luan walks his character from here: a click on the pad and the keyboard steers him
// (WASD or the arrows, Shift runs, Q/E turn the camera, Z/X bring it closer or farther), or a gamepad (the left stick
// walks, the right turns the camera, A runs) while the dock is open. Everything goes through the sources' shared
// storage, as the other rooms:
//
// - `festa:controle` (written here, read by festa.html): { x, y, correr, girar, zoom, em } 20 times a second while
//   anything is held, and once at rest; a button's one-shot carries { modo: "atras"|"drone" } or { ir: <room id> }.
// - `festa:estado` (written by the scene every 2 s): { noAr, pessoas, comodo, modo, plano, fps, em }.
//
// - `festa:atividades` (written by the scene when it changes, at most every 1.5 s): { atividades: [{ id, nome, cmd,
//   banho, vagas: [{ login, pedido, painel, desde }], fila }], pessoas, online, em }. The Atividades section (Luan,
//   2026-12-15: "As interatividades de cada pessoa com cada atividade precisam ser controladas pelo painel") shows who
//   plays what and who waits, and sends { atividade: { id, acao: "colocar"|"tirar"|"desenfileirar", vaga, login } }.
//   Its `banheiro` ([{ login, tipo, dentro, fase, painel }], the one in the lavabo first, then the line) is the
//   Banheiro section's (Luan, 2026-12-18: he picks who goes), which sends { banheiro: { acao: "levar"|"tirar", login,
//   tipo: 1|2 } }.
//
// montarPainelFesta(raiz) draws it into raiz; estadoDaFesta() is the scene's latest word (the dock's status line).
// the baked house's rooms, in the order he walks them (the lavabo is no outing)
import { montarAniversarios } from "./aniversarios-painel.js"
import { ALBUM, lerAlbum, pendurar, reduzir, tirarDoVaral } from "./varal.js"
import { COMODOS_ASSADOS } from "./comodos.js"
const ORDEM = ["rua", "jardim", "hall", "sala", "cozinha", "varanda", "piscina", "jogos", "pista", "quintal", "garagem"]
const COMODOS = ORDEM.map((id) => COMODOS_ASSADOS.find((c) => c.id === id))

const ler = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k) ?? "null")
  } catch {
    return null
  }
}
export function estadoDaFesta() {
  const e = ler("festa:estado")
  return e && Date.now() - (e.em ?? 0) < 10e3 ? e : null
}

const CSS = `
.painel-festa .pad {
  display: grid;
  place-items: center;
  gap: 6px;
  min-height: 150px;
  margin: 8px 0 4px;
  padding: 14px;
  text-align: center;
  font-size: 14px;
  line-height: 1.5;
  color: var(--paper);
  background: rgb(0 47 167 / 0.35);
  border: 2px dashed rgb(133 167 255 / 0.45);
  cursor: pointer;
  outline: none;
}
.painel-festa .pad:focus {
  border: 2px solid var(--amarelo);
  background: rgb(0 47 167 / 0.6);
}
.painel-festa .pad b {
  font-size: 16px;
}
.painel-festa .pad kbd {
  font: inherit;
  font-weight: 600;
  padding: 0 5px;
  border: 1px solid rgb(133 167 255 / 0.5);
}
.painel-festa .comodos {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.painel-festa .comodos button {
  flex: 1 1 30%;
}
.painel-festa .parabens,
.painel-festa .parabens > div:not([hidden]) {
  display: grid;
  gap: 6px;
}
.painel-festa .parabens .agora {
  margin: 0;
  color: var(--amarelo);
}
.painel-festa .comodos button.aqui {
  border-color: var(--amarelo);
}
.painel-festa .seguir {
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 6px;
}
.painel-festa .atividades {
  display: grid;
  gap: 8px;
}
.painel-festa .atividade {
  padding: 8px 10px;
  background: rgb(0 47 167 / 0.22);
  border: 1px solid rgb(133 167 255 / 0.3);
}
.painel-festa .atividade header {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 4px;
}
.painel-festa .atividade header b {
  font-size: 15px;
}
.painel-festa .atividade code {
  font: inherit;
  font-size: 12px;
  color: var(--amarelo);
}
.painel-festa .vaga {
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  font-size: 14px;
}
.painel-festa .vaga .quem {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.painel-festa .vaga .quem.vazio {
  color: rgb(244 245 247 / 0.5);
}
.painel-festa .vaga .online {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 6px;
  border-radius: 50%;
  background: var(--loss);
  box-shadow: 0 0 0 2px var(--paper);
}
.painel-festa .vaga .selo {
  margin-left: 6px;
  font-size: 12px;
  color: var(--klein-claro);
}
.painel-festa .vaga button {
  padding: 3px 8px;
  font-size: 13px;
}
.painel-festa .vaga input {
  width: 100%;
  padding: 3px 8px;
}
.painel-festa .fila {
  margin-top: 4px;
  font-size: 13px;
  color: rgb(244 245 247 / 0.7);
}
.painel-festa .fila button {
  margin-left: 4px;
  padding: 0 6px;
  font-size: 12px;
}
.painel-festa .banheiro {
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 6px;
}
.painel-festa .no-banheiro {
  display: grid;
  gap: 4px;
  margin-top: 6px;
}
.painel-festa .no-banheiro .vaga span.n {
  font-weight: 700;
  color: var(--amarelo);
}
.painel-festa #festa-varal [data-lista] {
  display: grid;
  gap: 4px;
}
.painel-festa #festa-varal .foto {
  display: grid;
  grid-template-columns: 64px 1fr auto;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.painel-festa #festa-varal .foto img {
  display: block;
  width: 64px;
}
.painel-festa #festa-varal .arquivo {
  display: grid;
  gap: 4px;
  margin-top: 8px;
  font-size: 13px;
}
.painel-festa .vazia {
  padding: 10px;
  border: 1px dashed rgb(133 167 255 / 0.45);
  font-size: 13px;
  color: rgb(244 245 247 / 0.7);
}
`

export function montarPainelFesta(raiz) {
  if (!document.getElementById("css-festa")) {
    const st = document.createElement("style")
    st.id = "css-festa"
    st.textContent = CSS
    document.head.append(st)
  }
  raiz.classList.add("painel-festa")
  raiz.innerHTML = `
    <h2>Aniversários da torcida <small>o chat anota com !aniversario 12/03</small></h2>
    <div id="festa-aniversarios"></div>
    <h2>Festa de aniversário <small>arruma a mesa na pista, junta todo mundo e canta</small></h2>
    <div class="parabens" id="festa-aniversario">
      <div data-quando="nada">
        <input id="festa-aniv-nome" type="text" maxlength="32" list="festa-pessoas" placeholder="Nick de quem faz aniversário" aria-label="Nick de quem faz aniversário" />
        <input id="festa-aniv-motivo" type="text" maxlength="60" placeholder="No painel, embaixo do nome (vazio: Feliz aniversário!)" aria-label="Texto embaixo do nome" />
        <select id="festa-aniv-minutos" aria-label="Quando cantar">
          <option value="0">Cantar quando eu mandar</option>
          <option value="1">Cantar em 1 minuto</option>
          <option value="3">Cantar em 3 minutos</option>
          <option value="5">Cantar em 5 minutos</option>
        </select>
        <button type="button" class="primario" data-aniv="arrumar">Arrumar a festa</button>
      </div>
      <div data-quando="algo" hidden>
        <p class="agora" id="festa-aniv-agora"></p>
        <div class="grupo">
          <button type="button" class="primario" data-aniv="cantar">Cantar parabéns</button>
          <button type="button" data-aniv="proxima">Pular pra próxima parte</button>
        </div>
        <div class="grupo" id="festa-aniv-abrindo" hidden>
          <button type="button" data-aniv="presente">Próximo presente</button>
        </div>
        <div class="grupo" id="festa-aniv-denovo" hidden>
          <button type="button" data-refazer="presentes">Abrir presentes</button>
          <button type="button" data-refazer="foto">Outra foto</button>
          <button type="button" data-refazer="brinde">Brinde</button>
        </div>
        <div class="seguir">
          <input id="festa-aniv-fatia" type="text" list="festa-pessoas" placeholder="Primeiro pedaço pra quem" aria-label="Nick de quem ganha o primeiro pedaço" />
          <button type="button" data-aniv="fatia">Escolher</button>
          <span></span>
        </div>
        <button type="button" data-aniv="encerrar">Desmontar e encerrar</button>
      </div>
      <a id="festa-aniv-foto" hidden>Baixar a foto</a>
    </div>
    <h2>Varal de fotos <small>os aniversários ficam pendurados do lado da pista</small></h2>
    <div class="parabens" id="festa-varal">
      <div data-lista></div>
      <label class="arquivo">Pendurar uma foto do PC<input type="file" accept="image/*" /></label>
    </div>
    <h2>Andar pela festa <small>clica no quadro e usa o teclado</small></h2>
    <div class="pad cortado" tabindex="0" id="festa-pad" role="application" aria-label="Controle do personagem">
      <b id="festa-pad-titulo">Clica aqui pra controlar</b>
      <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> anda · <kbd>Shift</kbd> corre · <kbd>Q</kbd><kbd>E</kbd> gira a câmera · <kbd>Z</kbd><kbd>X</kbd> zoom</span>
      <span id="festa-controle-gamepad" class="mudo">Controle (gamepad): conecta e mexe um analógico</span>
    </div>
    <h2>Câmera</h2>
    <div class="grupo" role="group" aria-label="Câmera">
      <button type="button" data-modo="atras">Atrás de mim</button>
      <button type="button" data-modo="drone">Drone (passeio)</button>
    </div>
    <h2>Seguir alguém <small>o drone fica nessa pessoa até você parar</small></h2>
    <div class="seguir">
      <input id="festa-seguir" type="text" list="festa-pessoas" placeholder="nick de quem seguir" aria-label="Nick de quem o drone segue" />
      <button type="button" id="festa-seguir-ir" class="primario">Seguir</button>
      <button type="button" id="festa-seguir-parar">Parar</button>
    </div>
    <h2>Ir para <small>ele anda até lá sozinho</small></h2>
    <div class="comodos" id="festa-comodos">
      ${COMODOS.map((c) => `<button type="button" data-ir="${c.id}">${c.nome}</button>`).join("")}
    </div>
    <p class="mudo">Sem mexer por 12 s, o drone assume e passeia pela festa; qualquer toque volta a câmera pra trás de você.</p>
    <h2>Atividades <small>quem joga o quê; o chat entra na fila com o comando</small></h2>
    <datalist id="festa-pessoas"></datalist>
    <div class="atividades" id="festa-atividades"><p class="vazia">As atividades começam quando a festa enche (ou 30 s depois de abrir a cena).</p></div>
    <h2>Banheiro <small>leva alguém ao lavabo; o chat vai com !banheiro, !xixi ou !cocô</small></h2>
    <div class="banheiro">
      <input id="festa-banheiro-login" type="text" list="festa-pessoas" placeholder="nick de quem vai" aria-label="Nick de quem vai ao banheiro" />
      <button type="button" data-banheiro="1" class="primario">Nº 1</button>
      <button type="button" data-banheiro="2" class="primario">Nº 2</button>
    </div>
    <div class="no-banheiro" id="festa-banheiro"><p class="vazia">Ninguém no banheiro.</p></div>
    <h2>Pizza de teste <small>como chega num Pix (sem Pix de verdade)</small></h2>
    <div class="grupo" role="group" aria-label="Pizza de teste">
      <button type="button" data-pizza="300">R$ 3 · 1 caixa</button>
      <button type="button" data-pizza="2000">R$ 20 · 5 caixas</button>
      <button type="button" data-pizza="5000">R$ 50 · van</button>
    </div>
  `
  const pad = raiz.querySelector("#festa-pad")
  const teclas = new Set()
  let seq = 0
  const enviar = (extra = {}) => localStorage.setItem("festa:controle", JSON.stringify({ ...estadoAgora(), ...extra, em: Date.now(), seq: ++seq }))
  const gp = { x: 0, y: 0, girar: 0, correr: false }
  function estadoAgora() {
    let x = gp.x, y = gp.y, girar = gp.girar, zoom = 0
    if (teclas.has("KeyW") || teclas.has("ArrowUp")) y += 1
    if (teclas.has("KeyS") || teclas.has("ArrowDown")) y -= 1
    if (teclas.has("KeyA") || teclas.has("ArrowLeft")) x -= 1
    if (teclas.has("KeyD") || teclas.has("ArrowRight")) x += 1
    if (teclas.has("KeyQ")) girar -= 1
    if (teclas.has("KeyE")) girar += 1
    if (teclas.has("KeyZ")) zoom -= 1
    if (teclas.has("KeyX")) zoom += 1
    const correr = gp.correr || teclas.has("ShiftLeft") || teclas.has("ShiftRight")
    return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)), girar, zoom, correr }
  }
  const algo = () => {
    const e = estadoAgora()
    return e.x || e.y || e.girar || e.zoom
  }
  let parado = true
  setInterval(() => {
    if (algo()) {
      enviar()
      parado = false
    } else if (!parado) {
      enviar()
      parado = true
    }
  }, 50)
  const TECLAS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyQ", "KeyE", "KeyZ", "KeyX", "ShiftLeft", "ShiftRight"])
  pad.addEventListener("keydown", (e) => {
    if (!TECLAS.has(e.code)) return
    e.preventDefault()
    teclas.add(e.code)
  })
  pad.addEventListener("keyup", (e) => teclas.delete(e.code))
  pad.addEventListener("blur", () => teclas.clear())
  pad.addEventListener("focus", () => (raiz.querySelector("#festa-pad-titulo").textContent = "Controlando: anda com o teclado"))
  pad.addEventListener("blur", () => (raiz.querySelector("#festa-pad-titulo").textContent = "Clica aqui pra controlar"))
  pad.addEventListener("click", () => pad.focus())

  // a gamepad, read while the dock is open
  function lerGamepad() {
    requestAnimationFrame(lerGamepad)
    const g = [...(navigator.getGamepads?.() ?? [])].find(Boolean)
    if (!g) return
    const z = (v) => (Math.abs(v) < 0.18 ? 0 : v)
    gp.x = z(g.axes[0])
    gp.y = -z(g.axes[1])
    gp.girar = z(g.axes[2])
    gp.correr = !!(g.buttons[0]?.pressed || g.buttons[10]?.pressed)
    raiz.querySelector("#festa-controle-gamepad").textContent = `Controle conectado: ${g.id.split("(")[0].trim()}`
  }
  requestAnimationFrame(lerGamepad)

  // "Drone (passeio)" also lets go of whoever it was following
  for (const b of raiz.querySelectorAll("[data-modo]")) b.addEventListener("click", () => enviar(b.dataset.modo === "drone" ? { modo: "drone", seguir: null } : { modo: b.dataset.modo }))
  const campoSeguir = raiz.querySelector("#festa-seguir")
  const seguir = () => campoSeguir.value.trim() && enviar({ seguir: campoSeguir.value.trim() })
  raiz.querySelector("#festa-seguir-ir").addEventListener("click", seguir)
  campoSeguir.addEventListener("keydown", (ev) => ev.key === "Enter" && seguir())
  raiz.querySelector("#festa-seguir-parar").addEventListener("click", () => enviar({ seguir: null }))
  for (const b of raiz.querySelectorAll("[data-ir]")) b.addEventListener("click", () => enviar({ ir: b.dataset.ir }))
  for (const b of raiz.querySelectorAll("[data-pizza]")) b.addEventListener("click", () => enviar({ pizza: Number(b.dataset.pizza), nome: "teste" }))

  // ---------- the birthday ----------
  const aniv = raiz.querySelector("#festa-aniversario")
  const campo = (id) => aniv.querySelector(`#festa-aniv-${id}`)
  const FASES = {
    carregando: "Trazendo a decoração", montando: "Arrumando a festa", esperando: "Tudo pronto, esperando o parabéns", apagando: "Apagando as luzes", cantando: "Cantando no escuro",
    gritos: "É pique, é hora", pedido: "Fazendo o pedido", festa: "Nossa música, todo mundo dançando", foto: "Foto com todo mundo", bolo: "Servindo o bolo", presentes: "Abrindo os presentes", brinde: "Brinde", solta: "Festa solta (a mesa continua lá)",
  }
  aniv.addEventListener("click", (ev) => {
    const fase = ev.target.closest("[data-refazer]")?.dataset.refazer
    if (fase) return enviar({ aniversario: { acao: "refazer", fase } })
    const acao = ev.target.closest("[data-aniv]")?.dataset.aniv
    if (!acao) return
    if (acao === "arrumar") {
      const nome = campo("nome").value.trim()
      if (!nome) return campo("nome").focus()
      return enviar({ aniversario: { acao, nome, motivo: campo("motivo").value.trim(), minutos: Number(campo("minutos").value) } })
    }
    if (acao === "fatia") {
      const para = campo("fatia").value.trim()
      if (!para) return campo("fatia").focus()
      return enviar({ aniversario: { acao, para } })
    }
    enviar({ aniversario: { acao } })
  })
  montarAniversarios(raiz.querySelector("#festa-aniversarios"), {
    escolher(login) {
      if (campo("nome").closest("[hidden]")) return
      campo("nome").value = login
      campo("nome").scrollIntoView({ block: "center" })
      aniv.querySelector('[data-aniv="arrumar"]').focus({ preventScroll: true })
    },
    hoje: (logins) => dispatchEvent(new CustomEvent("festa-aniversarios-hoje", { detail: logins })),
  })
  let fotoDe = 0
  function mostrarAniversario() {
    const e = estadoDaFesta()?.aniversario ?? null
    aniv.querySelector('[data-quando="nada"]').hidden = !!e
    aniv.querySelector('[data-quando="algo"]').hidden = !e
    if (e) {
      const falta = e.contagem ? Math.max(0, Math.ceil((e.contagem - Date.now()) / 1000)) : null
      const partes = [`${e.nome}: ${FASES[e.fase] ?? e.fase}`, `${e.reunidos} em volta da mesa`, `${e.presentes} ${e.presentes === 1 ? "presente" : "presentes"}`]
      if (e.abrindo) partes.push(`presente ${e.abrindo.i} de ${e.abrindo.de}`)
      if (e.depois) partes.push("chamando todo mundo de volta")
      campo("abrindo").hidden = e.fase !== "presentes"
      campo("denovo").hidden = e.fase !== "solta"
      for (const b of campo("denovo").children) b.disabled = !!e.depois || (b.dataset.refazer === "presentes" && !e.fechados)
      campo("denovo").firstElementChild.textContent = e.fechados ? `Abrir presentes (${e.fechados})` : "Abrir presentes"
      if (falta != null) partes.push(`canta em ${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, "0")}`)
      if (e.primeiro) partes.push(`primeiro pedaço: ${e.primeiro}`)
      campo("agora").textContent = partes.join(" · ")
      const cantar = aniv.querySelector('[data-aniv="cantar"]')
      cantar.disabled = !["montando", "esperando", "solta"].includes(e.fase)
      cantar.textContent = e.fase === "solta" ? "Cantar de novo" : "Cantar parabéns"
      aniv.querySelector('[data-aniv="proxima"]').disabled = e.fase === "solta" || e.fase === "carregando"
    }
    const foto = ler("festa:foto")
    if (foto && foto.em !== fotoDe) {
      fotoDe = foto.em
      const link = campo("foto")
      link.href = foto.dados
      link.download = `aniversario-${String(foto.nome).replace(/[^\w-]+/g, "-")}.jpg`
      link.hidden = false
      link.textContent = `Baixar a foto do aniversário (${foto.nome})`
    }
  }
  // ---------- the string of photographs (varal.js) ----------
  const varal = raiz.querySelector("#festa-varal")
  let tirando = null
  function mostrarVaral() {
    const l = lerAlbum()
    varal.querySelector("[data-lista]").replaceChildren(
      ...(l.length
        ? l.map((f) => {
            const linha = document.createElement("div"), im = new Image(), nome = document.createElement("span"), b = document.createElement("button")
            linha.className = "foto"
            im.src = f.dados
            im.alt = ""
            nome.textContent = `${f.nome} · ${new Date(f.em).toLocaleDateString("pt-BR")}`
            b.type = "button"
            b.textContent = tirando === f.em ? "Tirar?" : "✕"
            b.setAttribute("aria-label", `Tirar a foto de ${f.nome} do varal`)
            b.onclick = () => {
              if (tirando === f.em) tirarDoVaral(f.em), (tirando = null)
              else tirando = f.em
              mostrarVaral()
            }
            linha.append(im, nome, b)
            return linha
          })
        : [Object.assign(document.createElement("p"), { className: "vazia", textContent: "Nenhuma foto ainda. A próxima festa pendura a primeira." })]),
    )
  }
  varal.querySelector("input").addEventListener("change", async (ev) => {
    const arq = ev.target.files[0]
    ev.target.value = ""
    if (!arq) return
    const im = new Image()
    im.src = URL.createObjectURL(arq)
    try {
      await im.decode()
      // the dock's own download says whose it is: aniversario-<nome>.jpg
      pendurar({ nome: arq.name.match(/^aniversario-([\w-]+?)(?: ?\(\d+\))?\.\w+$/)?.[1] ?? arq.name.replace(/\.\w+$/, ""), em: arq.lastModified || Date.now(), dados: reduzir(im) })
    } catch {}
    URL.revokeObjectURL(im.src)
    mostrarVaral()
  })
  mostrarVaral()
  addEventListener("storage", (ev) => ev.key === ALBUM && mostrarVaral())
  setInterval(mostrarAniversario, 1000)
  addEventListener("storage", (ev) => (ev.key === "festa:estado" || ev.key === "festa:foto") && mostrarAniversario())

  // ---------- the lavabo ----------
  const campoBanheiro = raiz.querySelector("#festa-banheiro-login")
  for (const b of raiz.querySelectorAll("[data-banheiro]"))
    b.addEventListener("click", () => {
      const login = campoBanheiro.value.trim()
      if (!login) return campoBanheiro.focus()
      enviar({ banheiro: { acao: "levar", login, tipo: Number(b.dataset.banheiro) } })
      campoBanheiro.value = ""
    })
  campoBanheiro.addEventListener("keydown", (ev) => ev.key === "Enter" && raiz.querySelector('[data-banheiro="1"]').click())
  const noBanheiro = raiz.querySelector("#festa-banheiro")
  let ultimoBanheiro = ""
  function mostrarBanheiro() {
    const a = ler("festa:atividades")
    const lista = a?.banheiro ?? []
    const json = JSON.stringify(lista)
    if (json === ultimoBanheiro) return
    ultimoBanheiro = json
    const FASE = { andando: "indo", fila: "na fila", virando: "entrando", sentando: "sentando", sentado: "no vaso", levantando: "descarga", lavando: "lavando as mãos" }
    noBanheiro.innerHTML = lista.length
      ? lista
          .map(
            (e, i) => `<div class="vaga"><span class="quem"><span class="n">Nº ${e.tipo}</span> ${esc(e.login)}<span class="selo">${e.dentro ? FASE[e.fase] ?? "" : `${i}º na fila`}${e.painel ? " · posto pelo painel" : ""}</span></span><span></span><button type="button" data-tirar-banheiro="${esc(e.login)}">Tirar</button></div>`,
          )
          .join("")
      : `<p class="vazia">Ninguém no banheiro.</p>`
  }
  noBanheiro.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-tirar-banheiro]")
    if (b) enviar({ banheiro: { acao: "tirar", login: b.dataset.tirarBanheiro } })
  })
  addEventListener("storage", (ev) => ev.key === "festa:atividades" && mostrarBanheiro())
  setInterval(mostrarBanheiro, 2000)

  // ---------- the activities ----------
  const lista = raiz.querySelector("#festa-atividades")
  let editando = null // "id|vaga" whose login box is open
  let ultimo = ""
  function mostrarAtividades(forcar = false) {
    const a = ler("festa:atividades")
    if (!a) return
    const json = JSON.stringify([a.atividades, a.online, editando])
    if (json === ultimo && !forcar) return
    // never under the hand that types
    if (lista.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return
    ultimo = json
    raiz.querySelector("#festa-pessoas").innerHTML = (a.pessoas ?? []).map((l) => `<option value="${esc(l)}"></option>`).join("")
    const online = new Set(a.online ?? [])
    if (!a.atividades?.length) {
      lista.innerHTML = `<p class="vazia">As atividades começam quando a festa enche (ou 30 s depois de abrir a cena).</p>`
      return
    }
    lista.innerHTML = a.atividades
      .map(
        (g) => `
      <section class="atividade" data-id="${esc(g.id)}">
        <header><b>${esc(g.nome)}</b><code>${esc(g.cmd)}</code>${g.banho ? `<span class="mudo">de roupa de banho</span>` : ""}</header>
        ${g.vagas
          .map((v, i) => {
            const chave = `${g.id}|${i}`
            const quem = editando === chave
              ? `<input type="text" list="festa-pessoas" data-login="${i}" placeholder="login de quem entra" aria-label="Quem entra em ${esc(g.nome)}" />`
              : v.login
                ? `<span class="quem">${online.has(v.login) ? `<span class="online" title="no chat agora"></span>` : ""}${esc(v.login)}<span class="selo">${v.painel ? "posto pelo painel" : v.pedido ? "pediu no chat" : ""}</span></span>`
                : `<span class="quem vazio">convidado (sem login)</span>`
            const botoes = editando === chave
              ? `<button type="button" data-por="${i}" class="primario">Pôr</button><button type="button" data-cancelar>Cancelar</button>`
              : `<button type="button" data-trocar="${i}">Trocar</button><button type="button" data-tirar="${i}">Tirar</button>`
            return `<div class="vaga">${quem}${botoes}</div>`
          })
          .join("")}
        ${g.fila.length ? `<p class="fila">Fila: ${g.fila.map((l) => `${esc(l)}<button type="button" data-desenfileirar="${esc(l)}" aria-label="Tirar ${esc(l)} da fila">×</button>`).join(" ")}</p>` : ""}
      </section>`,
      )
      .join("")
    lista.querySelector("input")?.focus()
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
  const atividade = (el) => el.closest(".atividade")?.dataset.id
  lista.addEventListener("click", (ev) => {
    const b = ev.target.closest("button")
    if (!b) return
    const id = atividade(b)
    if (b.dataset.trocar != null) editando = `${id}|${b.dataset.trocar}`
    else if (b.dataset.cancelar != null) editando = null
    else if (b.dataset.tirar != null) enviar({ atividade: { id, acao: "tirar", vaga: Number(b.dataset.tirar) } })
    else if (b.dataset.desenfileirar != null) enviar({ atividade: { id, acao: "desenfileirar", login: b.dataset.desenfileirar } })
    else if (b.dataset.por != null) {
      const login = b.closest(".vaga").querySelector("input")?.value.trim()
      if (!login) return b.closest(".vaga").querySelector("input")?.focus()
      enviar({ atividade: { id, acao: "colocar", vaga: Number(b.dataset.por), login } })
      editando = null
    }
    document.activeElement?.blur?.()
    mostrarAtividades(true)
  })
  lista.addEventListener("keydown", (ev) => {
    if (ev.target.tagName !== "INPUT") return
    if (ev.key === "Enter") ev.target.closest(".vaga").querySelector("[data-por]").click()
    else if (ev.key === "Escape") {
      editando = null
      ev.target.blur()
      mostrarAtividades(true)
    }
  })
  addEventListener("storage", (ev) => ev.key === "festa:atividades" && mostrarAtividades())
  setInterval(mostrarAtividades, 3000)
  mostrarAtividades()
  mostrarBanheiro()
  mostrarAniversario()

  function mostrar() {
    const e = estadoDaFesta()
    for (const b of raiz.querySelectorAll("[data-modo]")) b.setAttribute("aria-pressed", String(e?.modo === b.dataset.modo))
    for (const b of raiz.querySelectorAll("[data-ir]")) b.classList.toggle("aqui", e?.comodo === b.dataset.ir)
  }
  addEventListener("storage", (ev) => ev.key === "festa:estado" && mostrar())
  setInterval(mostrar, 2000)
  mostrar()
}
