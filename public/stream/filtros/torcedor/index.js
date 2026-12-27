// The camera drives a whole fan. Only the character and its background go out to OBS.
// ?modo=torcedor&quem=<login or p:id>&inteiro=1&natal=0 · ?perfil= overrides the profile proxy.
import * as THREE from "three"
import { exibido } from "../../torcedor3d/elenco.js"
import { idDoPersonagem, refDoPersonagem } from "../../torcedor3d/famosos.js"
import { carregarKit } from "../../torcedor3d/kit.js"
import { carregar, chapeuDeNatal, criarDesenho, montar } from "../../torcedor3d/personagem.js"
import { codigoDe, normalizar, receitaDoCodigo, slotsDaMascara } from "../../torcedor3d/receita.js"
import { natal as dezembro } from "../../torcedor3d/vestir.js"
import { criarAtor, lerFace } from "./ator.js"

export const filtros = [
  {
    id: "torcedor",
    nome: "Torcedor",
    jogo: "Efeitos",
    desenho: "torcedor",
    torcedor: true,
    opcoes: [
      ["torcedorInteiro", "Corpo inteiro"],
      ["torcedorJogo", "Reagir à partida", true],
      ["torcedorSemMascara", "Tirar máscara"],
    ],
    acoes: [
      ["aceno", "A", "Acenar"],
      ["palmas", "P", "Bater palmas"],
      ["danca", "D", "Dançar"],
      ["comemora", "C", "Comemorar gol"],
    ],
  },
]

// Until the first pick, use the preview character without selecting a viewer.
const INICIAL = codigoDe({
  pele: "#f4bc93",
  corpo: { altura: 1, forte: 0.15, compacto: 1.15 },
  rosto: { olhos: "grande", iris: "grande", nariz: "ponto", sobrancelha: "reta", corOlhos: "#146276", corSobrancelha: "#30233c" },
  pecas: {
    cabelo: { id: "cabelo-medio", cores: ["#30233c", "#18132e"] },
    cima: { id: "jaqueta-ampla", cores: ["#f3ab35", "#d35823", "#fff0cc"] },
    baixo: { id: "calca", cores: ["#25204b", "#352e60"] },
    pes: { id: "tenis", cores: ["#f4f5f7", "#f3992c"] },
    orelhas: { id: "fone-microfone", cores: ["#f4f5f7", "#181838"] },
  },
})

const DURACAO = { aceno: 1.65, palmas: 1.6, danca: 2.87, comemora: 2.15, triste: 2 }
const limpar = (valor) => {
  const t = String(valor || "").trim()
  if (idDoPersonagem(t)) return t
  return t
    .replace(/^@/, "")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 25)
}

// Keep the hands free for the claps. Take off a mask with its own details only
// on request. Neither change touches the saved recipe.
export function paraCamera(ref, catalogo, semMascara) {
  const receita = receitaDoCodigo(ref)
  if (!receita) return ref
  const r = normalizar(receita, catalogo)
  if (semMascara) {
    for (const slot of Object.keys(r.pecas)) {
      for (const parte of slotsDaMascara(r.pecas, catalogo, slot)) delete r.pecas[parte]
    }
  }
  delete r.pecas.mao
  delete r.pecas.mao2
  return codigoDe(r)
}

export function criar(m) {
  const api = m.q.get("perfil") || "/perfil"
  const natal = m.q.has("natal") ? m.q.get("natal") !== "0" : dezembro()
  let alvo = limpar(m.q.get("quem"))
  let inteiro = m.q.get("inteiro") === "1",
    reacoes = true,
    semMascara = false
  let ligado = false,
    atual = null,
    pedido = null,
    tentarEm = 0,
    erro = ""
  let pendente = null,
    ultimoFim = null,
    desenho = null
  const perfis = new Map()
  const estado = { alvo: null, acao: "parado", aberto: 0, rastreando: false }

  const fundo = m.quad(
    new THREE.ShaderMaterial({
      uniforms: { sombra: { value: 0 } },
      vertexShader: m.VERT,
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float sombra;
      void main() {
        vec2 p = vUv - vec2(.5, .44);
        float luz = max(0., 1. - length(p * vec2(1.9,1.45)));
        vec3 cor = vec3(0.,47.,167.) + luz * vec3(60.,56.,40.);
        vec2 g = vec2(vUv.x * 1280., vUv.y * 720.);
        vec2 grade = abs(fract(vec2(g.x+g.y,g.x-g.y)/46.)-.5);
        cor += vec3(13.,13.,9.) * (1.-smoothstep(.0,.025,min(grade.x,grade.y)));
        float piso = max(0., 1.-length((vUv-vec2(.5,.06))*vec2(7.,34.)));
        gl_FragColor = vec4(cor/255. * (1.-.58*sombra*piso),1.);
      }`,
    }),
  )

  async function referencia(login, catalogo, signal) {
    if (!login) return INICIAL
    if (idDoPersonagem(login)) {
      const ref = refDoPersonagem(login, catalogo)
      if (!ref) throw new Error("personagem fora do kit")
      return ref
    }
    if (!perfis.has(login)) {
      const r = await fetch(`${api}/torcedores?logins=${encodeURIComponent(login)}`, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
      })
      if (!r.ok) throw new Error(`perfil ${r.status}`)
      perfis.set(login, (await r.json())[login] ?? null)
    }
    return exibido(perfis.get(login), login)
  }

  // Keep the previous actor during a swap. Each request has its own identity,
  // even when the dock cycles A → B → A while the first request is in flight.
  async function trocar(login, tirar) {
    const vez = (pedido = new AbortController())
    erro = ""
    try {
      const { catalogo } = await carregarKit()
      if (pedido !== vez) return
      let ref
      try {
        ref = await referencia(login, catalogo, vez.signal)
      } catch (e) {
        if (pedido !== vez) return
        if (idDoPersonagem(login)) throw e
        erro = e.message
        m.fail("torcedor", erro)
        ref = exibido(null, login)
      }
      if (pedido !== vez) return
      const [dados, chapeu] = await Promise.all([
        carregar(paraCamera(ref, catalogo, tirar)),
        natal ? chapeuDeNatal("gorro") : null,
      ])
      if (pedido !== vez) return
      if (!dados) throw new Error("personagem não carregou")
      const ator = criarAtor(montar(dados, { chapeu }), inteiro)
      atual?.descartar()
      atual = { ...ator, login, tirar }
      estado.alvo = login || null
      estado.acao = "parado"
    } catch (e) {
      if (pedido !== vez) return
      erro = e.message
      m.fail("torcedor", erro)
    } finally {
      if (pedido === vez) {
        pedido = null
        tentarEm = erro ? performance.now() + 15000 : 0
      }
    }
  }

  function cancelar() {
    pedido?.abort()
    pedido = pendente = null
    tentarEm = 0
    erro = ""
  }

  function acao(nome) {
    if (!ligado || !Object.hasOwn(DURACAO, nome)) return
    const ampla = nome === "comemora" || nome === "danca"
    pendente = { nome, ampla, espera: ampla && !inteiro ? 0.38 : 0 }
  }
  addEventListener("muanlartins-torcida", ({ detail }) => {
    if (reacoes && detail?.tipo === "gol") acao(detail.nosso ? "comemora" : "triste")
  })
  // The dock repeats its last result every five seconds.
  addEventListener("muanlartins-estatisticas", ({ detail }) => {
    let d = detail
    if (typeof d?.dados === "string") {
      try {
        d = JSON.parse(d.dados)
      } catch {
        return
      }
    }
    if (d?.jogo !== "rocket-league" || !d.fim?.em || ultimoFim === d.fim.em) return
    ultimoFim = d.fim.em
    if (reacoes && d.fim.result === "win" && Date.now() - ultimoFim < 5000) acao("danca")
  })

  return {
    gorro: false,
    substituiCamera: true,
    quer: () => ({ rosto: true, expressoes: true }),
    ligar() {
      ligado = true
    },
    desligar() {
      ligado = false
      cancelar()
      atual?.descartar()
      atual = null
      desenho?.descartar()
      desenho = null
      estado.alvo = null
      estado.rastreando = false
      estado.acao = "parado"
    },
    opcoes(o) {
      inteiro = o.torcedorInteiro ?? inteiro
      reacoes = o.torcedorJogo ?? reacoes
      const login = typeof o.torcedor === "string" ? limpar(o.torcedor) : alvo
      const tirar = o.torcedorSemMascara ?? semMascara
      if (login !== alvo || tirar !== semMascara) {
        cancelar()
        alvo = login
        semMascara = tirar
      }
    },
    acao,
    atualizar(now, dt) {
      if (!ligado) return
      if (!pedido && now >= tentarEm && (atual?.login !== alvo || atual.tirar !== semMascara || tentarEm))
        trocar(alvo, semMascara)
      if (!atual) return
      if (pendente) pendente.espera -= dt
      if (pendente && pendente.espera <= 0) {
        atual.tocar(pendente.nome, DURACAO[pendente.nome])
        pendente = null
      }
      estado.rastreando = !!m.cabeca && now - m.rostoEm < 350
      const face = estado.rastreando ? lerFace(m.cabeca, m.expressoes) : {}
      if (estado.acao === "triste") {
        face.tristeza = 0.85
        face.sorriso = 0
      } else if (!estado.rastreando && ["comemora", "danca"].includes(estado.acao)) {
        face.sorriso = 1
        face.boca = 0.65
      }
      Object.assign(estado, atual.animar(dt, face, inteiro || !!pendente?.ampla))
    },
    desenhar(fase, R) {
      if (fase !== "substituir") return
      if (!m.recorte) {
        fundo.children[0].material.uniforms.sombra.value = THREE.MathUtils.smoothstep(estado.aberto, 0.8, 1)
        R.renderer.render(fundo, R.ortho)
      }
      if (!atual) return
      const { cena, camera } = atual
      if (R.renderer.extensions.has("EXT_color_buffer_float")) {
        desenho ??= criarDesenho(null, { sobre: R.renderer })
        desenho.desenhar(cena, camera, 1, camera.position.z)
      } else R.renderer.render(cena, camera)
    },
    hud: () =>
      `torcedor ${estado.alvo || "—"} · ${estado.acao} · rosto ${estado.rastreando ? "sim" : "não"}${pedido ? " · carregando" : ""}${erro ? " · " + erro : ""}`,
    estado: { torcedor: estado },
  }
}
