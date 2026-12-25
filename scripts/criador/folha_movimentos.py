"""Many clips on one sheet, to choose and to check them fast (ver_movimento.py looks at one closely).

    uv run --no-project -q --with playwright --with pillow python3 scripts/criador/folha_movimentos.py <saida.jpg> <clipe> … \\
        [--glb movimentos.glb] [--quem KP:rafa] [--quadros 8]

A row per clip: `--quadros` moments of it, evenly spread, each from the front three-quarters and from the side.
"""
import argparse, io, sys
import ver_movimento as v
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("saida")
ap.add_argument("clipes", nargs="+")
ap.add_argument("--glb")
ap.add_argument("--quem", default="KP:rafa")
ap.add_argument("--quadros", type=int, default=8)
o = ap.parse_args()
if v.ao_vivo():
    sys.exit("O OBS está ao vivo ou gravando: não desenho agora.")
servir = v.servidor(o.glb)
PAG = v.PAGINA.replace("window.pronto =", "window.dur = (n) => b.duracao(n)\nwindow.pronto =")
with sync_playwright() as p:
    exe, args, env = v.navegador()
    nav = p.chromium.launch(executable_path=exe, args=args, env=env)
    pg = nav.new_page(viewport={"width": v.L * 3, "height": v.A})
    pg.on("pageerror", lambda e: print("erro na página:", e))
    pg.route(f"{v.BASE}/**", lambda r: r.fulfill(body=PAG, content_type="text/html") if "/ver.html" in r.request.url else servir(r))
    pg.goto(f"{v.BASE}/ver.html?quem={o.quem}")
    if not pg.evaluate("window.pronto"):
        sys.exit(f"{o.quem} não carregou")
    l, a = 125, 140
    folha = Image.new("RGB", (l * o.quadros + 10, (a * 2 + 16) * len(o.clipes)), "white")
    d = ImageDraw.Draw(folha)
    for i, c in enumerate(o.clipes):
        dur = pg.evaluate(f"dur({c!r})")
        y = i * (a * 2 + 16)
        d.text((4, y + 2), f"{c}  {dur:.2f} s", fill="black")
        for k in range(o.quadros):
            pg.evaluate(f"quadro({c!r}, {dur * (k + 0.02) / o.quadros}, false)")
            im = Image.open(io.BytesIO(pg.locator("canvas").screenshot(type="jpeg", quality=85)))
            for j in range(2):
                q = im.crop((j * v.L, 0, (j + 1) * v.L, v.A)).resize((l, a))
                folha.paste(q, (k * l, y + 16 + j * a))
    nav.close()
folha.save(o.saida, quality=85)
print(o.saida)
