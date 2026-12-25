// node scripts/podio/auditoria.mjs <seconds> [URL extra]: the whole ceremony without drawing it, every frame's feet,
// hands and bodies measured, and what's wrong with them told in numbers: feet that slide or leave the floor, bodies
// through each other or through the podium, hands through a chest, poses that jump. ~2 min.
import { writeFileSync } from "node:fs"
import { FPS, abrir, navegador } from "./pagina.mjs"
const [seg = "134", extra = ""] = process.argv.slice(2)
const b = await navegador()
const p = await abrir(b, `semtorcida=1${extra ? `&${extra}` : ""}`)
await p.pg.evaluate(() => {
  const P = window.__podio
  P.estado.cego = true
  const { THREE } = P
  const v = new THREE.Vector3()
  const NOMES = { peL: "J_Bip_L_Foot", peR: "J_Bip_R_Foot", ddL: "J_Bip_L_ToeBase", ddR: "J_Bip_R_ToeBase", mL: "J_Bip_L_Hand", mR: "J_Bip_R_Hand", cab: "J_Bip_C_Head", qd: "J_Bip_C_Hips", pt: "J_Bip_C_UpperChest", jL: "J_Bip_L_LowerLeg", jR: "J_Bip_R_LowerLeg", cL: "J_Bip_L_LowerArm", cR: "J_Bip_R_LowerArm" }
  window.__auditar = () =>
    P.atores
      .filter((a) => !a.daPlateia && a.v && a.visivel)
      .map((a) => {
        a.__o ??= Object.fromEntries(Object.entries(NOMES).map(([k, n]) => [k, a.v.raiz.getObjectByName(n)]))
        a.v.raiz.updateMatrixWorld(true)
        const o = { h: a.pes?.alturas ?? null, q: a.login, x: a.x, y: a.y, z: a.z, g: a.giro, c: a.clipe, r: !!a.rota, d: !!a.depois }
        for (const [k, osso] of Object.entries(a.__o)) if (osso) o[k] = osso.getWorldPosition(v).toArray().map((n) => +n.toFixed(4))
        return o
      })
})
const quadros = []
const t0 = p.t
for (let n = 0; n < Number(seg) * FPS; n += 60)
  quadros.push(
    ...(await p.pg.evaluate(
      async ([de, quantos, passo]) => {
        const r = []
        for (let i = 1; i <= quantos; i++) {
          await window.__relogio.avancar(de + i * passo)
          r.push({ t: +window.__podio.estado.t.toFixed(3), f: window.__podio.fase, a: window.__auditar() })
        }
        return r
      },
      [t0 + (n * 1000) / FPS, Math.min(60, Number(seg) * FPS - n), 1000 / FPS],
    )),
  )
if (process.env.PASSOS) console.log(await p.pg.evaluate(() => window.__podio.atores.filter((a) => a.v && !a.daPlateia).map((a) => `${a.login} ${a.andar} ${a.nomAndar.toFixed(2)} → ${a.velAndar.toFixed(2)} | ${a.correr} ${a.nomCorrer.toFixed(2)} → ${a.velCorrer.toFixed(2)}`).join("\n")))
const degraus = await p.pg.evaluate(() => Object.values(window.__podio.degraus).map((d) => ({ n: d.n, x: d.x, w: d.w, h: d.h, l: d.pessoas.map((q) => q.login) })))
await b.close()
if (process.env.GUARDAR) writeFileSync(process.env.GUARDAR, JSON.stringify({ degraus, quadros }))

const FRENTE = 0.675
const chao = (x, z) => (Math.abs(z) > FRENTE ? 0 : (degraus.find((d) => Math.abs(x - d.x) < d.w / 2)?.h ?? 0))
const chaoDoPe = (x, z) => {
  const d = degraus.find((d) => Math.abs(x - d.x) < d.w / 2)
  return !d || z > FRENTE + 0.05 || z < -FRENTE - 0.42 ? 0 : z > -FRENTE - 0.045 ? d.h : d.h / 2
}
const dt = 1 / FPS
const por = new Map()
quadros.forEach((q, i) => q.a.forEach((a) => (por.get(a.q) ?? por.set(a.q, []).get(a.q)).push({ ...a, i, t: q.t, f: q.f })))
const pct = (v, k) => (v.length ? [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * k))] : 0)
const cm = (x) => (x * 100).toFixed(1)
const eventos = []
const linhas = []
for (const [quem, fs] of por) {
  // each foot's two ends over the floor under them, 0 with the sole flat
  const pontas = (f) =>
    ["L", "R"].flatMap((S, i) => [["pe", 0], ["dd", 1]].map(([o, k]) => ({ y: f[o + S][1] - chaoDoPe(f[o + S][0], f[o + S][2]) - (f.h?.[i]?.[k] ?? 0.1), p: f[o + S] })))
  const desl = { anda: [], parado: [], gira: [] }
  let fundo = 0, solto = 0, pares = 0
  const salto = []
  for (let k = 1; k < fs.length; k++) {
    const a = fs[k - 1], c = fs[k]
    if (c.i !== a.i + 1) continue
    if (Math.hypot(c.x - a.x, c.z - a.z) > 0.4) continue // put somewhere else by the script
    const gira = Math.abs(Math.atan2(Math.sin(c.g - a.g), Math.cos(c.g - a.g))) / dt > 0.5
    const agora = pontas(c), antes = pontas(a)
    const apoio = agora.reduce((m, x, i) => (x.y < agora[m].y ? i : m), 0)
    const h = agora[apoio].y
    pares++
    if (h < -0.03) fundo++
    if (h > 0.04 && !c.d) solto++
    // whichever end carries the weight, once it has come down
    if (h < 0.025 && antes[apoio].y < 0.025) desl[c.r ? "anda" : gira ? "gira" : "parado"].push(Math.hypot(agora[apoio].p[0] - antes[apoio].p[0], agora[apoio].p[2] - antes[apoio].p[2]) / dt)
    // a joint thrown further in a frame than the frame before and after: a pop
    if (k > 1 && fs[k - 2].i === a.i - 1)
      for (const o of ["mL", "mR", "cab", "qd", "peL", "peR", "jL", "jR"]) {
        const z = fs[k - 2]
        const ac = Math.hypot(...[0, 1, 2].map((e) => c[o][e] - 2 * a[o][e] + z[o][e]))
        if (ac > 0.075 && ac < 2) { salto.push(ac); eventos.push([c.t, `tranco ${o} ${cm(ac)} cm`, quem, c.c, c.f]) }
      }
  }
  linhas.push([quem, pares, ...["anda", "parado", "gira"].map((m) => `${cm(pct(desl[m], 0.5))}/${cm(pct(desl[m], 0.9))}`), `${((fundo / pares) * 100).toFixed(1)}%`, `${((solto / pares) * 100).toFixed(1)}%`, salto.length])
}
console.log("pé de apoio, cm/s (mediana/p90)\nquem | quadros | andando | parado | girando | pé enterrado >3 cm | os dois no ar >4 cm | trancos")
for (const l of linhas) console.log(l.join(" | "))
// bodies: through each other, through the podium; a hand through a chest
const perto = new Map()
const nota = (tipo, q, quanto, t, f) => {
  const k = `${tipo} · ${q}`
  const e = perto.get(k) ?? perto.set(k, { n: 0, pior: quanto, de: t, ate: t, f }).get(k)
  e.n++
  e.ate = t
  if (quanto < e.pior) Object.assign(e, { pior: quanto, em: t })
}
for (const { t, f, a } of quadros) {
  for (let i = 0; i < a.length; i++) {
    const p = a[i]
    // the body's middle over the floor it's on: inside a step taller than where they stand
    for (const d of degraus) {
      const dentro = Math.min(d.w / 2 + 0.12 - Math.abs(p.x - d.x), FRENTE + 0.12 - Math.abs(p.z))
      if (dentro > 0 && p.y < d.h - 0.06 && !p.r) nota("corpo dentro do degrau", `${p.q} (${d.n}º)`, -dentro, t, f)
      for (const S of ["peL", "peR", "ddL", "ddR"]) {
        const [x, y, z] = p[S] ?? [99, 9, 9]
        const fundo = Math.min(d.w / 2 - Math.abs(x - d.x), FRENTE - Math.abs(z), d.h - y)
        if (fundo > 0.05) nota("pé dentro do degrau", `${p.q} (${d.n}º)`, -fundo, t, f)
      }
    }
    // the ropes' posts either side of the carpet (scripts/podio/blender/arena.py)
    for (const x of [-1.22, 1.22]) for (const z of [-6.6, -5.35, -4.1, -2.85]) if (Math.hypot(p.x - x, p.z - z) < 0.34) nota("corpo no pedestal da corda", p.q, Math.hypot(p.x - x, p.z - z), t, f)
    if (Math.abs(Math.abs(p.x) - 1.22) < 0.2 && p.z > -6.6 && p.z < -2.85) nota("corpo na corda", p.q, 0.2, t, f)
    for (let j = 0; j < a.length; j++) {
      if (i === j) continue
      const q = a[j]
      const dist = Math.hypot(p.pt[0] - q.pt[0], p.pt[2] - q.pt[2])
      if (j > i && Math.abs(p.y - q.y) < 0.8 && dist < 0.42) nota("corpos juntos", `${p.q} × ${q.q}`, dist, t, f)
      for (const M of ["mL", "mR", "cL", "cR"]) {
        const h = p[M]
        const k = Math.max(0, Math.min(1, (h[1] - q.qd[1]) / (q.cab[1] - q.qd[1] || 1)))
        const e = [0, 1, 2].map((c) => q.qd[c] + (q.cab[c] - q.qd[c]) * k)
        const r = Math.hypot(h[0] - e[0], h[1] - e[1], h[2] - e[2])
        if (r < 0.15) nota("braço dentro do outro", `${p.q} → ${q.q}`, r, t, f)
      }
    }
    for (const M of ["mL", "mR"]) {
      const h = p[M]
      const m = [0, 1, 2].map((c) => (p.qd[c] + p.pt[c]) / 2)
      const r = Math.hypot(h[0] - m[0], h[2] - m[2])
      if (r < 0.09 && h[1] > p.qd[1] - 0.05 && h[1] < p.pt[1] + 0.12) nota("mão dentro do próprio tronco", p.q, r, t, f)
    }
  }
}
console.log("\ncolisões (quadros · pior · quando)")
for (const [k, e] of [...perto].sort((a, b) => b[1].n - a[1].n).slice(0, 40)) console.log(`${String(e.n).padStart(5)}  ${k}: ${cm(e.pior)} cm em ${(e.em ?? e.de).toFixed(1)} s (${e.f}), ${e.de.toFixed(1)}–${e.ate.toFixed(1)}`)
console.log(`\ntrancos: ${eventos.length}`)
for (const e of eventos.filter((e) => !/ \d{3,}\./.test(e[1])).slice(0, Number(process.env.TRANCOS ?? 40))) console.log(e[0].toFixed(2), ...e.slice(1))
