# Films scripts/bomba/nuvem.html with headless Chromium on the GPU.
#   python3 scripts/bomba/filmar.py <folder> <scene> <seconds,…  |  from:to:fps> [width] [steps]
import asyncio, sys, base64, os, functools, threading, http.server, pathlib, glob
from playwright.async_api import async_playwright
pasta, cena, quais = sys.argv[1], int(sys.argv[2]), sys.argv[3]
larg = int(sys.argv[4]) if len(sys.argv) > 4 else 960; passos = int(sys.argv[5]) if len(sys.argv) > 5 else 150
if ":" in quais: a, b, f = map(float, quais.split(":")); ts = [a + i / f for i in range(round((b - a) * f))]
else: ts = [float(x) for x in quais.split(",")]
os.makedirs(pasta, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(pathlib.Path(__file__).parent)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROMIUM"), args=["--use-angle=gl-egl", "--ignore-gpu-blocklist", "--enable-gpu", "--no-sandbox"])
        pg = await b.new_page(); pg.on("pageerror", lambda e: print("ERRO", e)); pg.on("console", lambda m: print(m.text[:300]))
        await pg.goto(f"http://127.0.0.1:{srv.server_port}/nuvem.html?w={larg}" + ("&quadrado" if cena == 2 else "")); await pg.wait_for_function("window.pronto", timeout=40000)
        for i, t in enumerate(ts):
            u = await pg.evaluate("([c,t,p])=>quadro(c,t,{passos:p})", [cena, t, passos])
            open(f"{pasta}/{i:04d}.png", "wb").write(base64.b64decode(u.split(",")[1]))
        await b.close()
asyncio.run(main())
