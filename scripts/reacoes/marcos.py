"""The face's 478 points of each reaction photo (MediaPipe's Face Landmarker), for the retouch's masks and placing.

Runs in ~/.cache/muanlartins/venv-mediapipe (mediapipe 0.10.14; newer wheels need libGLESv2, which WSL lacks):
    python scripts/reacoes/marcos.py SAIDA.json FOTO.jpg [FOTO.jpg …]
Writes {photo name: {"w", "h", "pontos": [[x, y] in pixels]} or null when no face was found}, and beside it
<photo name>.pele.png: the selfie multiclass segmenter's skin (red: face skin, green: body skin, blue: hair).
"""
import json
import sys
from pathlib import Path

import mediapipe as mp
import numpy as np
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision
from PIL import Image, ImageOps

MODELO = Path.home() / ".cache" / "muanlartins" / "modelos" / "face_landmarker.task"
SEGMENTADOR = MODELO.parent / "selfie_multiclass_256x256.tflite"


def main():
    out, fotos = Path(sys.argv[1]), sys.argv[2:]
    opcoes = vision.FaceLandmarkerOptions(base_options=mp_python.BaseOptions(model_asset_path=str(MODELO)), num_faces=1)
    tudo = {}
    seg_op = vision.ImageSegmenterOptions(base_options=mp_python.BaseOptions(model_asset_path=str(SEGMENTADOR)),
                                          output_confidence_masks=True)
    with vision.ImageSegmenter.create_from_options(seg_op) as seg:
        for f in fotos:
            im = ImageOps.exif_transpose(Image.open(f)).convert("RGB")
            masks = seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(im).copy())).confidence_masks
            canais = [masks[i].numpy_view() for i in (3, 2, 1)]  # face skin, body skin, hair
            rgb = np.stack([(np.asarray(c).reshape(c.shape[:2]) * 255).clip(0, 255).astype(np.uint8) for c in canais], -1)
            Image.fromarray(rgb).resize(im.size, Image.BILINEAR).save(out.parent / f"{Path(f).name}.pele.png")
    with vision.FaceLandmarker.create_from_options(opcoes) as marcador:
        for f in fotos:
            im = ImageOps.exif_transpose(Image.open(f)).convert("RGB")
            w, h = im.size
            r = marcador.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(im).copy()))
            box = (0, 0, w, h)
            # a face turned down to the cat hides on the whole picture: try squares round the upper half
            for cand in [(0, 0, w, w), (w // 4, h // 8, w // 4 + w // 2, h // 8 + w // 2),
                         (w // 3, h // 6, w // 3 + w // 2, h // 6 + w // 2), (w // 4, h // 5, w // 4 + w // 2, h // 5 + w // 2)]:
                if r.face_landmarks:
                    break
                box = cand
                crop = im.crop(cand).resize((1024, 1024), Image.LANCZOS)
                r = marcador.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(crop).copy()))
            if not r.face_landmarks:
                tudo[Path(f).name] = None
                print(f"sem rosto: {f}")
                continue
            bw, bh = box[2] - box[0], box[3] - box[1]
            pts = [[round(box[0] + p.x * bw, 1), round(box[1] + p.y * bh, 1)] for p in r.face_landmarks[0]]
            tudo[Path(f).name] = {"w": w, "h": h, "pontos": pts}
    out.write_text(json.dumps(tudo))


if __name__ == "__main__":
    main()
