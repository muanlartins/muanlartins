# uv run --no-project --with numpy --with pillow python3 scripts/festa/blender/graduar.py <comodo> [--cor-srgb] [k=v ...]
# The toon's grade outside Blender, from the raw passes construir.py --assar keeps in ~/.cache/muanlartins/festa/<comodo>/
# (cor.npy, the albedo; luz.npy, direct + indirect light): writes public/stream/festa/casa/<comodo>-g.png, which
# _projeto/sala.html?textura=<comodo>-g.png shows over the exported one, to tune the look without baking again.
# The curve: L = the light over the room's typical indirect level (its median); the tone runs from the cool shadow
# to white as L goes from `escuro` to `claro`; past `claro` (the sun's patches) it grows warm and a little brighter.
import os, sys
import numpy as np

PADRAO = dict(sombra="0.50,0.55,0.74", sol="1.10,1.00,0.86", escuro=0.06, claro=1.15, ganho=0.26, cor_luz=0.12, mediana=0.45, gama=1.0)

def mediana_luz(luz):
    """The typical light of a bake (the median of its lit texels), the grade's reference."""
    lum = 0.2126 * luz[..., 0] + 0.7152 * luz[..., 1] + 0.0722 * luz[..., 2]
    return float(np.median(lum[lum > 1e-4]))

def tonalizar(cor, luz, brilho=None, med=None, **o):
    """The graded colour (sRGB, 0..1) from the linear albedo and light, both (..., 3). `med`: the reference light
    (the room's texture's, for what's baked apart from it, the foliage per vertex); by default this bake's own."""
    P = {**PADRAO, **o}
    lum = 0.2126 * luz[..., 0] + 0.7152 * luz[..., 1] + 0.0722 * luz[..., 2]
    vivo = lum > 1e-4
    if med is None:
        med = float(np.median(lum[vivo]))
    L = lum / med * float(P["mediana"])
    s = np.clip((L - float(P["escuro"])) / (float(P["claro"]) - float(P["escuro"])), 0, 1) ** float(P["gama"])
    s = s * s * (3 - 2 * s)
    sombra = np.array([float(x) for x in str(P["sombra"]).split(",")])
    sol = np.array([float(x) for x in str(P["sol"]).split(",")])
    tom = sombra * (1 - s[..., None]) + s[..., None]
    extra = np.clip(L - float(P["claro"]), 0, 2.0)[..., None]
    tom = tom * (1 + extra * float(P["ganho"]) * sol / sol.mean())
    cl = luz / np.maximum(lum[..., None], 1e-4)
    tom = tom * ((1 - float(P["cor_luz"])) + float(P["cor_luz"]) * np.clip(cl, 0.5, 1.6))
    lin = cor * tom
    if brilho is not None:
        # what glows, over the lit colour: a soft roll-off, so a 12 W bulb is white-hot and a shade at 1 is a warm glow
        lin = lin + brilho / (1.0 + brilho) * 0.9
    lin = np.clip(lin, 0, 1)
    print("mediana", round(med, 4), "L p10/p50/p90/p99", [round(float(np.percentile(L[vivo], q)), 2) for q in (10, 50, 90, 99)], flush=True)
    return np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(lin, 1 / 2.4) - 0.055)

if __name__ == "__main__":
    from PIL import Image
    args = sys.argv[1:]
    comodo = args[0]
    o = dict(a.split("=", 1) for a in args[1:] if "=" in a)
    cru = os.path.expanduser(f"~/.cache/muanlartins/festa/{comodo}")
    cor = np.load(f"{cru}/cor.npy")[..., :3]
    luz = np.load(f"{cru}/luz.npy")[..., :3]
    brilho = np.load(f"{cru}/brilho.npy")[..., :3] if os.path.exists(f"{cru}/brilho.npy") else None
    if "--cor-srgb" in args:
        cor = np.where(cor <= 0.04045, cor / 12.92, ((cor + 0.055) / 1.055) ** 2.4)
    srgb = tonalizar(cor, luz, brilho=brilho, **o)
    # Blender's pixels run bottom-up
    saida = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "public", "stream", "festa", "casa", f"{comodo}-g.png")
    Image.fromarray((np.flipud(srgb) * 255 + 0.5).astype(np.uint8)).save(saida)
    print("→", os.path.abspath(saida))
