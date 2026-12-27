"""Cut Luan's reaction photos out of the wall: BiRefNet HR matting + foreground colours freed of the wall.

Runs in ~/.cache/muanlartins/venv-matting (torch CUDA, transformers, pymatting); the photos never enter git.
    python scripts/reacoes/recortar.py ENTRADA.jpg SAIDA_alpha.png [SAIDA_fg.png]
Writes the alpha (8-bit L) and the foreground's colours (RGB, the wall's light taken out of the hair's edge).
"""
import sys

import numpy as np
import torch
from PIL import Image, ImageOps
from pymatting import estimate_foreground_ml
from transformers import AutoModelForImageSegmentation

MODEL = "ZhengPeng7/BiRefNet_HR-matting"  # MIT, trained at 2048² on matting data (hair)
SIZE = 2048
_net = None


def net():
    global _net
    if _net is None:
        torch.set_float32_matmul_precision("high")
        _net = AutoModelForImageSegmentation.from_pretrained(MODEL, trust_remote_code=True).cuda().half().eval()
    return _net


def alpha(image):
    x = np.asarray(image.resize((SIZE, SIZE), Image.BICUBIC), dtype=np.float32) / 255
    x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    t = torch.from_numpy(x.transpose(2, 0, 1)).unsqueeze(0).cuda().half()
    with torch.no_grad():
        out = net()(t)[-1].sigmoid().float().cpu().numpy()[0, 0]
    a = Image.fromarray((out * 255).clip(0, 255).astype(np.uint8)).resize(image.size, Image.BICUBIC)
    return np.asarray(a, dtype=np.float32) / 255


def cut(path):
    image = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    a = alpha(image)
    a[a < 0.02] = 0
    a[a > 0.98] = 1
    # pymatting at half size (it's slow at 1440×2560), then its colours upsampled where the edge is
    small = image.resize((image.width // 2, image.height // 2), Image.LANCZOS)
    sa = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize(small.size, Image.LANCZOS), np.float64) / 255
    fg_small = estimate_foreground_ml(np.asarray(small, np.float64) / 255, sa)
    fg_up = np.asarray(Image.fromarray((fg_small.clip(0, 1) * 255).astype(np.uint8)).resize(image.size, Image.LANCZOS),
                       np.float32) / 255
    rgb = np.asarray(image, np.float32) / 255
    edge = ((a > 0) & (a < 0.97))[..., None]
    fg = np.where(edge, fg_up, rgb)
    return image, a, fg


if __name__ == "__main__":
    _, a, fg = cut(sys.argv[1])
    Image.fromarray((a * 255).astype(np.uint8)).save(sys.argv[2])
    if len(sys.argv) > 3:
        Image.fromarray((fg * 255).clip(0, 255).astype(np.uint8)).save(sys.argv[3])
