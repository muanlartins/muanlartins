// Pisco: Luan as a plush mascot, the live's AI helper (2026-12-25, Luan asked for a cute little Claude to wear). An
// original character, never anyone's logo or mascot: a cream speech balloon, all of it its face, with petrol blue piping
// round its outline and a text cursor blinking on top. Modelled in Blender (scripts/pisco/modelar.py → pisco.glb, centimetres).
//
// - The head covers his, turning with his face tracker's transform; his own is painted over (`apagaCabelo`), as under
//   the Torcedor's. The plush is real fuzz: thin shells of the skin, each with fewer hairs than the one under it.
// - Its face plays his, by degrees: each eye closes with his, the mouth opens as he talks, and a smile lifts it all.
// - The antenna sways on a spring as he moves, and the cursor blinks as a text cursor does.
// - A knitted jumper with the three typing dots on his torso (the Torcedor's camisa.js; the dock's "Suéter", on).
// - "Pensar": it looks up while three typing dots bounce on its forehead. "Ideia": a hop, happy eyes, the cursor
//   shining and sparks off it. "Piscadinha": a wink.
//
// ?pisco-tam= its size (1.04), ?pisco-centro=x,y,z where its middle sits (cm from his face's centre; 0,0.4,-6).

import { criarCamisa } from "../torcedor/camisa.js"

export const filtros = [
  {
    id: "pisco",
    nome: "Pisco",
    jogo: "Efeitos",
    desenho: "pisco",
    acoes: [
      ["pensar", "", "Pensar"],
      ["ideia", "", "Ideia!"],
      ["piscadinha", "", "Piscadinha"],
    ],
    teclas: { p: "pensar", i: "ideia", o: "piscadinha" },
    opcoes: [["sueter", "Suéter", true]],
  },
]

const DURA = { pensar: 4.2, ideia: 2.4, piscadinha: 0.9 }
const CAMADAS = 12
const aprox = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))
const faixa = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)))
// up at `a`, held, down before `b` (seconds)
const janela = (t, a, b, borda = 0.2) => Math.min(faixa(t, a, a + borda), 1 - faixa(t, b - borda, b))

export async function criar(m) {
  const { THREE } = m
  const TAM = Number(m.q.get("pisco-tam") || 1.04)
  const CENTRO = new THREE.Vector3(...(m.q.get("pisco-centro") || "0,0.4,-6").split(",").map(Number))
  const cena = new THREE.Scene()
  cena.environment = m.roomEnv()
  cena.environmentIntensity = 0.62
  const luz = new THREE.DirectionalLight("#fff3e2", 1.15)
  luz.position.set(-3, 5, 6)
  const contra = new THREE.DirectionalLight("#9fd8ff", 1.1)
  contra.position.set(5, 2, -3)
  cena.add(luz, contra)

  // `grupo` is his head (a matrix), `corpo` inside it hops and squashes
  const grupo = new THREE.Group()
  grupo.matrixAutoUpdate = false
  grupo.visible = false
  const corpo = new THREE.Group()
  grupo.add(corpo)
  cena.add(grupo)
  const camisa = criarCamisa(m)
  camisa.vestir(roupa(), null)

  const st = {
    on: false,
    opts: { sueter: true },
    amt: 0,
    roupa: 0,
    acao: null,
    desde: 0,
    rosto: { olhos: [0.28, 0.28], sorriso: 0 },
    pisca: [0, 0],
    abre: 0,
    alegre: 0,
  }
  const p = {} // the model's parts by name

  /** The jumper as camisa.js's map: petrol blue stocking stitch, a yellow stripe and the typing dots on the chest. */
  function roupa() {
    const c = document.createElement("canvas")
    c.width = 1536
    c.height = 512
    const g = c.getContext("2d")
    // the map is stretched on him: a square on his chest is 2.1 times as tall here
    g.scale(1, 2.1)
    const cor = (x, y) => {
      for (const i of [-1, 0, 1]) if (Math.hypot(x - 768 - i * 58, y - 112) < 20) return ["#fff0d2", "#dcc7a0"]
      return y > 162 && y < 180 ? ["#f7c04a", "#d29a2b"] : ["#2b98a8", "#1d7482"]
    }
    g.fillStyle = "#175f6b"
    g.fillRect(0, 0, 1536, 250)
    // each stitch a V: two slanted strokes, a dark one under a light one
    g.lineCap = "round"
    for (let y = -4; y < 250; y += 5)
      for (let x = 0; x < 1536; x += 6) {
        const [claro, escuro] = cor(x + 3, y + 3)
        for (const [tom, larg, dy] of [[escuro, 3, 0.8], [claro, 2.1, 0]]) {
          g.strokeStyle = tom
          g.lineWidth = larg
          g.beginPath()
          g.moveTo(x + 0.6, y + dy)
          g.lineTo(x + 3, y + 4 + dy)
          g.lineTo(x + 5.4, y + dy)
          g.stroke()
        }
      }
    const t = new THREE.CanvasTexture(c)
    // (camisa.js writes the map's values to the screen as they are)
    t.colorSpace = THREE.NoColorSpace
    t.anisotropy = 8
    return t
  }

  /** Fuzz on a mesh: `CAMADAS` copies pushed out along the normals, each keeping fewer and thinner hairs. */
  function pelo(malha, altura, fio) {
    for (let i = 1; i <= CAMADAS; i++) {
      const k = i / CAMADAS
      const mat = malha.material.clone()
      mat.onBeforeCompile = (s) => {
        s.uniforms.uK = { value: k }
        s.uniforms.uAlto = { value: altura }
        s.uniforms.uFio = { value: fio }
        s.vertexShader = s.vertexShader
          .replace("#include <common>", "#include <common>\nuniform float uK, uAlto;\nvarying vec3 vPelo;")
          .replace(
            "#include <begin_vertex>",
            `vPelo = position;
             // short on the face, so its eyes and mouth stay clear
             float rosto = smoothstep(3.0, 7.0, position.z) * (1.0 - smoothstep(0.75, 1.0, length(position.xy / vec2(11.5, 9.0))));
             float alto = uAlto * uK * mix(1.0, 0.3, rosto);
             vec3 transformed = position + normal * alto + vec3(0.0, -0.45, 0.0) * alto * uK;`,
          )
        s.fragmentShader = s.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
             uniform float uK, uFio;
             varying vec3 vPelo;
             vec3 sorte(vec3 c) { c = fract(c * vec3(0.1031, 0.1030, 0.0973)); c += dot(c, c.yxz + 33.33); return fract((c.xxy + c.yxx) * c.zyx); }`,
          )
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
             vec3 celula = floor(vPelo * uFio), dentro = fract(vPelo * uFio) - 0.5;
             vec3 acaso = sorte(celula + 100.0);
             if (acaso.x < uK * 0.92 || length(dentro - (acaso - 0.5) * 0.45) > 0.62 * (1.0 - uK * 0.6)) discard;
             diffuseColor.rgb *= mix(0.84, 1.1, uK) * (0.92 + 0.16 * acaso.y);`,
          )
      }
      mat.customProgramCacheKey = () => "pisco-pelo"
      const casca = new THREE.Mesh(malha.geometry, mat)
      malha.add(casca)
    }
  }

  const pontos = []
  const faiscas = []
  const gltf = await new m.GLTFLoader().loadAsync(new URL("./pisco.glb", import.meta.url).href)
  gltf.scene.traverse((o) => (p[o.name] = o))
  corpo.add(gltf.scene)
  p.Cursor.material.emissive.set("#ffc93d")
  p.Cursor.material.toneMapped = false
  pelo(p.Corpo, 0.9, 4.6)
  const HASTE = p.Haste.rotation.clone()
  const REPOUSO = Object.fromEntries(["OlhoE", "OlhoD", "BrilhoE", "BrilhoD"].map((n) => [n, p[n].position.clone()]))

  const bolinha = new THREE.SphereGeometry(1, 24, 16)
  const azul = new THREE.MeshStandardMaterial({ color: "#17707f", roughness: 0.45 })
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(bolinha, azul)
    b.visible = false
    corpo.add(b)
    pontos.push(b)
  }
  // the sparks: four-pointed, off the cursor
  const forma = new THREE.Shape()
  for (let i = 0; i < 8; i++) {
    const g = (i / 8) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.32 : 1
    forma[i ? "lineTo" : "moveTo"](Math.cos(g) * r, Math.sin(g) * r)
  }
  const estrela = new THREE.ExtrudeGeometry(forma, { depth: 0.18, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 })
  const dourado = new THREE.MeshStandardMaterial({ color: "#ffd75e", emissive: "#ffb820", emissiveIntensity: 0.6, roughness: 0.35 })
  for (let i = 0; i < 9; i++) {
    const e = new THREE.Mesh(estrela, dourado)
    e.visible = false
    corpo.add(e)
    faiscas.push(e)
  }

  const peso = (o, nome, v) => {
    const i = o?.morphTargetDictionary?.[nome]
    if (i !== undefined) o.morphTargetInfluences[i] = v
  }

  // ---------- his face, by degrees ----------
  function lerRosto(dt) {
    const fl = m.faceLm
    if (!fl || !m.headSeen) return
    const asp = (m.video?.videoWidth || 16) / (m.video?.videoHeight || 9)
    const d = (i, j) => Math.hypot((fl[i].x - fl[j].x) * asp, fl[i].y - fl[j].y)
    const r = st.rosto
    const abre = d(13, 14) / (d(10, 152) || 1)
    st.abre = aprox(st.abre, faixa(abre, 0.02, 0.13), dt, 0.045)
    // each eye against its own open self, learnt while it's open
    const olho = [d(159, 145) / (d(33, 133) || 1), d(386, 374) / (d(362, 263) || 1)]
    olho.forEach((v, i) => {
      if (v > r.olhos[i] * 0.7) r.olhos[i] = aprox(r.olhos[i], v, dt, 3)
      st.pisca[i] = aprox(st.pisca[i], 1 - faixa(v / r.olhos[i], 0.45, 0.72), dt, 0.03)
    })
    // the smile against his resting mouth, as the Torcedor's
    const larga = d(61, 291) / (d(234, 454) || 1)
    if (!r.sorriso) r.sorriso = larga
    r.sorriso = aprox(r.sorriso, larga, dt, larga < r.sorriso ? 0.8 : 60)
    st.alegre = aprox(st.alegre, faixa(larga / r.sorriso, 1.07 + 0.06 * st.abre, 1.2 + 0.06 * st.abre), dt, 0.12)
  }

  // ---------- the antenna's spring: its tip chases where the head holds it ----------
  const ponta = new THREE.Vector3(), vel = new THREE.Vector3(), alvo = new THREE.Vector3(), inv = new THREE.Matrix4()
  let solta = false
  function balancar(dt) {
    alvo.set(0, 22, 0.5).applyMatrix4(grupo.matrix)
    if (!solta || ponta.distanceTo(alvo) > 25) {
      ponta.copy(alvo)
      vel.set(0, 0, 0)
      solta = true
    }
    for (let n = 0; n < 3; n++) {
      const h = Math.min(dt, 0.05) / 3
      vel.addScaledVector(alvo.clone().sub(ponta), 210 * h).multiplyScalar(Math.exp(-6.5 * h))
      ponta.addScaledVector(vel, h)
    }
    const l = ponta.clone().applyMatrix4(inv.copy(grupo.matrix).invert())
    const lim = (v) => Math.max(-0.7, Math.min(0.7, v))
    p.Haste.rotation.set(HASTE.x + lim((l.z - 0.5) / 10), HASTE.y, HASTE.z - lim(l.x / 10))
  }

  function animar(now, dt) {
    const s = now / 1000
    const t = st.acao ? (now - st.desde) / 1000 : 0
    if (st.acao && t > DURA[st.acao]) st.acao = null
    const pensa = st.acao === "pensar" ? janela(t, 0, DURA.pensar, 0.3) : 0
    const ideia = st.acao === "ideia" ? janela(t, 0, DURA.ideia, 0.18) : 0
    const pisca = st.acao === "piscadinha" ? janela(t, 0, DURA.piscadinha, 0.13) : 0

    // the eyes: his blinks, happy over them, the wink on one
    const feliz = Math.max(ideia, st.alegre)
    ;["E", "D"].forEach((lado, i) => {
      // the camera isn't mirrored: his right eye (33) is on the picture's left, the model's E
      const f = Math.max(feliz, lado === "D" ? pisca : 0)
      const fecha = st.pisca[i] * (1 - f)
      peso(p[`Olho${lado}`], "feliz", f)
      peso(p[`Olho${lado}`], "piscar", fecha)
      const olhar = [pensa * 0.75, pensa * 0.95]
      const olho = p[`Olho${lado}`], brilho = p[`Brilho${lado}`]
      olho.position.copy(REPOUSO[`Olho${lado}`]).add(alvo.set(olhar[0], olhar[1], 0))
      brilho.position.copy(REPOUSO[`Brilho${lado}`]).add(alvo.set(olhar[0] * 1.3, olhar[1] * 1.15, 0))
      brilho.visible = f + fecha < 0.35
    })
    const abre = Math.max(st.abre, ideia * 0.85) * (1 - pensa * 0.8)
    const sorri = Math.max(st.alegre, ideia, pisca) * (1 - abre * 0.5)
    for (const o of [p.Boca, p.Lingua]) {
      peso(o, "aberta", abre)
      peso(o, "sorriso", sorri)
    }
    p.Lingua.visible = abre > 0.25

    // the cursor: on 0.6 s, off 0.45 (dim, never gone); quick while it thinks, shining with an idea
    const ciclo = pensa > 0.5 ? 0.42 : 1.05
    const aceso = ideia > 0 || s % ciclo < ciclo * 0.57
    const mat = p.Cursor.material
    mat.emissiveIntensity = aprox(mat.emissiveIntensity, ideia > 0 ? 1.5 : aceso ? 0.75 : 0.02, dt, 0.035)
    const tom = aprox(mat.color.r, aceso ? 1 : 0.68, dt, 0.035)
    mat.color.setRGB(tom, tom * 0.76, tom * 0.2)
    p.Cursor.scale.setScalar(1 + 0.28 * ideia)

    // breathing, and the idea's hop: down, up stretched, down squashed
    let y = 0, estica = 0.006 * Math.sin(s * 2.1)
    if (st.acao === "ideia") {
      if (t < 0.14) estica -= 0.09 * Math.sin((t / 0.14) * Math.PI * 0.5)
      else if (t < 0.56) {
        const k = (t - 0.14) / 0.42
        y = 3.2 * 4 * k * (1 - k)
        estica += 0.07 * Math.cos(k * Math.PI * 2)
      } else estica -= 0.08 * Math.exp(-(t - 0.56) * 7) * Math.cos((t - 0.56) * 22)
    }
    corpo.position.y = y
    corpo.scale.set(1 - estica * 0.6, 1 + estica, 1 - estica * 0.6)
    corpo.rotation.z = -0.07 * pensa * (1 + 0.25 * Math.sin(s * 1.7))

    pontos.forEach((b, i) => {
      const on = m.easeOutBack(faixa(t, 0.12 + i * 0.13, 0.42 + i * 0.13)) * (pensa > 0 ? Math.min(1, pensa * 1.5) : 0)
      b.visible = on > 0.01
      const pulo = Math.max(0, Math.sin((t - i * 0.17) * 5.6))
      b.position.set((i - 1) * 3, 7.0 + pulo * 1.2, 11.2 - pulo * 0.5)
      b.scale.setScalar(Math.max(0.001, 0.95 * on))
    })
    faiscas.forEach((e, i) => {
      const k = st.acao === "ideia" ? (t - 0.3 - (i % 3) * 0.07) / 1.15 : -1
      e.visible = k > 0 && k < 1
      if (!e.visible) return
      const g = Math.PI * (0.02 + (0.96 * i) / (faiscas.length - 1)), sai = 1 - (1 - k) ** 3
      const r = 3 + sai * (9 + (i % 3) * 2.5)
      e.position.set(Math.cos(g) * r, 17 + Math.sin(g) * r * 0.55 - k * k * 5, 3)
      e.rotation.z = k * (i % 2 ? 2.6 : -2.6)
      e.scale.setScalar(1.25 * Math.min(1, k * 8) * (1 - k ** 3))
    })
  }

  const local = new THREE.Matrix4(), giro = new THREE.Quaternion(), escala = new THREE.Vector3()
  return {
    gorro: false,
    // His face and hands come back over the plush body; the head is drawn after them.
    porCima: true,
    get apagaCabelo() {
      return Math.min(1, st.amt * 1.5)
    },
    ligar() {
      if (st.on) return
      st.on = true
      st.amt = st.roupa = 0
      st.acao = null
      solta = false
    },
    desligar() {
      st.on = false
      st.acao = null
      grupo.visible = false
      camisa.colocar(0)
    },
    opcoes(o) {
      if (o.sueter !== undefined) st.opts.sueter = !!o.sueter
    },
    acao(id, now) {
      if (!DURA[id] || st.acao) return
      st.acao = id
      st.desde = now
    },
    ocupado: () => !!st.acao,
    pronto: () => true,
    quer: () => ({ rosto: true, maos: true, corpo: true, tronco: st.opts.sueter, ombros: st.opts.sueter }),
    atualizar(now, dt) {
      if (!st.on) return
      const cab = m.cabeca
      grupo.visible = !!cab
      if (cab) {
        st.amt = Math.min(1, st.amt + dt / 0.45)
        const k = TAM * Math.max(0.001, m.easeOutBack(st.amt))
        grupo.matrix.multiplyMatrices(cab, local.compose(CENTRO, giro, escala.set(k, k, k)))
        grupo.matrixWorldNeedsUpdate = true
        lerRosto(dt)
        balancar(dt)
      } else solta = false
      animar(now, dt)
      const veste = st.opts.sueter && st.amt > 0.5
      st.roupa = veste ? Math.min(1, st.roupa + dt / 0.7) : Math.max(0, st.roupa - dt / 0.2)
      camisa.colocar(st.roupa)
    },
    desenhar(fase, R) {
      if (fase === "atras" && st.roupa > 0 && m.faceLm) {
        R.renderer.render(camisa.mesh, R.ortho)
        R.maosPorCima()
      }
      // after the cut-out, as the Juiz's wig: in the scenes that keep only him, the antenna and the fuzz would go
      if (fase !== "depoisRecorte" || !grupo.visible) return
      R.renderer.clearDepth()
      R.renderer.render(cena, R.headCam)
      R.maosPorCima()
    },
    hud: () => `pisco ${st.amt.toFixed(2)} · boca ${st.abre.toFixed(2)} · olhos ${st.pisca.map((v) => v.toFixed(2)).join("/")} · sorriso ${st.alegre.toFixed(2)}${st.acao ? ` · ${st.acao}` : ""}`,
    get estado() {
      return { pisco: { amt: st.amt, abre: st.abre, pisca: [...st.pisca], alegre: st.alegre, roupa: st.roupa, acao: st.acao } }
    },
  }
}
