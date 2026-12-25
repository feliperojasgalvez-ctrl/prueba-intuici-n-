"""Voz en español para las green flags, con Kokoro (licencia Apache 2.0).
Uso: node videos/greenflags.js --guion | python3 videos/voz.py modelos salida [ef_dora|em_alex] [velocidad]
Necesita `pip install kokoro-onnx soundfile` y, en la carpeta modelos, model.onnx y <voz>.bin de
https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX (carpetas onnx y voices)."""

import json, os, re, sys
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

modelos, salida = sys.argv[1:3]
nombre = sys.argv[3] if len(sys.argv) > 3 else "ef_dora"
velocidad = float(sys.argv[4]) if len(sys.argv) > 4 else 0.95
os.makedirs(salida, exist_ok=True)
npz = os.path.join(salida, "voces.npz")
np.savez(npz, **{nombre: np.fromfile(os.path.join(modelos, nombre + ".bin"), "<f4").reshape(-1, 1, 256)})
k = Kokoro(os.path.join(modelos, "model.onnx"), npz)
tiempos = []
for i, texto in enumerate(json.load(sys.stdin)):
    # Cada oración se graba aparte, para dejar una pausa clara tras el número.
    trozos, marcas, t = [], [], 0
    for n, frase in enumerate(re.findall(r"[^.?]+[.?]", texto)):
        a, sr = k.create(frase.strip(), voice=nombre, speed=velocidad, lang="es-419")
        fuerte = np.where(abs(a) > 0.004)[0]
        a = a[max(0, fuerte[0] - 600) : fuerte[-1] + 2900]
        if n:
            pausa = np.zeros(int((0.22 if n == 1 else 0.3) * sr), a.dtype)
            trozos.append(pausa)
            t += len(pausa) / sr
        marcas.append(round(t, 3))
        trozos.append(a)
        t += len(a) / sr
    sf.write(os.path.join(salida, f"{i}.wav"), np.concatenate(trozos), sr)
    tiempos.append(marcas)
    print(i, round(t, 2), marcas)
os.remove(npz)
json.dump(tiempos, open(os.path.join(salida, "tiempos.json"), "w"))
