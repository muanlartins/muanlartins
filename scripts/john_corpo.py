"""John Rocket League's body for the camera filter (public/stream/filtros/john/): Luan shirtless and huge, as John is
in the art, to wear over his own on the live (Luan, 2026-12-03: "algo pra me deixar fortão como o John Rocket
League").

The body is a still: a frame of his camera with his head covered by a flat grey ellipse (his face never left the
machine), given to Codex's image generation with John's torso from the art (no face) as the reference, which kept
the camera, the framing and the pose and made him huge; then the disc's lower part, painted magenta, given again
for his neck (so his own tank top doesn't show between his chin and the traps). This script cuts the body out of it and says where it sits
on the original frame:

  corpo.webp       the body, cropped to its box (RGB; the generated picture as it is)
  corpo-mascara.png  how much of each pixel is the body (L): MediaPipe's multiclass segmenter's person (every class
                   but the background: it calls a bare chest face skin as often as body skin), without the grey
                   ellipse, feathered
  corpo.json       the crop's box on the frame (x, y, w, h as fractions, y from the top), the frame's aspect, and
                   on the original frame (Luan's real body, which the live's trackers will see): his shoulders
                   (MediaPipe Pose's 11 and 12, the same model the page tracks him with) and his face (centre,
                   width, chin, his skin's colour)

The page places the still by his live shoulders: the frame's shoulders onto where they are now (scale, turn, shift),
so the body is as much bigger than him as it was on the frame, and moves as he does.

  ~/.cache/muanlartins/venv-mediapipe/bin/python scripts/john_corpo.py <frame.png> <generated.png>

mediapipe is held at 0.10.14 (newer wheels need libGLESv2, which WSL lacks; that version is gone from PyPI, so it
runs from the venv that has it, with pillow and numpy). The generated picture must keep the
frame's composition (only its size may differ: check that the logo and the chair still line up). The frame, the
picture given and the one made are kept in C:/Users/muanl/Documents/muanlartins-obs/john/corpo/.
"""

import json
import sys
import urllib.request
from pathlib import Path

import mediapipe as mp
import numpy as np
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision
from PIL import Image, ImageDraw, ImageFilter

AQUI = Path(__file__).resolve().parent.parent / "public" / "stream" / "filtros" / "john"
MODELOS = Path.home() / ".cache" / "muanlartins" / "modelos"
URLS = {
    "face_landmarker.task": "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
    "selfie_multiclass_256x256.tflite": "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite",
    "pose_landmarker_full.task": "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
}
# The grey that covered his head on the frame given to the generator (its colour, and how far from it still counts).
CINZA = 128 / 255
CINZA_TOL = 0.09
# Where his skin is sampled (the face's points: both cheeks and under the lip) and the patch's half size (of the height).
PELE = (50, 280, 18)
PELE_R = 0.008
# The crop's margin round the body (fraction of the frame's height), the feather on the mask's edge (px of the
# generated picture's height 941).
MARGEM = 0.02
PENA = 2.5
# How far down the neck fades in from where the grey disc ends (of the height).
NUCA = 0.045
# The neck's half width, in the frame's face widths.
PESCOCO = 0.8


def modelo(nome: str) -> str:
    caminho = MODELOS / nome
    if not caminho.exists():
        MODELOS.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(URLS[nome], caminho)
    return str(caminho)


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    quadro, gerado = Path(sys.argv[1]), Path(sys.argv[2])
    q = Image.open(quadro).convert("RGB")
    g = Image.open(gerado).convert("RGB")
    if abs(q.width / q.height - g.width / g.height) > 0.01:
        sys.exit(f"Proporções diferentes: {q.size} e {g.size}.")

    # His real body on the frame: the shoulders and the face, where the live's trackers find them.
    figura = mp.Image.create_from_file(str(quadro))
    with vision.PoseLandmarker.create_from_options(vision.PoseLandmarkerOptions(base_options=mp_python.BaseOptions(model_asset_path=modelo("pose_landmarker_full.task")), num_poses=1)) as p:
        pose = p.detect(figura)
    if not pose.pose_landmarks:
        sys.exit(f"Nenhum corpo em {quadro}.")
    lm = pose.pose_landmarks[0]
    ombros = [[round(lm[i].x, 5), round(lm[i].y, 5)] for i in (11, 12)]
    with vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=mp_python.BaseOptions(model_asset_path=modelo("face_landmarker.task")), num_faces=1)) as f:
        rosto = f.detect(figura)
    if not rosto.face_landmarks:
        sys.exit(f"Nenhum rosto em {quadro}.")
    fl = rosto.face_landmarks[0]
    face = {"c": [round(fl[1].x, 5), round(fl[1].y, 5)], "w": round(abs(fl[454].x - fl[234].x), 5), "queixo": [round(fl[152].x, 5), round(fl[152].y, 5)]}
    # His skin's colour on the frame, at the points the page samples live (PELE): the still's light was made to match
    # it, so the page shades the still by how his skin differs now.
    qa = np.asarray(q).astype(np.float32) / 255
    r = max(2, round(PELE_R * q.height))
    amostras = [qa[round(fl[i].y * q.height) - r : round(fl[i].y * q.height) + r, round(fl[i].x * q.width) - r : round(fl[i].x * q.width) + r].reshape(-1, 3).mean(axis=0) for i in PELE]
    face["pele"] = [round(float(v), 4) for v in np.mean(amostras, axis=0)]

    # The body on the generated picture: the person, not the grey over the head.
    gfig = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(g).copy())
    seg = vision.ImageSegmenterOptions(base_options=mp_python.BaseOptions(model_asset_path=modelo("selfie_multiclass_256x256.tflite")), output_confidence_masks=True)
    with vision.ImageSegmenter.create_from_options(seg) as s:
        m = s.segment(gfig).confidence_masks
    corpo = 1.0 - m[0].numpy_view().astype(np.float32)
    rgb = np.asarray(g).astype(np.float32) / 255
    ys_, xs_ = np.mgrid[0 : g.height, 0 : g.width].astype(np.float32)
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    cinza = (sat < 0.06) & (np.abs(rgb.mean(axis=2) - CINZA) < CINZA_TOL)
    cinza = np.asarray(Image.fromarray((cinza * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
    # The chair behind him (black mesh) where the segmenter takes it for him: dark and colourless, unlike skin.
    cadeira = np.clip((0.24 - rgb.max(axis=2)) / 0.08, 0, 1) * np.clip((0.1 - sat) / 0.05, 0, 1)
    corpo = np.clip((corpo - 0.3) / 0.4, 0, 1) * (~cinza) * (1 - cadeira)
    # Only the body itself: what's joined to his chest (between the frame's shoulders), not specks of the chair.
    bin_ = Image.fromarray(((corpo > 0.5) * 255).astype(np.uint8)).copy()
    semente = (round((ombros[0][0] + ombros[1][0]) / 2 * g.width), round((ombros[0][1] + ombros[1][1]) / 2 * g.height))
    if bin_.getpixel(semente) != 255:
        sys.exit(f"O peito (entre os ombros, {semente}) não está no corpo recortado.")
    ImageDraw.floodfill(bin_, semente, 128)
    junto = np.asarray(bin_.filter(ImageFilter.MaxFilter(1)).point(lambda v: 255 if v == 128 else 0).filter(ImageFilter.MaxFilter(7))) > 0
    corpo = corpo * junto
    # The neck's top, where the grey disc was cut: faded in over NUCA of the height, so no straight edge shows beside
    # his jaw (his live face covers the rest). The disc is the grey round his face on the frame, not specks lower down.
    cx = face["c"][0] * g.width
    disco = cinza & (np.abs(xs_ - cx) < face["w"] * g.width) & (ys_ < (face["queixo"][1] + 0.08) * g.height)
    gy, gx = np.nonzero(disco)
    if len(gy):
        topo = gy.max()
        rampa = np.clip((ys_ - topo) / (NUCA * g.height), 0, 1)
        # (Only across the neck, under the disc: the traps beside it rise past the cut and stay.)
        coluna = np.clip((PESCOCO * face["w"] * g.width - np.abs(xs_ - cx)) / (0.04 * g.width), 0, 1) * (ys_ >= topo)
        corpo = corpo * (1 - coluna * (1 - rampa))
    pena = PENA * g.height / 941
    mascara = Image.fromarray((corpo * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(pena))

    ys, xs = np.nonzero(np.asarray(mascara) > 8)
    if not len(xs):
        sys.exit("Nenhum corpo na imagem gerada.")
    mg = round(MARGEM * g.height)
    x0, x1 = max(0, xs.min() - mg), min(g.width, xs.max() + 1 + mg)
    y0, y1 = max(0, ys.min() - mg), min(g.height, ys.max() + 1 + mg)
    AQUI.mkdir(parents=True, exist_ok=True)
    g.crop((x0, y0, x1, y1)).save(AQUI / "corpo.webp", quality=90, method=6)
    mascara.crop((x0, y0, x1, y1)).save(AQUI / "corpo-mascara.png", optimize=True)
    dados = {
        "aspecto": round(q.width / q.height, 5),
        "caixa": [round(x0 / g.width, 5), round(y0 / g.height, 5), round((x1 - x0) / g.width, 5), round((y1 - y0) / g.height, 5)],
        "ombros": ombros,
        "rosto": face,
    }
    (AQUI / "corpo.json").write_text(json.dumps(dados, separators=(",", ":")) + "\n")
    print(f"ombros {ombros}, rosto {face}")
    print(f"caixa {dados['caixa']}")
    for nome in ("corpo.webp", "corpo-mascara.png", "corpo.json"):
        print(f"{AQUI / nome} ({(AQUI / nome).stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
