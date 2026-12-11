"""A page of the creator's own modules run in headless Chromium, for the scripts that need the runtime itself
(molde.py, prova.py): public/stream/ and the kit served through Playwright's routing (no server, no copy), three.js
from node_modules, as scripts/torcedor/render.py does. `rodar(html, kit)` returns what the page's `window.pronto`
promise resolves to; a string starting "ERRO" exits with it. Refuses while OBS is live or recording (the GPU is the
stream's).
"""
import mimetypes, pathlib, sys

AQUI = pathlib.Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
sys.path.insert(0, str(RAIZ / "scripts/torcedor"))
from motor import AO_VIVO, ao_vivo  # noqa: E402
from render import navegador, three  # noqa: E402

BASE = "http://criador.local"
KIT_PADRAO = pathlib.Path.home() / ".local/share/muanlartins/criador/kit"
IMPORTS = '<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>'


def kit_de(argv, i=1):
    """The kit folder from argv[i], or the default."""
    return pathlib.Path(argv[i] if len(argv) > i and not argv[i].startswith("-") else KIT_PADRAO).expanduser().resolve()


def rodar(html, kit, espera=600000):
    if ao_vivo():
        sys.exit(AO_VIVO)
    pasta_three = three()
    if not pasta_three:
        sys.exit("three.js não está no node_modules: rode o pnpm install")
    from playwright.sync_api import sync_playwright

    def servir(route):
        caminho = route.request.url[len(BASE):].split("?")[0]
        if caminho == "/":
            return route.fulfill(body=html, content_type="text/html")
        if caminho.startswith("/three/"):
            arq = pasta_three.parent / caminho[len("/three/"):]
        elif caminho.startswith("/personagens/kit/"):
            arq = kit / caminho[len("/personagens/kit/"):]
        else:
            arq = RAIZ / "public" / caminho.lstrip("/")
        if not arq.is_file():
            return route.fulfill(status=404, body="")
        route.fulfill(body=arq.read_bytes(), content_type=mimetypes.guess_type(arq.name)[0] or "application/octet-stream")

    with sync_playwright() as p:
        exe, args, env = navegador()
        b = p.chromium.launch(executable_path=exe, args=args, env=env)
        pg = b.new_page()
        pg.on("pageerror", lambda e: print("pageerror:", e, file=sys.stderr))
        pg.on("console", lambda m: print("console:", m.text, file=sys.stderr) if m.type in ("error", "warning") else None)
        pg.set_default_timeout(espera)
        pg.route(f"{BASE}/**", servir)
        pg.goto(f"{BASE}/")
        res = pg.evaluate("window.pronto")
        b.close()
    if isinstance(res, str) and res.startswith("ERRO"):
        sys.exit(res)
    return res
