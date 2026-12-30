"""How the narrator says a line, instead of reading it flat (2026-12-25; Luan: "diferentes timbres, entonações,
empolgação?"). RVC gives the timbre and copies everything else from its source, edge-tts's even reading, so the
source is performed first: the line goes phrase by phrase, each with its own pace, and Praat (PSOLA, the formants
kept) moves its pitch, widens its rises and falls, holds the vowel a narrator would hold and leaves the pauses. After
RVC, `finalizar` gives each phrase its loudness and its colour: a shout brighter and pushed, a hush dark and low.

    esculpir   needs praat-parselmouth and edge-tts: its own venv, PYTHON below, as
               `interpretacao.py <tom> <saida.wav> <plano.json> < line`
    finalizar  numpy and scipy, inside narrador.py

Setup, once: uv venv --python 3.11 ~/.local/share/muanlartins/voz-expressiva/leve, then uv pip install --python
<it>/bin/python praat-parselmouth edge-tts numpy scipy soundfile.
"""

import asyncio
import json
import re
import sys
import unicodedata
from pathlib import Path

import numpy as np

PYTHON = Path.home() / ".local/share/muanlartins/voz-expressiva/leve/bin/python"
VERSAO = 4  # in the cache's key: up when a change here should be heard in lines already kept

# A phrase: `ritmo` (edge-tts's rate, %), `tom` (semitones over the reading), `alcance` (its rises and falls, times),
# `sobe` (semitones from its start to its end), `segura` (the held vowel, times its length; `dura`, at least so many seconds), `arco` (semitones the held
# vowel climbs), `vibra` (its vibrato, semitones), `forca` (dB), `brilho` (dB over 2 kHz), `pausa` (seconds after).
BASE = dict(dura=0, ritmo=4, tom=0, alcance=1.4, sobe=0, segura=1.0, arco=0, vibra=0, forca=0, brilho=0, pausa=0.18)
GRITO = dict(dura=0.85, ritmo=2, tom=6.5, alcance=1.3, sobe=2, segura=3.6, arco=2.5, vibra=0.45, forca=4, brilho=5, pausa=0.22)
# by tone: the phrases in order; the last one goes on for any left
TONS = {
    "abertura": [
        dict(ritmo=0, tom=2.5, alcance=1.7, segura=1.7, arco=1, forca=1, brilho=2, pausa=0.35),
        dict(ritmo=0, tom=1, alcance=1.6, sobe=2, forca=-1.5, pausa=0.3),
        dict(ritmo=2, tom=3, alcance=1.6, sobe=1.5, segura=1.8, arco=1, forca=2.5, brilho=2.5),
    ],
    "anuncio": [
        dict(ritmo=-4, tom=0, alcance=1.5, sobe=3, segura=1.3, forca=-3, brilho=-1, pausa=0.5),
        dict(ritmo=2, tom=5, alcance=1.5, sobe=1, segura=1.8, arco=1.5, vibra=0.25, forca=3, brilho=4, pausa=0.25),
        dict(ritmo=2, tom=3.5, alcance=1.6, sobe=1, segura=1.5, arco=1, forca=1.5, brilho=3),
    ],
    "suspense": [
        dict(ritmo=-14, tom=-2, alcance=0.9, sobe=-1, segura=1.25, forca=-3, brilho=-3, pausa=0.65),
        dict(ritmo=-16, tom=-2.5, alcance=0.8, sobe=-1.5, segura=1.2, forca=-3.5, brilho=-3, pausa=0.7),
        dict(ritmo=-10, tom=-1, alcance=1.2, sobe=4, segura=1.6, arco=1, forca=-1, brilho=0),
    ],
    "campeao": [
        dict(ritmo=4, tom=5, alcance=1.4, sobe=2, segura=1.8, arco=1.5, vibra=0.25, forca=1, brilho=3, pausa=0.2),
        GRITO,
        {**GRITO, "dura": 1.5, "tom": 8, "arco": 3, "vibra": 0.55, "forca": 5, "brilho": 6, "pausa": 0.35},
        dict(ritmo=2, tom=4.5, alcance=1.6, sobe=1, segura=1.9, arco=1, vibra=0.2, forca=2, brilho=4),
    ],
    "medalhas": [
        dict(ritmo=0, tom=1, alcance=1.7, sobe=2, segura=1.2, forca=-1.5, pausa=0.3),
        dict(ritmo=-6, tom=3.5, alcance=1.4, segura=1.6, arco=1, vibra=0.2, forca=2, brilho=3),
    ],
    "ouro": [
        dict(ritmo=-10, tom=-0.5, alcance=1.3, sobe=2.5, segura=1.4, forca=-4, brilho=-1, pausa=0.6),
        dict(ritmo=-4, tom=5.5, alcance=1.5, sobe=1, segura=2.8, dura=0.6, arco=2, vibra=0.4, forca=4, brilho=5),
    ],
    "final": [
        dict(ritmo=0, tom=4, alcance=1.7, segura=2.0, arco=1, vibra=0.3, forca=2, brilho=3, pausa=0.4),
        dict(ritmo=-2, tom=3, alcance=1.7, sobe=2, segura=2.2, arco=1.5, vibra=0.3, forca=2, brilho=3),
    ],
    # The AI commentator's (scripts/comentarista/), for one line in every two or three (Luan, 2026-12-30: the podium's odd
    # "é campeão" was what made people laugh): the last phrase is the one stretched, by planos().
    "gol": [{**GRITO, "dura": 1.3, "tom": 7}, dict(ritmo=0, tom=4.5, alcance=1.5, sobe=1, segura=1.7, arco=1.5, vibra=0.25, forca=4, brilho=4)],  # the name, said
    "grito": [
        dict(ritmo=8, tom=3.5, alcance=1.6, sobe=2, segura=1.3, forca=1, brilho=2, pausa=0.12),
        {**GRITO, "ritmo": 6, "dura": 1.4, "tom": 7.5, "arco": 3.5, "vibra": 0.6, "forca": 5, "brilho": 6},
    ],
    "indignado": [
        dict(ritmo=10, tom=2, alcance=2.0, sobe=4, segura=1.4, forca=1, brilho=3, pausa=0.12),
        dict(ritmo=4, tom=6, alcance=2.1, sobe=3, segura=2.6, dura=0.7, arco=-3, vibra=0.3, forca=4, brilho=5),
    ],
    "choro": [
        dict(ritmo=-8, tom=1.5, alcance=1.5, sobe=-2, segura=1.8, arco=-1.5, vibra=0.7, forca=-2, pausa=0.3),
        dict(ritmo=-12, tom=3.5, alcance=1.6, sobe=-3, segura=3, dura=1.1, arco=-3, vibra=1.1, forca=0, brilho=1),
    ],
    "deboche": [
        dict(ritmo=2, tom=1, alcance=2.4, sobe=3, segura=1.8, arco=3, forca=0, brilho=1, pausa=0.15),
        dict(ritmo=-4, tom=4, alcance=2.4, sobe=-2, segura=3, dura=0.9, arco=4, vibra=0.4, forca=2, brilho=2),
    ],
}
# a phrase after these is a shout or a name whatever its place
CAMPEAO = re.compile(r"campe(ão|ões)", re.I)
TAXA = 24000


def frases(texto: str, tom: str = "") -> list[str]:
    """The line in phrases, each ending where a narrator breathes: ! ? … : ... and a full stop."""
    if tom == "medalhas" and "," in texto:
        # the name stays with what leads to it: on its own "Luan!" came out as "Boa!"
        antes, depois = texto.rsplit(",", 1)
        return [f"{antes},", depois.strip()]
    partes = [p.strip() for p in re.findall(r"[^!?.:…]+(?:\.\.\.|[!?.:…])*", texto)]
    return [p for p in partes if re.search(r"\w", p)]


LETRA = str.maketrans("013457", "oieast")


def pronuncia(texto: str) -> str:
    """The chat's names as they're said: a digit in the middle of a word is the letter it stands for (exp0nja,
    M4TH3UZINNN), three of a letter are one, and so are the pairs of a word with more than one (duolinggoo); a
    number on its own stays a number."""
    def nome(m):
        p = m.group(0)
        if re.search(r"\d", p) and re.match(r"[^\W\d]", p) and re.search(r"\d[^\W\d]", p):
            fim = re.search(r"\d*$", p).start()
            p = p[:fim].translate(LETRA).lower() + (f" {p[fim:]}" if p[fim:] else "")
        pares = len(re.findall(r"([^\W\d])\1", p, flags=re.I))
        return re.sub(r"([^\W\d])\1+" if pares > 1 else r"([^\W\d])\1{2,}", r"\1", p, flags=re.I)

    return re.sub(r"\w+", nome, texto)


def planos(tom: str, lista: list[str]) -> list[dict]:
    """Each phrase's own way of being said."""
    jeitos = TONS[tom]
    out = []
    for i, f in enumerate(lista):
        j = jeitos[min(i, len(jeitos) - 1)]
        if tom == "campeao":
            # the shouts are the phrases that say it; the names before and after them are said over the roar
            gritos = [k for k, x in enumerate(lista) if CAMPEAO.search(x)]
            j = jeitos[0] if not gritos or i < gritos[0] else jeitos[3] if i not in gritos else jeitos[2 if i == gritos[-1] else 1]
        elif tom == "medalhas" and len(lista) > 1:
            j = jeitos[1 if i == len(lista) - 1 else 0]
        elif tom in ("grito", "indignado", "choro", "deboche"):
            j = jeitos[1 if i == len(lista) - 1 else 0]
        elif tom == "final" and i == len(lista) - 1:
            j = jeitos[1]
        out.append({**BASE, **j})
    out[-1]["pausa"] = 0
    return out


def oxitona(palavra: str) -> bool:
    """Whether its stress is on the last syllable (Portuguese's rule, near enough for names too)."""
    p = re.sub(r"[^\w]", "", palavra.lower())
    if re.search(r"(ão|ões|ãe|[áéíóúâêôã]s?|[áéíóú][eiou]s?|éns?)$", p):
        return True
    sem = unicodedata.normalize("NFD", p)
    if any(unicodedata.combining(c) and c != "\u0327" for c in sem):
        return False  # an accent earlier in the word says where
    return bool(re.search(r"([iu]s?|[lrzxn]|hm|im|um|[aeo][iu]s?)$", p)) or not re.search(r"[aeiou].*[aeiou]", p)


ANTONIO, FRANCISCA = "pt-BR-AntonioNeural", "pt-BR-FranciscaNeural"
# Who's asked to read a phrase and how many seconds in, the first to finish taking it. Microsoft's Antonio goes through
# spells of taking 12 s or hanging up with no audio (2026-12-29: half the podium's lines never came on the live) while
# Francisca always answers in about 2 s: she covers for him, brought down to his pitch, and RVC makes both Galvão.
LEITORES = ((0, ANTONIO), (2, ANTONIO), (3.5, FRANCISCA), (7, FRANCISCA))
DESCE = 8  # semitones from her pitch to his
PRAZO = 16


async def ler(texto: str, ritmo: int, destino: Path) -> tuple[list[tuple[float, float, str]], bool]:
    """edge-tts's reading of the phrase into `destino`: its words, each with its times, and whether Francisca read it."""
    import edge_tts

    async def tentar(espera: float, quem: str):
        await asyncio.sleep(espera)
        som, palavras = bytearray(), []
        async for c in edge_tts.Communicate(texto, quem, rate=f"{ritmo:+d}%", boundary="WordBoundary").stream():
            if c["type"] == "audio":
                som += c["data"]
            elif c["type"] == "WordBoundary":
                palavras.append((c["offset"] / 1e7, (c["offset"] + c["duration"]) / 1e7, c["text"]))
        return bytes(som), palavras, quem == FRANCISCA

    tarefas = [asyncio.create_task(tentar(*x)) for x in LEITORES]
    erro = None
    try:
        for feita in asyncio.as_completed(tarefas, timeout=PRAZO):
            try:
                som, palavras, reserva = await feita
            except asyncio.TimeoutError:
                raise
            except Exception as e:
                erro = e
                continue
            destino.write_bytes(som)
            return palavras, reserva
        raise erro
    finally:
        for t in tarefas:
            t.cancel()
        await asyncio.gather(*tarefas, return_exceptions=True)


def vogal(f0: np.ndarray, energia: np.ndarray, passo: float, de: float, ate: float, fim: bool) -> tuple[float, float] | None:
    """The stressed vowel in a word at [de, ate]: the voiced stretch round its loudest moment, in the word's end or before it."""
    a, b = int(de / passo), min(len(f0), int(ate / passo) + 1)
    if b - a < 4:
        return None
    meio = a + int((b - a) * (0.45 if fim else 0.15))
    limite = b if fim else a + int((b - a) * 0.8)
    trecho = np.where(f0[meio:limite] > 0, energia[meio:limite], 0)
    if not trecho.any():
        return None
    pico = meio + int(np.argmax(trecho))
    corte = energia[pico] * 0.28  # a burst in the middle of it isn't the whole vowel
    i = k = pico
    while i > a and f0[i - 1] > 0 and energia[i - 1] > corte:
        i -= 1
    while k < b - 1 and f0[k + 1] > 0 and energia[k + 1] > corte:
        k += 1
    return (i * passo, (k + 1) * passo) if (k - i) * passo > 0.04 else None


def interpretar(som, palavras: list, p: dict, desce: float = 0):
    """One phrase, performed: Praat's overlap-add with a pitch and a length of ours (`desce` semitones under its reader's)."""
    from parselmouth.praat import call

    passo = 0.005
    teto = 550 if desce else 350  # a woman's reading goes higher
    dur = som.get_total_duration()
    f0 = som.to_pitch_ac(time_step=passo, pitch_floor=65, pitch_ceiling=teto)
    tempos = np.arange(int(dur / passo)) * passo
    hz = np.nan_to_num(np.array([f0.get_value_at_time(t) for t in tempos]))
    x = som.values[0]
    n = int(passo * som.sampling_frequency)
    energia = np.sqrt(np.convolve(x**2, np.ones(4 * n) / (4 * n), "same"))[:: n][: len(tempos)]
    energia = np.pad(energia, (0, max(0, len(tempos) - len(energia))))
    vozes = hz > 0
    if vozes.sum() < 8:
        return som
    # the held vowel: the last word's stressed one
    presa = None
    if p["segura"] > 1 and palavras:
        de, ate, palavra = palavras[-1]
        presa = vogal(hz, energia, passo, de, min(ate + 0.05, dur), oxitona(palavra))
    estica = max(p["segura"], min(9, p["dura"] / (presa[1] - presa[0]))) if presa else 1
    ini, fim = tempos[vozes][0], tempos[vozes][-1]
    meio = np.median(12 * np.log2(hz[vozes] / 100))
    m = call(som, "To Manipulation", passo, 65, teto)

    # the reading falls through its last vowel (the ão of "campeão" by an octave and a half): a held one stays up
    nota = None
    if presa and estica > 1.05:
        dentro = hz[(tempos >= presa[0]) & (tempos <= presa[1]) & vozes]
        nota = float(np.percentile(12 * np.log2(dentro / 100), 70)) if len(dentro) else None
        firme = min(1.0, (estica - 1) / 1.5)

    curva = call("Create PitchTier", "p", 0, dur)
    for t, f in zip(tempos[vozes][::2], hz[vozes][::2]):
        k = (t - ini) / max(fim - ini, 0.01)
        lido = 12 * np.log2(f / 100)
        if nota is not None and t >= presa[0]:
            q = min(1.0, (t - presa[0]) / (presa[1] - presa[0]))
            solta = min(1.0, max(0.0, (q - 0.85) / 0.15)) * 0.6
            lido += (nota - lido) * firme * (1 - solta)
        st = meio - desce + float(np.clip((lido - meio) * p["alcance"], -7, 7)) + p["tom"] + p["sobe"] * k
        if presa and t >= presa[0]:
            # it climbs through the vowel, trembles once held, and lets go at the end
            q = min(1.0, (t - presa[0]) / (presa[1] - presa[0]))
            st += p["arco"] * np.sin(np.pi * min(q, 0.75) / 1.5)
            real = q * (presa[1] - presa[0]) * estica
            st += p["vibra"] * np.sin(2 * np.pi * 5.4 * real) * min(1.0, real / 0.35)
            if t > presa[1] or q > 0.88:
                st -= 1.5 * min(1.0, max(0.0, (q - 0.88) / 0.12))
        curva_hz = float(np.clip(100 * 2 ** (st / 12), 70, 420))
        call(curva, "Add point", float(t), curva_hz)
    call([m, curva], "Replace pitch tier")

    if presa and estica > 1.05:
        a, b = presa
        beira = min(0.02, (b - a) / 5)
        d = call("Create DurationTier", "d", 0, dur)
        for t, v in ((0, 1), (a, 1), (a + beira, estica), (b - beira, estica), (b, 1), (dur, 1)):
            call(d, "Add point", t, v)
        call([m, d], "Replace duration tier")
    return call(m, "Get resynthesis (overlap-add)")


def esculpir(texto: str, tom: str, saida: Path, plano: Path):
    import subprocess

    import parselmouth
    import soundfile as sf

    lista = frases(pronuncia(texto), tom)
    jeitos = planos(tom, lista)

    async def todas():
        return await asyncio.gather(*[ler(f, j["ritmo"], saida.with_suffix(f".{i}.mp3")) for i, (f, j) in enumerate(zip(lista, jeitos))])

    tempos = asyncio.run(todas())
    pedacos, marcas, t = [np.zeros(int(0.06 * TAXA))], [], 0.06
    for i, ((palavras, reserva), j) in enumerate(zip(tempos, jeitos)):
        mp3, wav = saida.with_suffix(f".{i}.mp3"), saida.with_suffix(f".{i}.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-ac", "1", "-ar", str(TAXA), str(wav)], check=True)
        x = interpretar(parselmouth.Sound(str(wav)), palavras, j, DESCE if reserva else 0).values[0]
        # edge-tts leaves silence round each phrase: the pauses are ours
        fortes = np.flatnonzero(np.abs(x) > 0.006 * np.abs(x).max())
        x = x[max(0, fortes[0] - int(0.06 * TAXA)) : fortes[-1] + int(0.09 * TAXA)].copy()
        b = min(len(x) // 4, int(0.012 * TAXA))
        x[:b] *= np.linspace(0, 1, b)
        x[-b:] *= np.linspace(1, 0, b)
        x *= 0.1 / max(np.sqrt(np.mean(x[np.abs(x) > 0.02 * np.abs(x).max()] ** 2)), 1e-6)
        pedacos += [x, np.zeros(int(j["pausa"] * TAXA))]
        marcas.append({"de": t, "ate": t + len(x) / TAXA, "forca": j["forca"], "brilho": j["brilho"], "texto": lista[i]})
        t += len(x) / TAXA + int(j["pausa"] * TAXA) / TAXA
        mp3.unlink()
        wav.unlink()
    x = np.concatenate([*pedacos, np.zeros(int(0.05 * TAXA))])
    sf.write(saida, x * min(1, 0.95 / np.abs(x).max()), TAXA, subtype="PCM_16")
    plano.write_text(json.dumps(marcas))


def finalizar(audio: np.ndarray, taxa: int, marcas: list[dict]) -> np.ndarray:
    """The converted line with each phrase's loudness and colour, levelled first: RVC doesn't keep the source's."""
    from scipy.signal import butter, sosfiltfilt

    alto = sosfiltfilt(butter(1, 1800, "high", fs=taxa, output="sos"), audio)
    out = np.zeros_like(audio, dtype=np.float64)
    beira = int(0.03 * taxa)
    for m in marcas:
        a, b = max(0, int(m["de"] * taxa) - beira), min(len(audio), int(m["ate"] * taxa) + 2 * beira)
        x = audio[a:b] + alto[a:b] * (10 ** (m["brilho"] / 20) - 1)
        som = np.abs(x) > 0.05 * np.abs(x).max()
        x = x * 0.13 / max(np.sqrt(np.mean(x[som] ** 2)), 1e-6)
        if m["brilho"] > 3:  # a shout's grit: its peaks leant on
            x = np.tanh(x * 1.6) / 1.6
        j = np.ones(b - a)
        j[:beira] = np.linspace(0, 1, beira)
        j[-beira:] = np.linspace(1, 0, beira)
        out[a:b] += x * j * 10 ** (m["forca"] / 20)
    return out.astype(np.float32)


if __name__ == "__main__":
    esculpir(sys.stdin.read().strip(), sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3]))
