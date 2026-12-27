#!/usr/bin/env python3
"""Films the Terraria guide's scenes with tModLoader and the Diretor mod (scripts/terraria-diretor/Diretor/).

Everything runs in the director's own save folder (SAVE below: its character, its world, only its mod), never in
Luan's game or his mods. The game opens in a window and keeps running behind the others (the mod patches its focus
check), with the sound off; never while he's live (the `antes-da-live` skill).

  python3 scripts/terraria_diretor.py build              copy the mod to SAVE/ModSources and build it (tModLoader -build)
  python3 scripts/terraria_diretor.py mundo              make the director's world once (a small one, a fixed seed)
  python3 scripts/terraria_diretor.py abrir              open the game in that world
  python3 scripts/terraria_diretor.py filmar <cena>...   film each scene (Cenas.cs) and encode it into public/terraria/cenas/
  python3 scripts/terraria_diretor.py fechar             close the game

A clip comes out as <cena>.mp4 (pixels doubled back, H.264, no sound) and <cena>.webp (its first frame, the poster);
a photo as <cena>.png at the art's own size (Terraria doubles every pixel; halved with nearest, nothing is lost).
"""

import json
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TML = Path("/mnt/c/Program Files (x86)/Steam/steamapps/common/tModLoader")
TML_WIN = r"C:\Program Files (x86)\Steam\steamapps\common\tModLoader"
SAVE = Path("/mnt/c/Users/muanl/AppData/Local/muanlartins/terraria-diretor")
SAVE_WIN = r"C:\Users\muanl\AppData\Local\muanlartins\terraria-diretor"
DOTNET = TML / "dotnet" / "dotnet.exe"
FONTE = ROOT / "scripts" / "terraria-diretor" / "Diretor"
SAIDA = ROOT / "public" / "terraria" / "cenas"
PASTA = SAVE / "diretor"
# Each scene's file and its size at the art's own pixels, for the site (components/site/terraria/cena.tsx).
MANIFESTO = ROOT / "content" / "terraria-cenas.json"

# The window the scenes are filmed in (a clip is half of it), the sound off, nothing skipped or slowed out of focus.
CONFIG = {"DisplayWidth": 1600, "DisplayHeight": 900, "Fullscreen": False, "FrameSkipMode": 0, "ThrottleWhenInactive": False,
          "VolumeSound": 0.0, "VolumeAmbient": 0.0, "VolumeMusic": 0.0, "Zoom": 1.0, "LightingMode": 3}


def tml(*args: str, wait: bool = True):
    command = [str(DOTNET), "tModLoader.dll", *args, "-tmlsavedirectory", SAVE_WIN]
    if wait:
        return subprocess.run(command, cwd=TML, capture_output=True, text=True, errors="replace")
    return subprocess.Popen(command, cwd=TML, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def build():
    destino = SAVE / "ModSources" / "Diretor"
    shutil.rmtree(destino, ignore_errors=True)
    shutil.copytree(FONTE, destino)
    resultado = tml("-server", "-build", SAVE_WIN + r"\ModSources\Diretor")
    saida = (resultado.stdout + resultado.stderr).strip()
    if resultado.returncode != 0:
        sys.exit(f"build falhou:\n{saida[-3000:]}")
    mods = SAVE / "Mods"
    mods.mkdir(exist_ok=True)
    (mods / "enabled.json").write_text(json.dumps(["Diretor"]))
    print("mod pronto:", mods / "Diretor.tmod")


def mundo():
    wld = SAVE / "Worlds" / "Diretor.wld"
    if wld.exists():
        print("mundo já existe:", wld)
        return
    # A server makes it (-autocreate), bound to this machine only so no firewall asks, and stops once it's saved.
    servidor = tml("-server", "-autocreate", "1", "-worldname", "Diretor", "-seed", "muanlartins", "-world",
                   SAVE_WIN + r"\Worlds\Diretor.wld", "-ip", "127.0.0.1", "-port", "7787", "-players", "1", wait=False)
    try:
        for _ in range(600):
            time.sleep(1)
            if wld.exists() and wld.stat().st_size > 1_000_000 and time.time() - wld.stat().st_mtime > 3:
                break
        else:
            sys.exit("o mundo não saiu em 10 minutos")
    finally:
        parar_jogo()
        servidor.wait(timeout=30)
    print("mundo pronto:", wld)


def configurar():
    arquivo = SAVE / "config.json"
    config = json.loads(arquivo.read_text(encoding="utf-8-sig")) if arquivo.exists() else {}
    config.update(CONFIG)
    arquivo.write_text(json.dumps(config, indent=2))


def estado() -> str:
    try:
        return (PASTA / "estado.txt").read_text().strip()
    except OSError:  # not there yet, or read while the game writes it (WSL's Windows drive)
        return ""


def esperar(condicao, segundos: int, o_que: str) -> str:
    for _ in range(segundos * 2):
        agora = estado()
        if condicao(agora):
            return agora
        time.sleep(0.5)
    sys.exit(f"{o_que}: nada em {segundos} s (estado: {estado()!r})")


def abrir():
    configurar()
    PASTA.mkdir(parents=True, exist_ok=True)
    (PASTA / "estado.txt").unlink(missing_ok=True)
    (PASTA / "comando.txt").unlink(missing_ok=True)
    tml("-skipselect", "Diretor:Diretor", wait=False)
    esperar(lambda s: s == "no mundo", 240, "abrir")
    print("no mundo")


def parar_jogo():
    subprocess.run(["powershell.exe", "-NoProfile", "-Command",
                    "Get-Process dotnet -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '*tModLoader*' } | Stop-Process -Force"],
                   capture_output=True)


def fechar():
    (PASTA / "comando.txt").write_text("sair")
    time.sleep(3)
    parar_jogo()
    print("fechado")


def copiar_inteiro(origem: Path, destino: Path, tamanho: int):
    """Copies a raw file off the Windows drive, again until it's whole: a read through WSL's drive can stop short
    (ENODATA) and ffmpeg takes a short file without complaining."""
    for _ in range(8):
        try:
            shutil.copyfile(origem, destino)
            if destino.stat().st_size == tamanho:
                return
        except OSError:
            pass
        time.sleep(1)
    sys.exit(f"{origem.name}: não deu pra ler inteiro ({tamanho} bytes esperados)")


def filmar(cena: str):
    (PASTA / "comando.txt").write_text(cena)
    fim = esperar(lambda s: s.startswith(("pronto " + cena, "erro")), 120, cena)
    if fim.startswith("erro"):
        sys.exit(fim)
    SAIDA.mkdir(parents=True, exist_ok=True)
    meta = json.loads((PASTA / f"{cena}.json").read_text())
    local = Path(tempfile.mkdtemp(prefix="diretor-"))
    try:
        filmar_de(cena, meta, local)
    finally:
        shutil.rmtree(local, ignore_errors=True)


def filmar_de(cena: str, meta: dict, local: Path):
    if meta.get("foto"):
        bruto = PASTA / f"{cena}.rgba"
        raw = local / bruto.name
        copiar_inteiro(bruto, raw, meta["w"] * meta["h"] * 4)
        foto = SAIDA / f"{cena}.png"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{meta['w']}x{meta['h']}", "-i", str(raw),
                        "-vf", "scale=iw/2:ih/2:flags=neighbor", "-frames:v", "1", str(foto)], check=True)
        bruto.unlink()
        anotar(cena, {"src": f"/terraria/cenas/{cena}.png", "w": meta["w"] // 2, "h": meta["h"] // 2})
        print(f"foto: {foto.relative_to(ROOT)} ({meta['w'] // 2}x{meta['h'] // 2})")
        return
    bruto = PASTA / f"{cena}.raw"
    raw = local / bruto.name
    copiar_inteiro(bruto, raw, meta["w"] * meta["h"] * 4 * meta["frames"])
    video = SAIDA / f"{cena}.mp4"
    entrada = ["-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{meta['w']}x{meta['h']}", "-r", str(meta["fps"]), "-i", str(raw)]
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *entrada, "-vf", "scale=iw*2:ih*2:flags=neighbor", "-c:v", "libx264", "-preset", "slow", "-tune", "animation",
                    "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", str(video)], check=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *entrada, "-frames:v", "1", "-c:v", "libwebp", "-lossless", "1", str(SAIDA / f"{cena}.webp")], check=True)
    bruto.unlink()
    anotar(cena, {"src": f"/terraria/cenas/{cena}.mp4", "poster": f"/terraria/cenas/{cena}.webp", "w": meta["w"], "h": meta["h"],
                  "seconds": round(meta["frames"] / meta["fps"], 1)})
    print(f"clipe: {video.relative_to(ROOT)} ({meta['frames']} quadros, {video.stat().st_size // 1024} KB)")


def anotar(cena: str, dados: dict):
    manifesto = json.loads(MANIFESTO.read_text()) if MANIFESTO.exists() else {}
    manifesto[cena] = dados
    MANIFESTO.write_text(json.dumps(dict(sorted(manifesto.items())), indent=2, ensure_ascii=False) + "\n")


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    comando, *resto = sys.argv[1:]
    if comando == "build":
        build()
    elif comando == "mundo":
        mundo()
    elif comando == "abrir":
        abrir()
    elif comando == "filmar":
        for cena in resto:
            filmar(cena)
    elif comando == "fechar":
        fechar()
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
