# uv run --no-project --with pillow python3 scripts/podio/arte/pintar.py — the banners' pictures, painted in the brand's
# colours and font (pecas.py lays them on the cloth).
import os
from PIL import Image, ImageDraw, ImageFont
AQUI = os.path.dirname(os.path.abspath(__file__))
F = os.path.expanduser("~/.local/share/muanlartins/podio/SG-Bold.ttf")
K, KE, O, C = "#1f46bd", "#15328f", "#eab042", "#f7eedd"

def estandarte(nome, fundo, borda, marca, linha):
    W, H = 512, 1400
    im = Image.new("RGB", (W, H), fundo)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, H], outline=borda, width=26)
    d.rectangle([44, 44, W - 44, H], outline=borda, width=5)
    f = ImageFont.truetype(F, 330)
    d.ellipse([W / 2 - 170, 300, W / 2 + 170, 640], outline=borda, width=12)
    d.ellipse([W / 2 - 150, 320, W / 2 + 150, 620], outline=borda, width=3)
    d.text((W / 2, 468), "∑", font=ImageFont.truetype(F, 230), fill=marca, anchor="mm")
    # lozenges down the cloth
    for i in range(5):
        y = 760 + i * 92
        r = 26 - i * 3
        d.polygon([(W / 2, y - r), (W / 2 + r, y), (W / 2, y + r), (W / 2 - r, y)], fill=linha)
    for y in (180, 210):
        d.line([90, y, W - 90, y], fill=linha, width=6)
    im.save(os.path.join(AQUI, nome))

estandarte("estandarte-klein.png", K, O, C, O)
estandarte("estandarte-creme.png", C, O, K, K)
