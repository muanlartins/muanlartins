# python3 scripts/podio/servidor.py [port=8861]: the podium tried on this PC. Serves the checkout's public/, the site's
# /personagens/ and the profile API (/api) passed through, the clips just built over the kit's (MOVIMENTOS, default
# ~/.local/share/muanlartins/podio/movimentos.glb), and the narrator (/narrador/falar) with each line kept, so a
# preview's sound is the very line its picture waited for.
import hashlib, http.server, os, sys, threading, urllib.error, urllib.request
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public")
CASA = os.path.expanduser("~/.local/share/muanlartins/podio")
MOVIMENTOS = os.environ.get("MOVIMENTOS", os.path.join(CASA, "movimentos.glb"))
FALAS = os.path.join(CASA, "falas")
SITE, API, NARRADOR = "https://muanlartins.com.br", "https://wtpv8afsak.execute-api.us-east-1.amazonaws.com", os.environ.get("NARRADOR", "http://127.0.0.1:8788")
os.makedirs(FALAS, exist_ok=True)
cache, trava = {}, threading.Lock()

MEDIR = """<script>
let antes = null
setInterval(() => {
  const p = window.__podio
  if (!p) return
  const q = { q: p.quadros, t: performance.now() }
  if (antes) fetch("/relatorio", { method: "POST", body: `${p.fase.padEnd(10)} ${((q.q - antes.q) / ((q.t - antes.t) / 1000)).toFixed(1)} fps  ${p.custo()}` })
  antes = q
}, 3000)
</script>"""

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=RAIZ, **k)
    def log_message(s, *a): pass
    def end_headers(s):
        s.send_header("Cache-Control", "no-store")
        s.send_header("Access-Control-Allow-Origin", "*")
        s.send_header("Access-Control-Allow-Headers", "*")
        super().end_headers()
    def enviar(s, code, corpo, tipo):
        s.send_response(code)
        s.send_header("Content-Type", tipo)
        s.send_header("Content-Length", str(len(corpo)))
        s.end_headers()
        if s.command != "HEAD": s.wfile.write(corpo)
    def passar(s, url, tipo):
        with trava: hit = cache.get(url)
        if not hit:
            try:
                r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "local"}), timeout=30)
                hit = (r.status, r.read(), r.headers.get("Content-Type", tipo))
            except urllib.error.HTTPError as e:
                hit = (e.code, b"", "text/plain")
            except Exception:
                return s.enviar(502, b"", "text/plain")
            with trava: cache[url] = hit
        s.enviar(*hit)
    def do_GET(s):
        caminho = s.path.split("?")[0]
        if caminho == "/personagens/kit/movimentos.glb" and os.path.exists(MOVIMENTOS):
            return s.enviar(200, open(MOVIMENTOS, "rb").read(), "model/gltf-binary")
        if caminho.startswith("/api/"): return s.passar(API + s.path[4:], "application/json")
        if caminho.startswith("/personagens/"): return s.passar(SITE + s.path, "application/octet-stream")
        if "medir" in s.path and caminho.endswith("campeonato.html"):
            # fps.sh: the page tells its frames a second as it goes
            pagina = open(os.path.join(RAIZ, caminho[1:]), encoding="utf-8").read()
            return s.enviar(200, pagina.replace("</body>", MEDIR + "</body>").encode(), "text/html; charset=utf-8")
        return super().do_GET()
    def do_OPTIONS(s): s.enviar(204, b"", "text/plain")
    def do_POST(s):
        corpo = s.rfile.read(int(s.headers.get("Content-Length") or 0))
        if s.path == "/relatorio":
            with open(os.path.join(CASA, "fps.log"), "a") as f: f.write(corpo.decode() + "\n")
            return s.enviar(204, b"", "text/plain")
        if s.path != "/narrador/falar": return s.enviar(404, b"", "text/plain")
        arq = os.path.join(FALAS, hashlib.sha1(corpo).hexdigest()[:16] + ".wav")
        if not os.path.exists(arq):
            try:
                r = urllib.request.urlopen(urllib.request.Request(NARRADOR + "/falar", data=corpo, headers={"Content-Type": "application/json"}), timeout=60)
                open(arq, "wb").write(r.read())
            except Exception:
                return s.enviar(502, b"", "text/plain")
        s.enviar(200, open(arq, "rb").read(), "audio/wav")

http.server.ThreadingHTTPServer.allow_reuse_address = True
http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1]) if len(sys.argv) > 1 else 8861), H).serve_forever()
