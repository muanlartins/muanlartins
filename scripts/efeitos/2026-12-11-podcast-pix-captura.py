#!/usr/bin/env python3
"""The demonstrations of the 2026-12-11 "podcast-pix" reel: the live's pages (public/stream/podcast.html and
chuva.html) rendered frame by frame in headless Chromium with the people's real characters, on a virtual clock, so each
beat shows what Luan's voice describes at the reel's own pace (the scene there draws at 1-2 fps in real time).

    uv run --no-project --with playwright --with numpy python3 scripts/efeitos/2026-12-11-podcast-pix-captura.py <take>

Takes (into Videos\\Lives\\2026-12-11\\Shorts\\Partes\\podcast-pix\\):
- podcast-a: "É se a gente fizesse o podcast do Luan Martins" (live 4156.8-4162.6), the table from the front (?plano=geral)
  with his mouth on his mic's level;
- podcast-b: live 4188.6-4213.4, the director free but for the cuts the beats need (his close as he says where the
  name shows, the ultra close on "minha boquinha vai mexendo", the guests in turn on "a câmera vai fazendo os cortes
  automáticos"), his mouth on his mic, the guests' on a made-up voice while each is on;
- fundo: the table from the front, nobody talking, 10 s (under the rain);
- chuva-1, chuva-20, chuva-200: one Pix's rain each (neilahm's character, as the live's one Pix in this stretch was hers),
  with a transparent background (PNG frames in a .mov): R$ 1 with its plate, as it happened; R$ 20 and R$ 200 without it,
  for the comparison of amounts.

The page's clock is virtual: performance.now, requestAnimationFrame, setTimeout and setInterval are the driver's from the
moment the characters are in; Math.random is seeded. The call comes from a stand-in EventSource the driver feeds every
frame. Twitch's chat is cut off (no WebSocket). The site's files (/personagens/…) and the profile API come through
Playwright's routes. Never while Luan is live.
"""
import asyncio
import json
import math
import os
import pathlib
import subprocess
import sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

import numpy as np
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "public"
LIVE = pathlib.Path("/mnt/d/Videos/Lives/2026-12-11/14-30-02 Live.mp4")
SAIDA = pathlib.Path(os.environ.get("SAIDA") or "/mnt/d/Videos/Lives/2026-12-11/Shorts/Partes/podcast-pix")
DEPS = pathlib.Path.home() / ".local/lib/chromium-deps/root/usr/lib/x86_64-linux-gnu"
PERFIL = "https://wtpv8afsak.execute-api.us-east-1.amazonaws.com"
SITE = "https://muanlartins.com.br"
PORTA = int(os.environ.get("PORTA", 8827))
FPS = 30

# Who was in the call at that moment (scripts/voz/voz.mjs's log, ~/.cache/muanlartins/voz/2026-12-11.jsonl), each as the
# Twitch login their Discord would link to (only arthurfeli_ had linked then: the demonstration shows them linked).
# (stand-in ids: Discord's stay out of the repo; the last digits kept, since they set each mouth's phase)
LUAN = "900000000000008138"
MEMBROS = [
    {"id": LUAN, "nome": "muanlartins", "login": "muanlartins", "anfitriao": True},
    {"id": "900000000000006928", "nome": "hartzws", "login": "hartzws"},
    {"id": "900000000000006477", "nome": "lufe_0407", "login": "lufe_0407"},
    {"id": "900000000000008266", "nome": "o_jkxss", "login": "o_jkxss"},
    {"id": "900000000000009525", "nome": "exp0nja", "login": "exp0nja"},
]
HARTZ, LUFE, JK, EXP = (m["id"] for m in MEMBROS[1:])

SHIM = """
(() => {
  const realNow = performance.now.bind(performance)
  const realRAF = window.requestAnimationFrame.bind(window)
  const realCAF = window.cancelAnimationFrame.bind(window)
  const realST = window.setTimeout.bind(window), realSI = window.setInterval.bind(window)
  const realCT = window.clearTimeout.bind(window), realCI = window.clearInterval.bind(window)
  let virtual = false, vt = 0, seq = 1
  const rafs = new Map(), timers = new Map()
  let s = Number(new URLSearchParams(location.search).get("semente") || 7) >>> 0
  Math.random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
  performance.now = () => (virtual ? vt : realNow())
  window.requestAnimationFrame = (cb) => { if (!virtual) return realRAF(cb); const id = 1e7 + seq++; rafs.set(id, cb); return id }
  window.cancelAnimationFrame = (id) => (id >= 1e7 ? rafs.delete(id) : realCAF(id))
  window.setTimeout = (cb, ms = 0, ...a) => { if (!virtual || typeof cb !== "function") return realST(cb, ms, ...a); const id = 1e7 + seq++; timers.set(id, { cb, at: vt + (+ms || 0), a }); return id }
  window.setInterval = (cb, ms = 0, ...a) => { if (!virtual || typeof cb !== "function") return realSI(cb, ms, ...a); const id = 1e7 + seq++; timers.set(id, { cb, at: vt + Math.max(1, +ms || 0), every: Math.max(1, +ms || 0), a }); return id }
  window.clearTimeout = (id) => (id >= 1e7 ? timers.delete(id) : realCT(id))
  window.clearInterval = (id) => (id >= 1e7 ? timers.delete(id) : realCI(id))
  window.__virtualizar = () => { if (!virtual) { virtual = true; vt = realNow() } }
  window.__agora = () => vt
  window.__avancar = (ms) => {
    const fim = vt + ms
    for (let guarda = 0; guarda < 5000; guarda++) {
      let prox = null
      for (const [id, t] of timers) if (t.at <= fim && (!prox || t.at < prox[1].at)) prox = [id, t]
      if (!prox) break
      const [id, t] = prox
      vt = Math.max(vt, t.at)
      if (t.every) t.at += t.every
      else timers.delete(id)
      try { t.cb(...t.a) } catch (e) { console.error(e) }
    }
    vt = fim
    const cbs = [...rafs.values()]
    rafs.clear()
    for (const cb of cbs) try { cb(vt) } catch (e) { console.error(e) }
  }
  // the call's bridge, fed by the driver
  const fontes = []
  window.EventSource = class {
    constructor(url) { this.url = url; this.h = {}; fontes.push(this); realST(() => this.onopen?.(), 10) }
    addEventListener(tipo, fn) { (this.h[tipo] ??= []).push(fn) }
    close() {}
  }
  window.__emitir = (tipo, dados) => { for (const f of fontes) for (const fn of f.h[tipo] ?? []) fn({ data: JSON.stringify(dados) }) }
  // no Twitch chat
  window.WebSocket = class { constructor() {} send() {} close() {} addEventListener() {} }
})()
"""


def servir():
    h = partial(SimpleHTTPRequestHandler, directory=str(PUBLIC))
    h.log_message = lambda *a, **k: None
    srv = ThreadingHTTPServer(("127.0.0.1", PORTA), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def chrome():
    achados = sorted(pathlib.Path.home().glob(".cache/ms-playwright/chromium-*/chrome-linux64/chrome"))
    return str(achados[-1]) if achados else None


async def rotas(page):
    async def perfil(route):
        url = route.request.url
        caminho = url.split("/perfil", 1)[1] if "/perfil/" in url else url.split(".amazonaws.com", 1)[1]
        r = await route.fetch(url=PERFIL + caminho)
        await route.fulfill(response=r, headers={**r.headers, "access-control-allow-origin": "*"})

    async def site(route):
        caminho = route.request.url.split(f":{PORTA}", 1)[1]
        local = PUBLIC / caminho.split("?")[0].lstrip("/")
        if local.exists():
            return await route.continue_()
        r = await route.fetch(url=SITE + caminho)
        await route.fulfill(response=r)

    async def resto(route):
        u = route.request.url
        if any(h in u for h in ("127.0.0.1", "cdn.jsdelivr.net", "fonts.g", "muanlartins.com.br")):
            return await route.continue_()
        await route.abort()

    await page.route("**/*", resto)
    await page.route(f"http://127.0.0.1:{PORTA}/personagens/**", site)
    await page.route(f"http://127.0.0.1:{PORTA}/perfil/**", perfil)
    await page.route(PERFIL + "/**", perfil)


def nivel_do_mic(de, ate):
    """His mic's loudness (track 2) at FPS, mapped as the bridge's levels would be (-55..-15 dBFS → 0..1)."""
    sr = 48000
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{de:.3f}", "-t", f"{ate - de:.3f}", "-i", str(LIVE),
                          "-map", "0:a:1", "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    passo = sr // FPS
    n = len(x) // passo
    rms = np.sqrt((x[: n * passo].reshape(n, passo) ** 2).mean(axis=1) + 1e-12)
    db = 20 * np.log10(rms)
    return np.clip((db + 55) / 40, 0, 1)


def voz_falsa(i, fase):
    """A made-up voice's level at frame i: syllables ~5 a second inside words."""
    t = i / FPS
    palavra = math.sin(t * 7.1 + fase) + math.sin(t * 3.7 + fase * 2) > -0.9
    silaba = abs(math.sin(t * math.pi * 5.2 + fase))
    return min(1.0, 0.4 + 0.55 * silaba) if palavra else 0.0


class Gravador:
    def __init__(self, arquivo, alfa=False):
        self.arquivo = arquivo
        arquivo.parent.mkdir(parents=True, exist_ok=True)
        if alfa:
            args = ["-f", "image2pipe", "-framerate", str(FPS), "-c:v", "png", "-i", "-", "-c:v", "png", "-pix_fmt", "rgba"]
        else:
            args = ["-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-crf", "14",
                    "-preset", "medium", "-pix_fmt", "yuv420p"]
        self.alfa = alfa
        self.ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", *args, str(arquivo.with_suffix(".tmp" + arquivo.suffix))],
                                   stdin=subprocess.PIPE)
        self.n = 0

    async def quadro(self, page):
        if self.alfa:
            img = await page.screenshot(type="png", omit_background=True)
        else:
            img = await page.screenshot(type="jpeg", quality=93)
        self.ff.stdin.write(img)
        self.n += 1

    def fechar(self):
        self.ff.stdin.close()
        self.ff.wait()
        self.arquivo.with_suffix(".tmp" + self.arquivo.suffix).rename(self.arquivo)
        print(f"  {self.arquivo.name}: {self.n} quadros")


async def esperar(page, expr, segundos=300, passo=0):
    """Polled from here (Playwright's wait_for_function never saw these pages ready); `passo` ms of the virtual clock
    each poll, for a page already on it."""
    import time
    fim = time.time() + segundos
    while time.time() < fim:
        try:
            if passo:
                await page.evaluate(f"window.__avancar({passo})")
            if await page.evaluate(f"!!({expr})"):
                return
        except Exception as e:
            print("  esperando:", str(e)[:120], flush=True)
        await asyncio.sleep(0.5)
    raise TimeoutError(expr)


async def abrir(p, url, alfa=False):
    b = await p.chromium.launch(executable_path=chrome(), args=["--autoplay-policy=no-user-gesture-required"])
    ctx = await b.new_context(viewport={"width": 1920, "height": 1080})
    page = await ctx.new_page()
    page.on("pageerror", lambda e: print("erro na página:", e))
    page.on("console", lambda m: m.type == "error" and print("console:", m.text[:200]))
    await page.add_init_script(SHIM)
    await rotas(page)
    await page.goto(f"http://127.0.0.1:{PORTA}/stream/{url}")
    if alfa:
        await page.add_style_tag(content="html, body { background: transparent !important }")
    return b, page


# ---------------------------------------------------------------------------------------------------- the podcast


async def podcast(p, nome, de, ate, gravar, plano=None, acoes=(), convidados=(), semente=7, luan_mudo=()):
    """Live seconds [de, ate] at FPS (in 0.1 s steps outside `gravar`'s ranges, not recorded); `acoes`: (live s, js),
    `convidados`: (from, to, id) a guest talking; `luan_mudo`: ranges where his mouth stays shut."""
    url = f"podcast.html?semente={semente}&natal" + (f"&plano={plano}" if plano else "")
    b, page = await abrir(p, url)
    await esperar(page, "window.__podcast && window.__emitir")
    await page.evaluate("window.__virtualizar()")  # the page draws only when the driver says, so it loads in peace
    await page.evaluate("([m]) => window.__emitir('estado', { canal: { id: 'c', nome: '🗣️ Resenha' }, membros: m })",
                        [[{"avatar": "", "mudo": False, "surdo": False, "anfitriao": False, **m} for m in MEMBROS]])
    await esperar(page, "[...window.__podcast.pessoas.values()].length === 5 && [...window.__podcast.pessoas.values()].every(p => p.carregado)", passo=100)
    print("  carregados", flush=True)
    mic = nivel_do_mic(de, ate)
    gr = Gravador(SAIDA / f"{nome}.mp4")
    acoes = sorted(acoes)
    t, i_quadro = de, 0
    while t < ate - 1e-6:
        grava = any(a <= t < z for a, z in gravar)
        dt = 1 / FPS if grava or any(a - 1.0 <= t < z for a, z in gravar) else 0.1
        i = min(len(mic) - 1, int((t - de) * FPS))
        n = {}
        if not any(a <= t < z for a, z in luan_mudo) and mic[i] > 0.02:
            n[LUAN] = float(mic[i])
        for a, z, quem in convidados:
            if a <= t < z:
                v = voz_falsa(int((t - a) * FPS), int(quem[-3:]) % 7)
                if v:
                    n[quem] = v
        await page.evaluate("(n) => window.__emitir('nivel', { n })", n)
        while acoes and acoes[0][0] <= t:
            await page.evaluate(acoes.pop(0)[1])
        await page.evaluate(f"window.__avancar({dt * 1000})")
        if grava:
            await gr.quadro(page)
        t += dt
        i_quadro += 1
        if i_quadro % 60 == 0:
            print(f"  {nome}: {t:.1f} / {ate}", flush=True)
    gr.fechar()
    reg = await page.evaluate("window.__podcast.registro")
    (SAIDA / f"{nome}.diretor.txt").write_text("\n".join(reg))
    await b.close()


def corte(tipo, foco=None, outro=None):
    extra = {k: v for k, v in (("foco", foco), ("outro", outro)) if v}
    return f"window.__podcast.corte({json.dumps(tipo)}, {json.dumps(extra)})"


def desliza(tipo, foco=None, dur=1.2, arco=0.6):
    extra = {"foco": foco} if foco else {}
    return f"window.__podcast.deslizar({json.dumps(tipo)}, {json.dumps(extra)}, {dur}, {arco})"


# ---------------------------------------------------------------------------------------------------- the rain


async def chuva(p, nome, reais, placa, segundos, login="neilahm", quem="Nena"):
    b, page = await abrir(p, "chuva.html?natal", alfa=True)
    await esperar(page, "window.receberChuva")
    if not placa:
        await page.add_style_tag(content=".anuncio { display: none !important }")
    # a dry run in real time first, so the character's files are in the cache
    await page.evaluate(f"window.receberChuva({{ id: 'aquece', login: {json.dumps(login)}, nome: 'x', centavos: 100, segundos: 8, em: Date.now() }})")
    await esperar(page, "window.chuvaAgora() && window.chuvaAgora().vivo")
    await esperar(page, "!window.chuvaAgora()")
    await page.evaluate("window.__virtualizar()")
    inicio = await page.evaluate("window.__agora() / 1000")
    await page.evaluate(f"window.receberChuva({{ id: 'r', login: {json.dumps(login)}, nome: {json.dumps(quem)}, centavos: {int(reais * 100)}, segundos: 12, em: Date.now() }})")
    gr = Gravador(SAIDA / f"{nome}.mov", alfa=True)
    for i in range(int(segundos * FPS)):
        await page.evaluate(f"window.__avancar({1000 / FPS})")
        if i == 0:
            # the character comes in from its files (real time) before the virtual clock goes on
            await esperar(page, "window.chuvaAgora() && window.chuvaAgora().vivo")
        await gr.quadro(page)
        if i % 60 == 0:
            print(f"  {nome}: {i / FPS:.1f} s", await page.evaluate("JSON.stringify(window.chuvaAgora())"))
    gr.fechar()
    # the sounds it played (the till, the riffles, December's bells), rendered offline on the same clock
    import base64
    wav = await page.evaluate(f"window.somDaPrevia({inicio}, {segundos})")
    (SAIDA / f"{nome}.wav").write_bytes(base64.b64decode(wav))
    await b.close()


# ---------------------------------------------------------------------------------------------------- the takes


async def main():
    take = sys.argv[1]
    if DEPS.exists():
        os.environ["LD_LIBRARY_PATH"] = f"{DEPS}:{os.environ.get('LD_LIBRARY_PATH', '')}"
    srv = servir()
    async with async_playwright() as p:
        if take == "podcast-a":
            await podcast(p, "podcast-a", 4156.4, 4162.8, [(4156.8, 4162.8)], plano="geral")
        elif take == "podcast-b":
            await podcast(
                p, "podcast-b", 4186.0, 4213.6, [(4188.6, 4201.0), (4208.6, 4213.6)],
                acoes=[
                    (4186.0, corte("geral")),
                    (4190.6, corte("close", LUAN)),  # "ali embaixo na esquerda": his close, the lower third 0.5 s in
                    (4197.95, desliza("ultra", LUAN, 1.0, 0)),  # "minha boquinha vai mexendo"
                    (4203.0, corte("geral")),
                    (4209.55, corte("close", HARTZ)),  # "você vai falando"
                    (4210.25, corte("close", LUFE)),  # "a câmera"
                    (4211.12, corte("close", JK)),  # "fazendo os cortes"
                    (4211.74, corte("close", EXP)),  # "automáticos"
                    (4212.36, desliza("geral", None, 1.2, 1.0)),  # "Entendeu?"
                ],
                convidados=[(4209.45, 4210.3, HARTZ), (4210.15, 4211.2, LUFE), (4211.0, 4211.8, JK), (4211.6, 4212.6, EXP)],
                luan_mudo=[(4203.0, 4213.6)],
            )
        elif take == "fundo":
            await podcast(p, "fundo", 4300.0, 4311.0, [(4300.5, 4310.5)], plano="geral", luan_mudo=[(4300, 4312)])
        elif take == "chuva-1":
            await chuva(p, "chuva-1", 1, True, 9)
        elif take == "chuva-20":
            await chuva(p, "chuva-20", 20, False, 8)
        elif take == "chuva-200":
            await chuva(p, "chuva-200", 200, False, 10)
    srv.shutdown()


if __name__ == "__main__":
    asyncio.run(main())
