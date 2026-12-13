"""The lives' reels on Instagram and the Facebook Page, scheduled with no browser.

Each reel's record is the one YouTube has, content/videos/<date>-<slug>.json (title, description, publish_at,
synthetic); the file is the reel in Videos\\Lives\\<date>\\Shorts\\ whose name after " - " is the slug ("…destaque -
sem defensor, não tem defesa.mp4"), its cover the "(capa).jpg" beside it. The caption is the title without its
hashtag, the description's first paragraph and "link na bio" in place of URLs. Both go out at the record's publish_at,
the same time as YouTube. A record with `"instagram_teste"` goes out as a trial reel (non-followers first; since
2026-12-13, to compare two hooks of one reel).

- **Facebook** schedules natively: the Page's Reels API takes the file now with video_state SCHEDULED, and it shows
  in Business Suite's planner like one scheduled by hand.
- **Instagram** can't be scheduled through the API (it only publishes), so the reel and its cover go to the bucket
  of the stack muanlartins-instagram (infra/instagram.yml) and an EventBridge Scheduler one-off runs its function at
  publish_at (infra/instagram/index.mjs: it makes the container from presigned URLs, waits for Meta, publishes and
  deletes the files). It doesn't show in Business Suite: `listar` shows it.

    scripts/.venv/bin/python scripts/instagram.py configurar         # once: the Page, its Instagram, the Page token
    scripts/.venv/bin/python scripts/instagram.py implantar          # the AWS stack and the function's code
    scripts/.venv/bin/python scripts/instagram.py agendar content/videos/<file>.json … [--dry-run] [--sem-facebook]
    scripts/.venv/bin/python scripts/instagram.py ensaiar content/videos/<file>.json   # Meta takes it, nothing posted
    scripts/.venv/bin/python scripts/instagram.py listar
    scripts/.venv/bin/python scripts/instagram.py cancelar <slug>

The token is a Meta system user's (business.facebook.com > Usuários do sistema, app "muanlartins publicador", never
expires), in %USERPROFILE%\\.config\\muanlartins\\meta-token.txt; `configurar` keeps the Page's own token and the
ids in meta.json beside it, and what was scheduled in instagram-agendados.json. Never print or commit them. AWS is
the profile muanlartins (`aws login --profile muanlartins`), or AWS_PROFILE.
"""

import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
import unicodedata
import zipfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests

from windows import CONFIG, VIDEOS

ROOT = Path(__file__).resolve().parent.parent
GRAPH = "https://graph.facebook.com/v24.0"
STACK = "muanlartins-instagram"
REGION = "us-east-1"
TOKEN = CONFIG / "meta-token.txt"
META = CONFIG / "meta.json"
ESTADO = CONFIG / "instagram-agendados.json"
FUSO = "America/Sao_Paulo"


# ------------------------------------------------------------------------------------------------- helpers


def aws(*args, json_out=True):
    perfil = [] if os.environ.get("AWS_PROFILE") else ["--profile", "muanlartins"]
    r = subprocess.run(["aws", *args, "--region", REGION, *perfil, *(["--output", "json"] if json_out else [])],
                       text=True, capture_output=True)
    if r.returncode:
        raise SystemExit(f"aws {args[0]} {args[1] if len(args) > 1 else ''}: {r.stderr.strip()}")
    return json.loads(r.stdout) if json_out and r.stdout.strip() else r.stdout


def graph(metodo, caminho, token, **kw):
    r = requests.request(metodo, f"{GRAPH}{caminho}", params={"access_token": token, **kw.pop("params", {})},
                         timeout=kw.pop("timeout", 60), **kw)
    corpo = r.json() if r.content else {}
    if not r.ok or "error" in corpo:
        raise SystemExit(f"Meta {caminho}: {corpo.get('error', corpo)}")
    return corpo


def ler_json(caminho, padrao):
    return json.loads(caminho.read_text()) if caminho.exists() else padrao


def meta():
    if not META.exists():
        sys.exit("Sem meta.json: rode `instagram.py configurar` primeiro.")
    return json.loads(META.read_text())


def saidas():
    pilha = aws("cloudformation", "describe-stacks", "--stack-name", STACK)["Stacks"][0]
    return {o["OutputKey"]: o["OutputValue"] for o in pilha.get("Outputs", [])}


def slugificar(texto):
    sem_acento = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", sem_acento.lower()).strip("-")


# ------------------------------------------------------------------------------------------------- a reel


def reel(caminho):
    """What a record says about its reel: slug, files, caption, time."""
    caminho = Path(caminho)
    r = json.loads(caminho.read_text())
    m = re.match(r"(\d{4}-\d{2}-\d{2})-(.+)\.json$", caminho.name)
    if not m:
        sys.exit(f"{caminho.name}: o nome tem que ser <data>-<slug>.json")
    data, slug = m.groups()
    pasta = VIDEOS / "Lives" / data / "Shorts"
    video = next((p for p in sorted(pasta.glob("*.mp4"))
                  if " - " in p.stem and slugificar(p.stem.split(" - ", 1)[1]) == slug), None)
    if not video:
        sys.exit(f"{slug}: nenhum .mp4 em {pasta} com esse nome")
    capa = video.with_name(f"{video.stem} (capa).jpg")
    titulo = r["title"].strip()
    hashtag = re.search(r"#(\w+)\s*$", titulo)
    jogo = hashtag.group(1) if hashtag else "RocketLeague"
    titulo = re.sub(r"\s*#\w+\s*$", "", titulo)
    corpo = r["description"].split("\n\n")[0].strip()
    legenda = (f"{titulo}\n\n{corpo}\n\nTodas as lives, com a transcrição: link na bio. Ao vivo na Twitch: muanlartins"
               f"\n\n#{jogo} #{jogo}Brasil #Twitch #Gaming")
    quando = datetime.fromisoformat(r["publish_at"])
    # "instagram_teste": a trial reel (shown to non-followers first): "SS_PERFORMANCE" (true) shares it with the
    # followers by itself if it does well, "MANUAL" waits for the app's button.
    teste = r.get("instagram_teste")
    teste = "SS_PERFORMANCE" if teste is True else teste
    if teste not in (None, "SS_PERFORMANCE", "MANUAL"):
        sys.exit(f"{slug}: instagram_teste é true, \"SS_PERFORMANCE\" ou \"MANUAL\"")
    return {"slug": f"{data}-{slug}", "video": video, "capa": capa if capa.exists() else None, "legenda": legenda,
            "quando": quando, "ia": bool(r.get("synthetic")), "teste": teste}


def mostrar(x):
    teste = f"  · reel de teste ({x['teste']})" if x["teste"] else ""
    print(f"\n{x['slug']}  →  {x['quando'].astimezone(timezone(timedelta(hours=-3))):%d/%m %H:%M} (Brasília)"
          f"{'  · rótulo de IA' if x['ia'] else ''}"
          f"{teste}")
    print(f"  vídeo: {x['video'].name} ({x['video'].stat().st_size / 1e6:.0f} MB)")
    print(f"  capa:  {x['capa'].name if x['capa'] else '— (o Instagram usa o primeiro quadro)'}")
    print("  legenda:\n" + "\n".join("    " + linha for linha in x["legenda"].splitlines()))


def subir(x, bucket):
    chaves = {"video": f"videos/{x['slug']}.mp4"}
    aws("s3", "cp", str(x["video"]), f"s3://{bucket}/{chaves['video']}", "--only-show-errors", json_out=False)
    if x["capa"]:
        chaves["capa"] = f"videos/{x['slug']}.jpg"
        aws("s3", "cp", str(x["capa"]), f"s3://{bucket}/{chaves['capa']}", "--only-show-errors", json_out=False)
    return chaves


def evento(x, chaves):
    return {"slug": x["slug"], "video": chaves["video"], "capa": chaves.get("capa"), "legenda": x["legenda"],
            "ia": x["ia"], "teste": x["teste"]}


def agendar_instagram(x, s):
    chaves = subir(x, s["Bucket"])
    local = x["quando"].astimezone(timezone(timedelta(hours=-3))).strftime("%Y-%m-%dT%H:%M:%S")
    nome = f"ig-{x['slug']}"
    alvo = {"Arn": s["FunctionArn"], "RoleArn": s["SchedulerRoleArn"], "Input": json.dumps(evento(x, chaves)),
            "RetryPolicy": {"MaximumRetryAttempts": 2, "MaximumEventAgeInSeconds": 3600}}
    args = ["--name", nome, "--group-name", s["ScheduleGroup"], "--schedule-expression", f"at({local})",
            "--schedule-expression-timezone", FUSO, "--flexible-time-window", '{"Mode":"OFF"}',
            "--action-after-completion", "DELETE", "--target", json.dumps(alvo)]
    existentes = aws("scheduler", "list-schedules", "--group-name", s["ScheduleGroup"], "--name-prefix", nome)
    acao = "update-schedule" if any(e["Name"] == nome for e in existentes.get("Schedules", [])) else "create-schedule"
    aws("scheduler", acao, *args)
    return nome


def agendar_facebook(x, m):
    """The Page's Reels API: start, send the file, finish as SCHEDULED; then the cover as its thumbnail."""
    token = m["page_token"]
    pagina = m["page_id"]
    inicio = graph("POST", f"/{pagina}/video_reels", token, data={"upload_phase": "start"})
    vid = inicio["video_id"]
    tamanho = x["video"].stat().st_size
    with x["video"].open("rb") as f:
        r = requests.post(inicio["upload_url"], data=f, timeout=900,
                          headers={"Authorization": f"OAuth {token}", "offset": "0", "file_size": str(tamanho)})
    if not r.ok or not r.json().get("success"):
        sys.exit(f"Facebook: o envio de {x['video'].name} falhou: {r.text[:300]}")
    graph("POST", f"/{pagina}/video_reels", token, data={
        "upload_phase": "finish", "video_id": vid, "video_state": "SCHEDULED",
        "scheduled_publish_time": str(int(x["quando"].timestamp())), "description": x["legenda"]})
    if x["capa"]:
        try:
            with x["capa"].open("rb") as f:
                graph("POST", f"/{vid}/thumbnails", token, data={"is_preferred": "true"},
                      files={"source": (x["capa"].name, f, "image/jpeg")})
        except SystemExit as e:
            print(f"  (capa no Facebook não foi: {e})")
    return vid


# ------------------------------------------------------------------------------------------------- commands


def configurar(_):
    if not TOKEN.exists():
        sys.exit(f"Sem {TOKEN}: o token do usuário do sistema da Meta.")
    token = TOKEN.read_text().strip()
    paginas = graph("GET", "/me/accounts", token,
                    params={"fields": "id,name,access_token,instagram_business_account{id,username}"})["data"]
    com_ig = [p for p in paginas if p.get("instagram_business_account")]
    if not com_ig:
        sys.exit(f"Nenhuma Página com Instagram ligado nas {len(paginas)} que o token vê: "
                 f"{', '.join(p['name'] for p in paginas) or '—'}")
    p = next((p for p in com_ig if p["instagram_business_account"].get("username") == "muanlartins"), com_ig[0])
    ig = p["instagram_business_account"]
    META.write_text(json.dumps({"page_id": p["id"], "page_name": p["name"], "page_token": p["access_token"],
                                "ig_user": ig["id"], "ig_username": ig.get("username")}, indent=2))
    print(f"Página {p['name']} e Instagram @{ig.get('username')}: ok, em {META.name}.")
    permissoes = graph("GET", "/me/permissions", token).get("data", [])
    dadas = sorted(x["permission"] for x in permissoes if x.get("status") == "granted")
    faltam = {"instagram_content_publish", "pages_manage_posts", "pages_read_engagement"} - set(dadas)
    print(f"Permissões: {', '.join(dadas) or '(o token de usuário do sistema não lista)'}")
    if dadas and faltam:
        print(f"Faltam: {', '.join(sorted(faltam))}")


def implantar(_):
    m = meta()
    token = TOKEN.read_text().strip()
    print(f"Pilha {STACK}…")
    aws("cloudformation", "deploy", "--template-file", str(ROOT / "infra" / "instagram.yml"), "--stack-name", STACK,
        "--capabilities", "CAPABILITY_IAM", "--no-fail-on-empty-changeset",
        "--parameter-overrides", f"Token={token}", f"IgUser={m['ig_user']}", json_out=False)
    s = saidas()
    with tempfile.TemporaryDirectory() as tmp:
        zipado = Path(tmp) / "f.zip"
        with zipfile.ZipFile(zipado, "w", zipfile.ZIP_DEFLATED) as z:
            z.write(ROOT / "infra" / "instagram" / "index.mjs", "index.mjs")
        aws("lambda", "update-function-code", "--function-name", s["FunctionName"], "--zip-file",
            f"fileb://{zipado}")
    aws("lambda", "wait", "function-updated", "--function-name", s["FunctionName"], json_out=False)
    print(f"Função {s['FunctionName']}: código novo. Bucket {s['Bucket']}.")


def agendar(args):
    m = None if args.dry_run else meta()
    s = None if args.dry_run else saidas()
    estado = ler_json(ESTADO, {})
    agora = datetime.now(timezone.utc)
    for caminho in args.records:
        x = reel(caminho)
        mostrar(x)
        if x["quando"] < agora + timedelta(minutes=20):
            print("  ✗ já passou (ou falta menos de 20 min): não agendo")
            continue
        if args.dry_run:
            continue
        e = estado.setdefault(x["slug"], {})
        e["publish_at"] = x["quando"].isoformat()
        e["instagram"] = agendar_instagram(x, s)
        print(f"  Instagram: agendado ({e['instagram']})")
        if args.sem_facebook:
            pass
        elif e.get("facebook"):
            print(f"  Facebook: já agendado antes (vídeo {e['facebook']}); `cancelar` para refazer")
        else:
            e["facebook"] = agendar_facebook(x, m)
            print(f"  Facebook: agendado (vídeo {e['facebook']})")
        ESTADO.write_text(json.dumps(estado, indent=2))


def ensaiar(args):
    s = saidas()
    x = reel(args.record)
    mostrar(x)
    chaves = subir(x, s["Bucket"])
    print("\nEnsaio: a Meta busca o vídeo e processa, nada é publicado (até ~13 min)…")
    with tempfile.TemporaryDirectory() as tmp:
        saida = Path(tmp) / "r.json"
        aws("lambda", "invoke", "--function-name", s["FunctionName"], "--cli-binary-format", "raw-in-base64-out",
            "--cli-read-timeout", "0", "--payload", json.dumps({**evento(x, chaves), "ensaio": True}), str(saida))
        print(saida.read_text())
    for chave in chaves.values():
        aws("s3", "rm", f"s3://{s['Bucket']}/{chave}", "--only-show-errors", json_out=False)


def listar(_):
    s = saidas()
    m = meta()
    estado = ler_json(ESTADO, {})
    agendados = aws("scheduler", "list-schedules", "--group-name", s["ScheduleGroup"]).get("Schedules", [])
    print("Instagram, agendados (EventBridge):")
    for a in sorted(agendados, key=lambda a: a["Name"]):
        d = aws("scheduler", "get-schedule", "--group-name", s["ScheduleGroup"], "--name", a["Name"])
        print(f"  {a['Name'][3:]:<45} {d['ScheduleExpression']} {d.get('ScheduleExpressionTimezone', '')}")
    for pasta, titulo in (("feitos", "Instagram, publicados"), ("erros", "Instagram, com erro")):
        itens = aws("s3api", "list-objects-v2", "--bucket", s["Bucket"], "--prefix", f"{pasta}/").get("Contents", [])
        if itens:
            print(f"{titulo}:")
            for i in itens:
                corpo = aws("s3", "cp", f"s3://{s['Bucket']}/{i['Key']}", "-", json_out=False)
                print(f"  {corpo.strip()}")
    fb = {k: v["facebook"] for k, v in estado.items() if v.get("facebook")}
    if fb:
        print("Facebook (Reels agendados na Página):")
        for slug, vid in sorted(fb.items()):
            try:
                v = graph("GET", f"/{vid}", m["page_token"], params={"fields": "status,scheduled_publish_time,permalink_url"})
                st = v.get("status", {})
                print(f"  {slug:<45} {st.get('video_status', '?')} · {v.get('scheduled_publish_time', '')}")
            except SystemExit as e:
                print(f"  {slug:<45} {e}")


def cancelar(args):
    s = saidas()
    estado = ler_json(ESTADO, {})
    slug = args.slug
    e = estado.get(slug, {})
    try:
        aws("scheduler", "delete-schedule", "--group-name", s["ScheduleGroup"], "--name", f"ig-{slug}")
        print("Instagram: agendamento apagado")
    except SystemExit as erro:
        print(f"Instagram: {erro}")
    for ext in ("mp4", "jpg"):
        aws("s3", "rm", f"s3://{s['Bucket']}/videos/{slug}.{ext}", "--only-show-errors", json_out=False)
    if e.get("facebook"):
        graph("DELETE", f"/{e['facebook']}", meta()["page_token"])
        print(f"Facebook: vídeo {e['facebook']} apagado")
    estado.pop(slug, None)
    ESTADO.write_text(json.dumps(estado, indent=2))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    c = ap.add_subparsers(dest="comando", required=True)
    c.add_parser("configurar").set_defaults(run=configurar)
    c.add_parser("implantar").set_defaults(run=implantar)
    a = c.add_parser("agendar")
    a.add_argument("records", nargs="+")
    a.add_argument("--dry-run", action="store_true")
    a.add_argument("--sem-facebook", action="store_true")
    a.set_defaults(run=agendar)
    e = c.add_parser("ensaiar")
    e.add_argument("record")
    e.set_defaults(run=ensaiar)
    c.add_parser("listar").set_defaults(run=listar)
    x = c.add_parser("cancelar")
    x.add_argument("slug")
    x.set_defaults(run=cancelar)
    args = ap.parse_args()
    args.run(args)


if __name__ == "__main__":
    main()
