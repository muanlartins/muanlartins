"""The channel's own music, rendered offline to a WAV: the RLCS pre-show's loop (public/stream/rlcs-apresentacao/
musica.js: 118 BPM, levels 0 pad, 1 + bass and hats, 2 + kick and clap, 3 + arpeggio), for a reel's soundtrack
(Luan, 2026-12-13, on the oito-a-nove reel: "uma trilha nossa, sintetizada", never someone's music). The same code the
page plays live, through an OfflineAudioContext in headless Chromium; the plan says the level from each second on.

    uv run --no-project --with playwright python3 scripts/musica_offline.py --plano "0:1,4.5:3,20:0" \\
        --segundos 40 --saida musica.wav

A beat takes the level in force when it starts, so a change lands on the next beat. The loop fades in over 1.5 s:
--antes starts it that many seconds early and cuts them off, so second 0 already plays at full level.
"""
import argparse
import asyncio
import base64
import functools
import http.server
import os
import pathlib
import socketserver
import threading

from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEPS = pathlib.Path.home() / ".local/lib/chromium-deps/root/usr/lib/x86_64-linux-gnu"

PAGINA = """<!doctype html><meta charset="utf-8"><script type="module">
import { criarMusica, BATIDA } from "/stream/rlcs-apresentacao/musica.js"
window.renderizar = async (dur, antes, plano, volume) => {
  const sr = 48000
  const ctx = new OfflineAudioContext(2, Math.ceil(sr * (dur + antes)), sr)
  const m = criarMusica(ctx, ctx.destination, { volume })
  m.iniciar(0)
  for (let b = 0; b * BATIDA < dur + antes + 1; b++) {
    const tb = b * BATIDA
    let nv = plano[0][1]
    for (const [a, v] of plano) if (tb - antes >= a - 1e-6) nv = v
    m.nivel(nv)
    m.agendarAte(tb + 1e-4)
  }
  const buf = await ctx.startRendering()
  const n = buf.length - Math.round(antes * sr), canais = [buf.getChannelData(0), buf.getChannelData(1)]
  const dv = new DataView(new ArrayBuffer(44 + n * 4))
  const s = (o, t) => [...t].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)))
  s(0, "RIFF"); dv.setUint32(4, 36 + n * 4, true); s(8, "WAVE"); s(12, "fmt "); dv.setUint32(16, 16, true)
  dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * 4, true)
  dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); s(36, "data"); dv.setUint32(40, n * 4, true)
  const a0 = Math.round(antes * sr)
  for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++)
    dv.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, canais[c][a0 + i])) * 32767, true)
  let bin = ""
  const u8 = new Uint8Array(dv.buffer)
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000))
  return btoa(bin)
}
window.__pronto = true
</script>"""


class Pasta(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_GET(self):
        if self.path.startswith("/__musica.html"):
            body = PAGINA.encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()


def chrome():
    achados = sorted(pathlib.Path.home().glob(".cache/ms-playwright/chromium-*/chrome-linux64/chrome"))
    return str(achados[-1]) if achados else None


async def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--plano", required=True, help='"second:level,…" (levels 0-3)')
    ap.add_argument("--segundos", type=float, required=True)
    ap.add_argument("--saida", required=True)
    ap.add_argument("--antes", type=float, default=2.0)
    ap.add_argument("--volume", type=float, default=0.5)
    ap.add_argument("--porta", type=int, default=8841)  # never 4455 (OBS's)
    a = ap.parse_args()
    plano = [[float(x), int(y)] for x, y in (p.split(":") for p in a.plano.split(","))]
    if DEPS.exists():
        os.environ["LD_LIBRARY_PATH"] = f"{DEPS}:{os.environ.get('LD_LIBRARY_PATH', '')}"
    handler = functools.partial(Pasta, directory=str(ROOT / "public"))
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", a.porta), handler) as srv:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=chrome())
            pg = await b.new_page()
            pg.on("pageerror", lambda e: print("erro na página:", e))
            await pg.goto(f"http://127.0.0.1:{a.porta}/__musica.html")
            await pg.wait_for_function("window.__pronto === true", timeout=30000)
            wav = await pg.evaluate("([d, an, pl, v]) => window.renderizar(d, an, pl, v)",
                                    [a.segundos, a.antes, plano, a.volume])
            await b.close()
        srv.shutdown()
    pathlib.Path(a.saida).write_bytes(base64.b64decode(wav))
    print(a.saida)


if __name__ == "__main__":
    asyncio.run(main())
