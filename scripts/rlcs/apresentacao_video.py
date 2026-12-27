#!/usr/bin/env python3
"""A preview video of the RLCS pre-show (public/stream/fitas/rlcs.html, or any fita on the kit), with its sound.

Opens the page with ?captura in headless Chromium, moves its clock frame by frame (window.__captura.avancar), takes
each frame as a JPEG into ffmpeg, then renders the sounds it played offline (the same recipes, som.js) and puts them
under the picture. Never while Luan is live: it takes the CPU for a few minutes.

  uv run --no-project --with playwright python3 scripts/rlcs/apresentacao_video.py \\
      --url "http://127.0.0.1:8817/stream/fitas/rlcs.html?serie=final" --saida previa.mp4 [--segundos 90]

The page plays until its last slide (or the segment's, with ?segmento=) and stops there; --segundos cuts it short.
"""
import argparse
import asyncio
import base64
import os
import pathlib
import subprocess
import tempfile

from playwright.async_api import async_playwright

DEPS = pathlib.Path.home() / ".local/lib/chromium-deps/root/usr/lib/x86_64-linux-gnu"


def chrome():
    achados = sorted(pathlib.Path.home().glob(".cache/ms-playwright/chromium-*/chrome-linux64/chrome"))
    return str(achados[-1]) if achados else None


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", required=True)
    ap.add_argument("--saida", required=True)
    ap.add_argument("--segundos", type=float, default=600)
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--largura", type=int, default=1280)
    a = ap.parse_args()
    url = a.url + ("&" if "?" in a.url else "?") + "captura"
    if DEPS.exists():
        os.environ["LD_LIBRARY_PATH"] = f"{DEPS}:{os.environ.get('LD_LIBRARY_PATH', '')}"
    altura = a.largura * 9 // 16
    with tempfile.TemporaryDirectory() as tmp:
        mudo = os.path.join(tmp, "mudo.mp4")
        ff = subprocess.Popen(
            ["ffmpeg", "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", str(a.fps), "-c:v", "mjpeg", "-i", "-",
             "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "veryfast", mudo],
            stdin=subprocess.PIPE,
        )
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=chrome())
            pg = await b.new_page(viewport={"width": a.largura, "height": altura})
            pg.on("pageerror", lambda e: print("erro na página:", e))
            await pg.goto(url)
            await pg.wait_for_function("window.__pronto === true", timeout=30000)
            await pg.wait_for_timeout(2500)  # the pictures
            n = 0
            fim_em = None
            while True:
                t = (n + 1) / a.fps
                acabou = await pg.evaluate(f"window.__captura.avancar({t})")
                ff.stdin.write(await pg.screenshot(type="jpeg", quality=88))
                n += 1
                if acabou and fim_em is None:
                    fim_em = t + 1.5  # hold the last slide a moment
                if (fim_em and t >= fim_em) or t >= a.segundos:
                    break
                if n % (a.fps * 10) == 0:
                    print(f"{t:.0f} s")
            dur = n / a.fps
            wav64 = await pg.evaluate(f"window.__captura.renderizarSom({dur})")
            await b.close()
        ff.stdin.close()
        ff.wait()
        wav = os.path.join(tmp, "som.wav")
        with open(wav, "wb") as f:
            f.write(base64.b64decode(wav64))
        subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-y", "-i", mudo, "-i", wav, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
             "-shortest", "-movflags", "+faststart", a.saida],
            check=True,
        )
    print(f"{a.saida}: {dur:.1f} s")


if __name__ == "__main__":
    asyncio.run(main())
