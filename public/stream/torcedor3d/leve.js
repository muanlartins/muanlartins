// A character light enough for a world full of them (mundo/README.md, "Desempenho"). A kit character is 15 to 30
// skinned meshes, each with its material, its outline's shell and its skeleton; here, once built (personagem.js's
// montar), everything it wears becomes one mesh over one skeleton: the parts' colours in the vertices, their textures
// in one atlas, the skin under the clothes left out, the shape keys (body, face, expression) baked at rest.
//
//   const l = tornarLeve(corpo, { niveis: [1, 0.35, 0.12], simplificar })
//   l.nivel(0 | 1 | 2)   which level of detail draws   ·   l.contorno(sim)   ·   l.descartar()
//
// `corpo` keeps its bones and its mixer, so whatever moves it (vivo.js) goes on as before; its own meshes are hidden,
// and `l.mostrar(false)` brings them back: up close, where the face must change expression and the layers of the eyes
// blend, the whole character draws instead. `cena` changes the light: { uSombra, uRim, uCorLuz, uPontos } (uniforms the
// characters share, so an evening is one change). `rostos` ({ list: names, expressar(name) }) also keeps how the face
// changes from now to each expression, for whoever writes the character to a file (scripts/mundo/assar/): `l.dados`.
import * as THREE from "three"

const ATLAS = 1024
const LIN = THREE.LinearSRGBColorSpace
const cor = (h) => new THREE.Color().setStyle(h, LIN)

// The same drawing as personagem.js's FRAG (one step of light, the lavender shadow, its dots, the rim), with what were
// uniforms of each part read from the vertex.
const VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
attribute vec4 aCor; attribute vec4 aNormal;
varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying vec3 vCor; varying float vLimiar; varying float vPano;
uniform float uCasca;
void main(){
  vUv = uv; vCor = aCor.rgb; vPano = aCor.a; vLimiar = aNormal.w;
  vec3 objectNormal = aNormal.xyz;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0);
  vN = normalize(mat3(modelMatrix) * objectNormal);
  w.xyz += vN * uCasca;
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`
export const FRAG = /* glsl */ `
uniform sampler2D uMapa; uniform vec3 uLuz; uniform vec3 uRimDir; uniform vec3 uSombra; uniform vec3 uRim; uniform vec3 uCorLuz; uniform float uPontos;
varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying vec3 vCor; varying float vLimiar; varying float vPano;
void main(){
  vec4 tx = texture2D(uMapa, vUv);
  if (tx.a < 0.5) discard;
  vec3 base = clamp(tx.rgb * vCor * 2.0, 0.0, 1.0);
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  float ndl = dot(N, uLuz);
  float aa = fwidth(ndl) * 1.5 + 0.002;
  float luz = smoothstep(vLimiar - aa, vLimiar + aa, ndl);
  vec2 g = mat2(0.70710678, -0.70710678, 0.70710678, 0.70710678) * gl_FragCoord.xy / 6.0;
  float r = clamp((vLimiar - ndl) * 0.75, 0.0, 0.42);
  float ponto = 1.0 - smoothstep(r - 0.07, r + 0.07, length(fract(g) - 0.5));
  vec3 c = mix(base * uSombra * mix(1.0, 0.74, ponto * uPontos), base * uCorLuz, luz);
  float fres = 1.0 - max(dot(N, normalize(cameraPosition - vW)), 0.0);
  c = mix(c, uRim, smoothstep(0.58, 0.62, fres) * smoothstep(0.0, 0.25, dot(N, uRimDir)) * 0.75 * vPano);
  gl_FragColor = vec4(c, 1.0);
}`
export const FRAG_CASCA = /* glsl */ `
uniform sampler2D uMapa; varying vec2 vUv; varying vec3 vCor;
void main(){
  vec4 tx = texture2D(uMapa, vUv);
  if (tx.a < 0.5) discard;
  gl_FragColor = vec4(mix(vec3(0.0, 0.078, 0.278), tx.rgb * vCor * 0.56, 0.35), 1.0);
}`

export const comum = {
  uLuz: { value: new THREE.Vector3(-0.55, 0.65, 0.75).normalize() },
  uRimDir: { value: new THREE.Vector3(0.85, 0.35, -0.6).normalize() },
  uSombra: { value: cor("#8d9ef2") },
  uRim: { value: cor("#85A7FF") },
  uCorLuz: { value: cor("#ffffff") },
  uPontos: { value: 1 },
}

const aVista = (o, topo) => {
  for (let x = o; x && x !== topo; x = x.parent) if (!x.visible) return false
  return true
}

/** Whether a vertex of the mannequin's skin is under a garment (personagem.js's `escondido`, on the CPU). */
function escondido(esconde, regiao, ao) {
  const r = Math.round(regiao)
  if (Math.abs(regiao - r) > 0.01 || r < 1 || r > 4) return false
  const e = esconde[r]
  const [x, y, z, w] = e.isVector4 ? [e.x, e.y, e.z, e.w] : e
  return (ao > x && ao < y) || (ao > z && ao < w)
}

/** A part's texture as this character wears it (irises and brows tinted, cloth a little richer), drawn in the atlas. */
function pintarNoAtlas(g, u, x, y, lado) {
  const img = u.uMapa.value?.image
  if (!img?.width || img.data) {
    const d = img?.data
    g.fillStyle = d ? `rgba(${d[0]},${d[1]},${d[2]},${d[3] / 255})` : "#fff"
    g.fillRect(x, y, lado, lado)
    return
  }
  g.drawImage(img, x, y, lado, lado)
  const tipo = u.uTipo.value
  const camada = u.uTransp.value > 0.5
  if (tipo !== 3 && tipo !== 4 && !camada) return
  const px = g.getImageData(x, y, lado, lado), d = px.data, c = u.uCor.value
  for (let i = 0; i < d.length; i += 4) {
    // the layers that blend (brows, lashes) are cut out here: their soft strokes would mostly fall under the cut
    if (camada) d[i + 3] = Math.min(255, d[i + 3] * 2.2)
    if (tipo !== 3 && tipo !== 4) continue
    const l = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255
    ;[c.r, c.g, c.b].forEach((k, j) => {
      const v = tipo === 3 ? (d[i + j] / 255) * 0.2 + k * l * 2.2 * 0.8 : k * (0.55 + l)
      d[i + j] = Math.max(0, Math.min(1, v)) * 255
    })
  }
  g.putImageData(px, x, y)
}

export function tornarLeve(corpo, { niveis = [1], simplificar = null, casca = 0.012, cena = null, rostos = null } = {}) {
  corpo.updateMatrixWorld(true)
  const malhas = []
  corpo.traverse((o) => {
    if (o.isMesh && o.material?.uniforms?.uTipo && aVista(o, corpo)) malhas.push(o)
  })
  malhas.sort((a, b) => a.renderOrder - b.renderOrder)
  const pele = malhas.filter((m) => m.isSkinnedMesh)
  if (!pele.length) return null
  const mestre = pele.map((m) => m.skeleton).reduce((a, b) => (b.bones.length > a.bones.length ? b : a))
  // the bones it needs: the master's, then any only another part has (a braid's), with their own rest
  const ossos = [...mestre.bones], inversas = mestre.boneInverses.map((m) => m.clone())
  const indice = new Map(ossos.map((b, i) => [b, i]))
  const doOsso = (b, inversa) => {
    if (!indice.has(b)) {
      indice.set(b, ossos.length)
      ossos.push(b)
      inversas.push(inversa.clone())
    }
    return indice.get(b)
  }

  // the atlas: the big textures (the face's skin) in quarters, the rest in sixteenths, plain colours in one white cell
  const tela = new OffscreenCanvas(ATLAS, ATLAS)
  const g = tela.getContext("2d", { willReadFrequently: true })
  g.fillStyle = "#fff"
  g.fillRect(0, 0, 16, 16)
  const celas = new Map()
  const livres = { 512: [[512, 0], [0, 512]], 256: [[256, 0], [0, 256], [256, 256], [512, 512], [768, 512], [512, 768], [768, 768]] }
  function cela(u) {
    const img = u.uMapa.value?.image
    if (!img?.width || (img.data && img.width === 1)) return null
    const chave = `${u.uMapa.value.uuid}|${u.uTipo.value}`
    if (!celas.has(chave)) {
      const grande = u.uTipo.value === 1 && livres[512].length
      const lado = grande || !livres[256].length ? 512 : 256
      const onde = livres[lado].shift()
      if (!onde) return null
      pintarNoAtlas(g, u, ...onde, lado)
      celas.set(chave, { x: onde[0], y: onde[1], lado })
    }
    return celas.get(chave)
  }

  const pesosDe = () => malhas.map((o) => o.morphTargetInfluences?.slice())
  const neutro = pesosDe()
  const caras = (rostos?.list ?? []).map((nome) => { rostos.expressar(nome); return pesosDe() })
  if (rostos) malhas.forEach((o, i) => neutro[i]?.forEach((w, k) => (o.morphTargetInfluences[k] = w)))
  const F = caras.map(() => [])
  const P = [], N = [], UV = [], C = [], L = [], SI = [], SW = [], I = []
  const v = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3(), rosto = new THREE.Vector3(), rosto2 = new THREE.Vector3(), giro3 = new THREE.Matrix3()
  const m4 = new THREE.Matrix4(), soma = new THREE.Matrix4(), aux = new THREE.Matrix4()
  const inversaDaRaiz = corpo.matrixWorld.clone().invert()
  // where each bone is now against its rest: what the skinning will do at this very pose
  const agora = () => ossos.map((b, i) => new THREE.Matrix4().multiplyMatrices(aux.multiplyMatrices(inversaDaRaiz, b.matrixWorld).clone(), inversas[i]))
  for (const [iMalha, o] of malhas.entries()) {
    const geo = o.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv
    const u = o.material.uniforms, tipo = u.uTipo.value
    const c = u.uFator.value.clone()
    if (tipo === 1) {
      const a = u.uPeleBase.value, b = u.uPeleNova.value
      c.setRGB((c.r * b.r) / a.r, (c.g * b.g) / a.g, (c.b * b.b) / a.b, LIN)
    }
    if (tipo === 3 || tipo === 4) c.setRGB(1, 1, 1, LIN)
    if (tipo === 0) {
      const l = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b
      c.setRGB(...[c.r, c.g, c.b].map((k) => Math.max(0, Math.min(1, l + (k - l) * 1.08))), LIN)
    }
    const caixa = cela(u)
    const repete = u.uMapa.value?.wrapS === THREE.RepeatWrapping
    const inicio = P.length / 3
    // rigid on a bone (a hat): all its weight on the closest bone over it
    let dono = null
    if (!o.isSkinnedMesh) for (dono = o.parent; dono && !dono.isBone; ) dono = dono.parent
    if (!o.isSkinnedMesh && !dono) continue
    const mapa = o.isSkinnedMesh ? o.skeleton.bones.map((b, i) => doOsso(b, o.skeleton.boneInverses[i])) : [doOsso(dono, new THREE.Matrix4().copy(dono.matrixWorld).invert().multiply(corpo.matrixWorld))]
    const pose = agora()
    const morfos = geo.morphAttributes.position, pesos = o.morphTargetInfluences, relativo = geo.morphTargetsRelative
    const morfosN = geo.morphAttributes.normal
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      n.fromBufferAttribute(nor, i)
      if (morfos && pesos) {
        const bx = v.x, by = v.y, bz = v.z
        pesos.forEach((w, k) => {
          if (!w) return
          t.fromBufferAttribute(morfos[k], i)
          if (!relativo) t.set(t.x - bx, t.y - by, t.z - bz)
          v.addScaledVector(t, w)
          if (morfosN?.[k]) n.addScaledVector(t.fromBufferAttribute(morfosN[k], i), w)
        })
      }
      const si = [0, 0, 0, 0], sw = [0, 0, 0, 0]
      if (o.isSkinnedMesh) {
        let total = 0
        for (let k = 0; k < 4; k++) {
          sw[k] = geo.attributes.skinWeight.getComponent(i, k)
          si[k] = mapa[geo.attributes.skinIndex.getComponent(i, k)]
          total += sw[k]
        }
        for (let k = 0; k < 4; k++) sw[k] /= total || 1
        // where its own skeleton puts it now…
        m4.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
        for (let k = 0; k < 4; k++) if (sw[k]) {
          const j = geo.attributes.skinIndex.getComponent(i, k)
          aux.multiplyMatrices(o.skeleton.bones[j].matrixWorld, o.skeleton.boneInverses[j])
          for (let e = 0; e < 16; e++) m4.elements[e] += aux.elements[e] * sw[k]
        }
        m4.multiply(o.bindMatrix)
        m4.premultiply(inversaDaRaiz)
      } else {
        si[0] = mapa[0]
        sw[0] = 1
        m4.multiplyMatrices(inversaDaRaiz, o.matrixWorld)
      }
      v.applyMatrix4(m4)
      n.transformDirection(m4)
      // …and the rest position from which the shared one puts it in the same place
      soma.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
      for (let k = 0; k < 4; k++) if (sw[k]) for (let e = 0; e < 16; e++) soma.elements[e] += pose[si[k]].elements[e] * sw[k]
      soma.invert()
      v.applyMatrix4(soma)
      n.transformDirection(soma)
      P.push(v.x, v.y, v.z)
      caras.forEach((cara, f) => {
        const w = cara[iMalha], base = neutro[iMalha]
        t.set(0, 0, 0)
        if (morfos && w) w.forEach((x, k) => {
          if (x === base[k]) return
          rosto.fromBufferAttribute(morfos[k], i)
          if (!relativo) rosto.sub(rosto2.fromBufferAttribute(pos, i))
          t.addScaledVector(rosto, x - base[k])
        })
        // a direction, so the two matrices turn and scale it without moving it
        if (t.lengthSq()) t.applyMatrix3(giro3.setFromMatrix4(m4)).applyMatrix3(giro3.setFromMatrix4(soma))
        F[f].push(t.x, t.y, t.z)
      })
      N.push(n.x, n.y, n.z)
      let a = uv ? uv.getX(i) : 0, b = uv ? uv.getY(i) : 0
      if (caixa) {
        if (repete) { a -= Math.floor(a); b -= Math.floor(b) }
        a = Math.min(0.998, Math.max(0.002, a)); b = Math.min(0.998, Math.max(0.002, b))
        // GLTF textures aren't flipped: v grows downwards, as the canvas's
        if (u.uMapa.value.flipY) b = 1 - b
        UV.push((caixa.x + a * caixa.lado) / ATLAS, (caixa.y + b * caixa.lado) / ATLAS)
      } else UV.push(8 / ATLAS, 8 / ATLAS)
      // halved: a lighter skin than the texture's goes over 1
      C.push(Math.min(1, c.r / 2), Math.min(1, c.g / 2), Math.min(1, c.b / 2), tipo < 2 && u.uVolume.value < 0.5 ? 1 : 0)
      L.push(tipo === 0 ? 0 : tipo === 1 ? -0.25 : -0.7)
      SI.push(...si)
      SW.push(...sw)
    }
    const idx = geo.index, total = idx ? idx.count : pos.count
    const esc = o.userData.esconde?.value, reg = geo.attributes._regiao, ao = geo.attributes._ao_longo
    const coberto = esc && reg ? Array.from({ length: pos.count }, (_, i) => escondido(esc, reg.getX(i), ao.getX(i))) : null
    // a mirrored part (a negative scale) turns its faces inside out
    const vira = o.matrixWorld.determinant() < 0 && !o.isSkinnedMesh
    for (let k = 0; k < total; k += 3) {
      const [a, b, d] = [0, 1, 2].map((j) => (idx ? idx.getX(k + j) : k + j))
      if (coberto && coberto[a] && coberto[b] && coberto[d]) continue
      I.push(inicio + a, inicio + (vira ? d : b), inicio + (vira ? b : d))
    }
  }

  const geo = new THREE.BufferGeometry()
  const posicoes = new Float32Array(P)
  geo.setAttribute("position", new THREE.BufferAttribute(posicoes, 3))
  // every attribute in whole groups of 4 bytes: what isn't, the driver converts again at each draw
  const normais = new Int8Array(L.length * 4)
  for (let i = 0; i < L.length; i++) {
    for (let k = 0; k < 3; k++) normais[i * 4 + k] = Math.round(N[i * 3 + k] * 127)
    normais[i * 4 + 3] = Math.round(L[i] * 127)
  }
  geo.setAttribute("aNormal", new THREE.BufferAttribute(normais, 4, true))
  geo.setAttribute("uv", new THREE.BufferAttribute(Uint16Array.from(UV, (x) => Math.round(x * 65535)), 2, true))
  geo.setAttribute("aCor", new THREE.BufferAttribute(Uint8Array.from(C, (x) => Math.round(x * 255)), 4, true))
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(Uint16Array.from(SI), 4))
  geo.setAttribute("skinWeight", new THREE.BufferAttribute(Uint8Array.from(SW, (x) => Math.round(x * 255)), 4, true))
  const cheio = Uint32Array.from(I)
  // every level shares the vertices, only the triangles change
  const indices = niveis.map((k) => (k >= 1 || !simplificar ? cheio : simplificar(cheio, posicoes, k)))
  const caixas = new THREE.Box3().setFromBufferAttribute(geo.attributes.position)
  geo.boundingSphere = caixas.getBoundingSphere(new THREE.Sphere())
  geo.boundingSphere.radius *= 1.6 // an arm up, a jump

  const textura = new THREE.CanvasTexture(tela)
  textura.flipY = false
  textura.colorSpace = THREE.NoColorSpace
  textura.anisotropy = 4
  const uniforms = { ...comum, ...cena, uMapa: { value: textura }, uCasca: { value: 0 } }
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide })
  const tinta = new THREE.ShaderMaterial({ uniforms: { uMapa: uniforms.uMapa, uCasca: { value: casca } }, vertexShader: VERT, fragmentShader: FRAG_CASCA, side: THREE.BackSide })
  const esqueleto = new THREE.Skeleton(ossos, inversas)
  const geos = indices.map((ix) => {
    const x = new THREE.BufferGeometry()
    for (const [k, a] of Object.entries(geo.attributes)) x.setAttribute(k, a)
    x.setIndex(new THREE.BufferAttribute(P.length / 3 < 65536 ? Uint16Array.from(ix) : ix, 1))
    x.boundingSphere = geo.boundingSphere
    return x
  })
  const malha = new THREE.SkinnedMesh(geos[0], material)
  const linha = new THREE.SkinnedMesh(geos[0], tinta)
  for (const m of [malha, linha]) {
    m.bindMode = THREE.DetachedBindMode
    m.bind(esqueleto, new THREE.Matrix4())
    m.boundingSphere = geo.boundingSphere
    corpo.add(m)
  }
  // The bones are in the world and the vertices in the body's space: the skinning puts them in the world, and the
  // mesh's own matrix, which would move them again, is taken back.
  // Done as the scene updates, so the shadows and whoever measures it see it in place too.
  for (const m of [malha, linha]) {
    m.updateMatrixWorld = function (forcar) {
      THREE.Object3D.prototype.updateMatrixWorld.call(this, forcar)
      this.bindMatrixInverse.copy(this.matrixWorld).invert()
    }
    m.updateMatrixWorld(true)
  }
  const originais = malhas.map((o) => o)
  const cascas = []
  corpo.traverse((o) => { if (o.isMesh && o !== malha && o !== linha && !originais.includes(o) && aVista(o, corpo)) cascas.push(o) })
  const api = {
    malha, linha, atlas: tela, esqueleto,
    dados: { P: posicoes, N: normais, UV: geo.attributes.uv.array, C: geo.attributes.aCor.array, SI, SW: geo.attributes.skinWeight.array, indices, F },
    triangulos: indices.map((x) => x.length / 3),
    pecas: malhas.length,
    mostrar(leve = true) {
      malha.visible = leve
      linha.visible = leve && api.comContorno
      for (const o of [...originais, ...cascas]) o.visible = !leve
    },
    comContorno: true,
    contorno(sim) {
      api.comContorno = sim
      linha.visible = sim && malha.visible
    },
    nivel(k) {
      malha.geometry = linha.geometry = geos[Math.min(k, geos.length - 1)]
    },
    descartar() {
      corpo.remove(malha, linha)
      for (const x of geos) x.dispose()
      textura.dispose()
      material.dispose()
      tinta.dispose()
      esqueleto.dispose()
    },
  }
  api.mostrar(true)
  return api
}
