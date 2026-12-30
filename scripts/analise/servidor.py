# python3 scripts/analise/servidor.py [port=8872]: the Sala de Análise tried on this PC. Serves the checkout's public/,
# RLR's build at /rlr/ (RLR, default the bridge's worktree; the published one has the same origin), the replays at
# /amostras/ (AMOSTRAS, never committed: other people's names are in them), and the site's /personagens/ and the
# profile API passed through.
import http.server, os, sys, threading, urllib.error, urllib.parse, urllib.request
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public")
RLR = os.environ.get("RLR", os.path.expanduser("~/repos/rlr/.claude/worktrees/ponte-analise/dist"))
AMOSTRAS = os.environ.get("AMOSTRAS", os.path.expanduser("~/repos/rlr/samples/lives/2026-11-05/Replays"))
SITE, API = "https://muanlartins.com.br", "https://wtpv8afsak.execute-api.us-east-1.amazonaws.com"
cache, trava = {}, threading.Lock()

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=RAIZ, **k)
    def log_message(s, *a): pass
    def end_headers(s):
        s.send_header("Cache-Control", "no-store")
        super().end_headers()
    def translate_path(s, path):
        limpo = urllib.parse.unquote(path.split("?")[0].split("#")[0])
        if limpo == "/amostras/demo.replay": return os.path.join(AMOSTRAS, os.environ.get("DEMO", "Partida 03 - Derrota 4-5.replay"))
        for prefixo, pasta in (("/rlr/", RLR), ("/amostras/", AMOSTRAS)):
            if limpo.startswith(prefixo):
                alvo = os.path.realpath(os.path.join(pasta, limpo[len(prefixo):] or "index.html"))
                return alvo if alvo.startswith(os.path.realpath(pasta)) else os.path.join(pasta, "nada")
        return super().translate_path(path)
    def do_GET(s):
        caminho = s.path.split("?")[0]
        if caminho == "/medida": # analise.html?medir
            print(urllib.parse.unquote(s.path.split("?", 1)[-1])[:400], flush=True)
            s.send_response(204); return s.end_headers()
        url = API + s.path[4:] if caminho.startswith("/api/") else SITE + s.path if caminho.startswith("/personagens/") else None
        if not url: return super().do_GET()
        with trava: hit = cache.get(url)
        if not hit:
            try:
                r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "local"}), timeout=30)
                hit = (r.status, r.read(), r.headers.get("Content-Type", "application/octet-stream"))
            except urllib.error.HTTPError as e: hit = (e.code, b"", "text/plain")
            except Exception: hit = None
            if hit:
                with trava: cache[url] = hit
            else: hit = (502, b"", "text/plain")
        s.send_response(hit[0]); s.send_header("Content-Type", hit[2]); s.send_header("Content-Length", str(len(hit[1]))); s.end_headers()
        s.wfile.write(hit[1])

http.server.ThreadingHTTPServer.allow_reuse_address = True
http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1]) if len(sys.argv) > 1 else 8872), H).serve_forever()
