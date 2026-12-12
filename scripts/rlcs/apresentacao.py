#!/usr/bin/env python3
"""The RLCS pre-show's numbers (Luan, 2026-12-11: a motion-design presentation of the teams and players before each
day of the Kick-Off's playoffs, on the studio's screen).

Reads what the co-stream's hub (scripts/rlcs/rlcs.mjs) already has: the bracket with every game's score from BLAST
(its GET /estado, or the file given with --estado) and the official replays' stats from ballchasing
(~/.cache/muanlartins/rlcs/replays/*.json). Each BLAST game is matched to its replay by the two teams, the score and
the time (the RLCS Referee also uploads test games and replays of games played again, which match nothing). Writes
public/stream/rlcs-apresentacao/numeros.json: each team's path, series and games won, goals, shots, saves, possession
and demos per game, and each player's numbers over the event, plus the event's leaders.

Run it again before each day (the group gets the day's replays at night):
  python3 scripts/rlcs/apresentacao.py [--estado estado.json] [--saida public/stream/rlcs-apresentacao/numeros.json]
"""
import argparse
import collections
import datetime as dt
import glob
import json
import os
import urllib.request

PASTA = os.path.expanduser("~/.cache/muanlartins/rlcs")
AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, "..", "..", "public", "stream", "rlcs-apresentacao", "numeros.json")

# The names the replays give the teams (the in-game team name), as BLAST names them.
NOMES = {
    "TEAM VISION": "Team Vision", "KC PIONEERS": "Pioneers", "PIONEERS": "Pioneers", "AG GLOBAL": "All Gamers Global",
    "REBELLION": "Shopify Rebellion", "MAN CITY": "Manchester City", "WOLVES": "Wolves Esports",
    "GEN.G MOBIL1": "Gen.G Mobil1 Racing", "NIP": "Ninjas in Pyjamas", "FAZE CLAN": "FaZe Esports",
    "FALCONS": "Team Falcons", "TEAM VITALITY": "Vitality", "FURIA": "Furia", "M80": "M80",
    "FUT ESPORTS": "FUT Esports", "PCS STRIDE": "PCS Stride", "NRG": "NRG", "TEAM HERETICS": "Team Heretics",
    "TWISTED MINDS": "Twisted Minds", "SPACESTATION": "Spacestation", "PWR": "PWR",
    "GEEKAY ESPORTS": "Geekay Esports", "KARMINE CORP": "Karmine Corp", "WILDCARD": "Wildcard",
    "GENTLE MATES": "Gentle Mates",
}


def quando(s):
    return dt.datetime.fromisoformat(s.replace("Z", "+00:00"))


def chave(p):
    i = p.get("id") or {}
    return f"{i.get('platform')}:{i.get('id')}" if i.get("id") else p["name"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--estado", help="the hub's /estado saved to a file (default: ask the hub)")
    ap.add_argument("--saida", default=SAIDA)
    a = ap.parse_args()
    if a.estado:
        estado = json.load(open(a.estado))
    else:
        with urllib.request.urlopen("http://127.0.0.1:8803/estado", timeout=10) as r:
            estado = json.load(r)

    replays = [json.load(open(f)) for f in glob.glob(os.path.join(PASTA, "replays", "*.json"))]
    replays = [r for r in replays if r.get("blue", {}).get("players") and r.get("orange", {}).get("players")]

    # Which team each player is on, from the replays whose team name is known (one team is "???" in a few).
    votos = collections.defaultdict(collections.Counter)
    for r in replays:
        for lado in ("blue", "orange"):
            n = NOMES.get((r[lado].get("name") or "").upper())
            if n:
                for p in r[lado]["players"]:
                    votos[chave(p)][n] += 1
    time_de = {k: c.most_common(1)[0][0] for k, c in votos.items()}

    def time(r, lado):
        n = NOMES.get((r[lado].get("name") or "").upper())
        if n:
            return n
        c = collections.Counter(time_de.get(chave(p)) for p in r[lado]["players"])
        return c.most_common(1)[0][0]

    for r in replays:
        r["_azul"], r["_laranja"] = time(r, "blue"), time(r, "orange")
        r["_gols"] = {lado: sum(p["stats"]["core"]["goals"] for p in r[lado]["players"]) for lado in ("blue", "orange")}
        r["_t"] = quando(r["date"])

    usados, jogos, faltam = set(), [], 0
    for s in estado["series"]:
        A, B = s["a"]["nome"], s["b"]["nome"]
        for g in s["jogos"]:
            ref = quando(g.get("fim") or g.get("inicio") or s["quando"])
            melhor = None
            for r in replays:
                if r["id"] in usados or {r["_azul"], r["_laranja"]} != {A, B}:
                    continue
                la, lb = ("blue", "orange") if r["_azul"] == A else ("orange", "blue")
                if (r["_gols"][la], r["_gols"][lb]) != (g["a"], g["b"]):
                    continue
                d = abs((r["_t"] - ref).total_seconds())
                if d < 4 * 3600 and (melhor is None or d < melhor[0]):
                    melhor = (d, r, la, lb)
            if melhor:
                usados.add(melhor[1]["id"])
                jogos.append({"serie": s, "jogo": g, "replay": melhor[1], "lados": {A: melhor[2], B: melhor[3]}})
            else:
                faltam += 1

    # Teams: the path from BLAST (every series), the numbers from the matched replays.
    times = {}

    def t(nome, info):
        if nome not in times:
            times[nome] = {
                "nome": nome, "id": info.get("id"), "curto": info.get("curto"), "pais": info.get("pais"), "cor": info.get("cor"),
                "detalhe": info.get("detalhe"), "caminho": [], "series": [0, 0], "jogos": [0, 0],
                "golsPro": 0, "golsContra": 0, "prorrogacoes": [0, 0], "comReplay": 0,
                "chutes": 0, "chutesContra": 0, "defesas": 0, "demos": 0, "posse": 0.0, "posseTotal": 0.0,
            }
        return times[nome]

    for s in estado["series"]:
        for eu, ele, meu, dele in (("a", "b", "placarA", "placarB"), ("b", "a", "placarB", "placarA")):
            x = t(s[eu]["nome"], s[eu])
            terminou = s.get("vencedor") or s.get("status") == "terminada" or max(s[meu], s[dele]) >= s.get("precisa", 99)
            x["caminho"].append({
                "fase": s["fase"], "quando": s["quando"], "contra": s[ele]["nome"], "contraCurto": s[ele].get("curto"),
                "pro": s[meu], "contra_": s[dele], "tipo": s.get("tipo"), "terminou": bool(terminou),
                "venceu": bool(terminou) and s[meu] > s[dele],
            })
            if terminou and (s[meu] or s[dele]):
                x["series"][0 if s[meu] > s[dele] else 1] += 1
            for g in s["jogos"]:
                p, c = g[eu], g[ele]
                x["jogos"][0 if p > c else 1] += 1
                x["golsPro"] += p
                x["golsContra"] += c

    jogadores = {}
    for j in jogos:
        r, s = j["replay"], j["serie"]
        dur = r.get("duration") or 300
        for nome, lado in j["lados"].items():
            outro = "orange" if lado == "blue" else "blue"
            x = times[nome]
            x["comReplay"] += 1
            x["chutes"] += sum(p["stats"]["core"]["shots"] for p in r[lado]["players"])
            x["chutesContra"] += sum(p["stats"]["core"]["shots"] for p in r[outro]["players"])
            x["defesas"] += sum(p["stats"]["core"]["saves"] for p in r[lado]["players"])
            x["demos"] += sum(p["stats"].get("demo", {}).get("inflicted", 0) for p in r[lado]["players"])
            pe = r[lado].get("stats", {}).get("ball", {}).get("possession_time", 0)
            po = r[outro].get("stats", {}).get("ball", {}).get("possession_time", 0)
            x["posse"] += pe
            x["posseTotal"] += pe + po
            if r.get("overtime"):
                ganhou = r["_gols"][lado] > r["_gols"][outro]
                x["prorrogacoes"][0 if ganhou else 1] += 1
            for p in r[lado]["players"]:
                k = chave(p)
                y = jogadores.setdefault(k, {
                    "nomes": collections.Counter(), "time": nome, "jogos": 0, "vitorias": 0, "gols": 0,
                    "assistencias": 0, "defesas": 0, "defesasEpicas": 0, "chutes": 0, "pontos": 0, "mvps": 0,
                    "demos": 0, "demosSofridas": 0, "velocidade": 0, "aereos": 0, "roubo": 0, "segundos": 0,
                    "supersonico": 0, "semBoost": 0,
                })
                st = p["stats"]
                y["nomes"][p["name"]] += 1
                y["jogos"] += 1
                y["vitorias"] += 1 if r["_gols"][lado] > r["_gols"][outro] else 0
                c = st["core"]
                y["gols"] += c["goals"]
                y["assistencias"] += c["assists"]
                y["defesas"] += c["saves"]
                y["defesasEpicas"] += c.get("epic_saves", 0)
                y["chutes"] += c["shots"]
                y["pontos"] += c["score"]
                y["mvps"] += 1 if c.get("mvp") else 0
                y["demos"] += st.get("demo", {}).get("inflicted", 0)
                y["demosSofridas"] += st.get("demo", {}).get("taken", 0)
                y["velocidade"] += st.get("movement", {}).get("avg_speed", 0) * dur
                y["supersonico"] += st.get("movement", {}).get("time_supersonic_speed", 0)
                y["aereos"] += c.get("aerial_hits", 0)
                y["roubo"] += st.get("boost", {}).get("amount_stolen", 0)
                y["semBoost"] += st.get("boost", {}).get("time_zero_boost", 0)
                y["segundos"] += dur

    saida_jog = []
    for k, y in jogadores.items():
        n = y["jogos"]
        saida_jog.append({
            "nome": y["nomes"].most_common(1)[0][0], "time": y["time"], "jogos": n, "vitorias": y["vitorias"],
            "gols": y["gols"], "assistencias": y["assistencias"], "defesas": y["defesas"],
            "defesasEpicas": y["defesasEpicas"], "chutes": y["chutes"], "pontos": y["pontos"], "mvps": y["mvps"],
            "demos": y["demos"], "demosSofridas": y["demosSofridas"], "aereos": y["aereos"],
            "pontosPorJogo": round(y["pontos"] / n, 1), "golsPorJogo": round(y["gols"] / n, 2),
            "defesasPorJogo": round(y["defesas"] / n, 2), "chutesPorJogo": round(y["chutes"] / n, 2),
            "aproveitamento": round(100 * y["gols"] / y["chutes"], 1) if y["chutes"] else 0,
            # ballchasing's avg_speed is in uu/s (1 uu = 1 cm): km/h = uu/s * 0.036
            "kmh": round(y["velocidade"] / y["segundos"] * 0.036, 1) if y["segundos"] else 0,
            "supersonicoPct": round(100 * y["supersonico"] / y["segundos"], 1) if y["segundos"] else 0,
            "boostRoubadoPorJogo": round(y["roubo"] / n),
        })
    saida_jog.sort(key=lambda p: (p["time"], -p["pontos"]))

    saida_times = []
    for x in times.values():
        n = x["comReplay"] or 1
        jt = sum(x["jogos"]) or 1
        saida_times.append({
            **{k: x[k] for k in ("nome", "id", "curto", "pais", "cor", "detalhe", "caminho", "series", "jogos",
                                 "golsPro", "golsContra", "prorrogacoes", "comReplay")},
            "vitoriasPct": round(100 * x["jogos"][0] / jt),
            "golsPorJogo": round(x["golsPro"] / jt, 2), "sofridosPorJogo": round(x["golsContra"] / jt, 2),
            "chutesPorJogo": round(x["chutes"] / n, 1), "chutesContraPorJogo": round(x["chutesContra"] / n, 1),
            "defesasPorJogo": round(x["defesas"] / n, 1), "demosPorJogo": round(x["demos"] / n, 1),
            "possePct": round(100 * x["posse"] / x["posseTotal"], 1) if x["posseTotal"] else None,
            "vivo": not any(c["terminou"] and not c["venceu"] and "inferior" in c["fase"] for c in x["caminho"]),
        })

    def lideres(campo, minimo=4, n=5):
        ps = [p for p in saida_jog if p["jogos"] >= minimo]
        return [{"nome": p["nome"], "time": p["time"], "valor": p[campo], "jogos": p["jogos"]}
                for p in sorted(ps, key=lambda p: -p[campo])[:n]]

    total_jogos = sum(len(s["jogos"]) for s in estado["series"])
    out = {
        "geradoEm": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "torneio": estado.get("torneio"),
        "jogos": total_jogos, "jogosComReplay": len(jogos), "jogosSemReplay": faltam,
        "gols": sum(g["a"] + g["b"] for s in estado["series"] for g in s["jogos"]),
        "prorrogacoes": sum(1 for j in jogos if j["replay"].get("overtime")),
        "series": [{"id": s["id"], "fase": s["fase"], "quando": s["quando"], "tipo": s.get("tipo"),
                    "a": s["a"]["nome"], "b": s["b"]["nome"], "placarA": s["placarA"], "placarB": s["placarB"],
                    "jogos": [[g["a"], g["b"]] for g in s["jogos"]]} for s in estado["series"]],
        "times": sorted(saida_times, key=lambda x: x["nome"]),
        "jogadores": saida_jog,
        "lideres": {
            "gols": lideres("gols"), "assistencias": lideres("assistencias"), "defesas": lideres("defesas"),
            "demos": lideres("demos"), "mvps": lideres("mvps"), "pontosPorJogo": lideres("pontosPorJogo"),
            "defesasEpicas": lideres("defesasEpicas"), "kmh": lideres("kmh"),
        },
    }
    os.makedirs(os.path.dirname(a.saida), exist_ok=True)
    with open(a.saida, "w") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(f"{len(jogos)} de {total_jogos} jogos com replay ({faltam} sem), {len(saida_jog)} jogadores -> {a.saida}")


if __name__ == "__main__":
    main()
