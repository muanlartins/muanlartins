// Terraria's textures as PNG, for scripts/terraria_arte.py: reads the game's XNB files (LZX-compressed Texture2D)
// with xnb.js (github.com/lybell-art/xnb-js), installed outside the repository:
//   npm install --prefix ~/.local/share/muanlartins/terraria-extract xnb@1.3.0-a
//   node scripts/terraria_xnb.mjs <out dir> <file.xnb>...    one <name>.png per file; reads the game's files only.
import fs from "node:fs/promises"
import { createRequire } from "node:module"
import os from "node:os"
import path from "node:path"

const require = createRequire(path.join(os.homedir(), ".local/share/muanlartins/terraria-extract/package.json"))
const XNB = require("xnb")

const [out, ...files] = process.argv.slice(2)
await fs.mkdir(out, { recursive: true })
const quiet = console.log
console.log = () => {}
for (const file of files) {
  const parts = await XNB.unpackToFiles(await fs.readFile(file), { contentOnly: true, fileName: path.basename(file, ".xnb") })
  const png = parts.find((part) => part.extension === "png")
  if (!png) throw new Error(`${file}: no texture in it`)
  const data = png.data instanceof Blob ? Buffer.from(await png.data.arrayBuffer()) : png.data
  await fs.writeFile(path.join(out, `${path.basename(file, ".xnb")}.png`), data)
}
console.log = quiet
