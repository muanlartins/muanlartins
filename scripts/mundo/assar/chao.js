// The floor everybody walks on, drawn from the models by the card itself: assarChao(render, malhas, partida) → the file's
// bytes. `partida`: a place to stand on each island; what can't be reached on foot from them isn't floor.
import * as THREE from "three"
import { AREA, BASE_Y, CEL, CORPO, DEGRAU, PASSO_Y } from "../bancada/chao.js"
import { escrever } from "./comum.js"

/** `agua`: the water's meshes: nobody walks into it, but over it on a bridge. */
/** `remendo(x, z)`: what the places say of their own floor: null, or { livre, y, teto }. */
export async function assarChao(render, malhas, partida, agua = [], remendo = () => null) {
  const nx = Math.round(AREA.w / CEL), nz = Math.round(AREA.d / CEL), S = 2
  const cena = new THREE.Scene(), alvo = new THREE.WebGLRenderTarget(nx * S, nz * S, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  // the height of what's seen, and whether it's the inside of something the slice cut open
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: "varying float y; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); y = w.y; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: "varying float y; void main(){ gl_FragColor = vec4(y, gl_FrontFacing ? 0.0 : 1.0, 1.0, 1.0); }" })
  for (const m of malhas) { const c = new THREE.Mesh(m.geometry, mat); c.matrixAutoUpdate = false; c.matrix.copy(m.matrixWorld); cena.add(c) }
  const cam = new THREE.OrthographicCamera(-AREA.w / 2, AREA.w / 2, AREA.d / 2, -AREA.d / 2, 0, 60)
  const molhada = new THREE.Scene()
  for (const m of agua) { const c = new THREE.Mesh(m.geometry, mat); c.matrixAutoUpdate = false; c.matrix.copy(m.matrixWorld); molhada.add(c) }
  const fatia = (y, cena_ = cena) => {
    cam.position.set(AREA.x0 + AREA.w / 2, y, AREA.z0 + AREA.d / 2); cam.up.set(0, 0, -1); cam.lookAt(cam.position.x, y - 1, cam.position.z); cam.updateMatrixWorld()
    render.setRenderTarget(alvo); render.setClearColor(0, 0); render.clear(); render.render(cena_, cam)
    const px = new Float32Array(nx * S * nz * S * 4); render.readRenderTargetPixels(alvo, 0, 0, nx * S, nz * S, px); render.setRenderTarget(null)
    return (i, j) => { const k = ((nz * S - 1 - j) * nx * S + i) * 4; return px[k + 3] ? [px[k], px[k + 1]] : null }
  }
  // a floor is looked for from the lowest storey up: the bridges arch higher than the ground
  const andares = [0, 0.8, 1.6].map((b) => [b, [0.75, 1.15, 1.5].map((y) => fatia(b + y))]), poca = fatia(40, molhada), tudo = fatia(40), meio = fatia(2.4)
  const chao = new Uint8Array(nx * nz), teto = new Uint8Array(nx * nz), vista = new Uint8Array(nx * nz) // `vista`: what would hide somebody from the camera
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    let top = 0
    for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) { const t = tudo(i * S + a, j * S + b); if (t) top = Math.max(top, t[0]) }
    const p = poca(i * S, j * S); if (p && p[0] > top) continue
    teto[j * nx + i] = Math.min(255, Math.round(top / 0.08))
    { const v = meio(i * S, j * S), w = meio(i * S + 1, j * S + 1), dentro = (v && v[1] > 0.5) || (w && w[1] > 0.5); vista[j * nx + i] = dentro ? teto[j * nx + i] : Math.min(teto[j * nx + i], Math.max(0, Math.round(Math.max(v?.[0] ?? 0, w?.[0] ?? 0) / 0.08))) }
    for (const [base, fs] of andares) {
      let alto = -Infinity, ruim = false, vazios = 0 // the bridge's planks have gaps
      for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) for (const f of fs) { const v = f(i * S + a, j * S + b); if (!v) vazios++; else if (v[1] > 0.5) ruim = true; else alto = Math.max(alto, v[0]) }
      if (!ruim && vazios <= (fs.length * S * S) / 2 && alto > base - 1.5 && alto < base + 0.7) { chao[j * nx + i] = Math.min(254, Math.round((alto - BASE_Y) / PASSO_Y)) + 1; break }
    }
  }
  // the houses are hollow and their doors open a crack: under a roof with walls nearly all round is nobody's floor yet
  for (let vez = 0; vez < 3; vez++) {
    const dentro = []
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i; if (!chao[k] || teto[k] * 0.08 - (BASE_Y + chao[k] * PASSO_Y) < 1.7) continue
      let muros = 0
      for (let g = 0; g < 16; g++) for (let d = 1; d < 26; d++) { const x = Math.round(i + Math.cos((g * Math.PI) / 8) * d), z = Math.round(j + Math.sin((g * Math.PI) / 8) * d); if (x < 0 || z < 0 || x >= nx || z >= nz || (!chao[z * nx + x] && teto[z * nx + x] * 0.08 > BASE_Y + chao[k] * PASSO_Y + 0.7)) { muros++; break } }
      if (muros >= 12) dentro.push(k)
    }
    for (const k of dentro) chao[k] = 0
  }
  // what a jump could land on: a top in the open, neither ground nor higher than one could get to
  const baixa = fatia(0.72, molhada), cima = new Uint8Array(nx * nz), cru = chao.slice()
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const v = meio(i * S, j * S), w = meio(i * S + 1, j * S + 1), t = tudo(i * S, j * S), a = baixa(i * S, j * S), q = poca(i * S, j * S); let h = v && w && v[1] < 0.5 && w[1] < 0.5 ? Math.max(v[0], w[0]) : 0
    if (a && a[0] > 0.3 && !(h > a[0])) h = a[0] - 0.3 // a fountain's basin: one wades in it
    else if (q && q[0] > 1.4 && q[0] < 1.7 && t && t[0] < 1.9) h = Math.max(1.22, Math.min(h, 1.6))
    else if (h < 0.3) h = 0
    if (h > 0 && h < 2.05) cima[j * nx + i] = Math.round((h - BASE_Y) / PASSO_Y) + 1
  }
  // a cell is good when a body fits there: nothing steps up within its width
  const bom = new Uint8Array(nx * nz), R = Math.ceil(CORPO / CEL)
  const h = (i, j) => (i < 0 || j < 0 || i >= nx || j >= nz ? 0 : chao[j * nx + i])
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const c = h(i, j); if (!c) continue
    let ok = 1
    for (let b = -R; b <= R && ok; b++) for (let a = -R; a <= R && ok; a++) if (Math.hypot(a, b) * CEL <= CORPO + 0.05) { const v = h(i + a, j + b); if (!v || Math.abs(v - c) * PASSO_Y > DEGRAU) ok = 0 }
    bom[j * nx + i] = ok
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const r = remendo(AREA.x0 + (i + 0.5) * CEL, AREA.z0 + (j + 0.5) * CEL); if (!r) continue
    const k = j * nx + i; bom[k] = r.livre ? 1 : 0; vista[k] = Math.round(r.teto / 0.08); cima[k] = cru[k] = 0; if (r.livre) chao[k] = Math.round((r.y - BASE_Y) / PASSO_Y) + 1
  }
  // and only what's reached on foot from the square
  const fica = new Uint8Array(nx * nz), fila = []
  for (const [x, z] of partida) { const i = Math.floor((x - AREA.x0) / CEL), j = Math.floor((z - AREA.z0) / CEL); if (bom[j * nx + i]) { fica[j * nx + i] = 1; fila.push(j * nx + i) } else console.warn("partida fora do chão", x, z) }
  while (fila.length) { const k = fila.pop(), i = k % nx, j = (k / nx) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (j + b) * nx + i + a; if (i + a < 0 || i + a >= nx || j + b < 0 || j + b >= nz || fica[n] || !bom[n] || Math.abs(chao[n] - chao[k]) * PASSO_Y > DEGRAU) continue; fica[n] = 1; fila.push(n) } }
  for (let k = 0; k < chao.length; k++) if (!fica[k]) chao[k] = 0
  // between the floor and what stands on it there's a body's width where nobody walks: there one comes down to the ground
  for (let j = 2; j < nz - 2; j++) for (let i = 2; i < nx - 2; i++) { const k = j * nx + i; if (chao[k]) { cima[k] = 0; continue } if (cima[k] || !cru[k]) continue; let p = 0, c = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const n = k + b * nx + a; if (chao[n] && Math.abs(chao[n] - cru[k]) * PASSO_Y < DEGRAU) p = 1; if (cima[n] && cima[n] !== cru[n]) c = 1 } if (p && c) cima[k] = cru[k] }
  alvo.dispose(); mat.dispose()
  const comprimir = async (d) => new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer())
  return { bytes: escrever({ v: 1, nx, nz }, { chao: { dados: await comprimir(chao) }, teto: { dados: await comprimir(vista) }, cima: { dados: await comprimir(cima) } }), livres: fica.reduce((a, b) => a + b, 0), nx, nz, chao, teto }
}
