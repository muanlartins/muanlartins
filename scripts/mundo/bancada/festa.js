// The party's house as a place one goes into: the live's own (public/stream/festa/casa_assada.js, baked in Blender), its
// walls going down as the camera needs, with the world's people, floor and seats. In the house's own coordinates: the
// street at z < 0, the yard at the back.
import { bordaDaFesta } from "../servidor/lugares.js"
import * as THREE from "three"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import { montarCasaAssada } from "/stream/festa/casa_assada.js"
import { abrirVista, noMundo, soDentro } from "./assado.js"
import { trocarPortas } from "./portas.js"
import { criarSala } from "./sala.js"
import { c } from "./visual.js"

const AREA = { x0: -7, z0: -7, x1: 38, z1: 43 }, CEL = 0.2, QUADRIL = 0.3 // a seat's height over where the kit's sitting hips are
const ENTRADA = { x: 15, z: -2.4 }
/** Lit at dusk: x, y, z and how far. */
const LUZES = [[7.5, 2.2, 10, 5], [14.5, 2.2, 9.5, 3.6], [21.5, 2.2, 10, 5], [28, 2.2, 9.5, 5], [7, 2.2, 16.4, 4], [14.5, 2.2, 16.4, 3.6], [20.5, 2.2, 16.4, 4.4], [28.5, 2.2, 16.4, 4], [26.5, 2.2, 26, 4.6], [32, 2.2, 26, 4.6], [9, 2.6, 37.5, 5], [17, 2.6, 37.5, 5], [30, 1, 36.5, 3.4], [15, 2.2, -1, 4]]
/** What the party's people do on a spot, in the world's clips. */
const FAZ = { passinho: "passinho", danca: "danca", conversar: "conversar", beber: "beber", em_pe: "trocar_peso" }

export async function criarFesta(k, { pintura, hora, alinhar, mundo, pessoas = () => [], aoPorta }) {
  const uAcesa = { value: 0 } // how dark it is out, so how lit in here
  const sala = criarSala({ pintura, hora, w: 8, d: 8, mundo })
  const [OX, OY, OZ] = mundo.origem, longe = new THREE.Object3D(), noChao = `- vec3(${[OX, OY, OZ].map((v) => v.toFixed(3)).join(", ")})`
  const casa = await montarCasaAssada({ base: "/modelos/festa-leve/", meshopt: MeshoptDecoder, largura: innerWidth, altura: innerHeight })
  soDentro(casa.grupo, { x0: -8, z0: -7.6, x1: 38.4, z1: 43.4 })
  const portas = trocarPortas(casa, casa.corte.tinta)
  const tons = noMundo(casa.grupo, alinhar)
  const tinta = casa.corte.tinta.uniforms // the live's black outline, thinner and plum: nothing else in the world has one
  tinta.uPx.value = 0.9; tinta.uTinta.value = c("#3a2b4c"); tinta.uTampa.value = c("#cdb7c9")
  // the walls' shader reads the house's own metres
  const aqui = (v) => v.replace(/(vMundo = \(modelMatrix \* vec4\(\w+, 1\.0\)\)\.xyz)/, `$1 ${noChao}`), vistos = new Set()
  casa.grupo.traverse((o) => {
    const m = o.material; if (!o.isMesh || vistos.has(m)) return; vistos.add(m)
    if (m.isShaderMaterial) return void (m.vertexShader = aqui(m.vertexShader))
    const antes = m.onBeforeCompile, chave = m.customProgramCacheKey(); if (!chave.startsWith("corte-")) return
    m.onBeforeCompile = (sh, r) => { antes.call(m, sh, r); sh.vertexShader = aqui(sh.vertexShader) }; m.customProgramCacheKey = () => chave + "-ilha"
  })
  // the lamps, over the baked day: a warm pool each, and what's nearly white under the yard's strings is a bulb
  const vista = abrirVista(casa.grupo, { luz: {
    uniforms: { uAcesa, uPintura: pintura?.isTexture ? { value: pintura } : pintura, uLuzes: { value: LUZES.map((l) => new THREE.Vector4(l[0] + OX, l[1] + OY, l[2] + OZ, l[3])) } }, declara: `precision highp sampler2DArray; uniform sampler2DArray uPintura; uniform float uAcesa; uniform vec4 uLuzes[${LUZES.length}];`,
    // the world's brush over the live's flat colours, its shadows gone lilac as everywhere else
    glsl: `  { vec3 n = cross(dFdx(vTubo), dFdy(vTubo)); n = dot(n, n) > 0.0 ? n * inversesqrt(dot(n, n)) : vec3(0.0, 1.0, 0.0); vec3 w = pow(abs(n), vec3(7.0)); w /= w.x + w.y + w.z + 1e-4; vec3 q = vTubo / 2.6;
    float t = (w.x * texture(uPintura, vec3(q.z, -q.y, 0.0)).r + w.y * texture(uPintura, vec3(q.x, q.z, 0.0)).r + w.z * texture(uPintura, vec3(q.x, -q.y, 0.0)).r - 0.5) * 2.0, a = texture(uPintura, vec3((vTubo.xz + vTubo.y * vec2(0.7, 0.4)) / 13.0, 9.0)).g - 0.5;
    gl_FragColor.rgb *= 1.0 + t * 0.4 * vec3(1.05, 1.0, 0.82) + a * 0.3 * vec3(1.1, 1.0, 0.75);
    float c = dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11)); gl_FragColor.rgb = mix(gl_FragColor.rgb * vec3(0.98, 0.9, 1.22) + vec3(0.02, 0.0, 0.05), gl_FragColor.rgb * vec3(1.04, 1.0, 0.95), smoothstep(0.2, 0.85, c)); }
  if (uAcesa > 0.0) { float l = 0.0; for (int i = 0; i < ${LUZES.length}; i++) { vec3 d = vTubo - uLuzes[i].xyz; d.y *= 0.6; l += exp(-dot(d, d) / (uLuzes[i].w * uLuzes[i].w) * 2.2); } gl_FragColor.rgb *= 1.0 + vec3(1.15, 0.78, 0.2) * min(l, 1.15) * uAcesa; if (vTubo.y > 1.9 && vTubo.z > ${(32.5 + OZ).toFixed(1)} && vTubo.z < ${(41.2 + OZ).toFixed(1)} && vTubo.x > ${(3 + OX).toFixed(1)} && vTubo.x < ${(23 + OX).toFixed(1)} && min(gl_FragColor.r, gl_FragColor.g) > 0.5) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(2.4, 1.75, 0.95), uAcesa); }`,
  } })
  const riscos = []; let riscada = true; casa.grupo.traverse((o) => o.isMesh && o.material === casa.corte.tinta && riscos.push(o))
  sala.cena.add(casa.grupo)
  const tom = new THREE.Color(1, 1, 1)
  /** Its light is baked by day: dusk and night are a tint over it. */
  const aHora = (h) => { uAcesa.value = h.escuro; tom.copy(c("#ffffff")).lerp(c("#8b86d6"), h.escuro * 0.8); for (const m of tons) m.color.copy(m.userData.cor).multiply(tom) }
  aHora(hora)
  const hora0 = sala.hora; sala.hora = (h) => { hora0(h); aHora(h) }

  // ---------------------------------------------------------------- the pictures in the frames (the Museu's works, the cats) and the channel on the TV
  for (const o of casa.marcas) {
    const u = o.userData
    if (u.tipo === "tela") o.add(new THREE.Mesh(new THREE.PlaneGeometry(u.largura, u.altura), sala.tela.mat))
    if (u.tipo !== "quadro") continue
    new THREE.TextureLoader().load(new URL(u.imagem, location.origin + "/stream/festa/casa/").pathname.replace(/^\/gatas/, "/stream/gatas"), (t) => {
      const a = t.image.width / t.image.height, b = u.largura / u.altura // fills the frame, cropped in the middle
      t.repeat.set(Math.min(1, b / a), Math.min(1, a / b)); t.offset.set((1 - t.repeat.x) / 2, (1 - t.repeat.y) / 2); t.anisotropy = 4
      const m = new THREE.MeshBasicMaterial({ map: t, color: c("#ffffff") }); m.userData.cor = c("#ffffff"); m.color.copy(tom)
      if (u.imagem.includes("gatas")) { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "vec4 k = texture2D(map, vMapUv); diffuseColor.rgb *= mix(vec3(0.72, 0.8, 1.0), k.rgb, k.a);") } } // a cut-out, on a pale blue
      tons.add(m); o.add(new THREE.Mesh(new THREE.PlaneGeometry(u.largura, u.altura), m))
    })
  }

  // ---------------------------------------------------------------- where one can walk: no wall, no furniture, no pool, and a way from the street
  const nx = Math.ceil((AREA.x1 - AREA.x0) / CEL), nz = Math.ceil((AREA.z1 - AREA.z0) / CEL), cheio = new Uint8Array(nx * nz), vai = new Uint8Array(nx * nz)
  const cel = (x, z) => { const i = Math.floor((x - AREA.x0) / CEL), j = Math.floor((z - AREA.z0) / CEL); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i }
  for (let i = 0; i < casa.solidos.length; i += 2) if (!portas.livre(casa.solidos[i], casa.solidos[i + 1])) for (const [a, b] of [[0, 0], [0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]]) { const q = cel(casa.solidos[i] + a, casa.solidos[i + 1] + b); if (q >= 0) cheio[q] = 1 }
  const A = casa.agua, naAgua = (x, z) => A && x > A.x0 - 0.15 && x < A.x1 + 0.15 && z > A.z0 - 0.15 && z < A.z1 + 0.15
  const fila = [cel(ENTRADA.x, ENTRADA.z)]; vai[fila[0]] = 1
  while (fila.length) { const q = fila.pop(), i = q % nx; for (const n of [i && q - 1, i < nx - 1 && q + 1, q - nx, q + nx]) if (n > 0 && n < vai.length && !vai[n] && !cheio[n] && !naAgua(AREA.x0 + ((n % nx) + 0.5) * CEL, AREA.z0 + (Math.floor(n / nx) + 0.5) * CEL)) { vai[n] = 1; fila.push(n) } }
  sala.marcarChao(AREA.x0, AREA.z0, AREA.x1, AREA.z1, (x, z) => { const q = cel(x, z); return q >= 0 && vai[q] === 1 })

  // ---------------------------------------------------------------- seats and who's already there
  const gente = [], P = new THREE.Vector3()
  for (const l of casa.lugares) {
    if (l.sentado !== undefined) { const b = { borda: bordaDaFesta(l.x, l.z), x: l.x, z: l.z, giro: l.giro, alto: Math.max(0, l.sentado - QUADRIL), texto: "Sentar", r: 1.3 }; sala.assentos.push(b); gente.push({ ...b, clipe: "sentado_falando", comodo: l.comodo }) }
    else if (FAZ[l.acao] && vai[cel(l.x, l.z)]) gente.push({ x: l.x, z: l.z, giro: l.giro, alto: 0, clipe: FAZ[l.acao], comodo: l.comodo })
  }
  sala.luzes(LUZES.map(([x, y, z, r]) => ({ p: new THREE.Vector3(x, y, z), cor: c("#ffc98a"), raio: r * 1.3, forca: 0.8 })))
  for (const m of casa.marcas) { // the dance floor and its DJ, who the live's own party brings by itself
    const u = m.userData; m.getWorldPosition(P)
    if (u.tipo === "dj") gente.push({ x: P.x, z: P.z + 0.75, giro: Math.PI, alto: 0, clipe: "danca", comodo: "pista" })
    if (u.tipo === "pista") for (const [a, b, g, n] of [[-2.6, 0.6, 0.5, "passinho"], [-1.5, 1.5, 2.4, "danca"], [1.3, 1.2, -0.5, "danca"], [2.5, 0.2, -2, "passinho"], [-0.4, 2.3, 0.1, "passinho"], [3.4, 1.9, 3.4, "danca"]]) gente.push({ x: P.x + a, z: P.z + b, giro: g, alto: 0, clipe: n, comodo: "pista" })
  }
  const onde = new THREE.Vector3(), olhar = new THREE.Vector3(), peito = new THREE.Vector3()
  return {
    ...k, id: "festa", sala, porta: { x: ENTRADA.x, z: ENTRADA.z }, entrada: { x: ENTRADA.x, z: ENTRADA.z + 0.6, giro: 0 }, filme: null, gente,
    passar() {}, sair() {},
    passo(camera, seg, eu) {
      { const perto = Math.hypot(camera.position.x - OX - 15, camera.position.z - OZ - 18) < 46; if (perto !== riscada) { riscada = perto; for (const o of riscos) o.visible = perto } } // from afar the ink is under a pixel: half the house for nothing
      sala.passo(camera, seg)
      if (eu) onde.set(eu.x, 1, eu.z); else { camera.getWorldDirection(olhar); onde.copy(camera.position).addScaledVector(olhar, 6) }
      { const s = Math.min(0.1, Math.max(0, seg - (this.antes ?? seg))), l = []; for (const p of pessoas()) if (!p.foi && !p.lugar) { const x = p.x - OX, z = p.z - OZ; if (x > -8 && x < 39 && z > -3 && z < 44) l.push({ x, z }) } portas.passo(s, l, eu && aoPorta) }
      vista.mirar(camera, peito.copy(onde).setY(1.3))
      longe.position.set(camera.position.x - OX, camera.position.y - OY, camera.position.z - OZ); onde.x -= OX; onde.z -= OZ
      casa.corte.atualizar(longe, onde, Math.min(0.1, Math.max(0, seg - (this.antes ?? seg)))); this.antes = seg
    },
  }
}
