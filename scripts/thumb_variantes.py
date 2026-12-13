"""Experiment (2026-12-13, Luan: "quero melhorar o nosso modelo de Thumb… testar diferentes coisas adaptadas ao
modelo e identidade do canal"): the cuts' thumbnail in thumb.py's template and three variants, each changing ONE
thing, for YouTube Studio's "Testar e comparar" (up to three thumbnails per video, judged by watch time share).

- atual: thumb.py as it is (his cutout on the right, the game blurred and darkened to Klein, two lines of hook).
- lance: the play itself as the picture: the game sharp and bright at the goal's moment (a Lance clip or Jogo.mp4),
  him smaller in the bottom right corner. Tests: the game moment as the hero instead of his face.
- prova: the current layout with the proof of the stakes beside the hook: the ranks in play (from → to, or one
  against the other) or the score. Tests: showing what was at stake/what happened, as the top RL channels do with
  rank emblems and scoreboards.
- rosto: his face close (head and shoulders, the head about half the frame), the game behind less dark. Tests:
  whether a bigger, readable expression wins at the phone's size.

The hook's words stay the current thumbnail's in every variant, so each tests only its picture. Writes
Videos\\Previas\\experimentos\\thumbs\\<date>-<name> <variant>.jpg and a comparison sheet per video (each variant full
size and at the feed's sizes, 320×180 and 168×94). Never touches brand/youtube/thumbnails/.

    scripts/.venv/bin/python scripts/thumb_variantes.py 2026-12-10
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import thumb as T  # noqa: E402
from windows import VIDEOS  # noqa: E402

OUT = VIDEOS / "Previas" / "experimentos" / "thumbs"
RANKS = T.ROOT / "public" / "ranks"

# Each video: the sheet's frame and hook as its current thumbnail was made (thumb.py --folha … --quadro … --texto …),
# the play for "lance" (a Lance clip, or "Jogo" for the day's game recording, and its second, and the crop: centre x, y as fractions, and zoom) and the proof.
VIDEOS_12_10 = {
    "champion": dict(quadro="7a", texto="VALENDO O|CHAMPION", emblema=True,
                     lance=("Jogo", 2551.0, (0.5, 0.42, 1.1)),  # the golden goal's replay
                     prova=dict(ranks=["diamond-3", "champion-1"], seta=True, placar="4 × 3 · PRORROGAÇÃO")),
    "farra-3v3": dict(quadro="2a", texto="JOGABILIDADE|DE CHAMPION 1",
                      lance=("16-44-49 Lance.mkv", 8.6, (0.5, 0.45, 1.15)),
                      prova=dict(ranks=["champion-1"], placar="0 × 2 NA MD3")),
    "md3-narrada": dict(quadro="5b", texto="PLATINA 3|NO AUGE",
                        lance=("16-20-30 Lance.mkv", 8.85, (0.5, 0.45, 1.0)),
                        prova=dict(ranks=["platinum-3", "grand-champion-2"], versus=True)),
}

W, H = T.W, T.H


def camera_at(date, name, quadro):
    picks = __import__("json").loads((T.folder(date) / "Thumb" / f"candidatos {name}.json").read_text())
    at = picks[quadro]
    return at, T.pictured(date, at)


def game_behind(date, at):
    when = T.wall(date, at)
    second = T.in_file(date, "Jogo", when)
    return T.frame(T.recording(date, "Jogo"), second) if second is not None else T.frame(T.recording(date, "Live"), at)


def hook(thumb, text, margin=56, width=600, top=None, size1=140, size2=100, bottom=None):
    """thumb.py's hook (first line Branco with a dark outline, second on the Branco plate cut at 45°); returns the
    y under it."""
    draw = ImageDraw.Draw(thumb)
    lines = [line.strip().upper() for line in text.split("|")]
    first = T.fitted(lines[0], width, size1)
    b1 = first.getbbox(lines[0])
    second = T.fitted(lines[1], width - 48, size2) if len(lines) > 1 else None
    b2 = second.getbbox(lines[1]) if second else None
    height = (b1[3] - b1[1]) + (28 + b2[3] - b2[1] + 40 if second else 0)
    top = (H - bottom - height) if bottom is not None else top if top is not None else 150 + (H - 150 - 40 - height) / 2
    y = top - b1[1]
    shadow = Image.new("RGBA", thumb.size)
    ImageDraw.Draw(shadow).text((margin + 6, y + 8), lines[0], font=first, fill=(0, 0, 0, 170), stroke_width=10,
                                stroke_fill=(0, 0, 0, 170))
    thumb.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(8)))
    draw.text((margin, y), lines[0], font=first, fill=T.PAPER, stroke_width=10, stroke_fill=T.KLEIN_DARK)
    y = top + b1[3] - b1[1] + 28
    if second:
        ph = b2[3] - b2[1] + 40
        T.plate(draw, margin, y, b2[2] + 48, ph, T.PAPER)
        draw.text((margin + 24, y + 20 - b2[1]), lines[1], font=second, fill=T.KLEIN)
        y += ph
    return y


def tag(thumb, date):
    draw = ImageDraw.Draw(thumb)
    f = T.font(34, 700)
    day = f"CORTE DA LIVE · {date[8:10]}/{date[5:7]}"
    T.plate(draw, 56, 52, f.getlength(day) + 44, 60, T.KLEIN)
    draw.text((56 + 22, 61), day, font=f, fill=T.PAPER)


def emblem(name, side):
    image = Image.open(RANKS / f"{name}.webp").convert("RGBA")
    box = image.getbbox()
    image = image.crop(box)
    return image.resize((side, round(image.height * side / image.width)), Image.LANCZOS)


def glow_paste(thumb, image, spot, colour=(120, 200, 255)):
    glow = Image.new("RGBA", thumb.size)
    glow.paste(Image.new("RGBA", image.size, colour + (255,)), spot, image)
    thumb.alpha_composite(glow.filter(ImageFilter.GaussianBlur(24)))
    thumb.alpha_composite(image, spot)


def place_person(thumb, camera, height_frac, max_w_frac, right=24, crop_top=None):
    person, out_top = T.cutout(camera)
    if crop_top:
        # Head and shoulders: the top part of the cutout.
        person = person.crop((0, 0, person.width, round(person.height * crop_top)))
    scale = min(H * height_frac / person.height, W * max_w_frac / person.width)
    person = person.resize((round(person.width * scale), round(person.height * scale)), Image.LANCZOS)
    person = T.outlined(person)
    pad = T.OUTLINE * 4
    thumb.alpha_composite(person, (W - person.width + right, H - person.height + pad))
    return person


def atual(date, name, cfg):
    target = OUT / f"{date}-{name} 1-atual.jpg"
    T.compose(date, cfg["quadro"], cfg["texto"], emblem=cfg.get("emblema", False), out=target, name=name,
              label=f"CORTE DA LIVE · {date[8:10]}/{date[5:7]}")
    return target


def lance(date, name, cfg):
    clip, second, (cx, cy, zoom) = cfg["lance"]
    source = T.recording(date, "Jogo") if clip == "Jogo" else T.folder(date) / "Lances" / clip
    game = T.frame(source, second)
    w, h = game.width / zoom, game.height / zoom
    left = min(max(cx * game.width - w / 2, 0), game.width - w)
    top = min(max(cy * game.height - h / 2, 0), game.height - h)
    game = game.crop((round(left), round(top), round(left + w), round(top + h))).resize((W, H), Image.LANCZOS)
    game = ImageEnhance.Contrast(ImageEnhance.Color(game).enhance(1.3)).enhance(1.1)
    game = game.filter(ImageFilter.UnsharpMask(2, 80, 2))
    thumb = game.convert("RGBA")
    # The play keeps the top and the middle, bright and sharp (the game's own "X MARCOU!" and scoreboard are the
    # proof); Klein comes up from the bottom only, over the HUD's cards, where the hook sits.
    y = np.linspace(0, 1, H)[:, None].repeat(W, 1)
    x = np.linspace(0, 1, W)[None, :].repeat(H, 0)
    shade = np.clip((y - 0.5) * 2.2, 0, 0.92) * np.clip(1.3 - x * 0.9, 0.35, 1)
    # and a little at the top left, under the tag, where the game's chat lines are
    shade = np.maximum(shade, np.clip(0.8 - x * 2.2, 0, 0.8) * np.clip(1 - y * 3.5, 0, 1))
    tint = Image.new("RGBA", (W, H), T.KLEIN_DARK + (255,))
    thumb = Image.composite(tint, thumb, Image.fromarray((shade * 255).astype(np.uint8)))
    _, camera = camera_at(date, name, cfg["quadro"])
    place_person(thumb, camera, 0.55, 0.34)
    hook(thumb, cfg["texto"], width=600, size1=112, size2=82, bottom=44)
    tag(thumb, date)
    target = OUT / f"{date}-{name} 2-lance.jpg"
    thumb.convert("RGB").save(target, quality=90, optimize=True)
    return target


def prova(date, name, cfg):
    at, camera = camera_at(date, name, cfg["quadro"])
    thumb = T.background(game_behind(date, at))
    place_person(thumb, camera, 0.95, 0.55)
    proof = cfg["prova"]
    y = hook(thumb, cfg["texto"], width=600, top=140, size1=120, size2=88) + 30
    draw = ImageDraw.Draw(thumb)
    x = 56
    ranks = proof.get("ranks", [])
    side = 150 if len(ranks) > 1 else 170
    for i, r in enumerate(ranks):
        image = emblem(r, side)
        glow_paste(thumb, image, (round(x), round(y)))
        x += image.width + 18
        if i < len(ranks) - 1:
            middle = round(y + image.height / 2)
            if proof.get("seta"):
                # A Branco arrow from the rank he had to the one he reached.
                draw.polygon([(x, middle - 14), (x + 44, middle - 14), (x + 44, middle - 34), (x + 84, middle),
                              (x + 44, middle + 34), (x + 44, middle + 14), (x, middle + 14)], fill=T.PAPER)
                x += 84 + 18
            elif proof.get("versus"):
                f = T.font(64, 700)
                draw.text((x, middle - 38), "VS", font=f, fill=T.PAPER, stroke_width=6, stroke_fill=T.KLEIN_DARK)
                x += round(f.getlength("VS")) + 22
    if proof.get("placar"):
        f = T.font(50, 700)
        text = proof["placar"]
        tw = f.getlength(text)
        py = round(y + (side if ranks else 0) + (18 if ranks else 0)) if len(ranks) > 1 else round(y + side / 2 - 40) if ranks else round(y)
        px = 56 if len(ranks) > 1 or not ranks else x
        T.plate(draw, px, py, tw + 44, 80, T.KLEIN)
        draw.text((px + 22, py + 12), text, font=f, fill=T.PAPER)
    tag(thumb, date)
    target = OUT / f"{date}-{name} 3-prova.jpg"
    thumb.convert("RGB").save(target, quality=90, optimize=True)
    return target


def head_centre(person):
    """Where his head is across the cutout: the middle of what's solid in its top fifth."""
    alpha = np.asarray(person.getchannel("A")) > 128
    band = alpha[: max(1, person.height // 5)]
    xs = np.nonzero(band)[1]
    return int(np.median(xs)) if len(xs) else person.width // 2


def rosto(date, name, cfg):
    at, camera = camera_at(date, name, cfg["quadro"])
    back = T.background(game_behind(date, at))
    # Less Klein over the game than thumb.py's on the right, where he is.
    game = game_behind(date, at)
    scale = max(W / game.width, H / game.height)
    game = game.resize((round(game.width * scale), round(game.height * scale)), Image.LANCZOS).crop((0, 0, W, H))
    game = ImageEnhance.Color(game.filter(ImageFilter.GaussianBlur(14))).enhance(1.4).convert("RGBA")
    x = np.linspace(0, 1, W)[None, :].repeat(H, 0)
    mix = Image.fromarray((np.clip((x - 0.35) * 1.6, 0, 0.75) * 255).astype(np.uint8))
    thumb = Image.composite(game, back, mix)
    person, _ = T.cutout(camera)
    # Closer: the whole cutout 1.25× the frame's height (thumb.py's is 0.95×), its top where thumb.py's is (5% down),
    # so his head is about 40% of the frame and the chest runs off the bottom; the head centred at 73% of the width.
    scale = H * 1.25 / person.height
    person = person.resize((round(person.width * scale), round(person.height * scale)), Image.LANCZOS)
    centre = head_centre(person)
    person = T.outlined(person)
    pad = T.OUTLINE * 4
    thumb.alpha_composite(person, (round(W * 0.73) - centre - pad, round(H * 0.05) - pad))
    hook(thumb, cfg["texto"], width=520, size1=130, size2=96)
    tag(thumb, date)
    target = OUT / f"{date}-{name} 4-rosto.jpg"
    thumb.convert("RGB").save(target, quality=90, optimize=True)
    return target


def comparison(date, name, files):
    """Rows: the variants; columns: full size (640 wide here), 320×180 and 168×94 as the feeds show them, on
    YouTube's dark background."""
    label_w, gap = 200, 24
    row_h = 360 + gap
    sheet = Image.new("RGB", (label_w + 640 + 320 + 168 + gap * 4, gap + row_h * len(files)), (15, 15, 15))
    draw = ImageDraw.Draw(sheet)
    f = T.font(30, 700)
    small = T.font(18, 500)
    for i, path in enumerate(files):
        y = gap + i * row_h
        image = Image.open(path)
        draw.text((gap, y + 10), path.stem.split(" ", 1)[1].split("-", 1)[1].upper(), font=f, fill=(240, 240, 240))
        x = label_w
        for width in (640, 320, 168):
            shown = image.resize((width, round(width * 9 / 16)), Image.LANCZOS)
            sheet.paste(shown, (x, y))
            draw.text((x, y + shown.height + 4), f"{width}×{shown.height}", font=small, fill=(150, 150, 150))
            x += width + gap
    target = OUT / f"{date}-{name} comparacao.jpg"
    sheet.save(target, quality=90)
    return target


def main():
    date = sys.argv[1] if len(sys.argv) > 1 else "2026-12-10"
    OUT.mkdir(parents=True, exist_ok=True)
    for name, cfg in VIDEOS_12_10.items():
        files = [atual(date, name, cfg), lance(date, name, cfg), prova(date, name, cfg), rosto(date, name, cfg)]
        print(comparison(date, name, files))


if __name__ == "__main__":
    main()
