"""The retouch, "um pouquinho" (Luan, 2026-12-13): even skin that keeps its texture, teeth a little whiter.

Never moves a pixel: no warps, no reshaping. Only tone and colour inside masks:
- skin (MediaPipe's selfie multiclass face and body skin, minus the eyes, brows and lips from the face's points):
  frequency separation, the low frequencies smoothed with an edge-keeping filter and the pores (high frequencies)
  put back at 90%, so blotches even out and the skin stays skin; redness above the skin's own average 15% calmer;
- teeth (inside the inner lips, bright and not red, so the tongue and gums stay): less yellow, a little lighter.
`grade` is the thumbnail's look (drama), apart, so the library keeps the honest version.
"""
import cv2
import numpy as np

EYE_L = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246]
EYE_R = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398]
BROW_L = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46]
BROW_R = [336, 296, 334, 293, 300, 276, 283, 282, 295, 285]
LIPS = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185]
MOUTH_IN = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95]
OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149,
        150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]

SKIN = 0.75  # how much of the evened skin goes in (face); the body gets 0.7 of it
PORES = 0.9  # high frequencies kept
TEETH_YELLOW = 0.62  # b* kept
TEETH_LIGHT = 0.09  # towards L 95


def poly(shape, pts, idx, grow=0):
    m = np.zeros(shape[:2], np.uint8)
    p = np.array([pts[i] for i in idx], np.float32)
    if grow:
        c = p.mean(0)
        p = c + (p - c) * (1 + grow)
    cv2.fillPoly(m, [np.round(p).astype(np.int32)], 255)
    return m.astype(np.float32) / 255


def feather(m, r):
    k = int(r) * 2 + 1
    return cv2.GaussianBlur(m, (k, k), r / 2)


def masks(rgb, alpha, pele, pts):
    """skin weight (0..1) and teeth weight (0..1)."""
    face_skin, body_skin = pele[..., 0] / 255, pele[..., 1] / 255
    keep_out = np.zeros(rgb.shape[:2], np.float32)
    teeth = np.zeros(rgb.shape[:2], np.float32)
    face_w = rgb.shape[1] * 0.25
    if pts is not None:
        face_w = np.ptp(np.array([pts[i] for i in OVAL])[:, 0])
        for idx, g in ((EYE_L, .45), (EYE_R, .45), (BROW_L, .25), (BROW_R, .25), (LIPS, .08)):
            keep_out = np.maximum(keep_out, poly(rgb.shape, pts, idx, g))
        keep_out = feather(keep_out, face_w * 0.02)
        mouth = feather(poly(rgb.shape, pts, MOUTH_IN, -0.03), 2)
        lab = cv2.cvtColor(rgb.astype(np.float32), cv2.COLOR_RGB2LAB)
        L, A = lab[..., 0], lab[..., 1]
        bright = np.clip((L - 38) / 20, 0, 1)
        not_red = np.clip((22 - A) / 10, 0, 1)
        teeth = feather(mouth * bright * not_red, 1.5)
    skin = np.clip(face_skin + 0.7 * body_skin, 0, 1) * (1 - keep_out) * (alpha > 0.9)
    skin = feather(skin, face_w * 0.01)
    return skin, teeth, face_w


def retouch(rgb, alpha, pele, pts):
    """rgb float32 0..1 (the cutout's colours), alpha 0..1, pele uint8 HxWx3, pts list or None → retouched rgb."""
    skin, teeth, face_w = masks(rgb, alpha, pele, pts)
    sigma = max(2.0, face_w * 0.009)
    low = cv2.GaussianBlur(rgb, (0, 0), sigma)
    detail = rgb - low
    even = low
    for _ in range(2):
        even = cv2.bilateralFilter(even, 0, 0.05, sigma * 4)
    smooth = np.clip(even + detail * PORES, 0, 1)
    out = (rgb + (smooth - rgb) * (skin * SKIN)[..., None]).astype(np.float32)
    # blotchy redness (nose, cheeks) a little calmer: a* pulled 15% towards the skin's own wide average
    lab = cv2.cvtColor(out, cv2.COLOR_RGB2LAB)
    wide = cv2.GaussianBlur(lab[..., 1], (0, 0), face_w * 0.08)
    lab[..., 1] -= np.clip(lab[..., 1] - wide, 0, None) * 0.15 * skin
    out = np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB), 0, 1).astype(np.float32)
    if teeth.max() > 0:
        lab = cv2.cvtColor(out, cv2.COLOR_RGB2LAB)
        t = teeth
        lab[..., 2] = lab[..., 2] * (1 - t * (1 - TEETH_YELLOW))
        lab[..., 1] = lab[..., 1] * (1 - t * 0.3)
        lab[..., 0] = lab[..., 0] + (95 - lab[..., 0]).clip(0) * TEETH_LIGHT * t
        out = np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB), 0, 1)
    return out.astype(np.float32), skin, teeth


def grade(rgb, alpha, rim=(1.0, 0.93, 0.82), rim2=(0.55, 0.72, 1.0), strength=1.0):
    """The thumbnail's drama: local contrast, a deeper S curve, warm skin over cool shadows, and rim light from the
    cutout's own edge (warm from the right, Klein-cool from the left), strongest on the hair."""
    lab = cv2.cvtColor(rgb.astype(np.float32), cv2.COLOR_RGB2LAB)
    L = lab[..., 0] / 100
    blur = cv2.GaussianBlur(L, (0, 0), rgb.shape[1] * 0.02)
    L = np.clip(L + (L - blur) * 0.45 * strength, 0, 1)  # clarity
    L = L + (0.5 - 0.5 * np.cos(np.pi * L) - L) * 0.55 * strength  # S curve
    lab[..., 0] = (L * 100).astype(np.float32)
    lab[..., 1:] *= 1 + 0.12 * strength  # a little more colour
    out = np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB), 0, 1)
    shadows = (1 - L)[..., None] ** 2
    out = np.clip(out + shadows * np.array([-0.02, 0.0, 0.05]) * strength, 0, 1)
    # rim: the band inside the edge, lit by where the edge faces
    a = alpha.astype(np.float32)
    r = max(3, int(rgb.shape[1] * 0.012))
    inner = cv2.erode((a > 0.5).astype(np.float32), np.ones((r, r), np.uint8))
    band = np.clip(a - cv2.GaussianBlur(inner, (0, 0), r * 0.6), 0, 1)
    gx = cv2.Sobel(cv2.GaussianBlur(a, (0, 0), r), cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(cv2.GaussianBlur(a, (0, 0), r), cv2.CV_32F, 0, 1, ksize=3)
    n = np.sqrt(gx ** 2 + gy ** 2) + 1e-6
    nx, ny = -gx / n, -gy / n  # outward normal
    right = np.clip(nx * 0.85 - ny * 0.5, 0, 1)
    left = np.clip(-nx * 0.85 - ny * 0.5, 0, 1)
    for w, c in ((right, rim), (left, rim2)):
        light = (band * w)[..., None] * np.array(c, np.float32) * 0.9 * strength
        out = 1 - (1 - out) * (1 - light)  # screen
    return np.clip(out, 0, 1)
