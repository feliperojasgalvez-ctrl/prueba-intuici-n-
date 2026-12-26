"""Convierte fotografías en tomas con un movimiento de cámara lento y, si hay agua, un vaivén leve bajo el horizonte.
Uso: fotos_a_tomas.py fotos.json carpeta      (escribe carpeta/0.mp4, 1.mp4…)
fotos.json: [{"foto": ruta, "dura": 26, "mueve": [zoom, x, y, zoom, x, y], "agua": 0.5 o null}]
  x, y: centro del encuadre, de -1 a 1. agua: altura del horizonte, de 0 (arriba) a 1 (abajo)."""

import json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import cv2
import numpy as np

W, H, FPS, A, B = 1920, 1080, 30, 2560, 1440


def toma(i, o, carpeta):
    cv2.setNumThreads(1)
    im = cv2.imread(o["foto"])
    h, w = im.shape[:2]
    alto = min(h, w * 9 // 16)
    y = (h - alto) // 2
    im = cv2.resize(im[y : y + alto], (A, B), interpolation=cv2.INTER_AREA)
    X, Y = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    n = int(o["dura"] * FPS)
    m0, m1 = np.array(o["mueve"][:3], float), np.array(o["mueve"][3:], float)
    p = subprocess.Popen(
        f"ffmpeg -y -loglevel error -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r {FPS} -i - -c:v libx264 -preset veryfast -crf 12 -pix_fmt yuv420p".split()
        + [os.path.join(carpeta, f"{i}.mp4")],
        stdin=subprocess.PIPE,
    )
    for k in range(n):
        z, cx, cy = m0 + (m1 - m0) * k / (n - 1)
        an = A / z
        x0, y0, e = (A - an) * (1 + cx) / 2, (B - B / z) * (1 + cy) / 2, an / W
        mx, my = X * e + x0, Y * e + y0
        if o.get("agua"):
            d = np.clip(my / B - o["agua"], 0, 1) / (1 - o["agua"])  # 0 en el horizonte, 1 en la orilla
            t = k / FPS
            fase = 60 * np.sqrt(d + 0.02)
            mx = mx + 3.2 * np.minimum(d * 4, 1) * d**0.4 * np.sin(fase * 1.6 - 1.1 * t + 0.004 * mx)
            my = my + 2.0 * np.minimum(d * 4, 1) * d**0.4 * np.sin(fase - 0.8 * t + 0.006 * mx)
        p.stdin.write(cv2.remap(im, mx.astype(np.float32), my.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT).tobytes())
    p.stdin.close()
    if p.wait():
        raise RuntimeError(o["foto"])
    return i


if __name__ == "__main__":
    fotos = json.load(open(sys.argv[1]))
    os.makedirs(sys.argv[2], exist_ok=True)
    with ProcessPoolExecutor(4) as ej:
        for i in ej.map(toma, range(len(fotos)), fotos, [sys.argv[2]] * len(fotos)):
            print("toma", i, flush=True)
