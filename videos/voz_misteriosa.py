"""Vuelve grave y misteriosa una voz hecha con voz.py: baja el tono, añade una sombra una octava abajo y eco de sala.
Uso: voz_misteriosa.py carpeta_voz carpeta_salida [semitonos=-3] [sombra=0.35]"""

import glob, os, subprocess, sys
import numpy as np
import soundfile as sf

origen, salida = sys.argv[1:3]
semis = float(sys.argv[3]) if len(sys.argv) > 3 else -3
sombra = float(sys.argv[4]) if len(sys.argv) > 4 else 0.35
os.makedirs(salida, exist_ok=True)
sr = 48000
rng = np.random.default_rng(13)


def pasa(ruta, filtro):
    orden = ["ffmpeg", "-loglevel", "error", "-i", ruta, "-af", filtro, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(orden, check=True, capture_output=True).stdout, "<f4").astype(float)


# Eco de sala: oscuro y que se apaga pronto, para que las palabras sigan claras.
L = int(1.1 * sr)
ir = rng.standard_normal(L) * np.exp(-6 * np.arange(L) / sr) * np.clip(np.arange(L) / (0.02 * sr), 0, 1)
ir = np.fft.irfft(np.fft.rfft(ir) / (1 + (np.fft.rfftfreq(L, 1 / sr) / 1800) ** 2), L)
ir /= np.sqrt((ir**2).sum())
for ruta in sorted(glob.glob(os.path.join(origen, "[0-9]*.wav"))):
    base = sf.info(ruta).samplerate
    f = 2 ** (semis / 12)
    # Bajar la velocidad de lectura baja también el timbre: suena a alguien más grande y más lento.
    x = pasa(ruta, f"asetrate={base * f:.0f},aresample={sr},bass=g=4:f=130,treble=g=-3:f=6000")
    grave = pasa(ruta, f"asetrate={base * f / 2:.0f},aresample={sr},atempo=2,lowpass=f=900")
    grave = np.pad(grave, (0, max(0, len(x) - len(grave))))[: len(x)]
    grave *= np.sqrt((x**2).mean() / max((grave**2).mean(), 1e-9))
    y = np.pad(x + sombra * grave, (0, int(0.45 * sr)))
    M = len(y) + L
    y = y + 0.4 * np.fft.irfft(np.fft.rfft(y, M) * np.fft.rfft(ir, M), M)[: len(y)]
    y *= np.clip((len(y) - np.arange(len(y))) / (0.3 * sr), 0, 1)
    sf.write(os.path.join(salida, os.path.basename(ruta)), 0.7 * y / abs(y).max(), sr)
    print(os.path.basename(ruta), round(len(y) / sr, 2))
