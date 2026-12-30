"""The channel's YouTube, through the Data API: the upload itself and everything after it. See "After each live" in
handoff/README.md. Since 2026-11-02 an unverified project's uploads are no longer locked private (the API's revision
history; until then the files went up in Studio by hand), and videos.insert has its own quota (100 a day).

A record or a live without an id is uploaded first, from its file under Videos\\Lives\\<date>\\ (`upload`), and the id
written back; the rest follows in the same run. A 33 GB VOD from the USB recordings HD may drop midway: run it again
and it resumes where YouTube says it stopped (the session is kept in ~/.cache/muanlartins/youtube-envios/).

    scripts/.venv/bin/python scripts/youtube.py auth             # once: signs in through the browser
    scripts/.venv/bin/python scripts/youtube.py playlists        # the channel's playlists and their ids
    scripts/.venv/bin/python scripts/youtube.py live <date>      # a live's video: see live()
    scripts/.venv/bin/python scripts/youtube.py live <date> --dry-run
    scripts/.venv/bin/python scripts/youtube.py video content/videos/<name>.json [--dry-run]   # a commented video or short
    scripts/.venv/bin/python scripts/youtube.py live <date>      # without a "video" in its page: uploads Live.mp4 first
                                                                 # (vod.py's "<date> VOD.mp4" in its place when there)

The OAuth client and the token live outside the repository, in %USERPROFILE%\\.config\\muanlartins
(youtube-client.json, youtube-token.json). Never commit or print them.
"""

import argparse
import json
import re
import subprocess
import sys
import time
import unicodedata
from datetime import datetime, timezone
from pathlib import Path
import webbrowser
from io import BytesIO

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from googleapiclient.http import MediaFileUpload, MediaIoBaseUpload

from content import LIVES, ROOT, brand_tables, clock, matches_by_id, other_games, seconds
from windows import CONFIG, VIDEOS

# Valorant's rank names by tier (3 is Iron 1), as live.py writes them.
VALORANT_TIERS = ["Ferro", "Bronze", "Prata", "Ouro", "Platina", "Diamante", "Ascendente", "Imortal"]

SCOPES = ["https://www.googleapis.com/auth/youtube.force-ssl"]


CLIENT = CONFIG / "youtube-client.json"
TOKEN = CONFIG / "youtube-token.json"


def credentials(interactive=False) -> Credentials:
    creds = Credentials.from_authorized_user_file(str(TOKEN), SCOPES) if TOKEN.exists() else None
    if creds and creds.valid:
        return creds
    if creds and creds.expired and creds.refresh_token:
        creds.refresh(Request())
    elif interactive:
        # In WSL, the sign-in page opens in Windows' browser; its redirect to localhost reaches us.
        webbrowser.register("windows", None, webbrowser.GenericBrowser(
            ["powershell.exe", "-NoProfile", "-Command", "Start-Process '%s'"]), preferred=True)
        flow = InstalledAppFlow.from_client_secrets_file(str(CLIENT), SCOPES)
        creds = flow.run_local_server(port=0, authorization_prompt_message="Se o navegador não abrir, entre em: {url}",
                                      success_message="Pronto: pode fechar esta aba.")
    else:
        sys.exit("Sem token do YouTube: rode `youtube.py auth` uma vez.")
    TOKEN.write_text(creds.to_json())
    return creds


def youtube():
    return build("youtube", "v3", credentials=credentials(), cache_discovery=False)


def processed(video_id):
    """The video's length in seconds once YouTube has it whole (processed, on the channel); None before that."""
    items = youtube().videos().list(part="contentDetails,processingDetails,status", id=video_id).execute()["items"]
    if not items or items[0]["status"].get("uploadStatus") != "processed":
        return None
    if items[0].get("processingDetails", {}).get("processingStatus", "succeeded") != "succeeded":
        return None
    # ISO 8601, like PT2H17M13S.
    found = re.fullmatch(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", items[0]["contentDetails"]["duration"])
    d, h, m, s = (int(part or 0) for part in found.groups())
    return ((d * 24 + h) * 60 + m) * 60 + s


def ahead(iso):
    """Whether a publish_at (ISO with offset) is still to come. Once it's past, YouTube has published the video, and
    setting it again would make the video private: publishAt only works on a video that was never public."""
    return datetime.fromisoformat(iso) > datetime.now(timezone.utc)


def auth(_):
    credentials(interactive=True)
    channel = youtube().channels().list(part="snippet", mine=True).execute()["items"][0]
    print(f"Conectado ao canal {channel['snippet']['title']}.")


def playlists(_):
    for item in all_playlists(youtube()):
        print(f"{item['id']}  {item['status']['privacyStatus']:<8} {item['contentDetails']['itemCount']:>3}  "
              f"{item['snippet']['title']}")


# --- The upload -------------------------------------------------------------------------------------

UPLOADS = Path.home() / ".cache" / "muanlartins" / "youtube-envios"
CHUNK = 64 * 1024 * 1024


def upload(path: Path, snippet, status, key):
    """Sends a file to the channel (videos.insert, resumable, 64 MB at a time) and returns the new video's id.
    The session's address is kept under `key` until YouTube has the whole file, so a dropped connection, a dropped
    HD (the recordings' USB HD did twice on 12-13) or a new run carries on from where YouTube says it stopped."""
    UPLOADS.mkdir(parents=True, exist_ok=True)
    state = UPLOADS / f"{key}.json"
    size = path.stat().st_size
    saved = json.loads(state.read_text()) if state.exists() else None
    if saved and saved.get("size") != size:
        saved = None
    api, failures, last = youtube(), 0, 0.0
    while True:
        try:
            # a new request (and a new open file) after every failure: a dropped HD leaves the old handle dead
            request = api.videos().insert(part="snippet,status", body={"snippet": snippet, "status": status},
                                          media_body=MediaFileUpload(str(path), mimetype="video/*",
                                                                     chunksize=CHUNK, resumable=True))
            if saved:
                # the library asks YouTube how much it has (an empty PUT) when it thinks it's in an error state
                request.resumable_uri, request._in_error_state = saved["uri"], True
            response = None
            while response is None:
                progress, response = request.next_chunk(num_retries=3)
                if request.resumable_uri and not saved:
                    saved = {"uri": request.resumable_uri, "size": size, "file": str(path)}
                    state.write_text(json.dumps(saved))
                failures = 0
                if progress and time.monotonic() - last > 30:
                    last = time.monotonic()
                    print(f"  {path.name}: {progress.progress() * 100:5.1f}% ({progress.resumable_progress / 1e9:.1f} "
                          f"de {size / 1e9:.1f} GB)", flush=True)
            state.unlink(missing_ok=True)
            print(f"  {path.name}: enviado, id {response['id']}")
            return response["id"]
        except HttpError as error:
            if error.resp.status in (404, 410):  # the session expired (a week): start over
                state.unlink(missing_ok=True)
                saved = None
            elif error.resp.status < 500:
                raise
            failures += 1
        except (OSError, TimeoutError, ConnectionError) as error:
            failures += 1
            print(f"  {path.name}: {type(error).__name__} ({error}); tentando de novo", flush=True)
        if failures > 12:
            sys.exit(f"{path.name}: o envio falhou {failures} vezes seguidas; rode de novo para continuar de onde parou.")
        time.sleep(min(120, 5 * 2 ** failures))


def first_status(publish_at, synthetic=False):
    """A new upload's status: private and scheduled when it's held back (the routine's), else private until the
    rest of the run sets it as the record says."""
    status = {"privacyStatus": "private", "selfDeclaredMadeForKids": False, "containsSyntheticMedia": synthetic}
    if publish_at:
        status["publishAt"] = publish_at
    return status


def record_file(path: Path):
    """A content/videos/<date>-<slug>.json's file: the long video in Cortes\\<date> <slug>.mp4, else the reel in
    Shorts\\ whose name after " - " is the slug (as instagram.py finds it)."""
    found = re.match(r"(\d{4}-\d{2}-\d{2})-(.+)\.json$", path.name)
    if not found:
        sys.exit(f"{path.name}: o nome tem que ser <data>-<slug>.json")
    date, slug = found.groups()
    folder = VIDEOS / "Lives" / date
    cut = folder / "Cortes" / f"{date} {slug}.mp4"
    if cut.exists():
        return cut
    reel = next((p for p in sorted((folder / "Shorts").glob("*.mp4")) if " - " in p.stem
                 and p.stem.split(" - ", 1)[1].strip().lower() == slug), None)
    if not reel:
        sys.exit(f"{path.name}: nem {cut} nem um reel “… - {slug}.mp4” em {folder / 'Shorts'}")
    return reel


def reel_cover(path: Path):
    """A reel's vertical cover (its "… (capa).jpg" in Shorts\\, Instagram's too), or None: a long video, or no reel on
    disk any more."""
    found = re.match(r"(\d{4}-\d{2}-\d{2})-(.+)\.json$", path.name)
    if not found:
        return None
    date, slug = found.groups()
    folder = VIDEOS / "Lives" / date
    if (folder / "Cortes" / f"{date} {slug}.mp4").exists():
        return None
    return next((p for p in sorted((folder / "Shorts").glob("*(capa).jpg")) if " - " in p.stem
                 and p.stem.split(" - ", 1)[1].removesuffix("(capa)").strip().lower() == slug), None)


def set_cover(api, video_id, cover: Path, wait=600):
    """The Short's own cover (thumbnails.set takes them since 2026-11-03). YouTube drops it when it comes before the
    video is processed, so this waits for that."""
    until = time.monotonic() + wait
    while processed(video_id) is None:
        if time.monotonic() > until:
            print("Capa: o vídeo ainda está processando; rode de novo o mesmo comando depois")
            return
        time.sleep(15)
    answer = api.thumbnails().set(videoId=video_id, media_body=MediaFileUpload(str(cover), mimetype="image/jpeg")).execute()
    ok = "shortsAspectRatio" in answer["items"][0]
    print(f"Capa: ok ({cover.name})" if ok else "Capa: enviada, mas o YouTube não a pôs como capa de Short")


# --- A live's video ---------------------------------------------------------------------------------

SITE = "https://muanlartins.com.br"
THIS_LIVE = ("Esta live no site, com cada partida e a transcrição", f"{SITE}/canal/lives/{{date}}")
TWITCH = ("Ao vivo na Twitch", "https://www.twitch.tv/muanlartins")
# The community's Discord server (its permanent invite, lib/site.ts's DISCORD_INVITE), right after Twitch.
DISCORD = ("A comunidade no Discord", "https://discord.gg/q5qxT7Pw2E")
# Each game's lives (content/lives/<date>.json's "game"): the name in the title, the line that says what the channel
# is, the links (Twitch first: the VOD is there to bring people to the next live), the playlist (made when it's
# missing), its privacy, the tags (YouTube weighs them little; they catch spellings and searches like "rocket league
# ao vivo") and three hashtags (YouTube shows the first three over the title).
GAMES = {
    "rocket-league": {
        "name": "Rocket League",
        "pitch": "Rocket League ranqueado ao vivo, em português, subindo de rank com método: cada partida medida e "
                 "explicada no site.",
        "links": [TWITCH,
                  DISCORD,
                  THIS_LIVE,
                  ("Minhas ranqueadas", f"{SITE}/conteudo/rocket-league/ranked"),
                  ("Os fundamentos, organizados por rank", f"{SITE}/conteudo/rocket-league/fundamentals"),
                  ("Os fundamentos em vídeo", "https://www.youtube.com/playlist?list=PLPogzmM3roPc")],
        "playlist": "Rocket League ao vivo",
        "tags": ["rocket league", "rocket league ao vivo", "live de rocket league", "rocket league ranqueada",
                 "rocket league brasil", "rocket league pt-br", "rl ao vivo", "subindo de rank", "muanlartins"],
        "hashtags": "#RocketLeague #RocketLeagueBrasil #AoVivo",
    },
    "valorant": {
        "name": "Valorant",
        "pitch": "Valorant ao vivo, em português, aprendendo do Prata com método: cada partida medida no site, mira "
                 "treinada todo dia.",
        "links": [TWITCH,
                  DISCORD,
                  THIS_LIVE,
                  ("Minhas competitivas", f"{SITE}/conteudo/valorant/ranked"),
                  ("Meu treino de mira", f"{SITE}/conteudo/valorant/aim")],
        "playlist": "Valorant ao vivo",
        "tags": ["valorant", "valorant ao vivo", "live de valorant", "valorant competitivo", "valorant brasil",
                 "valorant pt-br", "subindo de elo", "muanlartins"],
        "hashtags": "#Valorant #ValorantBrasil #AoVivo",
    },
}


def game_of(live):
    """The live's game as GAMES has it; any other (content/diversos.json, "Jogos diversos") dressed the same way:
    its name, its page on the site, a playlist of its own, its tags."""
    game_id = live.get("game", "rocket-league")
    if game_id in GAMES:
        return GAMES[game_id]
    other = next((game for game in other_games() if game["id"] == game_id), None)
    if not other:
        sys.exit(f"O jogo {game_id!r} da live não está em GAMES nem em content/diversos.json.")
    name, goal = other["name"], other.get("goal") or other.get("roadmap")
    low = name.lower()
    tag = re.sub(r"[^0-9A-Za-z]", "", unicodedata.normalize("NFKD", name))
    return {
        "name": name,
        "pitch": f"{name} ao vivo, em português." + (f" A meta: {goal['title']}, com o progresso no site." if goal else ""),
        "links": [TWITCH, DISCORD, ("Esta live no site, com a transcrição", THIS_LIVE[1]),
                  (f"{name} no site: {'a meta e ' if goal else ''}todas as lives", f"{SITE}/conteudo/diversos/{game_id}")],
        "playlist": f"{name} ao vivo",
        "tags": [low, f"{low} ao vivo", f"live de {low}", f"{low} pt-br", f"{low} brasil", "jogos diversos", "muanlartins"],
        "hashtags": f"#{tag} #AoVivo #PTBR",
    }


# The lives' privacy on YouTube, and their playlists'. Unlisted until 2026-11-12 (0 to 3 views each: unlisted videos
# never show up in search or recommendations); public since, as a test Luan agreed to. YouTube judges each video by
# its own audience, so a long VOD few click gets fewer impressions without holding the shorts back; if the shorts'
# reach drops anyway, "unlisted" here and `youtube.py live <date>` for each live undoes it.
PRIVACY = "public"
GAMING = "20"
CAPTION_NAME = "Português (transcrição)"


def chapter_title(chapter, matches):
    if "title" in chapter:
        return chapter["title"]["pt"]
    match = matches[chapter["match"]]
    result = {"win": "Vitória", "loss": "Derrota"}.get(match["result"], "Empate")
    score = f" {match['score'][0]}–{match['score'][1]}" if match.get("score") else ""
    if "queue" in match:  # Valorant's: the map, and the RR in Competitivo
        rr = match.get("rr")
        rr = f" ({'+' if rr > 0 else '−'}{abs(rr)} RR)" if rr else ""
        return f"{result}{score} em {match['map']}{rr}" if match.get("map") else f"{result}{score}{rr}"
    overtime = " na prorrogação" if match.get("overtime") else ""
    points = match.get("points")
    points = f" ({'+' if points > 0 else '−'}{abs(points)})" if points else ""
    return f"{result}{score}{overtime} no {match['mode']}{points}"


def chapters(live, matches):
    """YouTube's rules: the first at 0:00, at least three, each at least 10 s long. Otherwise none."""
    listed = [(seconds(c["at"]), chapter_title(c, matches)) for c in live["chapters"]]
    kept = []
    for at, title in listed:
        if kept and at - kept[-1][0] < 10:
            kept[-1] = (kept[-1][0], title)
        else:
            kept.append((at, title))
    if len(kept) < 3 or kept[0][0] != 0:
        return []
    return [f"{clock(at)} {title}" for at, title in kept]


def record(live, matches):
    """The day's ranked or competitive matches, as (wins, losses)."""
    played = [matches[c["match"]] for c in live["chapters"] if "match" in c and c["match"] in matches]
    return sum(m["result"] == "win" for m in played), sum(m["result"] == "loss" for m in played), played


def default_title(live, game, rank_name, wins, losses):
    """A title that says what happened, when Luan hasn't written one (content/lives/<date>.json, youtube.title):
    the climb or the record first, the game after (front-loaded, under 70 characters)."""
    total = wins + losses
    if rank_name:
        return f"Subi pro {rank_name}! {wins} vitórias em {total} jogos | {game['name']} ao vivo"
    if total:
        queue = "competitivo" if game["name"] == "Valorant" else "ranqueado"
        return f"{wins} vitórias e {losses} derrotas no {queue} | {game['name']} ao vivo"
    return f"{game['name']} ao vivo"


def describe(date):
    """Title, description and tags of a live's video, from content/lives/<date>.json and brand/build.py."""
    live = json.loads((LIVES / f"{date}.json").read_text())
    ranks, lives = brand_tables()
    rank, tier = lives.get(date, (None, None))
    year, month, day = date.split("-")
    game = game_of(live)
    matches = matches_by_id()
    wins, losses, played = record(live, matches)
    rank_name = f"{ranks[rank][0]} {tier}" if rank else None
    title = live.get("youtube", {}).get("title") or default_title(live, game, rank_name, wins, losses)

    marks = chapters(live, matches)
    lines = [live["summary"]["pt"], game["pitch"], ""]
    lines += [f"▶ {label}: {url.format(date=date)}" for label, url in game["links"]]
    if marks:
        lines += ["", "Capítulos", *marks]
    lines += ["", f"Live de {day}/{month}/{year}.", game["hashtags"]]
    # "youtube.description": one sentence of his (Luan, 2026-12-27: the copy "simples, sem cara de IA, uma frase no
    # máximo", the VOD's too), then only what works: Twitch, the chapters and one hashtag. Older lives keep theirs.
    if short := live.get("youtube", {}).get("description"):
        lines = [short, "", f"{TWITCH[0]}: {TWITCH[1]}", *(["", *marks] if marks else []),
                 "", f"#{re.sub(r'[^0-9a-z]', '', game['name'].lower())}"]

    # Rocket League's modes played: the matches', and any the summary names (a live without match chapters).
    modes = {m.get("mode") for m in played} - {None}
    modes = sorted(modes | set(re.findall(r"\b[1-4]v[1-4]\b", live["summary"]["pt"])))
    name = game["name"].lower()
    extra = [f"{name} {mode}" for mode in modes]
    if rank:
        extra += [f"{name} {ranks[rank][0].lower()}", f"{name} {ranks[rank][0].lower()} {tier}"]
    # Valorant's: the rank it ended at, and the agents and maps played, as people search them.
    last = next((m["rank"]["tier"] for m in reversed(played) if "queue" in m and isinstance(m.get("rank"), dict)), None)
    if last and last >= 3:
        extra.append(f"{name} {VALORANT_TIERS[min((last - 3) // 3, 7)].lower()}")
    extra += sorted({f"{name} {m[k].lower()}" for m in played for k in ("agent", "map") if m.get(k)})
    tags = game["tags"][:4] + extra + game["tags"][4:]
    # YouTube takes 500 characters of tags at most.
    while len(",".join(tags)) > 480:
        tags.pop(-2)
    return live, title, "\n".join(lines), tags


def srt(lines):
    """The transcript as SRT: each line lasts until the next, at most 6 s, or until its own end when it has one
    ([start, text, end]: partidas.py's, which stop where a piece of the live does)."""
    def stamp(t):
        ms = round(t * 1000)
        h, ms = divmod(ms, 3_600_000)
        m, ms = divmod(ms, 60_000)
        s, ms = divmod(ms, 1000)
        return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
    blocks = []
    for i, (start, text, *until) in enumerate(lines):
        end = min(lines[i + 1][0] if i + 1 < len(lines) else start + 4, start + 6, *until)
        blocks.append(f"{i + 1}\n{stamp(start)} --> {stamp(max(end, start + 0.5))}\n{text}\n")
    return "\n".join(blocks)


def live(args):
    """Sets a live's video as the routine says: title, description with links and chapters, tags, Gaming,
    pt-BR, PRIVACY, not for kids, no altered content; the thumbnail from brand/; the playlist; and the
    whisper transcript as pt-BR captions."""
    record, title, description, tags = describe(args.date)
    video_id = record["video"]
    vod = None
    if not video_id:
        # vod.py's edit (a co-stream day: only his own stretches) goes in the place of the whole recording.
        folder = VIDEOS / "Lives" / args.date
        vod = next(iter(sorted(folder.glob("* VOD.mp4"))), None) or next(iter(sorted(folder.glob("*Live.mp4"))), None)
        if not vod:
            sys.exit(f"Sem vídeo em content/lives/{args.date}.json e sem Live.mp4 em Videos\\Lives\\{args.date}.")
        print(f"A enviar: {vod.name} ({vod.stat().st_size / 1e9:.1f} GB)\n")
    # thumb.py's (a frame of Luan and the hook) over build.py's plain plate.
    folder = ROOT / "brand" / "youtube" / "thumbnails"
    thumbnail = next((f for f in (folder / f"live-{args.date}.jpg", folder / f"live-{args.date}.png") if f.exists()),
                     folder / f"live-{args.date}.png")
    transcript = LIVES / f"{args.date}.transcript.json"
    # Held back (since 11-17 the videos of its matches go out first, partidas.py): private until then, and YouTube
    # publishes it by itself. publishAt only works on a video that was never public.
    publish_at = record.get("youtube", {}).get("publish_at")
    publish_at = publish_at if publish_at and ahead(publish_at) else None
    print(f"Vídeo {video_id}  ({f'agendado para {publish_at}' if publish_at else PRIVACY})\n\n{title}  ({len(title)} caracteres)\n\n{description}\n\n"
          f"Tags: {', '.join(tags)}\nThumbnail: {thumbnail.relative_to(ROOT)}\n"
          f"Playlist: {game_of(record)['playlist']} ({PRIVACY}, criada se faltar)\n")
    if args.dry_run:
        return

    if vod:
        video_id = upload(vod, {"title": title, "description": description, "tags": tags, "categoryId": GAMING,
                                "defaultLanguage": "pt-BR", "defaultAudioLanguage": "pt-BR"},
                          first_status(publish_at), f"live-{args.date}")
        subprocess.run([sys.executable, str(ROOT / "scripts" / "live.py"), args.date, "--video", video_id], check=True)
    api = youtube()
    items = api.videos().list(part="snippet,status", id=video_id).execute()["items"]
    if not items:
        sys.exit(f"O vídeo {video_id} não está no canal.")
    video = items[0]
    snippet = {**video["snippet"], "title": title, "description": description, "tags": tags, "categoryId": GAMING,
               "defaultLanguage": "pt-BR", "defaultAudioLanguage": "pt-BR"}
    snippet.pop("thumbnails", None)
    snippet.pop("localized", None)
    # An update replaces the whole part, so the status keeps what's there and changes only these.
    status = {key: value for key, value in video["status"].items()
              if key in ("embeddable", "license", "publicStatsViewable", "publishAt")}
    status.update(privacyStatus=PRIVACY, selfDeclaredMadeForKids=False, containsSyntheticMedia=False)
    if publish_at:
        status.update(privacyStatus="private", publishAt=publish_at)
    api.videos().update(part="snippet,status", body={"id": video_id, "snippet": snippet, "status": status}).execute()
    print("Título, descrição, tags e status: ok")

    if thumbnail.exists():
        kind = "image/jpeg" if thumbnail.suffix == ".jpg" else "image/png"
        api.thumbnails().set(videoId=video_id, media_body=MediaFileUpload(str(thumbnail), mimetype=kind)).execute()
        print(f"Thumbnail: ok ({thumbnail.name})")
    else:
        print(f"Thumbnail: falta {thumbnail.relative_to(ROOT)} (rode brand/build.py)")

    name = game_of(record)["playlist"]
    playlist = next((p for p in all_playlists(api) if p["snippet"]["title"] == name), None)
    if not playlist:
        # The lives kept whole, in pt-BR, as visible as the videos.
        playlist = api.playlists().insert(part="snippet,status", body={
            "snippet": {"title": name, "defaultLanguage": "pt-BR"}, "status": {"privacyStatus": PRIVACY}}).execute()
        print(f"Playlist “{name}”: criada ({PRIVACY})")
        # Just made, it's empty, and listing it right away answers 404 (YouTube takes a moment to find it).
        inside = []
    else:
        if playlist["status"]["privacyStatus"] != PRIVACY:
            api.playlists().update(part="snippet,status", body={
                "id": playlist["id"], "snippet": {k: v for k, v in playlist["snippet"].items()
                                                  if k in ("title", "description", "defaultLanguage")},
                "status": {"privacyStatus": PRIVACY}}).execute()
            print(f"Playlist “{name}”: agora {PRIVACY}")
        inside = api.playlistItems().list(part="id", playlistId=playlist["id"], videoId=video_id).execute()["items"]
    if not inside:
        api.playlistItems().insert(part="snippet", body={"snippet": {
            "playlistId": playlist["id"], "resourceId": {"kind": "youtube#video", "videoId": video_id}}}).execute()
    print(f"Playlist “{name}”: ok")

    if transcript.exists() and not args.no_captions:
        body = srt(json.loads(transcript.read_text())).encode()
        media = in_memory(body)
        existing = [c for c in api.captions().list(part="snippet", videoId=video_id).execute()["items"]
                    if c["snippet"]["name"] == CAPTION_NAME]
        if existing:
            api.captions().update(part="snippet", body={"id": existing[0]["id"], "snippet": existing[0]["snippet"]},
                                  media_body=media).execute()
        else:
            api.captions().insert(part="snippet", body={"snippet": {
                "videoId": video_id, "language": "pt-BR", "name": CAPTION_NAME, "isDraft": False}},
                media_body=media).execute()
        print("Legendas: ok")


def video(args):
    """Sets a commented video or a short from its record in content/videos/ (id, title, description, tags, and
    optionally thumbnail, playlist, privacy, synthetic (photoreal AI edits: YouTube's altered-content label), and
    captions: an .srt under Videos, kept out of the repository since it has what he says, other players' names
    included): Gaming, pt-BR, not for kids, altered content only when the record says so. Privacy stays as it is
    unless the record says otherwise."""
    record = json.loads(Path(args.record).read_text())
    video_id, tags = record.get("id"), record["tags"]
    publish_at = record["publish_at"] if record.get("publish_at") and ahead(record["publish_at"]) else None
    when = f"agendado para {publish_at}" if publish_at else record.get("privacy", "privacidade como está")
    file = None if video_id else record_file(Path(args.record))
    print(f"{f'A enviar: {file.name} ({file.stat().st_size / 1e6:.0f} MB)' if file else f'Vídeo {video_id}'}  "
          f"({when})\n\n{record['title']}\n\n{record['description']}\n\nTags: {', '.join(tags)}\n")
    thumbnail = ROOT / record["thumbnail"] if record.get("thumbnail") else None
    captions_file = VIDEOS / record["captions"] if record.get("captions") else Path("/nonexistent")
    if record.get("captions", "").startswith("Partidas/") and not captions_file.exists():
        # Records written before 2026-11-26, when the long videos moved into their live's folder (windows.py)
        name = captions_file.name
        captions_file = VIDEOS / "Lives" / name[:10] / "Cortes" / name
    cover = None if thumbnail else reel_cover(Path(args.record))
    if args.dry_run:
        print(f"Thumbnail: {record.get('thumbnail') or (cover.name if cover else '—')} · playlist: {record.get('playlist', '—')} · "
              f"legendas: {captions_file.name if captions_file.exists() else '—'}")
        return
    if file:
        video_id = upload(file, {"title": record["title"], "description": record["description"], "tags": tags,
                                 "categoryId": GAMING, "defaultLanguage": "pt-BR", "defaultAudioLanguage": "pt-BR"},
                          first_status(publish_at, bool(record.get("synthetic"))), Path(args.record).stem)
        record["id"] = video_id  # written back at once: a failure after this never uploads it twice
        Path(args.record).write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n")
    api = youtube()
    items = api.videos().list(part="snippet,status", id=video_id).execute()["items"]
    if not items:
        sys.exit(f"O vídeo {video_id} não está no canal.")
    current = items[0]
    snippet = {**current["snippet"], "title": record["title"], "description": record["description"], "tags": tags,
               "categoryId": GAMING, "defaultLanguage": "pt-BR", "defaultAudioLanguage": "pt-BR"}
    snippet.pop("thumbnails", None)
    snippet.pop("localized", None)
    status = {key: value for key, value in current["status"].items()
              if key in ("embeddable", "license", "publicStatsViewable", "publishAt", "privacyStatus")}
    # "synthetic": true for a video with photoreal AI edits of him (YouTube's altered-content label; 11-24's reels:
    # him with mumps, as a bride, at the blocks; Luan, 2026-11-26, had them marked)
    status.update(selfDeclaredMadeForKids=False, containsSyntheticMedia=bool(record.get("synthetic")))
    if record.get("privacy"):
        status["privacyStatus"] = record["privacy"]
    # Scheduled: private until publish_at (ISO with offset, e.g. "2026-11-07T18:00:00-03:00"), then YouTube publishes it;
    # past it, the status stays as YouTube left it.
    if publish_at:
        status.update(privacyStatus="private", publishAt=publish_at)
    api.videos().update(part="snippet,status", body={"id": video_id, "snippet": snippet, "status": status}).execute()
    print("Título, descrição, tags e status: ok")
    if thumbnail:
        kind = "image/jpeg" if thumbnail.suffix == ".jpg" else "image/png"
        api.thumbnails().set(videoId=video_id, media_body=MediaFileUpload(str(thumbnail), mimetype=kind)).execute()
        print(f"Thumbnail: ok ({thumbnail.name})")
    elif cover:
        set_cover(api, video_id, cover)
    if record.get("playlist"):
        playlist = next((p for p in all_playlists(api) if p["snippet"]["title"] == record["playlist"]), None)
        if not playlist:
            # The first video of a new series (partidas.py's "Rocket League: cortes da live", 11-17): public, as
            # the videos will be. Just made, it's empty: listing it right away answers 404.
            playlist = api.playlists().insert(part="snippet,status", body={
                "snippet": {"title": record["playlist"], "defaultLanguage": "pt-BR"},
                "status": {"privacyStatus": "public"}}).execute()
            api.playlistItems().insert(part="snippet", body={"snippet": {
                "playlistId": playlist["id"], "resourceId": {"kind": "youtube#video", "videoId": video_id}}}).execute()
            print(f"Playlist “{record['playlist']}”: criada (pública), com o vídeo")
        else:
            inside = api.playlistItems().list(part="id", playlistId=playlist["id"], videoId=video_id).execute()["items"]
            if not inside:
                api.playlistItems().insert(part="snippet", body={"snippet": {
                    "playlistId": playlist["id"], "resourceId": {"kind": "youtube#video", "videoId": video_id}}}).execute()
            print(f"Playlist “{record['playlist']}”: ok")
    if captions_file.exists():
        media = in_memory(captions_file.read_bytes())
        existing = [c for c in api.captions().list(part="snippet", videoId=video_id).execute()["items"]
                    if c["snippet"]["name"] == CAPTION_NAME]
        if existing:
            api.captions().update(part="snippet", body={"id": existing[0]["id"], "snippet": existing[0]["snippet"]},
                                  media_body=media).execute()
        else:
            api.captions().insert(part="snippet", body={"snippet": {
                "videoId": video_id, "language": "pt-BR", "name": CAPTION_NAME, "isDraft": False}},
                media_body=media).execute()
        print("Legendas: ok")


def in_memory(data: bytes):
    return MediaIoBaseUpload(BytesIO(data), mimetype="application/octet-stream", resumable=False)


def all_playlists(api):
    request = api.playlists().list(part="snippet,status,contentDetails", mine=True, maxResults=50)
    while request:
        page = request.execute()
        yield from page["items"]
        request = api.playlists().list_next(request, page)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(required=True)
    commands.add_parser("auth").set_defaults(run=auth)
    commands.add_parser("playlists").set_defaults(run=playlists)
    command = commands.add_parser("live")
    command.add_argument("date", help="YYYY-MM-DD, as in content/lives/")
    command.add_argument("--dry-run", action="store_true", help="only show what would be set")
    command.add_argument("--no-captions", action="store_true")
    command.set_defaults(run=live)
    command = commands.add_parser("video")
    command.add_argument("record", help="content/videos/<name>.json")
    command.add_argument("--dry-run", action="store_true", help="only show what would be set")
    command.set_defaults(run=video)
    args = parser.parse_args()
    args.run(args)


if __name__ == "__main__":
    main()
