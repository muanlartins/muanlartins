"""The camera filters' server: public/ on port 8126, started at Windows login by "Filtros muanlartins.vbs" in Startup
(log ~/.cache/muanlartins/filtros.log). OBS's "Filtros" source and the Filtros dock load their pages from here, since
the agents' models and the game's effects (public/stream/privado, out of git) never go to the site.

It's python's http.server, but every answer says Cache-Control: no-cache, so OBS's browser asks again on each load (a
304 when nothing changed). Plain http.server sends only Last-Modified, and Chromium then reuses a page for a tenth of
its age without asking: on 2026-11-18 OBS, restarted, ran filtros.html from its cache, not the one on disk.

    python3 scripts/servidor_filtros.py [port] [--espelho <dir>]

--espelho is for fitting a look with Claude watching (filtros/ajuste.js): filtros.html?ajuste&espelho posts what it
draws, its entry and its console's errors here every 2 s (<dir>/quadro.jpg, <dir>/entrada.txt, <dir>/erros.txt), and reloads when <dir>/versao changes
(`date +%s%N > <dir>/versao`). It listens on 127.0.0.1 only then. Never on 8126, OBS's.

It also serves the day's plays for the post-credits under /lances (scripts/lances.py: the clips OBS saves on the
Partidas dock's word, remuxed for the end of the live), since this server is already up whenever OBS is.

And /perfil/torcedores?logins=<a,b> passes the profile API's public fans through (the Torcedor filter): the API
lets only the site's origins read it from a browser, never this one. /personagens/… (the characters and the creator's
kit, out of git) is this checkout's public/personagens/ when it has the file, else the site's, passed through.
/sigma/audiencia passes the Σ API's public audience through too (everyone who has watched a live), the Filtros dock's
suggestions as Luan types whom the Torcedor wears.
"""

import functools
import http.server
import os
import re
import sys
import threading
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

import lances

ESPELHO: Path | None = None
ARQUIVOS = {"/__espelho/quadro": "quadro.jpg", "/__espelho/entrada": "entrada.txt", "/__espelho/erros": "erros.txt"}
PERFIL_API = "https://wtpv8afsak.execute-api.us-east-1.amazonaws.com"
SIGMA_API = "https://p1rblei1o9.execute-api.us-east-1.amazonaws.com"
SITE = "https://muanlartins.com.br"
PERSONAGEM = re.compile(r"^/personagens/[a-z0-9_.-]+(/[a-z0-9_.-]+)*$")
LOGIN = re.compile(r"^[a-z0-9_]{1,25}$")


class SemCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_OPTIONS(self):
        if self.path.startswith("/lances"):
            lances.opcoes(self)
        else:
            self.send_error(405)

    def torcedores(self):
        """The profile API's GET /torcedores for at most 20 logins, as it answers (or 502)."""
        q = urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query)
        logins = [l for l in ",".join(q.get("logins", [])).lower().split(",") if LOGIN.match(l)][:20]
        self.repassar(f"{PERFIL_API}/torcedores?logins={','.join(logins)}")

    def repassar(self, url):
        """A public JSON answer of one of the channel's APIs, as it answers (or 502)."""
        try:
            with urllib.request.urlopen(url, timeout=6) as r:
                corpo, status = r.read(), r.status
        except Exception:
            corpo, status = b"{}", 502
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def personagem(self, caminho):
        """A character's file from the site (it isn't here), as the site answers (or 502)."""
        try:
            with urllib.request.urlopen(f"{SITE}{caminho}", timeout=20) as r:
                corpo, status, tipo = r.read(), r.status, r.headers.get("Content-Type", "application/octet-stream")
        except urllib.error.HTTPError as e:
            corpo, status, tipo = b"", e.code, "text/plain"
        except Exception:
            corpo, status, tipo = b"", 502, "text/plain"
        self.send_response(status)
        self.send_header("Content-Type", tipo)
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def do_GET(self):
        if self.path.startswith("/lances") and lances.get(self):
            return
        if self.path.startswith("/perfil/torcedores"):
            return self.torcedores()
        if urllib.parse.urlsplit(self.path).path == "/sigma/audiencia":
            return self.repassar(f"{SIGMA_API}/audiencia")
        caminho = urllib.parse.urlsplit(self.path).path
        if PERSONAGEM.match(caminho) and ".." not in caminho and not Path(self.translate_path(caminho)).is_file():
            return self.personagem(caminho)
        if ESPELHO and self.path == "/__espelho/versao":
            versao = ESPELHO / "versao"
            corpo = versao.read_bytes().strip() if versao.exists() else b"0"
            self.send_response(200)
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return
        super().do_GET()

    def do_POST(self):
        if lances.post(self):
            return
        nome = ARQUIVOS.get(self.path)
        if not ESPELHO or not nome:
            self.send_error(404)
            return
        # Only the page this serves writes here: not another site open in his browser.
        origem = self.headers.get("Origin")
        porta = self.server.server_address[1]
        if origem not in (None, f"http://localhost:{porta}", f"http://127.0.0.1:{porta}"):
            self.send_error(403)
            return
        tamanho = int(self.headers.get("Content-Length", 0))
        if not 0 <= tamanho <= 8 << 20:
            self.send_error(413)
            return
        corpo = self.rfile.read(tamanho)
        temp = ESPELHO / f".{nome}"
        temp.write_bytes(corpo)
        temp.replace(ESPELHO / nome)
        self.send_response(204)
        self.end_headers()

    def log_request(self, code="-", size="-"):
        if not self.path.startswith(("/__espelho/", "/lances")):
            super().log_request(code, size)


if __name__ == "__main__":
    args = sys.argv[1:]
    if "--espelho" in args:
        i = args.index("--espelho")
        ESPELHO = Path(args[i + 1])
        ESPELHO.mkdir(parents=True, exist_ok=True)
        del args[i : i + 2]
    port = int(args[0]) if args else 8126
    public = Path(__file__).resolve().parents[1] / "public"
    handler = functools.partial(SemCache, directory=str(public))
    # With the mirror (it takes writes, and his camera), this PC only.
    host = "127.0.0.1" if ESPELHO else "0.0.0.0"
    # The plays' cleaning, in OBS's server alone (or a test's over its own folder): two of them would fight over the clips.
    if port == 8126 or os.environ.get("LANCES_PASTA"):
        threading.Thread(target=lances.faxina, daemon=True).start()
    http.server.ThreadingHTTPServer((host, port), handler).serve_forever()
