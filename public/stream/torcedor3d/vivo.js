// A character live in a 3D scene of the stream (the Consultório's couch and divan, the Aula's desks): the same model
// as the profile's stage (personagem.js's montar: the toon colours, the team's colour on a default's clothes), sitting,
// lying or with a hand up by its own clips (`sentado`, `deitado`, `mao_levantada`, made for these scenes), the head
// turned to whoever speaks, blinking, December's hat from the shared accessories (public/personagens/acessorios/, fitted
// to the head bone by folha.json's `gorro`), and an outline drawn as a shell (the stage's screen-space lines need a
// pass of their own, which the scenes' renderers don't have).
//
// criarVivo() answers at once with an empty `raiz`, which the scene places; the model comes into it when loaded.
import * as THREE from "three"
import { doisOssos } from "./bracos.js"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import { PASTA, acoesDe, listaDeAcoes, carregar, chapeuDeNatal, montar } from "./personagem.js"

// the moves made on the mannequin (scripts/criador/movimentos.json, retargeted by transferir.py): their feet stand on
// the idle's floor, so they're placed where the idle is (scripts/criador.test.mjs keeps this list equal to the file)
// (the last ones: the podium's walks, cheers and handshake, and the referee's pitch, arbitro.html, 2026-12-25)
const DE_PE = new Set(["andar", "em_pe", "dar_tchau", "bater_palmas", "levantar", "sentar", "debrucado", "mirar_taco", "pronto", "raquetada", "pegar_mesa", "pulo_sobe", "pulo_ar",
  "pulo_pousa", "emburrado", "nao", "passinho", "erguer_taca", "champanhe",
  "rasengan", "chidori", "impacto_flor", "invocar_pakkun", "respiracao_agua", "chamas_rosadas",
  "trovao_dourado", "presas_duplas", "chamar_sabre", "mensagem_holografica", "levitar_destrocos", "salto_do_mestre",
  "jajanken", "corrente_escarlate", "leque_de_cartas", "chuva", "patrono_cervo", "pena_levitando",
  "xadrez_de_bruxo", "passaro_de_papel", "braco_elastico", "tres_espadas", "nuvem_de_chuva", "perna_em_chamas",
  "batuta_dos_ventos", "mapa_pirata", "harpa_das_asas", "laminas_do_deserto", "campo_de_flores", "zoltraak",
  "machado_de_stark", "estatua_do_heroi", "espuma_do_barril", "orbe_da_raposa", "foguete_de_festa", "centelha_final",
  "correr", "conversar", "beber", "no_telefone", "nadar", "boiar", "rumo_da_bussola", "cores_piratas", "saudacao_da_lamina", "orgao_fantasma", "marola_do_joao", "aereo_do_cody",
  "resgate_na_onda", "tubo_do_big_z", "banho_de_lama", "flor_do_pantano", "coice_festeiro", "floreio_do_gato",
  "fulgor_negro", "cao_divino", "ressonancia", "vazio_roxo", "festa_do_su", "bolhas_de_sabao", "solo_de_clarinete", "plano_genial", "estrela_do_mar",
  "banana_no_alto", "solo_de_ukulele", "abraco_no_tim", "pedra_de_estimacao", "comando_do_capitao", "analise_tatica",
  "truque_do_rico", "peixe_de_presente",
  "chuva_de_migalhas", "broto_na_palma", "mix_galactico", "equilibrio_de_zen", "diagnostico_orbital",
  "escudo_digital", "chama_do_dragao", "disco_solar", "jardim_de_alfea", "pulso_sonoro", "mare_de_morphix",
  "ora_veja_so", "sem_querer_querendo", "bola_quadrada", "choro_da_chiquinha",
  "tocar_ocarina", "luz_da_sabedoria", "agente_a_postos", "ideia_de_verao", "ajuste_de_precisao", "acionar_inator",
  "andar_solene", "andar_carregando", "trote", "sim", "chamar_da_grade", "arremessar", "vibrar", "alegria", "rir",
  "musculos", "pular_de_alegria", "acenar", "acenar_alto", "reverencia", "aperto_a", "aperto_b", "trocar_peso",
  "chegar_correndo", "mostrar_cartao", "apontar_saida", "sinal_var", "reclamar", "bracos_abertos", "inconformado",
  "andar_triste", "desmaiado", "agachar_levantar", "agachar_levantar_b", "trote_carregando",
  "boxe_guarda", "boxe_guarda_2", "boxe_jab", "boxe_direto", "boxe_gancho", "boxe_upper", "boxe_corpo", "boxe_um_dois", "boxe_tres",
  "boxe_tres_2", "boxe_gancho_direto", "boxe_corpo_upper", "boxe_gancho_d", "boxe_upper_2", "boxe_direto_2", "boxe_bloqueio", "boxe_esquiva", "boxe_pendulo",
  "apanhar_cabeca", "apanhar_peito", "apanhar_forte", "nocaute", "levantar_do_chao"])
/** A scene's own standing moves (kit.js's juntarMovimentos). */
export const emPe = (nomes) => nomes.forEach((n) => DE_PE.add(n))
// and the seated ones (Quaternius's sitting idle and talk): placed by their hips, as Codex's `sentado`, on the seat
// a scene gives them (scripts/criador.test.mjs keeps DE_PE and this together equal to the file)
export const SENTADOS = new Set(["sentado_quieto", "sentado_falando", "sentado_comendo", "sentado_pegando", "sentado_jogando", "deitado"])

// The outline: the opaque meshes again, grown along their normals and drawn from the back, in the drawings' ink.
const CASCA_VERT = /* glsl */ `
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
uniform float uLargura;
varying vec2 vUv;
void main(){
  vUv = uv;
  #include <morphinstance_vertex>
  #include <beginnormal_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0);
  w.xyz += normalize(mat3(modelMatrix) * objectNormal) * uLargura;
  gl_Position = projectionMatrix * viewMatrix * w;
}`
const CASCA_FRAG = /* glsl */ `
uniform vec3 uTinta; uniform sampler2D uMapa; uniform float uAlfaCorte;
varying vec2 vUv;
void main(){
  if (texture2D(uMapa, vUv).a < uAlfaCorte) discard;
  gl_FragColor = vec4(uTinta, 1.0);
}`
const TINTA = new THREE.Color("#141a3a")
const BRANCO = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
BRANCO.needsUpdate = true

function casca(malha, largura) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uLargura: { value: largura }, uTinta: { value: TINTA }, uMapa: { value: malha.material.uniforms?.uMapa?.value ?? malha.material.map ?? BRANCO }, uAlfaCorte: { value: 0.5 } },
    vertexShader: CASCA_VERT,
    fragmentShader: CASCA_FRAG,
    side: THREE.BackSide,
  })
  // not malha.clone(): that copies userData by JSON, and the stage keeps its materials there
  const c = malha.isSkinnedMesh ? new THREE.SkinnedMesh(malha.geometry, mat) : new THREE.Mesh(malha.geometry, mat)
  if (malha.isSkinnedMesh) c.bind(malha.skeleton, malha.bindMatrix)
  c.position.copy(malha.position)
  c.quaternion.copy(malha.quaternion)
  c.scale.copy(malha.scale)
  c.morphTargetInfluences = malha.morphTargetInfluences // the same array: it follows the face
  c.morphTargetDictionary = malha.morphTargetDictionary
  c.userData.superficie = malha.userData.superficie
  c.frustumCulled = false
  c.castShadow = false
  c.renderOrder = -1
  malha.parent.add(c)
  return c
}

// The old fans' moods (boneco.js's emocao) as the characters' expressions.
const EMOCOES = { normal: "neutro", alegre: "sorriso", pisca: "piscar", triste: "triste", grito: "grito", canto: "canto", canto2: "canto2" }

const chapeus = new Map()
/** December's hat (gorro or elfo), once per page; its meshes in flat toon colours lit by the scene. */
function chapeu(nome) {
  let p = chapeus.get(nome)
  if (!p) {
    p = new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync(`${PASTA}/acessorios/${nome}.glb`)
      .then((g) => {
        g.scene.traverse((o) => {
          if (!o.isMesh) return
          const m = o.material
          // its colours as written, like the characters' (personagem.js): GLTFLoader took them as linear
          const cor = new THREE.Color().setRGB(m.color.r, m.color.g, m.color.b, THREE.SRGBColorSpace)
          if (m.map) m.map.colorSpace = THREE.SRGBColorSpace
          o.material = new THREE.MeshToonMaterial({ color: cor, map: m.map ?? null, side: m.side })
          o.castShadow = true
        })
        return g.scene
      })
      .catch(() => null)
    chapeus.set(nome, p)
  }
  return p
}
const encaixes = new Map()
const encaixe = (id) => {
  if (!encaixes.has(id)) encaixes.set(id, fetch(`${PASTA}/${id}/folha.json`).then((r) => (r.ok ? r.json() : null)).then((f) => f?.gorro ?? null).catch(() => null))
  return encaixes.get(id)
}

const Y = new THREE.Vector3(0, 1, 0)

// The bones the keyboard's cut leaves (cortar): the arms, from the upper arm out, and the hands' fingers.
const LIVRES = /(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/
/** Per vertex, 1 where the arm's bones carry most of its weight (cortar's `_livre`). */
function livres(malha) {
  const ids = malha.skeleton.bones.map((b) => LIVRES.test(b.name) && !/Shoulder/.test(b.name))
  const si = malha.geometry.attributes.skinIndex, sw = malha.geometry.attributes.skinWeight
  const out = new Float32Array(si.count)
  for (let i = 0; i < si.count; i++) {
    let w = 0
    for (let k = 0; k < 4; k++) if (ids[si.getComponent(i, k)]) w += sw.getComponent(i, k)
    out[i] = w > 0.5 ? 1 : 0
  }
  return new THREE.BufferAttribute(out, 1)
}
/**
 * A character `id` for a scene: `{ raiz, pronto, acao(nome), olhar(rad), emocao(nome), boca(k, vogal), mao(v), atualizar(t), descartar() }`.
 * - `escala`: scene units per metre of the model (the whole body is 0.96 high before it).
 * - `cor`: the shirt's colour (their team's); `chapeu`: "gorro", "elfo" or null; `contorno`: the outline in scene units.
 * - `raiz`'s origin is the hips of the clip playing (`acao`), so a scene sets it on the seat or the divan.
 */
export function criarVivo(id, { escala = 12, cor = "", chapeu: qual = null, contorno = 0.05 } = {}) {
  const raiz = new THREE.Group()
  const quadril = new THREE.Group() // moved so the clip's hips sit at raiz's origin
  raiz.add(quadril)
  let m = null
  let acaoAtual = "sentado"
  let acoes = {}, expressaoDaCena = "neutro", ultimaExpressao = null
  function expressar(nome) {
    if (m && nome !== ultimaExpressao) {
      m.expressao(nome)
      ultimaExpressao = nome
    }
  }
  let giro = 0
  let aceno = 0
  let tombo = 0 // and tipped towards its left shoulder
  let alinhada = null
  let descartado = false
  let ossos = {}
  let repouso = []
  let joelhos = [] // [bone, its rest] of the knees and feet: straight legs, as the model stands at rest
  const bracos = {} // L, R: { ossos: [upper arm, forearm, hand], repouso } for alcancar
  const alvos = { L: null, R: null } // where each hand reaches (world), or null: the clip's
  const pesos = { L: 1, R: 1 } // how much of the reach over the clip's own arm
  let poloDaCena = false // the elbow's side: down and back, for hands that come up from the hips
  let sobreAPose = null
  const polos = { L: null, R: null } // where each elbow points, or null for alcancar's own
  let esticadas = false
  let curva = 0 // the trunk bent forward over the clip (radians), shared out along the spine
  const v = new THREE.Vector3()
  const q = new THREE.Quaternion()
  // the change from one clip to the next, blended (no clip jumps to another's pose): every bone from where the last
  // frame had it, the clip's pose alone (before the head's turn and the hands' reach), over `dur` ms
  let todos = [] // every bone of the model
  let ultimo = null // { q: [Quaternion], p: [Vector3] }, the last frame's clip pose, blended
  // the clip's own pose last frame, where every frame starts: three's mixer writes a bone only when its value changed
  // since it last wrote it, so a bone the head's turn or the reach moved, or one put back at rest, stays wrong
  // through a still stretch of the clip (the corner's hands behind the back went to the A pose)
  let clipe = null
  let mistura = null // { de: that pose, quadril: Vector3, desde, dur }
  const quadrilAlinhado = new THREE.Vector3()
  const passadas = new Map()
  const chaos = new Map() // chao()'s, by clip

  function alinhar() {
    // where the hips are at the clip's start, in raiz's space: the scene places that point (a move of the mannequin's
    // own, standing, where the idle's are, so its feet stay on the floor the idle stands on)
    m.tocar(DE_PE.has(acaoAtual) && m.tem?.("parado") ? "parado" : acaoAtual, 0, 0)
    quadril.position.set(0, 0, 0)
    raiz.updateMatrixWorld(true)
    const h = ossos.quadril?.getWorldPosition(v)
    if (h) quadril.position.copy(raiz.worldToLocal(h)).multiplyScalar(-1)
    quadrilAlinhado.copy(quadril.position)
    alinhada = acaoAtual
    lembrar()
  }
  // After a clip is played out of turn (aligning, measuring a walk, the body's axis), the bones are where the mixer
  // left them, and the mixer writes a bone again only when its value changes: the pose kept for the next frame must
  // be this one, or a bone the new clip holds still (a seated clip's legs) stays forever in the old clip's pose
  function lembrar() {
    if (clipe) todos.forEach((o, i) => {
      clipe.q[i].copy(o.quaternion)
      clipe.p[i].copy(o.position)
    })
  }

  const pronto = carregar(id).then(async (dados) => {
    if (!dados || descartado) return false
    // a creator's character wears the hat on its model (kit.js), fitted to its head; a made-to-measure one, below
    const doCriador = Boolean(dados.receita)
    const chapeuDoCriador = doCriador && qual ? await chapeuDeNatal(qual) : null
    if (descartado) return false
    m = montar(dados, { cor, chapeu: chapeuDoCriador })
    m.corpo.scale.setScalar(escala)
    quadril.add(m.corpo)
    m.corpo.traverse((o) => {
      if (o.isMesh) o.castShadow = true
      // what it holds (a skateboard, a rod, a barrel) stays out of a scene where it sits or lies
      if (dados.cfg.objetosDeMao?.includes(o.name) || o.userData?.naMao) o.visible = false
      // its own hat off when the season's goes on, where the pictures put it
      if (qual && (o.userData?.superficie === "ChapeuOriginal" || o.parent?.userData?.superficie === "ChapeuOriginal")) o.visible = false
    })
    const vista = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true }
    if (contorno > 0) for (const o of m.gmeshes.filter(vista)) casca(o, contorno)
    const nome = (n) => m.corpo.getObjectByName(n)
    ossos = { quadril: nome("J_Bip_C_Hips"), pescoco: nome("J_Bip_C_Neck"), cabeca: nome("J_Bip_C_Head"), maoL: nome("J_Bip_L_Hand"), maoR: nome("J_Bip_R_Hand"), joelho: nome("J_Bip_L_LowerLeg") }
    ossos.coluna = ["J_Bip_C_Spine", "J_Bip_C_Chest", "J_Bip_C_UpperChest"].map(nome).filter(Boolean)
    // the neck's and head's rest: a clip that doesn't move them leaves them as the last frame put them, so the turn
    // over the clip starts again from here every frame (or it would add up, frame after frame)
    repouso = [ossos.pescoco, ossos.cabeca].filter(Boolean).map((o) => [o, o.quaternion.clone()])
    joelhos = ["J_Bip_L_LowerLeg", "J_Bip_R_LowerLeg", "J_Bip_L_Foot", "J_Bip_R_Foot"].map(nome).filter(Boolean).map((o) => [o, o.quaternion.clone()])
    for (const L of ["L", "R"]) {
      const b = ["UpperArm", "LowerArm", "Hand"].map((n) => nome(`J_Bip_${L}_${n}`))
      if (b.every(Boolean)) bracos[L] = { ossos: b, repouso: b.map((o) => o.quaternion.clone()) }
    }
    if (qual && !doCriador) {
      const [modelo, aqui] = await Promise.all([chapeu(qual), encaixe(id)])
      if (modelo && aqui && ossos.cabeca && !descartado) {
        const c = modelo.clone()
        c.position.fromArray(aqui.posicaoLocal)
        c.quaternion.fromArray(aqui.rotacaoLocal)
        c.scale.fromArray(aqui.escalaLocal)
        c.userData.chapeuDaEpoca = true
        ossos.cabeca.add(c)
        const malhas = []
        c.traverse((o) => o.isMesh && malhas.push(o))
        if (contorno > 0) for (const o of malhas) casca(o, contorno) // collected first: casca adds siblings
      }
    }
    acoes = acoesDe(dados.cfg, m.tem)
    expressar(expressaoDaCena)
    m.corpo.traverse((o) => o.isBone && todos.push(o))
    alinhar()
    return true
  })

  return {
    raiz,
    pronto,
    /**
     * The clip that plays: `sentado`, `mao_levantada`, `deitado`, the mannequin's `andar`, `pulo`… (a missing one
     * falls back to `parado`), blended in from the pose before over `transicao` seconds (0: at once).
     * `denovo`: also when it's the one already playing (the scene starts it over).
     */
    acao(nome, { transicao = 0.3, denovo = false } = {}) {
      if (nome === acaoAtual && !denovo) return
      if (ultimo && transicao > 0)
        mistura = { de: { q: ultimo.q.map((x) => x.clone()), p: ultimo.p.map((x) => x.clone()) }, quadril: quadril.position.clone(), desde: performance.now(), dur: transicao * 1000 }
      else mistura = null
      acaoAtual = nome
    },
    get acoes() {
      return listaDeAcoes(acoes)
    },
    /** Whether the model has clip `nome` (false before it's loaded). */
    tem(nome) {
      return Boolean(m?.tem?.(nome))
    },
    /** Clip `nome`'s length in seconds (0 before it's loaded or without it). */
    duracao(nome) {
      return m?.duracao?.(nome) ?? 0
    },
    /**
     * How fast a walk's foot on the floor slides back, in raiz's units a second (times raiz's scale for the world's):
     * the scene moves the character forward at it and nothing slides. Measured over the whole clip: at each moment
     * the lower foot is the one on the floor, and its median speed along the floor is the walk's. Once per clip; 0
     * without it. `noChao`: for a run, only while a foot is down (its flight would count as slow steps).
     */
    passada(nome = "andar", { noChao = false } = {}) {
      if (!m?.tem?.(nome)) return 0
      if (!passadas.has(nome)) {
        const pes = ["J_Bip_L_Foot", "J_Bip_R_Foot"].map((n) => m.corpo.getObjectByName(n))
        const dur = m.duracao?.(nome) || 1
        const N = 48
        const onde = (t) => {
          m.tocar(nome, t, 0)
          raiz.updateMatrixWorld(true)
          return pes.map((p) => raiz.worldToLocal(p.getWorldPosition(new THREE.Vector3())))
        }
        const amostras = Array.from({ length: N + 1 }, (_, i) => onde((dur * i) / N))
        const vel = []
        for (let i = 0; i < N; i++) {
          const a = amostras[i], b = amostras[i + 1]
          const k = a[0].y + b[0].y < a[1].y + b[1].y ? 0 : 1
          vel.push({ v: Math.hypot(b[k].x - a[k].x, b[k].z - a[k].z) / (dur / N), h: a[k].y + b[k].y })
        }
        // in the air (a run) nothing pushes: only the lower half of the lower foot counts there
        const alturas = vel.map((x) => x.h).sort((x, y) => x - y)
        const voa = alturas[N - 1] - alturas[0] > 0.12
        const doChao = vel.filter((x) => !noChao || !voa || x.h <= alturas[Math.floor(N * 0.35)]).map((x) => x.v)
        doChao.sort((x, y) => x - y)
        passadas.set(nome, doChao[Math.floor(doChao.length / 2)])
        if (alinhada) {
          m.tocar(acaoAtual, 0, 0)
          lembrar()
        }
      }
      return passadas.get(nome)
    },
    /**
     * How far off the floor a clip leaves this body's feet, over how it stands in em_pe (raiz's units, times raiz's
     * scale for the world's): a retargeted clip's hips are its actor's, so each body floats by its own amount. The
     * scene takes it off raiz's height. Once per clip, as passada; a jump counts by its time on the floor.
     */
    chao(nome) {
      if (!m?.tem?.(nome) || !m.tem("em_pe")) return 0
      if (!chaos.has(nome)) {
        const pes = ["J_Bip_L_Foot", "J_Bip_R_Foot", "J_Bip_L_ToeBase", "J_Bip_R_ToeBase"].map((n) => m.corpo.getObjectByName(n)).filter(Boolean)
        const p = new THREE.Vector3()
        const alturas = (qual, t) => {
          m.tocar(qual, t, 0)
          return pes.map((o) => {
            o.updateWorldMatrix(true, false)
            return raiz.worldToLocal(o.getWorldPosition(p)).y
          })
        }
        const emPe = alturas("em_pe", 0)
        const dur = m.duracao?.(nome) || 1
        const N = 24
        const baixo = Array.from({ length: N }, (_, i) => Math.min(...alturas(nome, (dur * i) / N).map((y, k) => y - emPe[k]))).sort((a, b) => a - b)
        chaos.set(nome, baixo[Math.floor(N * 0.2)])
        if (alinhada) {
          m.tocar(acaoAtual, 0, 0)
          lembrar()
        }
      }
      return chaos.get(nome)
    },
    /**
     * The head turned by `rad` about the vertical, over the clip (most of it in the neck, the rest in the head), and
     * nodded down by `inclina` and tipped towards its left shoulder by `tomba` (radians).
     */
    olhar(rad, inclina = 0, tomba = 0) {
      giro = rad
      aceno = inclina
      tombo = tomba
    },
    /**
     * Legs out straight from the hips over the clip's (a short-legged character deep in a couch, its feet off the
     * floor), or the clip's own again.
     */
    esticar(sim = true) {
      esticadas = sim
    },
    /**
     * The trunk bent forward by `rad` over the clip, from the waist up, shared out along the spine (a guest leaning
     * over the pool table to its bridge); 0 the clip's own. The head's turn and the hands' reach come after it.
     */
    curvar(rad) {
      curva = rad
    },
    /** Where bone `qual` ("cabeca", "quadril", "joelho", the left one) is in the world, into `alvo`, or null before it's loaded. */
    osso(qual, alvo) {
      const o = ossos[qual]
      if (!o) return null
      raiz.updateMatrixWorld(true)
      return o.getWorldPosition(alvo)
    },
    /** The clip's head minus its hips at its start, in raiz's space (which way the body lies), or null. */
    eixo() {
      if (!m) return null
      if (alinhada !== acaoAtual) alinhar()
      m.tocar(acaoAtual, 0, 0)
      lembrar()
      raiz.updateMatrixWorld(true)
      const c = raiz.worldToLocal(ossos.cabeca.getWorldPosition(new THREE.Vector3()))
      const h = raiz.worldToLocal(ossos.quadril.getWorldPosition(new THREE.Vector3()))
      return c.sub(h)
    },
    emocao(nome) {
      expressaoDaCena = EMOCOES[nome] ?? nome
      expressar(expressaoDaCena)
    },
    /** The mouth open `k` (0..1) on vowel `v` over the face (the voice call's loudness: voz.html, podcast.html). */
    boca(k, v = "A") {
      m?.boca?.(k, v)
    },
    /**
     * Each hand to a point of the world over the clip (`L`, `R`: a Vector3, or null for the clip's own arm), by the
     * upper arm and the forearm (two bones, the elbow out and back); a point out of reach is reached towards. `peso`
     * ({ L, R }, 0…1): the arm turned only that much from the clip's to the reach, so it comes in and out without the
     * target having to travel; `atras`: the elbow falls back rather than down (a hand that comes up from the hip
     * doesn't flip it over); `poloL`, `poloR`: where that elbow points instead, [out to its side, up, forward].
     */
    alcancar({ L = null, R = null, peso = null, atras = false, poloL = null, poloR = null } = {}) {
      alvos.L = L
      alvos.R = R
      pesos.L = peso?.L ?? 1
      pesos.R = peso?.R ?? 1
      poloDaCena = atras
      polos.L = poloL
      polos.R = poloR
    },
    /** `fn()` each frame over the clip's blended pose, before the trunk, the head and the hands (pes.js's feet). */
    sobreAPose(fn) {
      sobreAPose = fn
    },
    /**
     * The arms `k` times their size, from the shoulder out (thicker and longer alike, so nothing shears; the hands
     * too), the right one `kR` (the mouse's: bigger, it bends at the elbow instead of reaching out long and thin):
     * the keyboard's fan reaches its keys and its mouse like a caricature's.
     */
    bracosMaiores(k, kR = k) {
      for (const [L, b] of Object.entries(bracos)) b.ossos[0].scale.setScalar(L === "R" ? kR : k)
    },
    /**
     * Everything under `plano` (a THREE.Plane in the world) cut away but the arms and hands, which go on over it
     * (the keyboard's box: the bust behind its edge, the hands on the keys); `bracos: false` cuts them too (the
     * Torcedor filter's head alone). null takes the cut off. Cheap to call every frame with a moving plane: the
     * shaders change only when the cut is put on, taken off or its kind changes.
     */
    cortar(plano, { bracos = true } = {}) {
      if (!m) return
      m.corpo.traverse((o) => {
        if (!o.isMesh) return
        for (const mat of [o.material, o.userData.cor, o.userData.g]) {
          if (!mat?.isShaderMaterial) continue
          mat.defines ??= {}
          const antes = `${"CORTE" in mat.defines}${"CORTE_TUDO" in mat.defines}`
          if (plano) {
            mat.defines.CORTE = ""
            if (bracos) delete mat.defines.CORTE_TUDO
            else mat.defines.CORTE_TUDO = ""
            mat.uniforms.uCorte ??= { value: new THREE.Vector4() }
            mat.uniforms.uCorte.value.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant)
          } else {
            delete mat.defines.CORTE
            delete mat.defines.CORTE_TUDO
          }
          if (antes !== `${"CORTE" in mat.defines}${"CORTE_TUDO" in mat.defines}`) mat.needsUpdate = true
        }
        if (plano && bracos && o.isSkinnedMesh && !o.geometry.attributes._livre) o.geometry.setAttribute("_livre", livres(o))
      })
    },
    /** The head bone, to hang something on it (the Aula's detention hat), or null before it's loaded. */
    cabeca() {
      return ossos.cabeca ?? null
    },
    /** December's hat on its head (a group in the head bone, its brim a ring of radius 1 at its y = 0), or null. */
    chapeuDaEpoca() {
      let c = null
      ossos.cabeca?.traverse((o) => {
        if (!c && o.userData?.chapeuDaEpoca) c = o
      })
      return c
    },
    /** A creator's character's recipe (receita.js), else null. */
    get receita() {
      return m?.receita ?? null
    },
    /** The raised hand's place in the world, into `v` (the higher of the two), or null before it's loaded. */
    mao(alvo) {
      if (!m || !ossos.maoL || !ossos.maoR) return null
      const l = ossos.maoL.getWorldPosition(new THREE.Vector3())
      const r = ossos.maoR.getWorldPosition(new THREE.Vector3())
      return alvo.copy(l.y > r.y ? l : r)
    },
    /**
     * The palm of hand `lado` ("L" or "R") in the world, into `alvo`: most of the way from the wrist to the middle
     * finger's knuckle, where a snack is held (the Aula's break). Null before it's loaded.
     */
    pegada(lado, alvo) {
      const mao = ossos[`mao${lado}`]
      if (!m || !mao) return null
      raiz.updateMatrixWorld(true)
      mao.getWorldPosition(alvo)
      const medio = mao.children.find((c) => c.isBone && /Middle1$/.test(c.name))
      if (medio) alvo.lerp(medio.getWorldPosition(v), 0.75)
      return alvo
    },
    /**
     * The pose at `t` seconds: the clip, then the head's turn. `pronta`: the blend into this clip finished at once (a
     * picture taken of the pose, which mustn't keep a half-way one).
     */
    atualizar(t, { pronta = false } = {}) {
      if (!m) return
      if (pronta) mistura = null
      if (alinhada !== acaoAtual) alinhar()
      if (clipe)
        todos.forEach((o, i) => {
          o.quaternion.copy(clipe.q[i])
          o.position.copy(clipe.p[i])
        })
      else {
        for (const [o, r] of repouso) o.quaternion.copy(r)
        for (const b of Object.values(bracos)) b.ossos.forEach((o, i) => o.quaternion.copy(b.repouso[i]))
      }
      m.tocar(acaoAtual, t, 0)
      const acao = acoes[acaoAtual]
      expressar(acao ? acao.exp(t % acao.dur) : expressaoDaCena)
      clipe ??= { q: todos.map(() => new THREE.Quaternion()), p: todos.map(() => new THREE.Vector3()) }
      todos.forEach((o, i) => {
        clipe.q[i].copy(o.quaternion)
        clipe.p[i].copy(o.position)
      })
      if (esticadas) for (const [o, r] of joelhos) o.quaternion.copy(r)
      if (mistura) {
        const k = Math.min(1, (performance.now() - mistura.desde) / mistura.dur)
        const e = k * k * (3 - 2 * k)
        todos.forEach((o, i) => {
          q.copy(o.quaternion)
          o.quaternion.copy(mistura.de.q[i]).slerp(q, e)
          v.copy(o.position)
          o.position.copy(mistura.de.p[i]).lerp(v, e)
        })
        quadril.position.lerpVectors(mistura.quadril, quadrilAlinhado, e)
        if (k >= 1) mistura = null
      }
      ultimo ??= { q: todos.map(() => new THREE.Quaternion()), p: todos.map(() => new THREE.Vector3()) }
      todos.forEach((o, i) => {
        ultimo.q[i].copy(o.quaternion)
        ultimo.p[i].copy(o.position)
      })
      sobreAPose?.()
      if (curva && ossos.coluna?.length) {
        raiz.updateMatrixWorld(true)
        const lado = new THREE.Vector3(1, 0, 0).transformDirection(raiz.matrixWorld)
        for (const osso of ossos.coluna) {
          osso.parent.getWorldQuaternion(q)
          q.invert()
          osso.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(lado.clone().applyQuaternion(q).normalize(), curva / ossos.coluna.length))
          osso.updateMatrixWorld(true)
        }
      }
      if ((giro || aceno || tombo) && ossos.pescoco && ossos.cabeca) {
        raiz.updateMatrixWorld(true)
        // the body's side (its local x) in the world, for the nod
        const lado = new THREE.Vector3(1, 0, 0).transformDirection(raiz.matrixWorld)
        for (const [osso, parte] of [[ossos.pescoco, 0.55], [ossos.cabeca, 0.45]]) {
          osso.parent.getWorldQuaternion(q)
          q.invert()
          // the world's vertical, then the side, in the bone's parent's space
          const vertical = v.copy(Y).applyQuaternion(q).normalize()
          const r = new THREE.Quaternion().setFromAxisAngle(vertical, giro * parte)
          if (aceno) r.multiply(new THREE.Quaternion().setFromAxisAngle(lado.clone().applyQuaternion(q).normalize(), aceno * parte))
          if (tombo) r.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1).transformDirection(raiz.matrixWorld).applyQuaternion(q).normalize(), -tombo * parte))
          osso.quaternion.premultiply(r)
          osso.updateMatrixWorld(true)
        }
      }
      if (alvos.L || alvos.R) {
        raiz.updateMatrixWorld(true)
        const lado = new THREE.Vector3(1, 0, 0).transformDirection(raiz.matrixWorld)
        const frente = new THREE.Vector3(0, 0, 1).transformDirection(raiz.matrixWorld)
        for (const L of ["L", "R"]) {
          if (!alvos[L] || !bracos[L]) continue
          // the elbow out to its side, down and a little back (the model's left, L, is its +x)
          const [fora, acima, adiante] = polos[L] ?? (poloDaCena ? [0.55, -0.45, -1] : [0.6, -1, -0.35])
          const polo = new THREE.Vector3().addScaledVector(lado, L === "L" ? fora : -fora).addScaledVector(Y, acima).addScaledVector(frente, adiante)
          const [a, b] = bracos[L].ossos
          const de = pesos[L] < 0.999 ? [a.quaternion.clone(), b.quaternion.clone()] : null
          doisOssos(...bracos[L].ossos, alvos[L], polo)
          if (de) {
            a.quaternion.copy(de[0].slerp(q.copy(a.quaternion), pesos[L]))
            b.quaternion.copy(de[1].slerp(q.copy(b.quaternion), pesos[L]))
          }
        }
      }
    },
    descartar() {
      descartado = true
      raiz.parent?.remove(raiz)
      m?.descartar()
      raiz.traverse((o) => {
        if (o.isMesh && o.material?.isShaderMaterial && o.material.uniforms?.uLargura) o.material.dispose()
      })
    },
  }
}
