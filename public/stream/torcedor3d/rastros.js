// Blade paths in the actor's own frame, sampled at fixed times. The photographer
// can seek straight to a still and OBS can drop frames without changing the trail.
import * as T from "three"

const suave = T.MathUtils.smoothstep
const FPS = 48
const LADOS = { tres_espadas:["L","R","face"], laminas_do_deserto:["L","R"], saudacao_da_lamina:["L"], floreio_do_gato:["L"], respiracao_agua: ["R"], trovao_dourado: ["R"], presas_duplas: ["R", "L"] }
export const temRastro = (nome) => Object.hasOwn(LADOS, nome)

export function cruzarPresas(p) {
  return (suave(p, 0.22, 0.38) - suave(p, 0.46, 0.61) + suave(p, 0.65, 0.79)) * (1 - suave(p, 0.88, 1))
}

export function avancoTrovao(p) {
  return -0.22 * suave(p, 0, 0.19) + 0.63 * suave(p, 0.29, 0.45) - 0.41 * suave(p, 0.72, 1)
}

export function amostradorDeLaminas(raiz, ossos, instrumentos) {
  let anterior, ultimoTempo
  const cache = new Map()
  const ponto = (nome) => raiz.worldToLocal(ossos.get(nome).getWorldPosition(new T.Vector3()))
  const medir = (nome, p) =>
    LADOS[nome].map((lado) => {
      if(["tres_espadas","laminas_do_deserto","saudacao_da_lamina","floreio_do_gato"].includes(nome)){
        const slot=lado==="face"?"face":lado==="L"?"mao":"mao2"
        const inicio=instrumentos.medir(slot,slot==="face"?[1.3,-2.38,1.42]:[0,.16,0])
        const fim=instrumentos.extremidade(nome,slot)
        return {inicio,fim,direcao:fim.clone().sub(inicio).normalize()}
      }
      const osso = (parte) => ponto("J_Bip_" + lado + "_" + parte)
      const inicio = osso("Middle1")
      const direcao = osso("Index1").sub(osso("Little1")).normalize()
      if (nome === "presas_duplas") {
        const sinal = lado === "R" ? -1 : 1
        const cruzar = cruzarPresas(p)
        // The leading edge drops through the diagonal. The recovery opens out
        // below the chin instead of making a horizontal bar over the face.
        direcao.set(sinal * (0.76 - 1.86 * cruzar), 0.76 - 1.42 * cruzar, 0.36).normalize()
      }
      if (nome === "trovao_dourado") inicio.x += avancoTrovao(p)
      return { inicio, direcao }
    })
  return (nome, t, dur, tocar) => {
    if (nome !== anterior || t <= ultimoTempo || t - ultimoTempo > 0.3) cache.clear()
    anterior = nome
    ultimoTempo = t
    const quadro = Math.floor(t * FPS)
    const primeiro = Math.max(0, quadro - 8)
    for (const i of cache.keys()) if (i < primeiro) cache.delete(i)
    function pose(seg) {
      tocar(nome, seg, 0)
      raiz.updateWorldMatrix(true, true)
      return medir(nome, seg / dur)
    }
    const trilha = []
    for (let i = primeiro; i <= quadro; i++) {
      if (!cache.has(i)) cache.set(i, pose(i / FPS))
      trilha.push(cache.get(i))
    }
    trilha.push(pose(t))
    return trilha
  }
}

// Several coloured bands share the trajectory. Width tapers into its oldest
// sample; the leading cross-section sits on the blade at the displayed time.
export function faixaDaLamina(pai, lado, bandas, ondular = 0) {
  const total = 10,
    largura = bandas.length + 1
  const pos = new T.Float32BufferAttribute(new Float32Array(total * largura * 3), 3).setUsage(T.DynamicDrawUsage)
  const cor = new T.Float32BufferAttribute(new Float32Array(total * largura * 3), 3)
  const indices = []
  for (let i = 0; i < total; i++)
    for (let j = 0; j < largura; j++) {
      const c = new T.Color(bandas[Math.min(j, bandas.length - 1)])
      cor.setXYZ(i * largura + j, c.r, c.g, c.b)
      const n = i * largura + j
      if (i < total - 1 && j < largura - 1) indices.push(n, n + largura, n + 1, n + 1, n + largura, n + largura + 1)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute("position", pos)
  geo.setAttribute("color", cor)
  geo.setIndex(indices)
  const malha = new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }))
  malha.frustumCulled = false
  pai.add(malha)
  const v = new T.Vector3()
  return (trilha, intensidade, deslocamento = 0) => {
    malha.visible = intensidade > 0.005 && trilha.length > 1
    if (!malha.visible) return
    for (let i = 0; i < trilha.length; i++) {
      const { inicio, direcao, fim } = trilha[i][lado]
      const u = i / (trilha.length - 1)
      for (let j = 0; j < largura; j++) {
        const frac = j / (largura - 1)
        const espuma = ondular * (1 - u) * Math.sin(u * 15 + 0.7) * frac
        const dist = (fim ? inicio.distanceTo(fim) : 0.49) + (0.24 * (frac - 1) + espuma) * Math.sin(u * Math.PI * 0.5) * intensidade
        v.copy(inicio).addScaledVector(direcao, dist)
        pos.setXYZ(i * largura + j, v.x - deslocamento, v.y, v.z)
      }
    }
    geo.setDrawRange(0, (trilha.length - 1) * (largura - 1) * 6)
    pos.needsUpdate = true
  }
}
