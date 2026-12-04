"""The signs of a person from before the stand sent them (infra/sigma/reais.mjs), once, for the site to tell the
viewers from the viewbots.

The stand sends who speaks in the chat since 2026-12-04, the Efeitos dock the followers and supporters, and GET /eu
whoever signs in on the site. What came before is read here:

- "chat": everyone who spoke in the channel's VODs still on Twitch (their chat replays, through the public GraphQL the
  Twitch player itself uses to show them; the list of VODs from DecAPI);
- "site": everyone with something saved on the profile API (a fan, a card, a ball, pictures).

Only someone who has watched gets a sign, and the Σ API keeps each once, so running it again changes nothing.
The followers aren't here: they need the channel's own token, which only the Efeitos dock has (it sends them once a
day). Dry run by default: it prints who would show and who wouldn't; --apply sends the signs, with the Σ key in
%USERPROFILE%\\.config\\muanlartins\\sigma-chave.txt.

    python3 scripts/torcedores_reais.py [--apply] [--falas falou.json]
"""

import argparse
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from windows import home  # noqa: E402

CANAL = "muanlartins"
SIGMA_API = "https://p1rblei1o9.execute-api.us-east-1.amazonaws.com"
PERFIL_API = "https://wtpv8afsak.execute-api.us-east-1.amazonaws.com"
# The Twitch web player's own client id and its chat replay query: public, the same any visitor's browser sends.
GQL = "https://gql.twitch.tv/gql"
GQL_CLIENT = "kimne78kx3ncx6brgo4mv6wki5h1ko"
COMENTARIOS = "b70a3591ff0f4e0313d126c6a1502d79a1c02baebb288227c582044aa76adf6a"


def pedir(url, corpo=None, chave=None):
    headers = {"content-type": "application/json", "user-agent": "muanlartins"}
    if chave:
        headers["x-chave"] = chave
    data = json.dumps(corpo).encode() if corpo is not None else None
    request = urllib.request.Request(url, data=data, headers=headers, method="POST" if data else "GET")
    return json.load(urllib.request.urlopen(request, timeout=30))


def vods():
    texto = urllib.request.urlopen(f"https://decapi.me/twitch/videos/{CANAL}?limit=100", timeout=30).read().decode()
    return list(dict.fromkeys(re.findall(r"videos/(\d+)", texto)))


def comentarios(video, segundo):
    consulta = [{"operationName": "VideoCommentsByOffsetOrCursor",
                 "variables": {"videoID": video, "contentOffsetSeconds": segundo},
                 "extensions": {"persistedQuery": {"version": 1, "sha256Hash": COMENTARIOS}}}]
    for tentativa in range(4):
        try:
            request = urllib.request.Request(GQL, data=json.dumps(consulta).encode(),
                                             headers={"Client-Id": GQL_CLIENT, "Content-Type": "application/json"})
            return json.load(urllib.request.urlopen(request, timeout=30))[0]["data"]["video"]
        except Exception:
            time.sleep(2 * (tentativa + 1))
    return None


def quem_falou():
    """Every login that spoke in a VOD's chat, with how many messages. By time, since the cursor's pages stopped."""
    falou = {}
    for video in vods():
        vistos, segundo, n = set(), 0, 0
        v = comentarios(video, 0)
        while v and v.get("comments"):
            arestas = v["comments"]["edges"]
            for a in arestas:
                no = a["node"]
                if no["id"] in vistos or not no.get("commenter"):
                    continue
                vistos.add(no["id"])
                login = no["commenter"]["login"]
                falou[login] = falou.get(login, 0) + 1
                n += 1
            if not v["comments"]["pageInfo"]["hasNextPage"] or not arestas:
                break
            proximo = max(a["node"]["contentOffsetSeconds"] for a in arestas)
            segundo = proximo if proximo > segundo else segundo + 1
            v = comentarios(video, segundo)
        print(f"  VOD {video}: {n} mensagens", file=sys.stderr)
    return falou


def main():
    args = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    args.add_argument("--apply", action="store_true", help="send the signs to the Σ API")
    args.add_argument("--falas", type=Path, help="a JSON of login → messages read before, instead of the VODs")
    a = args.parse_args()

    chave = (home() / ".config" / "muanlartins" / "sigma-chave.txt").read_text().strip()
    # With the key, the whole audience and each one's signs.
    pessoas = pedir(f"{SIGMA_API}/audiencia", chave=chave)["pessoas"]
    logins = [p["login"] for p in pessoas]
    tem = {p["login"]: set(p.get("sinais", [])) for p in pessoas}
    print(f"{len(pessoas)} na audiência, {sum(p.get('real', False) for p in pessoas)} já aparecem no site")

    falou = json.loads(a.falas.read_text()) if a.falas else quem_falou()
    falou = {login: (n["msgs"] if isinstance(n, dict) else n) for login, n in falou.items()}
    no_site = set()
    for i in range(0, len(logins), 100):
        no_site |= set(pedir(f"{PERFIL_API}/cartoes?logins={','.join(logins[i:i + 100])}"))

    sinais = {
        "chat": [l for l in logins if l in falou and "chat" not in tem[l]],
        "site": [l for l in logins if l in no_site and "site" not in tem[l]],
    }
    for sinal, lista in sinais.items():
        print(f"{sinal}: {len(lista)} novos")
        if a.apply:
            for i in range(0, len(lista), 100):
                print(" ", pedir(f"{SIGMA_API}/sinais", {"sinal": sinal, "logins": lista[i:i + 100]}, chave=chave))

    fica = {l for l in logins if tem[l] or l in falou or l in no_site or next(p for p in pessoas if p["login"] == l).get("real")}
    fora = sorted((p for p in pessoas if p["login"] not in fica), key=lambda p: -p["sigma"])
    print(f"\nAparecem: {len(fica)}. Sem sinal (só com follow, que o dock manda): {len(fora)}")
    for p in fora:
        print(f"  {p['login']:<24} {p['sigma']:>4} Σ  {p['lives']} live(s)")
    if not a.apply:
        print("\nNada enviado: rode com --apply.")


if __name__ == "__main__":
    main()
