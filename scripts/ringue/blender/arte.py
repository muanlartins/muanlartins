# uv run --no-project --with numpy --with pillow python3 scripts/ringue/blender/arte.py
# The ring's printed cloths, drawn flat before Blender: the canvas (logo, sewn panels, wear), the apron's skirt, the
# corner pads, the banners, the tables' fronts and the monitors. Into ~/.cache/muanlartins/ringue/arte/, which arena.py
# reads as image textures. Text in Space Grotesk, the channel's face.
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

AQUI = os.path.dirname(os.path.abspath(__file__))
FONTE = os.path.join(AQUI, "..", "..", "..", "public", "stream", "space-grotesk.ttf")
SAIDA = os.path.expanduser("~/.cache/muanlartins/ringue/arte")
os.makedirs(SAIDA, exist_ok=True)
VERMELHO, AZUL, NAVY, KLEIN, OURO, PAPEL = "#d92638", "#2563f0", "#0a1233", "#002fa7", "#ffcf5c", "#eceff6"
MEIO, ABA = 2.05, 0.42
LADO = 2 * (MEIO + ABA)
rng = np.random.default_rng(7)


def fonte(s, peso=700):
    f = ImageFont.truetype(FONTE, s)
    try:
        f.set_variation_by_axes([peso])
    except OSError:
        pass
    return f


def sigma(g, x, y, s, cor):
    """The channel's Σ, `s` tall, centred on (x, y): drawn as a shape, since Space Grotesk has no such letter."""
    pts = [(0.03, 0), (0.78, 0), (0.78, 0.25), (0.62, 0.25), (0.62, 0.165), (0.29, 0.165), (0.545, 0.495), (0.275, 0.835),
           (0.63, 0.835), (0.63, 0.74), (0.79, 0.74), (0.79, 1), (0.02, 1), (0.02, 0.87), (0.32, 0.497), (0.03, 0.13)]
    g.polygon([(x + (a - 0.405) * s, y + (b - 0.5) * s) for a, b in pts], fill=cor)


def texto(g, xy, t, s, cor, ancora="mm", espaco=0, peso=700):
    """Text with letter spacing (`espaco` in em)."""
    if t == "Σ":
        sigma(g, xy[0], xy[1], s * 0.78, cor)
        return
    f = fonte(s, peso)
    if not espaco:
        g.text(xy, t, font=f, fill=cor, anchor=ancora)
        return
    larg = [f.getlength(c) for c in t]
    total = sum(larg) + espaco * s * (len(t) - 1)
    x = xy[0] - (total / 2 if ancora[0] == "m" else 0)
    for c, w in zip(t, larg):
        g.text((x, xy[1]), c, font=f, fill=cor, anchor="l" + ancora[1])
        x += w + espaco * s


def ruido(n, celulas, oitavas=4):
    """Smooth noise 0..1, n × n."""
    tot = np.zeros((n, n), np.float32)
    amp, soma = 1.0, 0.0
    for o in range(oitavas):
        c = min(n, celulas * 2**o)
        im = Image.fromarray((rng.random((c + 1, c + 1)) * 255).astype(np.uint8)).resize((n, n), Image.BICUBIC)
        tot += np.asarray(im, np.float32) / 255 * amp
        soma += amp
        amp *= 0.5
    return tot / soma


def lona(n=4096):
    m = n / LADO  # pixels a metre
    im = Image.new("RGB", (n, n), "#dfe3ec")
    g = ImageDraw.Draw(im)
    b = ABA * m
    # the apron outside the ropes: the deep blue vinyl
    g.rectangle([0, 0, n, n], fill="#132a78")
    g.rectangle([b * 0.92, b * 0.92, n - b * 0.92, n - b * 0.92], fill=OURO)
    g.rectangle([b, b, n - b, n - b], fill="#dfe3ec")
    c = n / 2
    # the apron's words, read from outside on each side; the north's turned to the camera, which is always south
    for i, (t, giro) in enumerate([("muanlartins", 0), ("RINGUE", 90), ("muanlartins", 180), ("RINGUE", 270)]):
        faixa = Image.new("RGBA", (n, int(b)), (0, 0, 0, 0))
        h = ImageDraw.Draw(faixa)
        for x in (0.24, 0.5, 0.76):
            texto(h, (n * x, b * 0.47), t if x != 0.5 else "Σ", int(b * (0.36 if x != 0.5 else 0.6)), "#ffffff" if x != 0.5 else OURO)
        cheia = Image.new("RGBA", (n, n), (0, 0, 0, 0))
        if giro == 180:
            cheia.paste(faixa, (0, 0))
        else:
            cheia.paste(faixa, (0, n - int(b)))
            cheia = cheia.rotate(giro)
        im.paste(cheia, (0, 0), cheia)
    # the logo: a ring of ink, the blue disc, the Σ
    r = n * 0.158
    g.ellipse([c - r * 1.13, c - r * 1.13, c + r * 1.13, c + r * 1.13], fill="#0a1233")
    g.ellipse([c - r * 1.08, c - r * 1.08, c + r * 1.08, c + r * 1.08], fill="#f4f6fb")
    g.ellipse([c - r, c - r, c + r, c + r], fill=KLEIN)
    sigma(g, c, c, r * 1.08, "#ffffff")
    # the words under the logo, for the camera (south); over it, wordless, two bars and a diamond
    texto(g, (c, c + r * 1.62), "RESOLUÇÃO DE CONFLITOS", int(r * 0.27), "#0a1233", espaco=0.05)
    y = c - r * 1.62
    for sx in (-1, 1):
        for dy, esp, cor in ((-0.055, 0.045, KLEIN), (0.045, 0.02, OURO)):
            x0, x1 = sorted((c + sx * r * 0.26, c + sx * r * 1.75))
            g.rectangle([x0, y + dy * r - esp * r / 2, x1, y + dy * r + esp * r / 2], fill=cor)
    q = r * 0.13
    g.polygon([(c, y - q), (c + q, y), (c, y + q), (c - q, y)], fill="#0a1233")
    # each corner's triangle: red and blue, the neutral ones grey
    t = 0.62 * m
    for sx, sy, cor in ((0, 0, VERMELHO), (1, 1, AZUL), (1, 0, "#aeb6c9"), (0, 1, "#aeb6c9")):
        x0, y0 = (b if not sx else n - b), (b if not sy else n - b)
        dx, dy = (1 if not sx else -1), (1 if not sy else -1)
        g.polygon([(x0, y0), (x0 + dx * t, y0), (x0, y0 + dy * t)], fill=cor)
        g.line([(x0 + dx * (t + 0.03 * m), y0), (x0, y0 + dy * (t + 0.03 * m))], fill="#0a1233", width=int(0.012 * m))
    a = np.asarray(im, np.float32) / 255
    # the sewn panels: a shadowed fold with two rows of stitches
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) / m - LADO / 2
    dentro = (np.abs(x) < MEIO) & (np.abs(y) < MEIO)
    k = np.ones((n, n), np.float32)
    for px in (-1.03, 1.03):
        d = np.abs(x - px)
        k *= np.where(dentro, 1 - 0.20 * np.exp(-((d / 0.006) ** 2)) - 0.05 * np.exp(-((d / 0.035) ** 2)), 1)
        for s in (-0.018, 0.018):
            ponto = (np.abs(x - px - s) < 0.0022) & ((y * 45) % 1 < 0.62) & dentro
            k = np.where(ponto, k * 0.72, k)
    # wear: a grey bloom where they fight, shoe scuffs, damp patches
    raio = np.hypot(x, y)
    sujo = ruido(n, 6, 6)
    uso = np.clip(1.25 - raio / 2.2, 0, 1) * np.clip((sujo - 0.42) * 3.2, 0, 1)
    k *= 1 - 0.13 * uso - 0.05 * np.clip((ruido(n, 40, 4) - 0.5) * 3, 0, 1)
    riscos = Image.new("L", (n, n), 0)
    h = ImageDraw.Draw(riscos)
    for _ in range(420):
        ang, dist = rng.random() * 6.28, abs(rng.normal(0, 0.95))
        px, py = (LADO / 2 + np.cos(ang) * dist) * m, (LADO / 2 + np.sin(ang) * dist) * m
        w, a0 = rng.uniform(0.05, 0.22) * m, rng.random() * 360
        h.arc([px - w, py - w, px + w, py + w], a0, a0 + rng.uniform(12, 46), fill=int(rng.uniform(40, 135)), width=int(rng.uniform(0.004, 0.014) * m))
    riscos = np.asarray(riscos.filter(ImageFilter.GaussianBlur(2.2)), np.float32) / 255
    k *= 1 - np.where(dentro, riscos, 0) * 0.42 * (0.4 + 0.6 * ruido(n, 200, 2))
    # the cloth's weave, faint
    k *= 1 + (rng.random((n, n), np.float32) - 0.5) * 0.045
    a *= k[..., None]
    a = a * np.array([1, 1, 1]) + (1 - k[..., None]) * np.array([0.03, 0.02, 0.0])
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f"{SAIDA}/lona.png")


def saia():
    w, h = 4096, 384
    im = Image.new("RGB", (w, h))
    p = np.linspace(0, 1, h)[:, None, None]
    c0, c1 = np.array([10, 30, 122]), np.array([5, 13, 58])
    im = Image.fromarray(np.broadcast_to(c0 * (1 - p) + c1 * p, (h, w, 3)).astype(np.uint8).copy())
    g = ImageDraw.Draw(im)
    g.rectangle([0, 0, w, 16], fill=OURO)
    g.rectangle([0, h - 34, w, h - 26], fill=OURO)
    m = h * 0.5
    texto(g, (w * 0.5, m), "RINGUE", 236, "#ffffff", espaco=0.06)
    for x in (0.315, 0.685):
        r = 112
        g.ellipse([w * x - r, m - r, w * x + r, m + r], fill=OURO)
        texto(g, (w * x, m), "Σ", 168, NAVY)
    for x in (0.15, 0.85):
        texto(g, (w * x, m - 6), "muanlartins", 142, "#ffffff")
    im.save(f"{SAIDA}/saia.png")


def almofada(nome, cor, escura, palavra):
    w, h = 512, 1536
    im = Image.new("RGB", (w, h), cor)
    g = ImageDraw.Draw(im)
    for y in (0.0, 1.0):
        g.rectangle([0, y * h - 70, w, y * h + 70], fill=escura)
    r = 170
    g.ellipse([w / 2 - r, h * 0.26 - r, w / 2 + r, h * 0.26 + r], fill="#ffffff")
    texto(g, (w / 2, h * 0.26), "Σ", 250, escura)
    faixa = Image.new("RGBA", (int(h * 0.5), w), (0, 0, 0, 0))
    texto(ImageDraw.Draw(faixa), (faixa.width / 2, w / 2), palavra, 150, "#ffffff" if nome != "n" else NAVY, espaco=0.05)
    faixa = faixa.rotate(90, expand=True)
    im.paste(faixa, (0, int(h * 0.42)), faixa)
    im.save(f"{SAIDA}/almofada_{nome}.png")


def faixa(nome, cima, baixo, linhas, cor_texto="#ffffff"):
    w, h = 768, 1792
    p = np.linspace(0, 1, h)[:, None, None]
    c = lambda s: np.array([int(s[i : i + 2], 16) for i in (1, 3, 5)])
    im = Image.fromarray(np.broadcast_to(c(cima) * (1 - p) + c(baixo) * p, (h, w, 3)).astype(np.uint8).copy())
    g = ImageDraw.Draw(im)
    g.rectangle([34, 34, w - 34, h - 34], outline=OURO, width=9)
    r = 210
    g.ellipse([w / 2 - r, h * 0.27 - r, w / 2 + r, h * 0.27 + r], outline=cor_texto, width=16)
    texto(g, (w / 2, h * 0.27), "Σ", 320, cor_texto)
    y = h * 0.56
    for t, s in linhas:
        texto(g, (w / 2, y), t, s, cor_texto)
        y += s * 1.35
    im.save(f"{SAIDA}/faixa_{nome}.png")


def mesa(nome, t):
    w, h = 1536, 400
    im = Image.new("RGB", (w, h), "#0a1233")
    g = ImageDraw.Draw(im)
    g.rectangle([0, 0, w, 14], fill=OURO)
    texto(g, (w / 2, h * 0.47), t, 150, "#ffffff", espaco=0.05)
    im.save(f"{SAIDA}/mesa_{nome}.png")


def monitor():
    w, h = 512, 300
    im = Image.new("RGB", (w, h), "#081030")
    g = ImageDraw.Draw(im)
    g.rectangle([0, 0, w, 54], fill=KLEIN)
    texto(g, (w / 2, 27), "AO VIVO", 32, "#ffffff", espaco=0.08)
    g.polygon([(150, 250), (362, 250), (420, 170), (92, 170)], fill="#dfe3ec")
    for y in (150, 128, 106):
        g.line([(92, y), (420, y)], fill=VERMELHO if y == 128 else "#ffffff", width=5)
    g.ellipse([182, 118, 226, 162], fill=VERMELHO)
    g.rectangle([190, 160, 218, 216], fill=VERMELHO)
    g.ellipse([286, 118, 330, 162], fill=AZUL)
    g.rectangle([294, 160, 322, 216], fill=AZUL)
    im.save(f"{SAIDA}/monitor.png")


def fundo():
    n = 1024
    y, x = np.mgrid[0:n, 0:n] / n - 0.5
    d = np.clip(np.hypot(x, y) * 1.7, 0, 1)[..., None]
    im = Image.fromarray((np.array([24, 74, 214]) * (1 - d) + np.array([4, 12, 58]) * d).astype(np.uint8))
    g = ImageDraw.Draw(im)
    for r, w in ((400, 14), (360, 5)):
        g.ellipse([n / 2 - r, n / 2 - r, n / 2 + r, n / 2 + r], outline=OURO, width=w)
    sigma(g, n / 2, n / 2, 400, "#ffffff")
    im.save(f"{SAIDA}/fundo.png")


fundo()
lona()
saia()
almofada("a", "#d92638", "#7c0d1b", "CANTO")
almofada("b", "#2563f0", "#0c2a86", "CANTO")
almofada("n", "#e9ecf3", "#0a1233", "RINGUE")
faixa("a", "#d92638", "#5a0713", [("CANTO", 108), ("VERMELHO", 108)])
faixa("b", "#2563f0", "#071c66", [("CANTO", 128), ("AZUL", 168)])
faixa("n", "#0b2fa0", "#050c30", [("RINGUE", 164), ("muanlartins", 104)])
mesa("narracao", "NARRAÇÃO")
mesa("jurados", "JURADOS")
mesa("tempo", "TEMPO")
monitor()
print("arte em", SAIDA)
