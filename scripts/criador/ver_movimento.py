"""A move from three sides, to check it before it ships (ANIMACOES.md, "Checking a move").

    uv run --no-project -q --with playwright python3 scripts/criador/ver_movimento.py <clipe> [--glb movimentos.glb]
        [--quem KP:rafa] [--segundos 2] [--fps 24] [--anda] [--de 0] [--passo 3] [--saida pasta]

Draws a clip on a live character (`vivo.js`'s `criarVivo`, as the scenes do) from the front three-quarters, the side
and the back, frame by frame, and writes the frames, a 24 fps video (`<clipe>.mp4`) and a contact sheet of every
`--passo`th frame (`folha-<clipe>.png`) into `--saida` (by default a new folder under /tmp). `--glb` tries a
`movimentos.glb` not yet in the kit; `--anda` moves the root at the clip's own `passada()` (the feet must stay put on
the grid); `--quem` any recipe or character ref. The page is served from a fake origin: /stream/ from this checkout,
/personagens/kit/ from the local kit, other /personagens/ from the live site. Refuses while OBS is live or recording.
"""
import argparse, mimetypes, pathlib, subprocess, sys, tempfile, urllib.request

AQUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parent / "torcedor"))
from render import navegador  # noqa: E402
from motor import ao_vivo  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

RAIZ = AQUI.parent.parent / "public"
KIT = pathlib.Path.home() / ".local/share/muanlartins/criador/kit"
BASE = "http://movimento.test"
SITE = "https://muanlartins.com.br"
L, A = 500, 560

PAGINA = """<!doctype html><html><head><meta charset="utf-8">
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.182.0/build/three.module.js",
"three/addons/":"https://cdn.jsdelivr.net/npm/three@0.182.0/examples/jsm/"}}</script>
<style>html,body{margin:0;background:#e9e4da}canvas{display:block}</style></head>
<body><canvas id="c"></canvas>
<script type="module">
import * as THREE from "three"
import { criarVivo } from "/stream/torcedor3d/vivo.js"
const quem = new URLSearchParams(location.search).get("quem")
const L = %(L)d, A = %(A)d
const render = new THREE.WebGLRenderer({ canvas: document.getElementById("c"), antialias: true })
render.setSize(L * 3, A, false)
render.outputColorSpace = THREE.SRGBColorSpace
const cena = new THREE.Scene()
cena.background = new THREE.Color("#e9e4da")
cena.add(new THREE.HemisphereLight("#fff6ea", "#4d3a2a", 1.7))
const sol = new THREE.DirectionalLight("#fff3e0", 1.45)
sol.position.set(4, 10, 6)
cena.add(sol)
cena.add(new THREE.GridHelper(40, 40, "#9a8f7c", "#c9c0b0"))
const b = criarVivo(quem, { escala: 7.5, contorno: 0.05 })
cena.add(b.raiz)
const cams = [[0, 0.5, 1], [1, 0, 0], [-0.4, 0.3, -1]].map(([x, y, z]) => {
  const c = new THREE.PerspectiveCamera(30, L / A, 0.1, 200)
  c.userData.dir = new THREE.Vector3(x, y, z).normalize()
  return c
})
let chao = 0
window.quadro = (nome, t, anda) => {
  b.acao(nome, { transicao: 0 })
  const z = anda ? b.passada(nome) * t : 0
  b.raiz.position.set(0, chao, z)
  b.atualizar(t)
  const alvo = new THREE.Vector3(0, 3.2, z)
  render.setScissorTest(true)
  cams.forEach((c, i) => {
    c.position.copy(alvo).addScaledVector(c.userData.dir, 16)
    c.lookAt(alvo)
    render.setViewport(i * L, 0, L, A)
    render.setScissor(i * L, 0, L, A)
    render.render(cena, c)
  })
}
// the idle's feet on the grid
window.pronto = b.pronto.then((ok) => {
  b.acao("parado", { transicao: 0 })
  b.atualizar(0)
  b.raiz.updateMatrixWorld(true)
  chao = -new THREE.Box3().setFromObject(b.raiz).min.y
  return ok
})
</script></body></html>""" % {"L": L, "A": A}


def servidor(glb=None):
    """The route handler: /stream/ from this checkout, the kit from the local one (`glb` over its movimentos.glb)."""
    glb = pathlib.Path(glb).resolve() if glb else None
    cache = {}

    def servir(route):
        caminho = route.request.url[len(BASE):].split("?")[0]
        if caminho == "/ver.html":
            return route.fulfill(body=PAGINA, content_type="text/html")
        if glb and caminho == "/personagens/kit/movimentos.glb":
            return route.fulfill(body=glb.read_bytes(), content_type="model/gltf-binary")
        if caminho.startswith("/personagens/kit/"):
            arq = KIT / caminho[len("/personagens/kit/"):]
        elif caminho.startswith("/personagens/"):
            if caminho not in cache:
                try:
                    cache[caminho] = urllib.request.urlopen(SITE + caminho, timeout=20).read()
                except Exception:
                    cache[caminho] = None
            if cache[caminho] is None:
                return route.fulfill(status=404, body="")
            return route.fulfill(body=cache[caminho], content_type=mimetypes.guess_type(caminho)[0] or "application/octet-stream")
        else:
            arq = RAIZ / caminho.lstrip("/")
        if not arq.is_file():
            return route.fulfill(status=404, body="")
        route.fulfill(body=arq.read_bytes(), content_type=mimetypes.guess_type(arq.name)[0] or "application/octet-stream")

    return servir


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("clipe")
    ap.add_argument("--glb")
    ap.add_argument("--quem", default="KP:rafa")
    ap.add_argument("--segundos", type=float, default=2.0)
    ap.add_argument("--fps", type=float, default=24)
    ap.add_argument("--de", type=float, default=0.0)
    ap.add_argument("--anda", action="store_true")
    ap.add_argument("--passo", type=int, default=3)
    ap.add_argument("--saida")
    o = ap.parse_args()
    if ao_vivo():
        print("O OBS está ao vivo ou gravando: não desenho agora.")
        sys.exit(3)
    saida = pathlib.Path(o.saida or tempfile.mkdtemp(prefix=f"movimento-{o.clipe}-"))
    saida.mkdir(parents=True, exist_ok=True)
    servir = servidor(o.glb)

    with sync_playwright() as p:
        exe, args, env = navegador()
        nav = p.chromium.launch(executable_path=exe, args=args, env=env)
        pg = nav.new_page(viewport={"width": L * 3, "height": A})
        pg.on("pageerror", lambda e: print("erro na página:", e))
        pg.route(f"{BASE}/**", servir)
        pg.goto(f"{BASE}/ver.html?quem={o.quem}")
        if not pg.evaluate("window.pronto"):
            sys.exit(f"{o.quem} não carregou")
        n = int(round(o.segundos * o.fps))
        for i in range(n + 1):
            pg.evaluate(f"quadro({o.clipe!r}, {o.de + i / o.fps}, {str(o.anda).lower()})")
            pg.locator("canvas").screenshot(path=str(saida / f"q-{i:03d}.png"))
        nav.close()
    video = saida / f"{o.clipe}.mp4"
    folha = saida / f"folha-{o.clipe}.png"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", "24", "-i", str(saida / "q-%03d.png"),
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", str(video)], check=True)
    linhas = -(-(n // o.passo + 1) // 2)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(video), "-vf",
                    f"select='not(mod(n\\,{o.passo}))',scale=600:-1,tile=2x{linhas}", "-frames:v", "1", str(folha)],
                   check=True)
    print(video)
    print(folha)


if __name__ == "__main__":
    main()
