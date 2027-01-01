"""The Festa's birthday song (2026-12-31, Luan: "uma música real de feliz aniversário tipo a da xuxa"). Hers isn't free
("Parabéns da Xuxa" is Sullivan, Massadas and Miguel's), and neither are the Brazilian words of "Parabéns pra você"
(Berta Celeste, d. 1999), so this one is ours: our own words (LETRA, a draft for Luan to rewrite), sung and played by
ACE-Step 1.5 (MIT) on this PC, no credits spent.

  cd ~/.local/share/acestep && uv run --no-sync python <repo>/brand/twitch/parabens.py <out dir> [how many] [first seed]

Each take is <out dir>/<style>-<seed>.flac. The one picked becomes public/stream/festa/sons/viva-voce.mp3 (-16 LUFS),
its words' times in public/stream/festa/letra.js.
"""

import shutil
import sys
from pathlib import Path

from acestep.handler import AceStepHandler
from acestep.inference import GenerationConfig, GenerationParams, generate_music
from acestep.llm_inference import LLMHandler

ACE = Path.home() / ".local/share/acestep"

LETRA = """[Intro]

[Verse 1]
Enche o balão, pendura a fita
Chama a galera do portão
Quem tá na live entra na roda
Que hoje tem comemoração

[Pre-Chorus]
Três, dois, um
Pode soprar!

[Chorus]
Viva, viva, viva você!
Mais uma volta em torno do sol
Viva, viva, viva você!
Grita mais alto que grito de gol!

[Verse 2]
Passa o pratinho, pega o docinho
Primeiro pedaço, pra quem vai?
Dança comigo, dança sozinho
Que dessa festa ninguém sai

[Chorus]
Viva, viva, viva você!
Mais uma volta em torno do sol
Viva, viva, viva você!
Grita mais alto que grito de gol!

[Outro]
Viva você!
"""

ESTILOS = {
    "infantil80": (
        "Brazilian 1980s children's TV show party song, joyful female lead vocal in Brazilian Portuguese with a "
        "children's choir answering, bright synth brass, bouncy synth bass, gated drums, handclaps, glockenspiel, "
        "catchy singalong chorus, major key, festive, clean mix",
        128,
    ),
    "marchinha": (
        "Brazilian carnival marchinha birthday song, joyful group vocals in Brazilian Portuguese, brass band, snare "
        "drum, bass drum, tambourine, whistles, handclaps, children's choir on the chorus, major key, festive, live party",
        136,
    ),
}


def main():
    out = Path(sys.argv[1])
    quantas = int(sys.argv[2]) if len(sys.argv) > 2 else 4
    primeira = int(sys.argv[3]) if len(sys.argv) > 3 else 100
    out.mkdir(parents=True, exist_ok=True)
    dit = AceStepHandler()
    print(dit.initialize_service(project_root=str(ACE), config_path="acestep-v15-turbo", device="cuda", offload_to_cpu=True))
    llm = LLMHandler()
    print(llm.initialize(checkpoint_dir=str(ACE / "checkpoints"), lm_model_path="acestep-5Hz-lm-1.7B", backend="pt", device="cuda", offload_to_cpu=True))
    for estilo, (caption, bpm) in ESTILOS.items():
        for semente in range(primeira, primeira + quantas):
            if (out / f"{estilo}-{semente}.flac").exists():
                continue  # made on an earlier run
            p = GenerationParams(caption=caption, lyrics=LETRA, bpm=bpm, keyscale="C major", timesignature="4", vocal_language="pt", duration=75, seed=semente)
            c = GenerationConfig(batch_size=1, use_random_seed=False, seeds=[semente], audio_format="flac")
            r = generate_music(dit, llm, p, c, save_dir=str(out / "cru"))
            if not r.success:
                print("ERRO", estilo, semente, r.error)
                continue
            shutil.copy(r.audios[0]["path"], out / f"{estilo}-{semente}.flac")
            print("ok", estilo, semente, flush=True)


if __name__ == "__main__":
    main()
