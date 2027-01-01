// The seats of the later rooms, read off their models for the server: node scripts/mundo/blender/assentos.mjs
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
const M = join(process.env.HOME, ".local/share/muanlartins/mundo/modelos"), r = {}
for (const id of ["tribunal", "escola", "teatro", "estudio", "analise", "consultorio"]) {
  const b = readFileSync(join(M, `sala-${id}.glb`)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), pai = {}
  j.nodes.forEach((n, i) => n.children?.forEach((f) => (pai[f] = i)))
  const mundo = (i) => { const n = j.nodes[i], p = pai[i] === undefined ? [0, 0, 0] : mundo(pai[i]), q = n.rotation ?? [0, 0, 0, 1], g = 2 * Math.atan2(q[1], q[3]), [x, , z] = n.translation ?? [0, 0, 0], c = Math.cos(p[2]), s = Math.sin(p[2]); return [p[0] + x * c + z * s, p[1] - x * s + z * c, p[2] + g] }
  r[id] = j.nodes.flatMap((n, i) => { if (n.extras?.tipo !== "assento") return []; const [x, z, g] = mundo(i), a = (g + n.extras.giro) * 180 / Math.PI; return [[+x.toFixed(2), +z.toFixed(2), Math.round(((a + 180) % 360 + 360) % 360 - 180), +(n.extras.alto + 0.04).toFixed(2)]] })
}
writeFileSync(join(import.meta.dirname, "../servidor/assentos.js"), `// Written by blender/assentos.mjs from the rooms' models: each seat's x, z, degrees and height, in the room's metres.\nexport const DAS_SALAS = {\n${Object.entries(r).map(([k, l]) => `  ${k}: [${l.map((a) => `[${a.join(", ")}]`).join(", ")}],`).join("\n")}\n}\n`)
console.log(Object.entries(r).map(([k, l]) => `${k} ${l.length}`).join(", "))
